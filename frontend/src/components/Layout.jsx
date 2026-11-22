// import { NotificationBell } from "../pages/Notifications";
// import { useEffect, useState } from "react";
// import { NavLink, Outlet, useLocation } from "react-router-dom";
// import {
//   BarChart3,
//   CalendarDays,
//   CalendarRange,
//   FolderKanban,
//   LayoutDashboard,
//   ListChecks,
//   LogOut,
//   Menu,
//   PanelLeftClose,
//   PanelLeftOpen,
//   ScrollText,
//   Users,
//   X,
//   KeyRound,
// } from "lucide-react";
// import { api } from "../api";
// import { useAuth } from "../auth";
// import { Avatar } from "./ui";
// import { Logo } from "./Logo";

// const ACCOUNT_NAV = [
//   ["/", "Home", LayoutDashboard],
//   ["/teams", "My teams", Users],
//   ["/personal-planner", "Personal planner", CalendarRange],
// ];
// const TEAM_LEAD_NAV = [
//   ["/dashboard", "Dashboard", LayoutDashboard],
//   ["/team-members", "Team members", Users],
//   ["/meetings", "Meetings", CalendarDays],
//   ["/projects", "Projects", FolderKanban],
//   ["/tasks", "Tasks", ListChecks],
//   ["/planner", "Planner", CalendarRange],
//   ["/analytics", "Analytics", BarChart3],
// ];
// const TEAM_MEMBER_NAV = [
//   ["/dashboard", "Dashboard", LayoutDashboard],
//   ["/team-members", "Team members", Users],
//   ["/meetings", "Meetings", CalendarDays],
//   ["/tasks", "Tasks", ListChecks],
//   ["/planner", "Planner", CalendarRange],
// ];
// const ACCOUNT_ROUTES = new Set(["/", "/teams", "/personal-planner"]);

// export default function Layout() {
//   const { user, logout, team, leaveTeam } = useAuth();
//   const [open, setOpen] = useState(false);
//   const [collapsed, setCollapsed] = useState(false);
//   const [unread, setUnread] = useState(0);
//   const loc = useLocation();
//   // Account workspace is based on active membership, not the global EMPLOYEE role.
//   // Profile and Notifications preserve the currently selected workspace.
//   const inTeam = Boolean(team) && !ACCOUNT_ROUTES.has(loc.pathname);
//   const isLead = team?.my_role === "LEAD";
//   const navItems = inTeam ? (isLead ? TEAM_LEAD_NAV : TEAM_MEMBER_NAV) : ACCOUNT_NAV;

//   useEffect(() => {
//     const load = () =>
//       api
//         .get("/notifications/")
//         .then((r) => setUnread(r.data.results.filter((n) => !n.is_read).length))
//         .catch(() => {});
//     load();
//     window.addEventListener("mt:notifications", load);
//     return () => window.removeEventListener("mt:notifications", load);
//   }, [loc.pathname]);

//   return (
//     <div className="min-h-screen bg-[#f8f9fb] flex flex-col justify-between">
//       {/* Desktop & Mobile Interactive Sidebar */}
//       <aside
//         className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-navy-900 text-white transition-all duration-300 ${
//           collapsed ? "w-20" : "w-64"
//         } ${open ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0 shadow-2xl`}
//       >
//         <div
//           className={`flex items-center ${collapsed ? "justify-center px-2" : "justify-between px-5"} py-6 border-b border-white/10`}
//         >
//           {!collapsed && <Logo dark size={34} tagline={false} />}
//           {collapsed && (
//             <span className="font-bold text-lg text-white tracking-wider">
//               MT
//             </span>
//           )}
//           <button
//             className="text-slate-400 lg:hidden"
//             onClick={() => setOpen(false)}
//           >
//             <X size={20} />
//           </button>
//         </div>

//         {!collapsed && (
//           <div className="flex items-center justify-between px-6 pt-4 pb-1">
//             <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400 font-semibold">
//               Workspace
//             </span>
//             <button
//               onClick={() => setCollapsed(!collapsed)}
//               className="hidden lg:flex text-slate-400 hover:text-white transition p-1.5 rounded-lg hover:bg-white/5"
//               title="Collapse sidebar"
//             >
//               <PanelLeftClose size={16} />
//             </button>
//           </div>
//         )}

