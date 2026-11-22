import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, errMsg } from "../api";
import { useAuth } from "../auth";
import { Logo } from "../components/Logo";

export default function InviteAccept() {
  const { token } = useParams();
  const nav = useNavigate();
  const { user, loading, selectTeam } = useAuth();
  const [info, setInfo] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/invitations/token/${token}/`).then((r) => setInfo(r.data)).catch((e) => setError(errMsg(e)));
  }, [token]);

  // remember the link so it resumes after login / signup
  useEffect(() => {
    if (!loading && !user) sessionStorage.setItem("pendingInvite", token);
  }, [loading, user, token]);

  const accept = async () => {
    setBusy(true); setError("");
    try {
      const { data } = await api.post(`/invitations/${token}/accept/`);
      selectTeam(data);
      nav("/dashboard", { replace: true });
    } catch (e) {
      setError(errMsg(e));
    } finally { setBusy(false); }
  };

  const decline = async () => {
    setBusy(true); setError("");
    try {
      await api.post(`/invitations/${token}/decline/`);
      nav("/", { replace: true });
    } catch (e) {
      setError(errMsg(e));
    } finally { setBusy(false); }
  };

  const usable = info && info.status === "PENDING" && !info.expired;
  const btn = "flex h-12 w-full items-center justify-center rounded-lg text-sm font-semibold transition disabled:opacity-60";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f8f9fb] px-6 py-12">
      <div className="w-full max-w-[460px] rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6"><Logo /></div>
        {!info && !error && <p className="text-sm text-slate-500">Loading invitation…</p>}
        {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        {info && (
          <>
            <h1 className="text-2xl font-semibold text-navy-900">Join “{info.team_name}”</h1>
            <p className="mt-2 text-sm text-slate-500">{info.invited_by} invited you to join this team as a Team Member.</p>

            {!usable && <p className="mt-5 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{info.expired ? "This invitation has expired. Ask the Team Lead for a new one." : "This invitation has already been used or cancelled."}</p>}

            {usable && !loading && !user && (
              <div className="mt-6 space-y-3">
                <p className="text-sm text-slate-600">Sign in or create an account with <strong>{info.email}</strong> to accept.</p>
                <Link to="/login" className={`${btn} bg-brand text-white hover:bg-brand-dark`}>Sign in</Link>
                <Link to="/signup" className={`${btn} border border-slate-200 text-slate-700 hover:bg-slate-50`}>Create account</Link>
              </div>
            )}

            {usable && user && (
              <div className="mt-6 space-y-3">
                <button disabled={busy} onClick={accept} className={`${btn} bg-brand text-white hover:bg-brand-dark`}>{busy ? "Please wait…" : "Accept invitation"}</button>
                <button disabled={busy} onClick={decline} className={`${btn} border border-slate-200 text-slate-700 hover:bg-slate-50`}>Decline</button>
              </div>
            )}
          </>
        )}
        <p className="mt-6 text-center text-sm"><Link to="/" className="text-brand hover:underline">Go to my teams</Link></p>
      </div>
    </main>
  );
}