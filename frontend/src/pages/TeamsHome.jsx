import "../styles/meettask-workspaces.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle2, Copy, FolderKanban, Mail, Plus, RefreshCw, UserPlus, Users, Search, ArrowUpRight, CalendarClock, ShieldCheck, MoreHorizontal, Trash2, SlidersHorizontal, X } from "lucide-react";
import { api, errMsg } from "../api";
import { useAuth } from "../auth";
import { TEAM_COLORS, getTeamColor, setTeamColor } from "../teamColors";

const field = "h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100";
const primary = "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#205F99] px-5 text-sm font-semibold text-white transition hover:bg-[#164B7D] disabled:cursor-not-allowed disabled:opacity-50";
const small = "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition disabled:opacity-50";
const list = (d) => (Array.isArray(d) ? d : d?.results || []);

export default function TeamsHome({ mode = "home" }) {
  const allTeamsPage = mode === "all";
  const nav = useNavigate();
  const { user, selectTeam, leaveTeam } = useAuth();
  const [teams, setTeams] = useState([]);
  const [invites, setInvites] = useState([]);
  const [teamName, setTeamName] = useState("");
  const [chosenColor, setChosenColor] = useState(TEAM_COLORS[0].value);
  const [teamDescription, setTeamDescription] = useState("");
  const [newTeamEmails, setNewTeamEmails] = useState("");
  const [showTeamDetails, setShowTeamDetails] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [inviteFor, setInviteFor] = useState(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteResult, setInviteResult] = useState(null);
  const [createdTeam, setCreatedTeam] = useState(null);
  const [teamQuery, setTeamQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [colorFilter, setColorFilter] = useState("all");
  const [colorVersion, setColorVersion] = useState(0);
  const [menuTeam, setMenuTeam] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const filteredTeams = useMemo(() => teams.filter((t) => {
    if (!(t.name || "").toLowerCase().includes(teamQuery.trim().toLowerCase())) return false;
    if (roleFilter !== "all" && t.my_role !== roleFilter) return false;
    if (colorFilter !== "all" && getTeamColor(user?.id, t.id) !== colorFilter) return false;
    return true;
  }), [teams, teamQuery, roleFilter, colorFilter, user?.id, colorVersion]);

  const changeColor = (t, value) => {
    setTeamColor(user?.id, t.id, value);
    setColorVersion(v => v + 1);
    setMenuTeam(null);
  };

  // Requires a team DELETE endpoint with server-side Team Lead authorization.
  const deleteTeam = async () => {
    if (!deleteTarget || deleteConfirm !== deleteTarget.name || deleting) return;
    setDeleting(true);
    setError("");
    try {
      await api.delete(`/teams/${deleteTarget.id}/`);
      setNotice(`“${deleteTarget.name}” was deleted.`);
      setDeleteTarget(null);
      setDeleteConfirm("");
      await load();
    } catch (e) {
      setError(e?.response?.status === 404 || e?.response?.status === 405
        ? "Team deletion is not enabled on the server yet. No team was deleted."
        : errMsg(e));
      setDeleteTarget(null);
      setDeleteConfirm("");
    } finally {
      setDeleting(false);
    }
  };

  // no team is active on this page
  useEffect(() => { leaveTeam(); }, [leaveTeam]);

  // came here from an invite link before signing in
  useEffect(() => {
    const pending = sessionStorage.getItem("pendingInvite");
    if (pending) {
      sessionStorage.removeItem("pendingInvite");
      nav(`/invite/${pending}`, { replace: true });
    }
  }, [nav]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [t, i] = await Promise.all([api.get("/teams/"), api.get("/invitations/")]);
      setTeams(list(t.data));
      setInvites(list(i.data));
      setError("");
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const openTeam = (t) => {
    selectTeam(t);
    nav("/dashboard");
  };

  // Team creation and invitations are separate API calls. A successfully created
  // team must never be reported as failed just because one email failed.
  const createTeam = async (e) => {
    e.preventDefault();
    if (!teamName.trim()) return;
    const emails = [...new Set(newTeamEmails.split(/[\n,;]+/).map((s) => s.trim().toLowerCase()).filter(Boolean))];
    if (emails.some((email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
      setError("Enter valid email addresses, separated by commas or new lines.");
      return;
    }
    setBusy(true); setError(""); setNotice(""); setCreatedTeam(null);
    let created;
    try {
      const { data } = await api.post("/teams/", { name: teamName.trim() });
      created = data;
      setCreatedTeam(data);
      setTeamColor(user?.id, data.id, chosenColor);
      setTeamName("");
      setChosenColor(TEAM_COLORS[0].value);
      setTeamDescription("");
      setNewTeamEmails("");
      setShowTeamDetails(false);
      await load();
    } catch (e) {
      setError(errMsg(e));
      setBusy(false);
      return;
    }

    if (emails.length === 0) {
      setNotice(`“${created.name}” created successfully. You are its Team Lead.`);
      setBusy(false);
      return;
    }

    const results = await Promise.allSettled(
      emails.map(async (email) => {
        const { data } = await api.post(`/teams/${created.id}/invitations/`, { email });
        return { email, data };
      })
    );
    const success = results.filter((r) => r.status === "fulfilled");
    const failed = results.map((r, idx) => ({ result: r, email: emails[idx] }))
      .filter(({ result }) => result.status === "rejected")
      .map(({ result, email }) => `${email}: ${errMsg(result.reason)}`);
    const emailed = success.filter((r) => r.value.data.email_sent).length;
    const notEmailed = success.length - emailed;
    setNotice(`“${created.name}” created. ${success.length} invitation(s) generated; ${emailed} reported as emailed.${notEmailed ? ` ${notEmailed} not emailed (you can share their links from the team card).` : ""}`);
    if (failed.length) {
      setError(`Some invitations failed: ${failed.join(" | ")}. The team was still created.`);
      setNewTeamEmails(failed.map((f) => f.split(": ")[0]).join(", "));
      setShowTeamDetails(true);
    }
    setBusy(false);
  };

  const respond = async (inv, decision) => {
    setBusy(true); setError(""); setNotice("");
    try {
      await api.post(`/invitations/${inv.token}/${decision}/`);
      setNotice(decision === "accept" ? `You joined “${inv.team_name}”.` : "Invitation declined.");
      window.dispatchEvent(new Event("mt:notifications"));
      await load();
    } catch (e) {
      setError(errMsg(e));
    } finally { setBusy(false); }
  };

  const sendInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setBusy(true); setError(""); setInviteResult(null);
    try {
      const { data } = await api.post(`/teams/${inviteFor}/invitations/`, { email: inviteEmail.trim() });
      setInviteResult(data);
      setInviteEmail("");
    } catch (e) {
      setError(errMsg(e));
    } finally { setBusy(false); }
  };

  const copy = (text) => navigator.clipboard?.writeText(text).then(() => setNotice("Invite link copied."));

  const name = user?.first_name || user?.name?.split(" ")?.[0] || "there";
  return (
    <div className="mt-ws-refresh mx-auto max-w-6xl space-y-6 pb-12">
      {allTeamsPage ? (
        <section className="mt-ws-enter mt-ws-home-compact rounded-3xl border border-[#DFE8F1] bg-white px-6 py-7 shadow-sm sm:px-8">
          <span className="mt-ws-eyebrow">YOUR SPACES</span>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#17243C]">Every team, one place.</h1>
          <p className="mt-2 max-w-xl text-sm leading-7 text-[#63748A]">Find the teams you lead and the ones you're part of.</p>
          <Link to="/home" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#205F99] hover:underline">← Back to overview</Link>
        </section>
      ) : (
        <section className="mt-ws-enter mt-ws-home-hero mt-ws-home-hero-fresh relative overflow-hidden rounded-[30px] border border-[#DFE8F1] px-7 py-9 sm:px-10 sm:py-11">
          <div className="mt-ws-home-glow" aria-hidden="true" />
          <div className="relative z-10 grid items-center gap-9 lg:grid-cols-[1.2fr_.8fr]">
            <div>
              <div className="flex flex-wrap items-center gap-2"><span className="mt-ws-eyebrow">YOUR PERSONAL WORKSPACE</span></div>
              <h1 className="mt-4 max-w-[570px] text-4xl font-extrabold tracking-[-.05em] leading-[1.12] text-[#17243C] sm:text-5xl">Welcome back, <span className="text-[#205F99]">{name}.</span></h1>
              <p className="mt-4 max-w-lg text-sm leading-7 text-[#63748A] sm:text-base">Your meetings and projects have a home. Create a new team or jump back into the work that matters.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button type="button" onClick={() => document.getElementById("mt-create-team")?.scrollIntoView({behavior:"smooth",block:"start"})} className="mt-ws-primary inline-flex items-center gap-2 rounded-xl bg-[#205F99] px-5 py-3 text-sm font-semibold text-white"><Plus size={17}/> Create a team <ArrowRight size={16}/></button>
                <Link to="/teams" className="mt-ws-outline inline-flex items-center gap-2 rounded-xl border border-[#D8E5F0] bg-white px-5 py-3 text-sm font-semibold text-[#203452]">Browse my teams <ArrowUpRight size={16}/></Link>
              </div>
            </div>
            <div className="mt-ws-home-visual mt-ws-glass" aria-label="Your workspace overview">
              <div className="mt-ws-visual-heading"><span className="h-2 w-2 rounded-full bg-[#25A9C2]"/> YOUR SPACE, AT A GLANCE</div>
              <button type="button" onClick={() => document.getElementById("mt-team-list")?.scrollIntoView({behavior:"smooth",block:"start"})} className="mt-ws-visual-line mt-ws-visual-action w-full text-left"><span className="mt-ws-visual-icon"><Users size={17}/></span><span>Teams you belong to</span><strong>{teams.length.toString().padStart(2,"0")}</strong></button>
              <button type="button" onClick={() => document.getElementById("mt-team-list")?.scrollIntoView({behavior:"smooth",block:"start"})} className="mt-ws-visual-line mt-ws-visual-action w-full text-left"><span className="mt-ws-visual-icon"><ShieldCheck size={17}/></span><span>Teams you lead</span><strong>{teams.filter(t=>t.my_role==="LEAD").length.toString().padStart(2,"0")}</strong></button>
              <button type="button" onClick={() => document.getElementById("mt-invitations")?.scrollIntoView({behavior:"smooth",block:"start"})} className="mt-ws-visual-line mt-ws-visual-action w-full text-left"><span className="mt-ws-visual-icon"><Mail size={17}/></span><span>Pending invitations</span><strong>{invites.length.toString().padStart(2,"0")}</strong></button>
              <div className="mt-ws-visual-wave mt-ws-wave-responsive" aria-hidden="true">{Array.from({length:34},(_,i)=><i key={i} style={{"--i":i,"--h":`${6+Math.round(23*Math.abs(Math.sin(i*.73)))}px`}}/>)}</div>
              <div className="mt-ws-visual-caption">Your teams, connected in one place.</div>
            </div>
          </div>
        </section>
      )}

      {error && <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><AlertCircle size={18} />{error}</div>}
      {notice && <div role="status" className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"><CheckCircle2 size={18} />{notice}</div>}

      {createdTeam && <p className="text-xs text-slate-500">New team: <strong>{createdTeam.name}</strong>. Select it below to open its workspace, or use its Invite members option.</p>}

      {invites.length > 0 && (
        <section id="mt-invitations" className="mt-ws-panel mt-ws-enter scroll-mt-28 rounded-2xl border border-[#D7E8F6] bg-[#EFF7FE] p-5 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-2 font-semibold text-slate-900"><Mail className="text-sky-700" size={19} />Team invitations</h2>
          <div className="mt-4 space-y-3">
            {invites.map((inv) => (
              <div key={inv.id} className="flex flex-col gap-3 rounded-xl border border-sky-100 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{inv.team_name}</p>
                  <p className="text-xs text-slate-500">Invited by {inv.invited_by}</p>
                </div>
                <div className="flex gap-2">
                  <button disabled={busy} onClick={() => respond(inv, "accept")} className={`${small} bg-brand text-white hover:bg-[#164B7D]`}>Accept</button>
                  <button disabled={busy} onClick={() => respond(inv, "decline")} className={`${small} border border-slate-200 text-slate-600 hover:bg-slate-50`}>Decline</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {!allTeamsPage && <section id="mt-create-team" className="mt-ws-panel mt-ws-enter mt-ws-create-panel scroll-mt-28 rounded-[26px] border border-[#DFE8F1] bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
          <span className="rounded-xl bg-sky-50 p-2.5 text-sky-700"><Plus size={19} /></span>
          <div><h2 className="font-semibold text-slate-900">Create your team</h2><p className="mt-1 text-xs leading-relaxed text-slate-500">Create a workspace and become its Team Lead.</p></div>
        </div>
        <form onSubmit={createTeam} className="mt-5 space-y-4">
          <div>
            <label htmlFor="new-team-name" className="mb-2 block text-sm font-medium text-slate-700">Team name <span className="text-red-500">*</span></label>
            <input id="new-team-name" className={field} placeholder="e.g. FYP Project Team" value={teamName} onChange={(e) => setTeamName(e.target.value)} maxLength={100} required />
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">Team color</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Team color">
              {TEAM_COLORS.map((c) => (
                <button key={c.value} type="button" title={c.label} aria-label={c.label} aria-pressed={chosenColor === c.value} onClick={() => setChosenColor(c.value)} className={`mt-ws-swatch h-9 w-9 rounded-xl border-2 transition ${chosenColor === c.value ? "border-slate-800 ring-2 ring-slate-200" : "border-white"}`} style={{ backgroundColor: c.value }}/>
              ))}
            </div>
          </div>
          <button type="button" onClick={() => setShowTeamDetails((v) => !v)} className="flex items-center gap-2 text-sm font-semibold text-brand hover:underline" aria-expanded={showTeamDetails}>
            <UserPlus size={17} /> {showTeamDetails ? "Hide additional details" : "Add team details & invite members (optional)"}
          </button>
          {showTeamDetails && (
            <div className="space-y-4 rounded-xl border border-sky-100 bg-sky-50/40 p-4 sm:p-5">
              <div>
                <label htmlFor="team-desc" className="mb-2 block text-sm font-medium text-slate-700">Team description <span className="font-normal text-slate-400">(optional)</span></label>
                <textarea id="team-desc" className="min-h-20 w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100" placeholder="What will your team work on?" value={teamDescription} onChange={(e) => setTeamDescription(e.target.value)} maxLength={500}/>
              </div>
              <div>
                <label htmlFor="team-emails" className="mb-2 block text-sm font-medium text-slate-700">Invite members by email <span className="font-normal text-slate-400">(optional)</span></label>
                <textarea id="team-emails" className="min-h-24 w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100" placeholder={"sara@gmail.com\nali@gmail.com"} value={newTeamEmails} onChange={(e) => setNewTeamEmails(e.target.value)} />
                <p className="mt-1 text-xs text-slate-500">Enter multiple emails separated by commas or new lines. Invitations use your existing email-link API and its configured expiry.</p>
              </div>
            </div>
          )}
          <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-500">You become the Team Lead. Members can also be invited later.</p>
            <button className={primary} disabled={busy} type="submit"><Plus size={17} />{busy ? "Creating team…" : newTeamEmails.trim() ? "Create team & send invites" : "Create team"}</button>
          </div>
        </form>
      </section>}

      <section id="mt-team-list" className="mt-ws-panel mt-ws-enter scroll-mt-28 rounded-[26px] border border-[#DFE8F1] bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div><h2 className="flex items-center gap-2 font-semibold text-slate-900"><FolderKanban className="text-sky-700" size={19} />{allTeamsPage ? "All your teams" : "Your teams"}</h2><p className="mt-1 text-xs text-slate-500">Teams you created or joined</p></div>
          <div className="flex items-center gap-4">{!allTeamsPage && <Link to="/teams" className="text-sm font-semibold text-brand hover:underline">View all teams</Link>}<button type="button" onClick={load} className="flex items-center gap-2 text-sm font-medium text-brand hover:underline" disabled={loading}><RefreshCw size={15} />Refresh</button></div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <label className="flex min-w-[210px] flex-1 items-center gap-3 rounded-xl border border-[#DDE9F4] bg-[#F5F9FD] px-4 py-2.5">
            <Search size={17} className="shrink-0 text-[#6695B7]" />
            <input aria-label="Search teams" className="min-w-0 flex-1 bg-transparent text-sm text-[#17243C] outline-none placeholder:text-[#8A9BAE]" placeholder="Search your teams..." value={teamQuery} onChange={e=>setTeamQuery(e.target.value)} />
            {teamQuery && <button type="button" onClick={()=>setTeamQuery("")} className="text-xs font-semibold text-[#205F99]">Clear</button>}
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-[#DDE9F4] bg-white px-3 py-2.5 text-sm text-[#205F99]">
            <SlidersHorizontal size={15}/>
            <select aria-label="Filter teams by role" value={roleFilter} onChange={e=>setRoleFilter(e.target.value)} className="max-w-[120px] bg-transparent text-xs font-semibold outline-none">
              <option value="all">All roles</option><option value="LEAD">Team Lead</option><option value="MEMBER">Team Member</option>
            </select>
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-[#DDE9F4] bg-white px-3 py-2.5 text-sm">
            <span className="h-3.5 w-3.5 rounded-full border border-slate-200" style={{background:colorFilter === 'all' ? 'conic-gradient(#001F3F 0 30%, #0077B6 30% 60%, #E56A54 60% 100%)' : colorFilter}}/>
            <select aria-label="Filter teams by color" value={colorFilter} onChange={e=>setColorFilter(e.target.value)} className="max-w-[132px] bg-transparent text-xs font-semibold text-[#205F99] outline-none">
              <option value="all">All colors</option>{TEAM_COLORS.map(c=><option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </label>
        </div>
        {loading ? <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[0,1,2].map(i=><div key={i} className="mt-ws-loading-card h-52 rounded-2xl bg-[#E8F1F8]" />)}</div> : teams.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-5 py-9 text-center"><Users size={26} className="mx-auto text-sky-700" /><p className="mt-2 font-medium">No teams yet</p><p className="mt-1 text-sm text-slate-500">Create a team above or accept an invitation.</p></div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredTeams.length===0 && <p className="col-span-full rounded-xl border border-dashed border-[#C8DCEC] p-8 text-center text-sm text-[#63748A]">No teams match your filters.</p>}
            {(allTeamsPage ? filteredTeams : filteredTeams.slice(0, 6)).map((t, idx) => {
              const accent = getTeamColor(user?.id, t.id);
              return <article key={t.id} className="mt-ws-team-card mt-ws-team-square rounded-2xl border border-[#DFE8F1]" style={{"--team-accent":accent,"--delay":`${idx*55}ms`}}>
                <div className="mt-ws-team-square-top">
                  <span className="mt-ws-team-square-icon" style={{background:accent}}><Users size={21} strokeWidth={1.9} color="#ffffff"/></span>
                  <div className="flex items-center gap-1.5">
                    <span className="mt-ws-team-role"><ShieldCheck size={12}/>{t.my_role === "LEAD" ? "Team Lead" : "Team Member"}</span>
                    {t.my_role === "LEAD" && <div className="relative">
                      <button aria-label={`Options for ${t.name}`} aria-expanded={menuTeam === t.id} onClick={()=>setMenuTeam(menuTeam === t.id ? null : t.id)} type="button" className="mt-ws-team-menu-button"><MoreHorizontal size={19}/></button>
                      {menuTeam === t.id && <div className="mt-ws-team-menu" role="group" aria-label={`Manage ${t.name}`}>
                        <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">Change team color</p>
                        <div className="flex flex-wrap gap-2">{TEAM_COLORS.map(c=><button key={c.value} type="button" title={c.label} aria-label={`Set ${t.name} to ${c.label}`} aria-pressed={accent===c.value} onClick={()=>changeColor(t,c.value)} className={`h-7 w-7 rounded-lg border-2 ${accent===c.value?'border-slate-900':'border-white'}`} style={{background:c.value}}/>)}</div>
                        <button type="button" className="mt-ws-team-menu-item mt-3" onClick={()=>{setInviteFor(t.id);setMenuTeam(null);}}><UserPlus size={14}/> Invite members</button>
                        <button type="button" className="mt-ws-team-menu-item text-red-700" onClick={()=>{setDeleteTarget(t);setDeleteConfirm("");setMenuTeam(null);}}><Trash2 size={14}/> Delete team</button>
                      </div>}
                    </div>}
                  </div>
                </div>
                <div className="mt-ws-team-square-body">
                  <h3 className="mt-ws-team-square-title" title={t.name}>{t.name}</h3>
                  <p className="mt-ws-team-square-subtitle">{t.my_role === "LEAD" ? "Managed by you" : "Shared workspace"}</p>
                </div>
                <div className="mt-ws-team-square-bottom">
                  <button onClick={()=>openTeam(t)} type="button" className="mt-ws-team-square-open">Open workspace <ArrowRight size={15}/></button>
                  {t.my_role === "LEAD" && <button type="button" title="Invite members" aria-label={`Invite members to ${t.name}`} className="mt-ws-team-square-invite" onClick={()=>{setInviteFor(inviteFor === t.id ? null : t.id);setInviteResult(null);}}><UserPlus size={17}/></button>}
                </div>
                {t.my_role === "LEAD" && inviteFor === t.id && <form onSubmit={sendInvite} className="mt-ws-team-square-invite-form space-y-2">
                  <input className={field} type="email" placeholder="teammate@example.com" value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)} required autoFocus/>
                  <div className="flex gap-2"><button disabled={busy} type="submit" className={`${small} bg-[#205F99] text-white`}>{busy ? "Sending…" : "Send invite"}</button><button type="button" className={`${small} border border-slate-200`} onClick={()=>{setInviteFor(null);setInviteResult(null)}}>Cancel</button></div>
                  {inviteResult && <div className="rounded-lg bg-slate-50 p-2 text-xs text-slate-600"><p>{inviteResult.email_sent ? "Invitation emailed." : "Share this invitation link:"}</p><button type="button" className="mt-1 break-all text-left text-[#205F99]" onClick={()=>copy(inviteResult.invite_link)}><Copy size={12} className="inline"/> Copy invite link</button></div>}
                </form>}
              </article>
            })}
          </div>
        )}
        {deleteTarget && (
          <div
            className="mt-ws-team-modal-backdrop"
            role="presentation"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget && !deleting) setDeleteTarget(null);
            }}
          >
            <div
              className="mt-ws-team-modal"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="mt-delete-team-title"
              aria-describedby="mt-delete-team-description"
            >
              <div className="mt-ws-delete-heading">
                <span className="mt-ws-delete-warning-icon" aria-hidden="true">
                  <AlertCircle size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 id="mt-delete-team-title" className="text-lg font-bold text-[#17243C]">
                    Delete {deleteTarget.name}?
                  </h3>
                  <p id="mt-delete-team-description" className="mt-1 text-sm leading-6 text-[#66788F]">
                    This cannot be undone. Your team and its associated information may be permanently removed.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close deletion dialog"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                  className="mt-ws-delete-close"
                >
                  <X size={19} />
                </button>
              </div>
              <div className="mt-ws-delete-confirm-area">
                <label htmlFor="mt-delete-confirm" className="block text-sm font-semibold text-[#17243C]">
                  Type <strong>{deleteTarget.name}</strong> to confirm
                </label>
                <input
                  id="mt-delete-confirm"
                  autoFocus
                  autoComplete="off"
                  className={`${field} mt-2`}
                  value={deleteConfirm}
                  onChange={(e) => setDeleteConfirm(e.target.value)}
                  placeholder="Enter team name"
                  disabled={deleting}
                />
              </div>
              <div className="mt-ws-delete-actions">
                <button type="button" disabled={deleting} onClick={() => setDeleteTarget(null)} className="mt-ws-delete-cancel">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleteConfirm !== deleteTarget.name || deleting}
                  onClick={deleteTeam}
                  className="mt-ws-delete-submit"
                >
                  <Trash2 size={15} />
                  {deleting ? "Deleting…" : "Delete team"}
                </button>
              </div>
            </div>
          </div>
        )}

      </section>
    </div>
  );
}