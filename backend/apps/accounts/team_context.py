from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import BasePermission

from .models import TeamMembership


def get_team_membership(request):
    cached = getattr(request, "_team_membership", None)
    if cached is not None:
        return cached
    raw = request.META.get("HTTP_X_TEAM_ID")
    if not raw:
        raise ValidationError("X-Team-Id header is required.")
    try:
        team_id = int(raw)
    except ValueError:
        raise ValidationError("Invalid team id.")
    m = TeamMembership.objects.select_related("team").filter(user=request.user, team_id=team_id).first()
    if m is None:
        raise PermissionDenied("You are not a member of this team.")
    request._team_membership = m
    return m


class IsTeamMember(BasePermission):
    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.is_active and get_team_membership(request))


class IsTeamLead(IsTeamMember):
    def has_permission(self, request, view):
        return super().has_permission(request, view) and get_team_membership(request).role == "LEAD"


def is_team_lead(user, team_id):
    return TeamMembership.objects.filter(
        user=user, team_id=team_id, role=TeamMembership.TeamRole.LEAD
    ).exists()