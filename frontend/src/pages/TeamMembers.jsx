import "../styles/meettask-workspaces.css";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Crown,
  Loader2,
  Mail,
  RefreshCw,
  Send,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { api, errMsg } from "../api";
import { useAuth } from "../auth";

const asList = (value) =>
  Array.isArray(value)
    ? value
    : Array.isArray(value?.results)
      ? value.results
      : [];

function initials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] || "")
      .join("")
      .toUpperCase() || "?"
  );
}

export default function TeamMembers() {
  const { team, user } = useAuth();
  const teamId = team?.id;
  const isLead = team?.my_role === "LEAD";

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showInvite, setShowInvite] = useState(false);
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [inviteResult, setInviteResult] = useState(null);
  const [invites, setInvites] = useState([]);
  const [invitesError, setInvitesError] = useState("");

  // Pending invitations are visible to the Team Lead only.
  const loadInvites = useCallback(async () => {
    setInvitesError("");
    if (!teamId || !isLead) return setInvites([]);
    try {
      const { data } = await api.get(`/teams/${teamId}/invitations/`);
      setInvites(asList(data));
    } catch (err) {
      setInvites([]);
      setInvitesError(errMsg(err));
    }
  }, [teamId, isLead]);

  const loadMembers = useCallback(async () => {
    if (!teamId) {
      setMembers([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get(`/teams/${teamId}/members/`);
      setMembers(asList(data));
    } catch (err) {
      setError(errMsg(err));
      setMembers([]);
    } finally {
      setLoading(false);
    }
  }, [teamId]);

  useEffect(() => {
    setShowInvite(false);
    setInviteResult(null);
    setNotice("");
    loadMembers();
    loadInvites();
  }, [loadMembers, loadInvites]);

  async function inviteMember(event) {
    event.preventDefault();
    if (!isLead || !teamId || !email.trim()) return;
    setSending(true);
    setError("");
    setNotice("");
    setInviteResult(null);
    try {
      const { data } = await api.post(`/teams/${teamId}/invitations/`, {
        email: email.trim().toLowerCase(),
      });
      setInviteResult(data);
      setEmail("");
      loadInvites();
      setNotice(
        data.email_sent
          ? "Invitation sent. The member will appear here after accepting it."
          : "Invitation created. Email delivery is not confirmed; copy the invitation link below.",
      );
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSending(false);
    }
  }

  async function copyInvite() {
    if (!inviteResult?.invite_link) return;
    try {
      await navigator.clipboard.writeText(inviteResult.invite_link);
      setNotice("Invitation link copied.");
    } catch {
      setError(
        "Unable to copy automatically. Please select and copy the link.",
      );
    }
  }

  const sortedMembers = [...members].sort((a, b) => {
    if (a.role !== b.role) return a.role === "LEAD" ? -1 : 1;
    return (a.name || "").localeCompare(b.name || "");
  });

  // Hide anyone who already joined, and invitations that are no longer open.
  const joined = new Set(members.map((m) => (m.email || "").toLowerCase()));
  const pending = invites.filter(
    (i) =>
      !i.accepted_at &&
      !["ACCEPTED", "REVOKED", "CANCELLED", "EXPIRED"].includes(
        String(i.status || "").toUpperCase(),
      ) &&
      !(i.expires_at && new Date(i.expires_at) < new Date()) &&
      !joined.has((i.email || "").toLowerCase()),
  );

  return (
    <div className="mt-ws-refresh mx-auto max-w-6xl space-y-6 pb-12">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#205F99]">
            {team?.name || "Team workspace"}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            Team Members
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            View the people in this team and their team-specific roles.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              loadMembers();
              loadInvites();
            }}
            disabled={loading}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          {isLead && (
            <button
              type="button"
              onClick={() => {
                setShowInvite((current) => !current);
                setInviteResult(null);
                setError("");
              }}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition hover:bg-[#164B7D]"
            >
              {showInvite ? <X size={16} /> : <UserPlus size={16} />}
              {showInvite ? "Close" : "Invite member"}
            </button>
          )}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {isLead && showInvite && (
        <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Mail size={18} className="text-[#205F99]" /> Invite a teammate
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Send an invitation to someone who should join {team?.name} as a Team
            Member.
          </p>
          <form
            onSubmit={inviteMember}
            className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="min-w-0 flex-1">
              <label
                htmlFor="member-email"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Email address
              </label>
              <input
                id="member-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="colleague@example.com"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none transition focus:border-[#2585BB] focus:ring-4 focus:ring-sky-100"
              />
            </div>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white transition hover:bg-[#164B7D] disabled:opacity-50"
            >
              {sending ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Send size={16} />
              )}
              {sending ? "Sending…" : "Send invitation"}
            </button>
          </form>
          {inviteResult?.invite_link && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-600">
                Invitation link (share privately)
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <a
                  href={inviteResult.invite_link}
                  target="_blank"
                  rel="noreferrer"
                  className="min-w-0 flex-1 break-all text-xs text-[#205F99] underline"
                >
                  {inviteResult.invite_link}
                </a>
                <button
                  type="button"
                  onClick={copyInvite}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Copy size={14} /> Copy
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <h2 className="flex items-center gap-2 font-semibold text-slate-900">
            <Users size={19} className="text-[#205F99]" /> Members
          </h2>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {members.length} {members.length === 1 ? "person" : "people"}
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
            <Loader2 size={18} className="animate-spin" /> Loading team members…
          </div>
        ) : sortedMembers.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No members found for this team.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {sortedMembers.map((member) => {
              const lead = member.role === "LEAD";
              const self = member.id === user?.id;
              return (
                <div
                  key={member.id}
                  className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6"
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${lead ? "bg-[#DDEDF9] text-[#205F99]" : "bg-slate-100 text-slate-600"}`}
                  >
                    {initials(member.name || member.email)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {member.name || "Unnamed member"}
                      {self && (
                        <span className="ml-2 text-xs font-normal text-slate-400">
                          (You)
                        </span>
                      )}
                    </p>
                    <p className="mt-1 break-all text-xs text-slate-500">
                      {member.email}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${lead ? "bg-[#EAF4FC] text-[#205F99]" : "bg-slate-100 text-slate-600"}`}
                  >
                    {lead && <Crown size={13} />}
                    {lead ? "Team Lead" : "Team Member"}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
      {isLead && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2 className="flex items-center gap-2 font-semibold text-slate-900">
              <Mail size={19} className="text-[#205F99]" /> Pending invitations
            </h2>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {pending.length}
            </span>
          </div>
          {invitesError ? (
            <p role="alert" className="p-6 text-sm text-red-700">
              Could not load invitations: {invitesError}
            </p>
          ) : pending.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">
              No pending invitations.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pending.map((invite) => (
                <div
                  key={invite.id ?? invite.email}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6"
                >
                  <p className="min-w-0 break-all text-sm text-slate-800">
                    {invite.email}
                  </p>
                  <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
                    Invitation sent
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
      <p className="text-xs text-slate-500">
        Team roles apply only within this team. Invited members appear after
        they accept their invitation.
      </p>
    </div>
  );
}
