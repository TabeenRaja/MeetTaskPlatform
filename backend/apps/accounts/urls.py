from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .registration import RegisterView
from .teams import (
    CurrentTeamMembersView, InvitationRespondView, InvitationTokenView, MyInvitationsView,
    TeamDetailView, TeamInvitationDetailView, TeamInvitationsView, TeamMembersView, TeamsView,
)
from .views import (
    ChangePasswordView, EmployeeListView, ForgotPasswordView, LoginView,
    MeView, PermissionCatalogView, ResetPasswordView, RoleViewSet, UserViewSet,
)

router = DefaultRouter()
router.register("users", UserViewSet, basename="users")
router.register("roles", RoleViewSet, basename="roles")

urlpatterns = [
    path("teams/", TeamsView.as_view(), name="teams"),
    path("teams/current/members/", CurrentTeamMembersView.as_view()),
    path("teams/<int:team_id>/", TeamDetailView.as_view()),
    path("teams/<int:team_id>/members/", TeamMembersView.as_view()),
    path("teams/<int:team_id>/invitations/", TeamInvitationsView.as_view()),
    path("teams/<int:team_id>/invitations/<int:invitation_id>/", TeamInvitationDetailView.as_view()),
    path("invitations/", MyInvitationsView.as_view()),
    path("invitations/token/<str:token>/", InvitationTokenView.as_view()),
    path("invitations/<str:token>/accept/", InvitationRespondView.as_view(), {"decision": "accept"}),
    path("invitations/<str:token>/decline/", InvitationRespondView.as_view(), {"decision": "decline"}),
    path("auth/login/", LoginView.as_view()),
    path("auth/register/", RegisterView.as_view(), name="register"),
    path("auth/refresh/", TokenRefreshView.as_view()),
    path("auth/me/", MeView.as_view()),
    path("auth/change-password/", ChangePasswordView.as_view()),
    path("auth/forgot-password/", ForgotPasswordView.as_view()),
    path("auth/reset-password/", ResetPasswordView.as_view()),
    path("employees/", EmployeeListView.as_view()),
    path("permissions/", PermissionCatalogView.as_view()),
    path("", include(router.urls)),
]