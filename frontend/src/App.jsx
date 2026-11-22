
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  Outlet,
} from "react-router-dom";
import Home from "./pages/Home";
import { AuthProvider, useAuth } from "./auth";
import { can } from "./access";
import InviteAccept from "./pages/InviteAccept";
import Layout from "./components/Layout";
import { Loading } from "./components/ui";

import Analytics from "./pages/Analytics";
import Audit from "./pages/Audit";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Signup from "./pages/signup";
import TeamsHome from "./pages/TeamsHome";
import MyTeams from "./pages/MyTeams";
import PersonalPlanner from "./pages/PersonalPlanner";
import TeamMembers from "./pages/TeamMembers";
import MeetingDetail from "./pages/MeetingDetail";
import MeetingNew from "./pages/MeetingNew";
import Meetings from "./pages/Meetings";
import Notifications from "./pages/Notifications";
import Planner from "./pages/Planner";
import Profile from "./pages/profile";
import ProjectDetail from "./pages/ProjectDetail";
import Projects from "./pages/Projects";
import Review from "./pages/Review";
import TaskDetail from "./pages/TaskDetail";
import Tasks from "./pages/Tasks";
import Users from "./pages/Users";
import UserForm from "./pages/Userform";
import Roles from "./pages/Roles";
import RoleForm from "./pages/RoleForm";
import ChangePassword from "./pages/Changepassword";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

// Authentication guard
function Guard({ children }) {
  const { user, loading } = useAuth();
  const loc = useLocation();

  if (loading) return <Loading />;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (
    user.must_change_password &&
    loc.pathname !== "/change-password"
  ) {
    return <Navigate to="/change-password" replace />;
  }

  return children;
}

// Team workspace guard
function RequireTeam({ children }) {
  const { user, team } = useAuth();

  if (user.role === "ADMIN") return children;

  return team ? children : <Navigate to="/teams" replace />;
}

// Existing role and permission checks
function Role({ allow, perm, children }) {
  const { user } = useAuth();

  const ok = perm
    ? user.role !== "ADMIN" && can(user, perm)
    : allow.includes(user.role);

  return ok ? children : <Navigate to="/" replace />;
}

const WORK = ["MANAGER", "EMPLOYEE"];

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          <Route
            path="/invite/:token"
            element={<InviteAccept />}
          />

          <Route
            path="/forgot-password"
            element={<ForgotPassword />}
          />

          <Route
            path="/reset-password/:uid/:token"
            element={<ResetPassword />}
          />

          <Route
            path="/change-password"
            element={
              <Guard>
                <ChangePassword />
              </Guard>
            }
          />

          {/* Main authenticated layout */}
          <Route
            element={
              <Guard>
                <Layout />
              </Guard>
            }
          >
            {/* PERSONAL WORKSPACE */}

            {/* Home */}
            <Route path="home" element={<TeamsHome />} />

            {/* My Teams - dedicated team listing */}
            <Route
              path="teams"
              element={<MyTeams />}
            />

            {/* Personal Planner */}
            <Route
              path="personal-planner"
              element={<PersonalPlanner />}
            />

            {/* Profile and notifications */}
            <Route
              path="profile"
              element={<Profile />}
            />

            <Route
              path="notifications"
              element={<Notifications />}
            />

            {/* TEAM WORKSPACE */}
            <Route
              element={
                <RequireTeam>
                  <Outlet />
                </RequireTeam>
              }
            >
              <Route
                path="dashboard"
                element={<Dashboard />}
              />

              <Route
                path="team-members"
                element={<TeamMembers />}
              />

              <Route
                path="meetings"
                element={
                  <Role allow={WORK}>
                    <Meetings />
                  </Role>
                }
              />

              <Route
                path="meetings/new"
                element={
                  <Role
                    allow={["MANAGER"]}
                    perm="meetings.create"
                  >
                    <MeetingNew />
                  </Role>
                }
              />

              <Route
                path="meetings/:id"
                element={
                  <Role allow={WORK}>
                    <MeetingDetail />
                  </Role>
                }
              />

              <Route
                path="meetings/:id/review"
                element={
                  <Role
                    allow={["MANAGER"]}
                    perm="meetings.review"
                  >
                    <Review />
                  </Role>
                }
              />

              <Route
                path="tasks"
                element={
                  <Role allow={WORK}>
                    <Tasks />
                  </Role>
                }
              />

              <Route
                path="tasks/:id"
                element={
                  <Role allow={WORK}>
                    <TaskDetail />
                  </Role>
                }
              />

              <Route
                path="projects"
                element={
                  <Role
                    allow={["MANAGER"]}
                    perm="projects.manage"
                  >
                    <Projects />
                  </Role>
                }
              />

              <Route
                path="projects/:id"
                element={
                  <Role
                    allow={["MANAGER"]}
                    perm="projects.manage"
                  >
                    <ProjectDetail />
                  </Role>
                }
              />

              <Route
                path="planner"
                element={
                  <Role allow={WORK}>
                    <Planner />
                  </Role>
                }
              />

              <Route
                path="analytics"
                element={
                  <Role
                    allow={["MANAGER"]}
                    perm="analytics.view"
                  >
                    <Analytics />
                  </Role>
                }
              />
            </Route>

            {/* EXISTING ADMIN ROUTES */}
            <Route
              path="users"
              element={
                <Role allow={["ADMIN"]}>
                  <Users />
                </Role>
              }
            />

            <Route
              path="users/new"
              element={
                <Role allow={["ADMIN"]}>
                  <UserForm />
                </Role>
              }
            />

            <Route
              path="users/:id/edit"
              element={
                <Role allow={["ADMIN"]}>
                  <UserForm />
                </Role>
              }
            />

            <Route
              path="roles"
              element={
                <Role allow={["ADMIN"]}>
                  <Roles />
                </Role>
              }
            />

            <Route
              path="roles/new"
              element={
                <Role allow={["ADMIN"]}>
                  <RoleForm />
                </Role>
              }
            />

            <Route
              path="roles/:id/edit"
              element={
                <Role allow={["ADMIN"]}>
                  <RoleForm />
                </Role>
              }
            />

            <Route
              path="audit"
              element={
                <Role allow={["ADMIN"]}>
                  <Audit />
                </Role>
              }
            />

            {/* Fallback */}
            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
