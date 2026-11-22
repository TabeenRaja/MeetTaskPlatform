import { getTeamColor } from "../teamColors";
import "../styles/meettask-workspaces.css";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CalendarDays, CheckCircle2, ClipboardList, FolderKanban, ListChecks, Plus, RefreshCw, ShieldCheck } from "lucide-react";
import { api, errMsg } from "../api";
import { useAuth } from "../auth";
import { can } from "../access";
import { Badge, Card, Empty, ErrorBox } from "../components/ui";
import { fmtDay } from "../utils";

const CSS = `
@keyframes mtRise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.mt-rise{animation:mtRise .5s cubic-bezier(.2,.7,.2,1) both}
`;

/* ---------- helpers ---------- */
const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dayDiff = (s) =>
  Math.round(
    (new Date(s + "T00:00:00") - new Date(iso(new Date()) + "T00:00:00")) /
      864e5,
  );
function dueChip(t) {
  if (!t.deadline) return ["No deadline", "bg-slate-100 text-slate-500"];
  const n = dayDiff(t.deadline);
  if (n < 0) return [`Overdue ${-n}d`, "bg-red-100 text-red-700"];
  if (n === 0) return ["Due today", "bg-amber-100 text-amber-800"];
  if (n === 1) return ["Tomorrow", "bg-amber-50 text-amber-700"];
  if (n < 7) return [`In ${n} days`, "bg-blue-50 text-blue-700"];
  return [fmtDay(t.deadline), "bg-slate-100 text-slate-600"];
}