//         {collapsed && (
//           <div className="flex justify-center pt-3 pb-1">
//             <button
//               onClick={() => setCollapsed(!collapsed)}
//               className="text-slate-400 hover:text-white transition p-2 rounded-lg hover:bg-white/5"
//               title="Expand sidebar"
//             >
//               <PanelLeftOpen size={18} />
//             </button>
//           </div>
//         )}

//         <nav className="flex-1 space-y-1.5 px-3 py-4 overflow-y-auto">
//           {navItems.map(([to, label, Icon]) => (
//             <NavLink
//               key={to}
//               to={to}
//               end={to === "/"}
//               onClick={() => setOpen(false)}
//               className={({ isActive }) =>
//                 `group relative flex items-center gap-3.5 rounded-xl px-3.5 py-3.5 text-[15px] font-medium transition-all ${
//                   isActive
//                     ? "bg-white/10 text-white shadow-sm font-semibold"
//                     : "text-slate-300 hover:bg-white/5 hover:text-white"
//                 } ${collapsed ? "justify-center px-0" : ""}`
//               }
//             >
//               {({ isActive }) => (
//                 <>
//                   {/* Left Active Accent Indicator Pill */}
//                   {isActive && (
//                     <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-sky-400 shadow-sm shadow-sky-400/50" />
//                   )}
//                   <Icon
//                     size={22}
//                     className={`shrink-0 transition-transform duration-200 group-hover:scale-110 ${isActive ? "text-sky-400" : "text-slate-400"}`}
//                   />

//                   {!collapsed && (
//                     <span className="flex-1 truncate">{label}</span>
//                   )}

//                   {/* Collapsed Hover Tooltip */}
//                   {collapsed && (
//                     <div className="absolute left-full ml-3 px-3 py-1.5 bg-slate-900 text-white text-xs font-medium rounded-lg shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-all duration-200 whitespace-nowrap z-50 border border-white/10">
//                       {label}
//                     </div>
//                   )}
//                 </>
//               )}
//             </NavLink>
//           ))}
//         </nav>

//         {/* User Capsule Footer in Sidebar */}
//         <div
//           className={`m-3 flex items-center gap-3 rounded-xl bg-white/5 p-3 border border-white/5 transition-all ${collapsed ? "justify-center px-2" : ""}`}
//         >
//           <Avatar name={user.name} size={36} />
//           {!collapsed && (
//             <div className="min-w-0 flex-1">
//               <div className="truncate text-sm font-semibold">{user.name}</div>
//               <div className="truncate text-xs capitalize text-slate-400">
//                 {inTeam ? (isLead ? "Team Lead" : "Team Member") : "MeetTask Account"}
//               </div>
//             </div>
//           )}
//           {!collapsed && (
//             <button
//               onClick={logout}
//               title="Log out"
//               className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white transition"
//             >
//               <LogOut size={16} />
//             </button>
//           )}
//         </div>
//       </aside>

//       {open && (
//         <div
//           className="fixed inset-0 z-30 bg-navy-950/60 backdrop-blur-sm lg:hidden"
//           onClick={() => setOpen(false)}
//         />
//       )}

//       {/* Main content wrapper */}
//       <div
//         className={`flex-1 transition-all duration-300 ${collapsed ? "lg:pl-20" : "lg:pl-64"}`}
//       >
//         {/* Elite Frosted Header */}
//         <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-slate-200/80 bg-white/80 px-6 sm:px-10 backdrop-blur-md shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
//           <div className="flex items-center gap-4">
//             <button
//               className="rounded-xl p-2 text-slate-600 hover:bg-slate-100/80 lg:hidden transition"
//               onClick={() => setOpen(true)}
//             >
//               <Menu size={20} />
//             </button>
//             <div className="flex items-center gap-2.5">
//               <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
//               <span className="font-mono text-xs uppercase tracking-[0.2em] text-slate-400 font-semibold">
//                {inTeam ? `${team?.name || "Team"} · ${isLead ? "Team Lead" : "Team Member"}` : "Personal workspace"}
//               </span>
//             </div>
//           </div>

