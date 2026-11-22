import mimetypes
import os
import re
import logging
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from django.conf import settings
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.http import FileResponse, HttpResponse
from apps.accounts.team_context import IsTeamLead, IsTeamMember, get_team_membership
from apps.core.services import audit
from .models import AIOutput, Meeting
from .serializers import MeetingSerializer, OutputSerializer
from .services import approval, pipeline



logger = logging.getLogger(__name__)
def _is_lead(request):
    return get_team_membership(request).role == "LEAD"


def _can_manage(request, meeting):
    """The organizer or the team's lead."""
    return meeting.manager_id == request.user.id or _is_lead(request)

def notify_participants(meeting, subject, verb, extra_recipients=None):
    """Attempt invitation delivery; never report success if sending fails.
    Uses existing account email addresses and Django EMAIL_* settings.
    Returns a count of accepted email messages (not guaranteed inbox delivery).
    """
    recipients = sorted({u.email for u in meeting.participants.all() if u.email} | set(extra_recipients or []))
    if not recipients:
        return {"notification_status": "no_email_addresses", "notifications_sent": 0}
    when = timezone.localtime(meeting.scheduled_at).strftime("%d %b %Y at %I:%M %p %Z")
    body = (f"{verb}: {meeting.title}\n"
            f"Date/time: {when}\nLocation: {meeting.location or 'To be confirmed'}\n"
            f"Agenda: {meeting.description or 'Not provided'}\n\n"
            + ("This meeting has been cancelled. Please do not attend." if meeting.status == Meeting.Status.CANCELLED else "Please attend at the scheduled location."))
    try:
        # Single email per participant avoids exposing recipient addresses to others.
        sent = sum(send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, [addr], fail_silently=False)
                   for addr in recipients)
        return {"notification_status": "sent" if sent == len(recipients) else "partial",
                "notifications_sent": sent, "notifications_expected": len(recipients)}
    except Exception:
        logger.exception("Meeting %s invitation email delivery failed", meeting.pk)
        return {"notification_status": "failed", "notifications_sent": 0}