function useCountUp(target = 0, ms = 800) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf, start;
    const tick = (t) => {
      start ??= t;
      const p = Math.min((t - start) / ms, 1);
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

/* ---------- hero ---------- */
function Hero({ name, role, focus, children }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const h = now.getHours();
  const greet =
    h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return (
    <section
      className="mt-rise mt-ws-hero relative overflow-hidden rounded-3xl p-7 text-white shadow-lg sm:p-9"
      style={{
        background:
          "linear-gradient(120deg,#10213d 0%,#192d4d 60%,#263c5f 100%)",
      }}
    >
      <div className="mt-ws-orbit pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-white/[0.04] ring-1 ring-white/10" />
      <div className="mt-ws-orbit mt-ws-orbit-two pointer-events-none absolute -bottom-40 right-24 h-80 w-80 rounded-full bg-white/[0.03] ring-1 ring-white/10" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,.12) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      />
      <div className="relative flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-sky-200/90">
            {role} workspace
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            {greet}, {name}
          </h1>
          {focus && (
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
              {focus}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">{children}</div>
        </div>
        <div className="mt-ws-clock rounded-2xl border border-white/10 bg-white/5 px-6 py-4 text-right backdrop-blur">
          <div className="mt-ws-miniwave" aria-hidden="true">{Array.from({length:24},(_,i)=><i key={i} style={{"--i":i,"--h":`${8 + Math.round(16*Math.abs(Math.sin(i*.85)))}px`}} />)}</div>
          <div className="text-3xl font-semibold tabular-nums">
            {now.toLocaleTimeString(undefined, {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })}
          </div>
          <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-slate-300">
            {now.toLocaleDateString(undefined, {
              weekday: "long",
              day: "numeric",
              month: "short",
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

const heroBtn =
  "inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-navy-900 transition hover:bg-sky-50";
const heroGhost =
  "inline-flex h-10 items-center gap-2 rounded-lg border border-white/20 px-4 text-sm font-medium text-white transition hover:bg-white/10";

/* ---------- stat card ---------- */
const TONE = {
  blue: ["bg-sky-100 text-sky-700", "bg-sky-500"],
  amber: ["bg-amber-50 text-amber-600", "bg-amber-500"],
  green: ["bg-emerald-50 text-emerald-600", "bg-emerald-500"],
  red: ["bg-red-50 text-red-600", "bg-red-500"],
  slate: ["bg-slate-100 text-slate-600", "bg-slate-400"],
};

function Stat({ to, label, value, icon: Icon, tone = "blue", hint, i = 0 }) {
  const n = useCountUp(value);
  const [chip, bar] = TONE[tone];
  const body = (
    <div
      className="mt-rise mt-ws-stat group relative h-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
      style={{ animationDelay: `${i * 60}ms` }}
    >
      <span
        className={`absolute inset-x-0 top-0 h-1 ${bar} opacity-0 transition group-hover:opacity-100`}
      />
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500">{label}</span>
        <span className={`grid h-9 w-9 place-items-center rounded-lg ${chip}`}>
          <Icon size={18} />
        </span>
      </div>
      <div className="mt-3 text-3xl font-semibold tabular-nums tracking-tight text-navy-900">
        {n}
      </div>
      {hint && <div className="mt-1 text-xs text-slate-400">{hint}</div>}
    </div>
  );
  return to ? (
    <Link to={to} className="block">
      {body}
    </Link>
  ) : (
    body
  );
}

/* ---------- donut ring ---------- */
function Ring({ segments, empty = "No data yet" }) {
  const [hi, setHi] = useState(null);
  const total = segments.reduce((s, x) => s + x.value, 0);
  const R = 54;
  const C = 2 * Math.PI * R;
  let offset = 0;
  const lead = segments[0];
  const pct = total ? Math.round((lead.value / total) * 100) : 0;
  const shown = hi !== null ? segments[hi] : null;
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative h-44 w-44">
        <svg viewBox="0 0 140 140" className="mt-ws-chart h-full w-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={R}
            fill="none"
            stroke="#eef1f5"
            strokeWidth="14"
          />
          {total > 0 &&
            segments.map((s, i) => {
              const len = (s.value / total) * C;
              const el = (
                <circle
                  key={s.label}
                  cx="70"
                  cy="70"
                  r={R}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={hi === i ? 19 : 14}
                  strokeDasharray={`${Math.max(len - 2, 0)} ${C}`}
                  strokeDashoffset={-offset}
                  style={{ transition: "stroke-width .2s", cursor: "pointer" }}
                  onMouseEnter={() => setHi(i)}
                  onMouseLeave={() => setHi(null)}
                />
              );
              offset += len;
              return el;
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-3xl font-semibold tabular-nums text-navy-900">
            {shown ? shown.value : total ? `${pct}%` : "—"}
          </div>
          <div className="text-xs text-slate-500">
            {shown ? shown.label : total ? lead.label : empty}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
        {segments.map((s, i) => (
          <button
            key={s.label}
            onMouseEnter={() => setHi(i)}
            onMouseLeave={() => setHi(null)}
            className={`flex items-center gap-2 rounded-md px-2 py-1 text-xs transition ${hi === i ? "bg-slate-100" : ""}`}
          >
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: s.color }}
            />
            <span className="text-slate-600">{s.label}</span>
            <span className="font-semibold text-navy-900">{s.value}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function UpcomingCard({ meetings }) {
  const list = [...meetings]
    .filter((m) => new Date(m.scheduled_at) >= Date.now() - 60 * 60 * 1000)
    .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))
    .slice(0, 3);
  return (
    <Card
      title="Upcoming meetings"
      action={
        <Link
          to="/planner"
          className="text-xs font-medium text-brand hover:underline"
        >
          Calendar →
        </Link>
      }
    >
      {list.length === 0 ? (
        <Empty text="No upcoming meetings." />
      ) : (
        <ul className="space-y-2">
          {list.map((m) => (
            <li
              key={m.id}
              className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                <CalendarDays size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <Link
                  to={`/meetings/${m.id}`}
                  className="block truncate text-sm font-medium text-navy-900 hover:text-brand"
                >
                  {m.title}
                </Link>
                <div className="text-xs text-slate-500">
                  {new Date(m.scheduled_at).toLocaleString(undefined, {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {m.project_name ? ` · ${m.project_name}` : ""}
                </div>
              </div>
              <Badge value={m.status} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* ---------- Focused Team Workspaces ---------- */
const rowsOf = (data) => Array.isArray(data) ? data : (data?.results || []);
const count = (value) => Number(value || 0);

function Panel({ title, action, children }) {
  return (
    <section className="mt-ws-panel min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-navy-900">{title}</h2>
        {action && <Link to={action.to} className="text-xs font-semibold text-brand hover:underline">{action.label} →</Link>}
      </div>
      {children}
    </section>
  );
}

function PriorityTasks({ tasks, isLead }) {
  const shown = [...tasks]
    .filter(t => t.status !== "DONE")
    .sort((a, b) => {
      const aOver = Boolean(a.is_overdue || (a.deadline && dayDiff(a.deadline) < 0));
      const bOver = Boolean(b.is_overdue || (b.deadline && dayDiff(b.deadline) < 0));
      if (aOver !== bOver) return Number(bOver) - Number(aOver);
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return a.deadline.localeCompare(b.deadline);
    })
    .slice(0, 5);

  return (
    <Panel title={isLead ? "Priority tasks" : "My tasks"} action={{to:"/tasks",label:"View all tasks"}}>
      {shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center">
          <CheckCircle2 size={25} className="mx-auto mb-2 text-emerald-600" />
          <p className="text-sm font-medium text-slate-700">You're all caught up</p>
          <p className="mt-1 text-xs text-slate-500">No open tasks in this team.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {shown.map(t => {
            const [due, chip] = dueChip(t);
            const stripe = t.priority === "HIGH" ? "bg-red-500" : t.priority === "LOW" ? "bg-slate-300" : "bg-brand";
            return (
              <div key={t.id} className="mt-ws-task flex min-w-0 items-center gap-3 py-3 first:pt-0 last:pb-0">
                <span className={`h-9 w-1 shrink-0 rounded-full ${stripe}`} />
                <div className="min-w-0 flex-1">
                  <Link to={`/tasks/${t.id}`} className="block truncate text-sm font-semibold text-navy-900 hover:text-brand">{t.title}</Link>
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {isLead ? `${t.assignee_name || "Unassigned"} · ` : ""}{t.project_name || t.meeting_title || "Team task"}
                  </p>
                </div>
                <span className={`hidden shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium sm:inline-flex ${chip}`}>{due}</span>
                <span className="hidden shrink-0 md:inline-flex"><Badge value={t.status} /></span>
              </div>
            );
          })}
        </div>
      )}
      {tasks.filter(t => t.status !== "DONE").length > 5 && <p className="mt-4 text-xs text-slate-400">Showing the five most urgent tasks.</p>}
    </Panel>
  );
}

function AttentionPanel({ dashboard, meetings, tasks }) {
  const pendingMeetings = meetings.filter(m => m.status === "PENDING_REVIEW").length;
  const pendingProofs = tasks.filter(t => t.status === "IN_REVIEW").length;
  const overdue = tasks.filter(t => t.status !== "DONE" && (t.is_overdue || (t.deadline && dayDiff(t.deadline) < 0))).length;
  const items = [
    { label:"Meeting outcomes to review", value:Math.max(pendingMeetings, count(dashboard.awaiting_review)), icon:ClipboardList, to:"/meetings", color:"text-amber-700 bg-amber-50" },
    { label:"Task proofs awaiting approval", value:Math.max(pendingProofs, count(dashboard.proofs_awaiting)), icon:ShieldCheck, to:"/tasks?status=IN_REVIEW", color:"text-blue-700 bg-blue-50" },
    { label:"Overdue tasks", value:Math.max(overdue, count(dashboard.overdue_tasks)), icon:AlertTriangle, to:"/tasks?overdue=1", color:"text-red-700 bg-red-50" },
  ];
  return (
    <Panel title="Needs attention">
      <div className="space-y-2">
        {items.map(item => (
          <Link key={item.label} to={item.to} className="group flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-3 transition hover:border-violet-200 hover:bg-sky-50/50">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.color}`}><item.icon size={18}/></span>
            <span className="min-w-0 flex-1 text-sm font-medium text-slate-700 group-hover:text-navy-900">{item.label}</span>
            <span className={`min-w-7 rounded-lg px-2 py-1 text-center text-xs font-semibold ${item.value ? "bg-slate-100 text-navy-900" : "bg-emerald-50 text-emerald-700"}`}>{item.value}</span>
          </Link>
        ))}
      </div>
      {items.every(x => x.value === 0) && <p className="mt-3 text-xs text-emerald-700">Nothing urgent requires your attention.</p>}
    </Panel>
  );
}

function ProgressPanel({ done, active, label }) {
  const completed = count(done);
  const open = count(active);
  return (
    <Panel title={label} action={{to:"/tasks",label:"View tasks"}}>
      <Ring segments={[
        { label:"Completed", value:completed, color:"var(--team-accent, #005B99)" },
        { label:"Remaining", value:open, color:"#E7EDF4" },
      ]} empty="No tasks yet" />
      <p className="mt-3 text-center text-xs text-slate-500">{completed + open ? `${completed} of ${completed + open} tasks completed` : "Your team has no tasks yet"}</p>
    </Panel>
  );
}

function ManagerView({ d, tasks, meetings, user }) {
  const upcoming = meetings.filter(m => m.scheduled_at && new Date(m.scheduled_at) >= new Date());
  return (
    <>
      <Hero name={(user.name || user.first_name || "there").split(" ")[0]} role="Team Lead" focus="An overview of your team's work and what needs attention.">
        {can(user, "meetings.create") && <Link to="/meetings/new" className={heroBtn}><Plus size={16}/> New meeting</Link>}
        <Link to="/projects" className={heroGhost}><FolderKanban size={16}/> Projects</Link>
      </Hero>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat to="/meetings" label="Total meetings" value={count(d.total_meetings)} icon={CalendarDays} />
        <Stat to="/meetings" label="Awaiting review" value={count(d.awaiting_review)} icon={ClipboardList} tone="amber" />
        <Stat to="/tasks" label="Active tasks" value={count(d.active_tasks)} icon={ListChecks} />
        <Stat to="/tasks" label="Completed tasks" value={count(d.completed_tasks)} icon={CheckCircle2} tone="green" />
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          <AttentionPanel dashboard={d} meetings={meetings} tasks={tasks} />
          <PriorityTasks tasks={tasks} isLead />
        </div>
        <div className="space-y-5 lg:col-span-2">
          <ProgressPanel done={d.completed_tasks} active={d.active_tasks} label="Team task progress" />
          <UpcomingCard meetings={upcoming} />
        </div>
      </div>
    </>
  );
}

function EmployeeView({ d, tasks, meetings, user }) {
  const assigned = count(d.assigned_tasks) || tasks.length;
  const completed = count(d.completed_tasks);
  const active = tasks.filter(t => t.status !== "DONE").length;
  const dueSoon = tasks.filter(t => t.status !== "DONE" && t.deadline && dayDiff(t.deadline) >= 0 && dayDiff(t.deadline) <= 7).length;
  const inReview = tasks.filter(t => t.status === "IN_REVIEW").length;
  const upcoming = meetings.filter(m => m.scheduled_at && new Date(m.scheduled_at) >= new Date());
  return (
    <>
      <Hero name={(user.name || user.first_name || "there").split(" ")[0]} role="Team Member" focus="Stay on top of your assigned work and upcoming meetings.">
        <Link to="/tasks" className={heroBtn}><ListChecks size={16}/> My tasks</Link>
        {can(user, "meetings.create") ? <Link to="/meetings/new" className={heroGhost}><Plus size={16}/> New meeting</Link> : <Link to="/meetings" className={heroGhost}><CalendarDays size={16}/> Meetings</Link>}
      </Hero>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat to="/tasks" label="Assigned tasks" value={assigned} icon={ClipboardList} />
        <Stat to="/tasks?status=IN_PROGRESS" label="In progress" value={count(d.in_progress)} icon={ListChecks} />
        <Stat to="/tasks" label="Due this week" value={dueSoon} icon={CalendarDays} tone="amber" />
        <Stat to="/tasks" label="Completed" value={completed} icon={CheckCircle2} tone="green" />
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          {inReview > 0 && <Link to="/tasks?status=IN_REVIEW" className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 hover:bg-amber-100"><ShieldCheck size={18}/> {inReview} task{inReview === 1 ? " is" : "s are"} awaiting proof review <span className="ml-auto">→</span></Link>}
          <PriorityTasks tasks={tasks} isLead={false}/>
          <UpcomingCard meetings={upcoming}/>
        </div>
        <div className="space-y-5 lg:col-span-2">
          <ProgressPanel done={completed} active={active} label="My task progress"/>
          <Panel title="Quick access">
            <div className="grid grid-cols-2 gap-3">
              <Link to="/planner" className="rounded-xl border border-slate-200 p-4 text-center text-sm font-medium text-slate-700 hover:border-violet-300 hover:bg-sky-50"><CalendarDays className="mx-auto mb-2 text-brand" size={21}/> Team planner</Link>
              <Link to="/meetings" className="rounded-xl border border-slate-200 p-4 text-center text-sm font-medium text-slate-700 hover:border-violet-300 hover:bg-sky-50"><ClipboardList className="mx-auto mb-2 text-brand" size={21}/> Meetings</Link>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}

function Skeleton() {
  return (
    <div className="mt-ws-skeleton animate-pulse space-y-6">
      <div className="h-48 rounded-3xl bg-slate-200" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-2xl bg-slate-200" />
        ))}
      </div>
      <div className="h-72 rounded-2xl bg-slate-200" />
    </div>
  );
}

export default function Dashboard() {
  const { user, team } = useAuth();
  const [d, setD] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [err, setErr] = useState("");
  const [spin, setSpin] = useState(false);
  const activeTeamId = team?.id;
  const isLead = team?.my_role === "LEAD";

  const load = useCallback(async () => {
    setSpin(true);
    setErr("");
    try {
      const [dd, tt, mm] = await Promise.all([
        api.get("/dashboard/"),
        api.get("/tasks/", { params: { ordering: "deadline" } }),
        api.get("/meetings/"),
      ]);
      setD(dd.data);
      setTasks(rowsOf(tt.data));
      setMeetings(rowsOf(mm.data));
    } catch(e) {
      setErr(errMsg(e));
    } finally {
      setSpin(false);
    }
  }, [activeTeamId]);

  useEffect(() => {
    // Clear the previous team's dashboard while the new team's data loads.
    setD(null);
    setTasks([]);
    setMeetings([]);
    load();
  }, [load]);

  if (err && !d) return <ErrorBox msg={err} />;
  if (!d) return <Skeleton />;

  return (
    <div className="mt-ws-page mt-team-ui space-y-6" style={{ "--team-accent": getTeamColor(user?.id, team?.id) }}>
      <style>{CSS}</style>
      <div className="flex justify-end">
        <button type="button" onClick={load} disabled={spin} className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-white hover:text-brand disabled:opacity-50">
          <RefreshCw size={14} className={spin ? "animate-spin" : ""}/> {spin ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      <ErrorBox msg={err}/>
      {isLead
        ? <ManagerView d={d} tasks={tasks} meetings={meetings} user={user}/>
        : <EmployeeView d={d} tasks={tasks} meetings={meetings} user={user}/>}
    </div>
  );
}