//          <div className="flex items-center gap-4">
//   {user.role !== "ADMIN" && (
//   <>
//     <NotificationBell />
//     <div className="h-5 w-px bg-slate-200" />
//   </>
// )}
//   {inTeam && (
//     <NavLink
//       to="/"
//       onClick={leaveTeam}
//       className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
//     >
//       ← All teams
//     </NavLink>
//   )}
//   <NavLink
//     to="/profile"
//     title="Profile view"
//     className="ring-2 ring-slate-200/80 rounded-full hover:ring-brand transition shadow-sm"
//   >
//     <Avatar name={user.name} size={36} />
//   </NavLink>
// </div>


//         </header>

//         <main className="mx-auto w-full max-w-[1400px] space-y-6 p-6 sm:p-10 min-h-[calc(100vh-140px)]">
//           <Outlet />
//         </main>
//         <footer className="border-t border-slate-200 bg-white px-6 py-4 text-xs text-slate-600 sm:px-10">
//           <div className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-2">
//             <span className="font-semibold text-slate-700">MeetTask</span>
//             <span>© {new Date().getFullYear()}</span>
//           </div>
//         </footer>
//       </div>
//     </div>
//   );
// }

import { NotificationBell } from "../pages/Notifications";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  BarChart3,
  CalendarDays,
  CalendarRange,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  Users,
  X,
  KeyRound,
} from "lucide-react";
import { api } from "../api";
import { useAuth } from "../auth";
import { Avatar } from "./ui";
import { Logo, LogoMark } from "./Logo";
import "../styles/meettask-theme.css";

const ACCOUNT_NAV = [
  ["/home", "Home", LayoutDashboard],
  ["/teams", "My teams", Users],
  ["/personal-planner", "Personal planner", CalendarRange],
];
const TEAM_LEAD_NAV = [
  ["/dashboard", "Dashboard", LayoutDashboard],
  ["/team-members", "Team members", Users],
  ["/meetings", "Meetings", CalendarDays],
  ["/projects", "Projects", FolderKanban],
  ["/tasks", "Tasks", ListChecks],
  ["/planner", "Planner", CalendarRange],
  ["/analytics", "Analytics", BarChart3],
];
const TEAM_MEMBER_NAV = [
  ["/dashboard", "Dashboard", LayoutDashboard],
  ["/team-members", "Team members", Users],
  ["/meetings", "Meetings", CalendarDays],
  ["/tasks", "Tasks", ListChecks],
  ["/planner", "Planner", CalendarRange],
];
const ACCOUNT_ROUTES = new Set(["/home", "/teams", "/personal-planner"]);

