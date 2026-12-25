from django.conf import settings
from django.db import transaction
from django.utils import timezone
from .team_context import get_team_membership
from rest_framework import serializers, status
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.services import notify
from .models import Invitation, Team, TeamMembership, User
from .views import _send

LEAD = TeamMembership.TeamRole.LEAD
MEMBER = TeamMembership.TeamRole.MEMBER
PENDING = Invitation.Status.PENDING


class CreateTeamSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=100, trim_whitespace=True)

    def validate_name(self, value):
        value = " ".join(value.split())
        if not value:
            raise serializers.ValidationError("Enter a team name.")
        return value


class InviteSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        return value.strip().lower()


def frontend_url(path):
    return getattr(settings, "FRONTEND_URL", "http://localhost:5173").rstrip("/") + path


def serialize_team(team, role):
    return {"id": team.pk, "name": team.name, "my_role": role, "created_at": team.created_at.isoformat()}


def serialize_invitation(inv, with_link=False):
    data = {
        "id": inv.pk, "team_id": inv.team_id, "team_name": inv.team.name, "email": inv.email,
        "invited_by": inv.invited_by.display_name, "status": inv.status,
        "created_at": inv.created_at.isoformat(), "expires_at": inv.expires_at.isoformat(),
        "token": inv.token,
    }
    if with_link:
        data["invite_link"] = frontend_url(f"/invite/{inv.token}")
    return data


def membership_or_404(user, team_id):
    m = TeamMembership.objects.select_related("team").filter(user=user, team_id=team_id).first()
    if m is None:
        raise NotFound("Team not found.")
    return m


def lead_or_403(user, team_id):
    m = membership_or_404(user, team_id)
    if m.role != LEAD:
        raise PermissionDenied("Only the Team Lead can do this.")
    return m


class TeamsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        memberships = TeamMembership.objects.filter(user=request.user).select_related("team").order_by("-joined_at")
        return Response([serialize_team(m.team, m.role) for m in memberships])

    @transaction.atomic
    def post(self, request):
        serializer = CreateTeamSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        team = Team.objects.create(name=serializer.validated_data["name"], created_by=request.user)
        TeamMembership.objects.create(team=team, user=request.user, role=LEAD)
        return Response(serialize_team(team, LEAD), status=status.HTTP_201_CREATED)


class TeamDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, team_id):
        m = membership_or_404(request.user, team_id)
        return Response(serialize_team(m.team, m.role))


class TeamMembersView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, team_id):
        membership_or_404(request.user, team_id)
        rows = TeamMembership.objects.filter(team_id=team_id).select_related("user").order_by("role", "user__first_name")
        return Response([
            {"id": r.user_id, "name": r.user.display_name, "email": r.user.email, "role": r.role}
            for r in rows
        ])


class TeamInvitationsView(APIView):
    """Team Lead only: list pending invitations and invite someone by email."""
    permission_classes = [IsAuthenticated]

    def get(self, request, team_id):
        lead_or_403(request.user, team_id)
        qs = Invitation.objects.filter(team_id=team_id, status=PENDING).select_related("team", "invited_by")
        return Response([serialize_invitation(i, with_link=True) for i in qs])

    @transaction.atomic
    def post(self, request, team_id):
        m = lead_or_403(request.user, team_id)
        s = InviteSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        email = s.validated_data["email"]
        if TeamMembership.objects.filter(team_id=team_id, user__email__iexact=email).exists():
            raise ValidationError({"email": "This person is already in the team."})
        # a fresh invite replaces any older pending one for the same email
        Invitation.objects.filter(team_id=team_id, email__iexact=email, status=PENDING).update(
            status=Invitation.Status.REVOKED)
        inv = Invitation.objects.create(team=m.team, email=email, invited_by=request.user)
        link = frontend_url(f"/invite/{inv.token}")
        body = (
            f"Hello,\n\n{request.user.display_name} has invited you to join the team "
            f"\"{m.team.name}\" on MeetTask AI.\n\nOpen this link to accept the invitation:\n{link}\n\n"
            "If you don't have an account yet, sign up with this same email address first.\n"
            "The link expires in 7 days.\n"
        )
        sent = _send(f"You're invited to join {m.team.name} on MeetTask AI", body, email)
        data = serialize_invitation(inv, with_link=True)
        data["email_sent"] = sent

        # in-app notification if this person already has an account
        target = User.objects.filter(email__iexact=email).first()
        if target:
            notify(target, "TEAM_INVITE", f"Invitation to join {m.team.name}",
                   f"{request.user.display_name} invited you to join this team.", f"/invite/{inv.token}")

        return Response(data, status=status.HTTP_201_CREATED)


class TeamInvitationDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, team_id, invitation_id):
        lead_or_403(request.user, team_id)
        n = Invitation.objects.filter(pk=invitation_id, team_id=team_id, status=PENDING).update(
            status=Invitation.Status.REVOKED)
        if not n:
            raise NotFound("Invitation not found.")
        return Response(status=status.HTTP_204_NO_CONTENT)


class MyInvitationsView(APIView):
    """Pending invitations sent to the signed-in user's email (shown on TeamsHome)."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        email = (request.user.email or "").strip()
        if not email:
            return Response([])
        qs = Invitation.objects.filter(
            email__iexact=email, status=PENDING, expires_at__gt=timezone.now()
        ).select_related("team", "invited_by")
        return Response([serialize_invitation(i) for i in qs])


class InvitationTokenView(APIView):
    """Public: lets the /invite/:token page show who invited you before you log in."""
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request, token):
        inv = Invitation.objects.select_related("team", "invited_by").filter(token=token).first()
        if inv is None:
            raise NotFound("Invitation not found.")
        return Response({
            "team_name": inv.team.name, "invited_by": inv.invited_by.display_name,
            "email": inv.email, "status": inv.status, "expired": inv.expires_at <= timezone.now(),
        })


class InvitationRespondView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request, token, decision):
        inv = (Invitation.objects.select_for_update(of=("self",))
               .select_related("team").filter(token=token).first())
        if inv is None:
            raise NotFound("Invitation not found.")
        if inv.status != PENDING:
            raise ValidationError("This invitation has already been used or cancelled.")
        if inv.expires_at <= timezone.now():
            raise ValidationError("This invitation has expired. Ask the Team Lead for a new one.")
        if (request.user.email or "").strip().lower() != inv.email.lower():
            raise PermissionDenied("This invitation was sent to a different email address.")

        inv.responded_at = timezone.now()
        if decision == "accept":
            m, _ = TeamMembership.objects.get_or_create(team=inv.team, user=request.user, defaults={"role": MEMBER})
            inv.status = Invitation.Status.ACCEPTED
            inv.save(update_fields=["status", "responded_at"])
            return Response(serialize_team(inv.team, m.role))
        inv.status = Invitation.Status.DECLINED
        inv.save(update_fields=["status", "responded_at"])
        return Response({"detail": "Invitation declined."})

class CurrentTeamMembersView(APIView):
    """Members of the active team (X-Team-Id), for the meeting forms. No emails."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        mem = get_team_membership(request)
        rows = (TeamMembership.objects.filter(team=mem.team, user__is_active=True)
                .exclude(user=request.user).select_related("user").order_by("user__first_name"))
        return Response([{"id": r.user_id, "name": r.user.display_name, "role": r.role} for r in rows])