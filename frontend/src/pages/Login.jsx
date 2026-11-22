// import { useState } from "react";
// import { Link, Navigate } from "react-router-dom";
// import { ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
// import { errMsg } from "../api";
// import { useAuth } from "../auth";
// import AuthThemeShell from "../components/AuthThemeShell";

// export default function Login() {
//   const { user, login } = useAuth();
//   const [username, setUsername] = useState("");
//   const [password, setPassword] = useState("");
//   const [show, setShow] = useState(false);
//   const [err, setErr] = useState("");
//   const [busy, setBusy] = useState(false);
//   if (user) return <Navigate to="/home" replace />;
//   const submit = async (e) => {
//     e.preventDefault(); setErr(""); setBusy(true);
//     try { await login(username.trim(), password); }
//     catch (ex) { setErr(errMsg(ex)); }
//     finally { setBusy(false); }
//   };
//   return <AuthThemeShell title="Welcome back." description="Sign in to pick up right where your conversations left off." eyebrow="SIGN IN TO MEETTASK">
//     <form onSubmit={submit} className="space-y-5">
//       <div><label className="mt-auth-label" htmlFor="login-identifier">Email or username</label><input id="login-identifier" className="mt-auth-input" value={username} onChange={e=>setUsername(e.target.value)} placeholder="you@example.com" autoComplete="username" autoFocus required /></div>
//       <div><div className="mb-2 flex items-center justify-between gap-3"><label className="mt-auth-label !mb-0" htmlFor="login-password">Password</label><Link to="/forgot-password" className="mt-nav-link text-xs">Forgot password?</Link></div><div className="relative"><input id="login-password" type={show ? "text" : "password"} className="mt-auth-input !pr-12" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required /><button type="button" onClick={()=>setShow(!show)} className="mt-password-toggle" aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff size={19}/> : <Eye size={19}/>}</button></div></div>
//       {err && <div role="alert" className="mt-auth-error">{err}</div>}
//       <button className="mt-auth-submit" type="submit" disabled={busy}>{busy ? "Signing in..." : "Sign in"}{!busy && <ArrowRight size={18}/>}</button>
//     </form>
//     <div className="mt-auth-note mt-6 flex gap-3"><LockKeyhole size={19} className="mt-0.5 shrink-0 text-[#7467E9]"/><p>One account for your own plans and every team you belong to.</p></div>
//     <p className="mt-6 text-center text-sm text-[#77728A]">New to MeetTask? <Link to="/signup" className="mt-nav-link font-bold">Create an account</Link></p>
//   </AuthThemeShell>;
// }

import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { errMsg } from "../api";
import { useAuth } from "../auth";
import AuthThemeShell from "../components/AuthThemeShell";

export default function Login() {
  const { user, login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const notice = useLocation().state?.notice;
  if (user) return <Navigate to="/home" replace />;
  const submit = async (e) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try { await login(username.trim(), password); }
    catch (ex) { setErr(errMsg(ex)); }
    finally { setBusy(false); }
  };
  return <AuthThemeShell title="Welcome back." description="Sign in to pick up right where your conversations left off." eyebrow="SIGN IN TO MEETTASK">
    {notice && <div role="alert" className="mt-auth-notice">{notice}</div>}
    <form onSubmit={submit} className="space-y-5">
      <div><label className="mt-auth-label" htmlFor="login-identifier">Email or username</label><input id="login-identifier" className="mt-auth-input" value={username} onChange={e=>setUsername(e.target.value)} placeholder="you@example.com" autoComplete="username" autoFocus required /></div>
      <div><div className="mb-2 flex items-center justify-between gap-3"><label className="mt-auth-label !mb-0" htmlFor="login-password">Password</label><Link to="/forgot-password" className="mt-nav-link text-xs">Forgot password?</Link></div><div className="relative"><input id="login-password" type={show ? "text" : "password"} className="mt-auth-input !pr-12" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required /><button type="button" onClick={()=>setShow(!show)} className="mt-password-toggle" aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff size={19}/> : <Eye size={19}/>}</button></div></div>
      {err && <div role="alert" className="mt-auth-error">{err}</div>}
      <button className="mt-auth-submit" type="submit" disabled={busy}>{busy ? "Signing in..." : "Sign in"}{!busy && <ArrowRight size={18}/>}</button>
    </form>
    <div className="mt-auth-note mt-6 flex gap-3"><LockKeyhole size={19} className="mt-0.5 shrink-0 text-[#7467E9]"/><p>One account for your own plans and every team you belong to.</p></div>
    <p className="mt-6 text-center text-sm text-[#77728A]">New to MeetTask? <Link to="/signup" className="mt-nav-link font-bold">Create an account</Link></p>
  </AuthThemeShell>;
}