export default function Layout() {
  const { user, logout, team, leaveTeam } = useAuth();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [unread, setUnread] = useState(0);
  const loc = useLocation();
  // Account workspace is based on active membership, not the global EMPLOYEE role.
  // Profile and Notifications preserve the currently selected workspace.
  const inTeam = Boolean(team) && !ACCOUNT_ROUTES.has(loc.pathname);
  const isLead = team?.my_role === "LEAD";
  const navItems = inTeam ? (isLead ? TEAM_LEAD_NAV : TEAM_MEMBER_NAV) : ACCOUNT_NAV;

  useEffect(() => {
    const load = () =>
      api
        .get("/notifications/")
        .then((r) => setUnread(r.data.results.filter((n) => !n.is_read).length))
        .catch(() => {});
    load();
    window.addEventListener("mt:notifications", load);
    return () => window.removeEventListener("mt:notifications", load);
  }, [loc.pathname]);

  return (
    <div className="mt-shell min-h-screen flex flex-col justify-between">
      {/* Desktop & Mobile Interactive Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 mt-shell-sidebar flex flex-col text-white transition-all duration-300 ${
          collapsed ? "w-20" : "w-64"
        } ${open ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0 shadow-2xl`}
      >
        <div
          className={`flex items-center ${collapsed ? "justify-center px-2" : "justify-between px-5"} py-6 border-b border-white/10`}
        >
          {!collapsed && <Logo dark size={34} tagline={false} />}
          {collapsed && (
            <LogoMark size={39} />
          )}
          <button
            className="text-slate-400 lg:hidden"
            onClick={() => setOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        {!collapsed && (
          <div className="flex items-center justify-between px-6 pt-4 pb-1">
            <span className="max-w-[150px] truncate text-[11px] font-bold uppercase tracking-[0.16em] text-white">
              {inTeam ? team?.name || "Team" : "Your account"}
            </span>
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="hidden lg:flex text-slate-400 hover:text-white transition p-1.5 rounded-lg hover:bg-white/5"
              title="Collapse sidebar"
            >
              <PanelLeftClose size={16} />
            </button>
          </div>
        )}

        {collapsed && (
          <div className="flex justify-center pt-3 pb-1">
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="text-slate-400 hover:text-white transition p-2 rounded-lg hover:bg-white/5"
              title="Expand sidebar"
            >
              <PanelLeftOpen size={18} />
            </button>
          </div>
        )}

        <nav className="flex-1 space-y-1.5 px-3 py-4 overflow-y-auto">
          {navItems.map(([to, label, Icon]) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `group relative flex items-center gap-3.5 rounded-xl px-3.5 py-3 text-[14.5px] font-medium transition-all ${
                  isActive
                    ? "mt-shell-active text-white shadow-sm font-semibold"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                } ${collapsed ? "justify-center px-0" : ""}`
              }
            >
              {({ isActive }) => (
                <>
                  {/* Left Active Accent Indicator Pill */}
                  {isActive && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-sky-400 shadow-sm shadow-sky-400/50" />
                  )}
                  <Icon
                    size={22}
                    className={`shrink-0 transition-transform duration-200 group-hover:scale-110 ${isActive ? "text-sky-300" : "text-slate-400"}`}
                  />

                  {!collapsed && (
                    <span className="flex-1 truncate">{label}</span>
                  )}

                  {/* Collapsed Hover Tooltip */}
                  {collapsed && (
                    <div className="absolute left-full ml-3 px-3 py-1.5 bg-slate-900 text-white text-xs font-medium rounded-lg shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-all duration-200 whitespace-nowrap z-50 border border-white/10">
                      {label}
                    </div>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User Capsule Footer in Sidebar */}
        <div
          className={`m-3 flex items-center gap-3 rounded-xl bg-white/5 p-3 border border-white/5 transition-all ${collapsed ? "justify-center px-2" : ""}`}
        >
          <Avatar name={user.name} size={36} />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{user.name}</div>
              <div className="truncate text-xs capitalize text-slate-400">
                {inTeam ? (isLead ? "Team Lead" : "Team Member") : "MeetTask Account"}
              </div>
            </div>
          )}
          {!collapsed && (
            <button
              onClick={logout}
              title="Log out"
              className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white transition"
            >
              <LogOut size={16} />
            </button>
          )}
        </div>
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-30 bg-navy-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Main content wrapper */}
      <div
        className={`flex-1 transition-all duration-300 ${collapsed ? "lg:pl-20" : "lg:pl-64"}`}
      >
        {/* Elite Frosted Header */}
        <header className="mt-shell-header sticky top-0 z-20 flex h-[72px] items-center justify-between border-b px-6 sm:px-10">
          <div className="flex items-center gap-4">
            <button
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100/80 lg:hidden transition"
              onClick={() => setOpen(true)}
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-[#1F5C99] animate-pulse" />
              <span className="text-sm font-bold text-[#3A3555]">
               {inTeam ? `${team?.name || "Team"} · ${isLead ? "Team Lead" : "Team Member"}` : "Personal workspace"}
              </span>
            </div>
          </div>

         <div className="flex items-center gap-4">
  {user.role !== "ADMIN" && (
  <>
    <NotificationBell />
    <div className="h-5 w-px bg-slate-200" />
  </>
)}
  {inTeam && (
  <NavLink
    to="/teams"
    className="rounded-lg border border-[#1F5C99] px-3 py-1.5 text-xs font-semibold text-[#1F5C99] transition hover:bg-[#1F5C99]/10"
  >
    ← All teams
  </NavLink>
)}
  <NavLink
    to="/profile"
    title="Profile view"
    className="ring-2 ring-[#D6E4F3] rounded-full hover:ring-[#9FC0E3] transition shadow-sm"
  >
    <Avatar name={user.name} size={36} />
  </NavLink>
</div>


        </header>

        <main className="mx-auto w-full max-w-[1400px] space-y-6 p-6 sm:p-10 min-h-[calc(100vh-140px)]">
          <Outlet />
        </main>
      <footer className="mt-site-footer">
        <div className="mt-site-footer-inner mt-app-footer">
        <span>© {new Date().getFullYear()} MeetTask. All rights reserved.</span>
      <span className="hidden sm:block">From conversations to action.</span>
      </div></footer>
      </div>
    </div>
  );
}