class MeetingViewSet(viewsets.ModelViewSet):
    serializer_class = MeetingSerializer
    http_method_names = ["get", "post", "put", "patch", "head", "options"]  # no delete

    def get_permissions(self):
        return [IsTeamMember()]

    def _require_organizer(self, m):
        if m.manager_id != self.request.user.id:
            raise PermissionDenied("Only the person who created this meeting can do this.")

    def get_queryset(self):
        u, mem = self.request.user, get_team_membership(self.request)
        qs = Meeting.objects.filter(team=mem.team)
        if mem.role != "LEAD":  # members see their own and invited meetings; the lead sees all
            qs = qs.filter(Q(manager=u) | Q(participants=u))
        q, st = self.request.query_params.get("q"), self.request.query_params.get("status")
        if q:
            qs = qs.filter(title__icontains=q)
        if st:
            qs = qs.filter(status=st)
        return qs.distinct()

    def perform_create(self, s):
        m = s.save(team=get_team_membership(self.request).team)
        audit(self.request.user, "MEETING_CREATED", m)

    def create(self, request, *args, **kwargs):
        response = super().create(request, *args, **kwargs)
        if response.data.get("status") == Meeting.Status.SCHEDULED:
            m = self.get_queryset().get(pk=response.data["id"])
            response.data.update(notify_participants(m, f"Meeting invitation: {m.title}", "Meeting scheduled"))
        return response

    def perform_update(self, serializer):
        instance = serializer.save()
        audit(self.request.user, "MEETING_UPDATED", instance)

    def update(self, request, *args, **kwargs):
        obj = self.get_object()
        self._require_organizer(obj)
        # Serialize concurrent editing/starting/cancellation of the same meeting.
        with transaction.atomic():
            meeting = Meeting.objects.select_for_update().get(pk=obj.pk)
            previous_emails = {u.email for u in meeting.participants.all() if u.email}
            serializer = self.get_serializer(meeting, data=request.data, partial=kwargs.get("partial", False))
            serializer.is_valid(raise_exception=True)
            self.perform_update(serializer)
            data = dict(serializer.data)
        if meeting.status == Meeting.Status.SCHEDULED:
            data.update(notify_participants(meeting, f"Meeting updated: {meeting.title}", "Meeting details updated", previous_emails))
        return Response(data)

    @action(detail=True, methods=["post"])
    def start(self, request, pk=None):
        # A scheduled meeting may start on time or late, never early.
        with transaction.atomic():
            m = Meeting.objects.select_for_update().get(pk=pk, manager=request.user, team=get_team_membership(request).team)
            if m.status != Meeting.Status.SCHEDULED:
                raise ValidationError("Only scheduled meetings can be started.")
            if timezone.now() < m.scheduled_at:
                raise ValidationError("This meeting cannot start before its scheduled time. Reschedule it with one hour notice if needed.")
            m.status = Meeting.Status.IN_PROGRESS
            m.started_at = timezone.now()
            m.save(update_fields=["status", "started_at"])
        audit(request.user, "MEETING_STARTED", m)
        return Response(self.get_serializer(m).data)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        with transaction.atomic():
            m = Meeting.objects.select_for_update().get(pk=pk, manager=request.user, team=get_team_membership(request).team)
            if m.status != Meeting.Status.SCHEDULED:
                raise ValidationError("Only meetings that have not started can be cancelled.")
            m.status = Meeting.Status.CANCELLED
            m.save(update_fields=["status"])
        audit(request.user, "MEETING_CANCELLED", m)
        result = notify_participants(m, f"Meeting cancelled: {m.title}", "Meeting cancelled")
        return Response({**self.get_serializer(m).data, **result})

    @action(detail=True, methods=["post"], url_path="upload-audio")
    def upload_audio(self, request, pk=None):
        m = self.get_object()
        self._require_organizer(m)
        f = request.FILES.get("audio")
        if not f:
            raise ValidationError("No audio file provided (field name: 'audio').")
        ext = os.path.splitext(f.name)[1].lower()
        if ext not in settings.ALLOWED_AUDIO_EXT:
            raise ValidationError(f"Unsupported format. Allowed: {', '.join(sorted(settings.ALLOWED_AUDIO_EXT))}")
        if f.size > settings.MAX_AUDIO_MB * 1024 * 1024:
            raise ValidationError(f"File too large. Max {settings.MAX_AUDIO_MB} MB.")
        if m.status == "SCHEDULED":
            raise ValidationError("Start the scheduled meeting before uploading audio.")
        if m.status == "CANCELLED":
            raise ValidationError("Cancelled meetings cannot accept recordings.")
        if m.processing_cancel_requested:
            raise ValidationError("The previous processing run is being cleaned up. Please retry once cancellation finishes.")
        if m.status == "PROCESSING":
            raise ValidationError("Already processing.")
        if m.status == "APPROVED":
            raise ValidationError("Approved meetings cannot be reprocessed.")
        if not m.links.exists():
            raise ValidationError("Add at least one participant first.")
        if m.audio:  # a new upload replaces the old recording instead of leaving it behind
            m.audio.delete(save=False)
        m.audio.save(f"meeting_{m.id}{ext}", f)
        m.status = "PROCESSING"
        m.processing_cancel_requested = False
        m.processing_error = ""
        m.save(update_fields=["status", "processing_cancel_requested", "processing_error"])
        audit(request.user, "AUDIO_UPLOADED", m, size=f.size)
        pipeline.start(m.id)
        return Response({"status": "PROCESSING"}, status=202)

    @action(detail=True, methods=["get"], url_path="audio")
    def audio(self, request, pk=None):
        """Play or download the saved recording. The audio is kept after transcription.
        The manager and invited participants can listen; a confidential meeting is for the manager only."""
        m = self.get_object()
        u = request.user
        if not _can_manage(request, m) and m.is_confidential:
            raise PermissionDenied("The recording of a confidential meeting is restricted to the organizer and Team Lead.")
        if not m.audio or not os.path.exists(m.audio.path):
            raise ValidationError("No recording is stored for this meeting.")
        path = m.audio.path
        size = os.path.getsize(path)
        ctype = mimetypes.guess_type(path)[0] or "application/octet-stream"
        name = f"{re.sub(r'[^A-Za-z0-9._-]+', '_', m.title)[:60] or 'meeting'}{os.path.splitext(path)[1]}"
        rng = re.match(r"bytes=(\d*)-(\d*)$", request.headers.get("Range", ""))
        if rng and (rng.group(1) or rng.group(2)):  # lets the player seek
            start = int(rng.group(1)) if rng.group(1) else max(0, size - int(rng.group(2)))
            end = int(rng.group(2)) if rng.group(1) and rng.group(2) else size - 1
            end = min(end, size - 1)
            if start > end:
                return HttpResponse(status=416, headers={"Content-Range": f"bytes */{size}"})
            with open(path, "rb") as fh:
                fh.seek(start)
                data = fh.read(end - start + 1)
            resp = HttpResponse(data, status=206, content_type=ctype)
            resp["Content-Range"] = f"bytes {start}-{end}/{size}"
        else:
            resp = FileResponse(open(path, "rb"), content_type=ctype)
        resp["Accept-Ranges"] = "bytes"
        resp["Content-Length"] = str(len(resp.content) if resp.status_code == 206 else size)
        disp = "attachment" if request.query_params.get("download") else "inline"
        resp["Content-Disposition"] = f'{disp}; filename="{name}"'
        if request.query_params.get("download"):
            audit(u, "AUDIO_DOWNLOADED", m)
        return resp

    @action(detail=True, methods=["post"], url_path="cancel-processing")
    def cancel_processing(self, request, pk=None):
        # Cooperative cancel. Existing blocking Whisper calls cannot be force-killed.
        # The worker checks this flag after every stage and before publishing results.
        with transaction.atomic():
            m = Meeting.objects.select_for_update().get(pk=pk, manager=request.user, team=get_team_membership(request).team)
            if m.status != Meeting.Status.PROCESSING:
                raise ValidationError("This meeting is not currently processing.")
            # The meeting stops showing PROCESSING immediately. Keep the cancellation
            # flag set until the background worker has safely released its old audio.
            # Uploading again is blocked while that cleanup remains outstanding.
            m.processing_cancel_requested = True
            m.status = Meeting.Status.DRAFT
            m.processing_error = ""
            m.save(update_fields=["processing_cancel_requested", "status", "processing_error"])
        audit(request.user, "PROCESSING_CANCEL_REQUESTED", m)
        return Response({"status": "DRAFT", "processing_cancel_requested": True,
                         "message": "Processing cancelled for this meeting. Background cleanup may still be pending."})

    @action(detail=True, methods=["get"])
    def transcript(self, request, pk=None):
        m = self.get_object()
        u = request.user
        # Never return unmasked content before checking confidentiality.
        if not _can_manage(request, m) and m.is_confidential:
            raise PermissionDenied("Transcript of a confidential meeting is restricted to the organizer and Team Lead.")
        # Hide earlier transcripts during replacement, failure or cancellation.
        if m.status in (Meeting.Status.PROCESSING, Meeting.Status.FAILED, Meeting.Status.DRAFT) or m.processing_cancel_requested:
            return Response({"available": False})
        t = getattr(m, "transcript", None)
        if not t:
            return Response({"available": False})
        data = {"available": True, "source": t.source,
                "normalized": t.normalized_text, "sentences": t.sentences}
        if _can_manage(request, m):
            audit(u, "TRANSCRIPT_VIEWED", m)
            data["original"] = t.original_text
        return Response(data)

    @action(detail=True, methods=["get"])
    def output(self, request, pk=None):
        m = self.get_object()
        if m.status in (Meeting.Status.NORMALIZED, Meeting.Status.PROCESSING, Meeting.Status.FAILED, Meeting.Status.DRAFT):
            return Response(None)
        qs = m.outputs.all()
        if not _can_manage(request, m):
            qs = qs.filter(status="APPROVED")
        o = qs.first()
        return Response(OutputSerializer(o).data if o else None)

    def get_permissions(self):
        return [IsTeamMember()]

    def _require_organizer(self, m):
        if m.manager_id != self.request.user.id:
            raise PermissionDenied("Only the person who created this meeting can do this.")

    def get_queryset(self):
        u, mem = self.request.user, get_team_membership(self.request)
        qs = Meeting.objects.filter(team=mem.team)
        if mem.role != "LEAD":
            qs = qs.filter(Q(manager=u) | Q(participants=u))
        q, st = self.request.query_params.get("q"), self.request.query_params.get("status")
        if q:
            qs = qs.filter(title__icontains=q)
        if st:
            qs = qs.filter(status=st)
        return qs.distinct()

    def perform_create(self, s):
        m = s.save(team=get_team_membership(self.request).team)
        audit(self.request.user, "MEETING_CREATED", m)


class OutputViewSet(viewsets.GenericViewSet):
    serializer_class = OutputSerializer
    permission_classes = [IsTeamLead]

    def get_queryset(self):
        return AIOutput.objects.filter(meeting__team=get_team_membership(self.request).team)

    def partial_update(self, request, pk=None):
        o = self.get_object()
        if o.status != "PENDING_REVIEW":
            raise ValidationError("Only outputs pending review can be edited.")
        s = self.get_serializer(o, data=request.data, partial=True)
        s.is_valid(raise_exception=True)
        s.save()
        audit(request.user, "OUTPUT_EDITED", o, fields=list(s.validated_data.keys()))
        return Response(s.data)

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        o = self.get_object()
        out, created = approval.approve(o.pk, request.user)
        return Response({"status": out.status, "tasks_created": created})

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        o = self.get_object()
        approval.reject(o.pk, request.user, request.data.get("reason", ""))
        return Response({"status": "REJECTED"})

    @action(detail=True, methods=["post"])
    def resubmit(self, request, pk=None):
        o = self.get_object()
        approval.resubmit(o.pk, request.user)
        return Response({"status": "PENDING_REVIEW"})