// // import { useState } from "react";
// // import { Link, Navigate, useNavigate } from "react-router-dom";
// // import { ArrowRight, Mic, ShieldCheck } from "lucide-react";
// // import { api, errMsg } from "../api";
// // import { useAuth } from "../auth";
// // import { Logo } from "../components/Logo";
// // import {
// //   MeetingStage,
// //   PipelineSteps,
// //   Ripples,
// //   useStageClock,
// // } from "../components/Meetinganimation";

// // const STEPS = [
// //   [Mic, "Capture", "Private meeting record"],
// //   [ShieldCheck, "Review", "Team Lead approval"],
// //   [ArrowRight, "Deliver", "Accountable tasks"],
// // ];

// // const input =
// //   "h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10";

// // export default function Signup() {
// //   const nav = useNavigate();
// //   const { user } = useAuth();
// //   const [stage, setStage] = useStageClock();
// //   const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
// //   const [showPassword, setShowPassword] = useState(false);
// //   const [showConfirm, setShowConfirm] = useState(false);
// //   const [busy, setBusy] = useState(false);
// //   const [error, setError] = useState("");

// //   if (user) return <Navigate to="/" replace />;

// //   const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

// //   const submit = async (e) => {
// //     e.preventDefault();
// //     setError("");
// //     if (!form.name.trim()) return setError("Enter your full name.");
// //     if (form.password !== form.confirm) return setError("Passwords do not match.");
// //     if (form.password.length < 8) return setError("Use at least 8 characters.");
// //     setBusy(true);
// //     try {
// //       await api.post("/auth/register/", {
// //         name: form.name.trim(),
// //         email: form.email.trim().toLowerCase(),
// //         password: form.password,
// //       });
// //       nav("/login", { replace: true, state: { notice: "Account created. Please sign in." } });
// //     } catch (ex) {
// //       setError(errMsg(ex));
// //     } finally {
// //       setBusy(false);
// //     }
// //   };

// //   return (
// //     <div className="grid min-h-screen lg:grid-cols-[46fr_54fr]">
// //       {/* Identical brand panel to Login.jsx */}
// //       <aside className="relative hidden flex-col justify-between overflow-hidden bg-navy-900 p-12 text-white lg:flex">
// //         <div className="pointer-events-none absolute -right-[440px] top-[6%] h-[900px] w-[900px] rounded-full bg-white/[0.025] ring-1 ring-white/5" />
// //         <div className="pointer-events-none absolute -right-[320px] top-[16%] h-[660px] w-[660px] rounded-full bg-white/[0.03] ring-1 ring-white/5" />
// //         <Ripples />

// //         <div className="lm-in relative"><Logo dark /></div>

// //         <div className="relative">
// //           <p className="lm-in font-mono text-xs uppercase tracking-[0.2em] text-slate-400" style={{ "--delay": "0.05s" }}>
// //             From discussion to delivery
// //           </p>
// //           <h1
// //             className="lm-in mt-5 font-semibold leading-[0.98] tracking-[-0.04em]"
// //             style={{ fontSize: "clamp(2.75rem, 4.4vw, 5.25rem)", "--delay": "0.15s" }}
// //           >
// //             Clarity after<br />the conversation.
// //           </h1>
// //           <p className="lm-in mt-6 max-w-lg text-lg leading-8 text-slate-300" style={{ "--delay": "0.3s" }}>
// //             Capture meetings, review action items, and assign tasks with clear owners and deadlines.
// //           </p>
// //           <div className="lm-in mt-9" style={{ "--delay": "0.45s" }}>
// //             <PipelineSteps steps={STEPS} stage={stage} onSelect={setStage} />
// //             <MeetingStage stage={stage} className="mt-5 max-w-xl" />
// //           </div>
// //         </div>

// //         <div className="relative flex items-center gap-2 border-t border-white/10 pt-5 text-xs text-slate-400">
// //           <ShieldCheck size={14} /> Private to your team <span>·</span> Secure sign-in
// //         </div>
// //       </aside>

// //       {/* Signup form has the same right-side proportions and input styling as Login.jsx */}
// //       <main className="flex items-center justify-center bg-[#f8f9fb] px-6 py-10">
// //         <div className="w-full max-w-[490px]">
// //           <div className="mb-8 lg:hidden"><Logo /></div>
// //           <h2 className="lm-in text-4xl font-semibold tracking-tight text-navy-900" style={{ "--delay": "0.18s" }}>
// //             Create your account
// //           </h2>
// //           <p className="lm-in mt-2 text-sm text-slate-500" style={{ "--delay": "0.26s" }}>
// //             Start your own team or join a team you’ve been invited to.
// //           </p>

// //           <form onSubmit={submit} className="lm-in mt-8 space-y-4" style={{ "--delay": "0.34s" }}>
// //             <div>
// //               <label htmlFor="signup-name" className="mb-2 block text-sm font-medium text-slate-700">Full name</label>
// //               <input id="signup-name" className={input} autoComplete="name" value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Your full name" required autoFocus />
// //             </div>
// //             <div>
// //               <label htmlFor="signup-email" className="mb-2 block text-sm font-medium text-slate-700">Email</label>
// //               <input id="signup-email" className={input} type="email" autoComplete="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="you@example.com" required />
// //             </div>
// //             <div>
// //               <label htmlFor="signup-password" className="mb-2 block text-sm font-medium text-slate-700">Password</label>
// //               <div className="relative">
// //                 <input id="signup-password" className={`${input} pr-16`} type={showPassword ? "text" : "password"} autoComplete="new-password" value={form.password} onChange={(e) => update("password", e.target.value)} minLength={8} required />
// //                 <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 hover:text-brand">
// //                   {showPassword ? "Hide" : "Show"}
// //                 </button>
// //               </div>
// //             </div>
// //             <div>
// //               <label htmlFor="signup-confirm" className="mb-2 block text-sm font-medium text-slate-700">Confirm password</label>
// //               <div className="relative">
// //                 <input id="signup-confirm" className={`${input} pr-16`} type={showConfirm ? "text" : "password"} autoComplete="new-password" value={form.confirm} onChange={(e) => update("confirm", e.target.value)} minLength={8} required />
// //                 <button type="button" onClick={() => setShowConfirm((v) => !v)} aria-label={showConfirm ? "Hide confirmation password" : "Show confirmation password"} className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 hover:text-brand">
// //                   {showConfirm ? "Hide" : "Show"}
// //                 </button>
// //               </div>
// //             </div>
// //             {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
// //             <button type="submit" disabled={busy} className="flex h-[52px] w-full items-center justify-center gap-2 rounded-lg bg-brand text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60">
// //               {busy ? "Creating account..." : "Create account"}
// //               {!busy && <ArrowRight size={18} />}
// //             </button>
// //           </form>
// //           <p className="lm-in mt-6 text-center text-sm text-slate-600" style={{ "--delay": "0.5s" }}>
// //             Already have an account? <Link to="/login" className="font-semibold text-brand hover:underline">Sign in</Link>
// //           </p>
// //         </div>
// //       </main>
// //     </div>
// //   );
// // }


// import { useState } from "react";
// import { Link, Navigate, useNavigate } from "react-router-dom";
// import { ArrowRight, Eye, EyeOff } from "lucide-react";
// import { api, errMsg } from "../api";
// import { useAuth } from "../auth";
// import AuthThemeShell from "../components/AuthThemeShell";

// export default function Signup() {
//   const nav = useNavigate();
//   const { user } = useAuth();
//   const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
//   const [showPassword, setShowPassword] = useState(false);
//   const [showConfirm, setShowConfirm] = useState(false);
//   const [busy, setBusy] = useState(false);
//   const [error, setError] = useState("");
//   if (user) return <Navigate to="/home" replace />;
//   const update=(field,value)=>setForm(current=>({...current,[field]:value}));
//   const submit=async(e)=>{
//     e.preventDefault(); setError("");
//     if (!form.name.trim()) return setError("Enter your full name.");
//     if (form.password !== form.confirm) return setError("Passwords do not match.");
//     if (form.password.length < 8) return setError("Use at least 8 characters.");
//     setBusy(true);
//     try {
//       await api.post("/auth/register/", { name:form.name.trim(), email:form.email.trim().toLowerCase(), password:form.password });
//       nav("/login", { replace:true, state:{ notice:"Account created. Please sign in." } });
//     } catch(ex) { setError(errMsg(ex)); } finally { setBusy(false); }
//   };
//   return <AuthThemeShell title="Make room for ideas." description="Create your account to start a team or join one you've been invited to." eyebrow="LET'S GET STARTED">
//     <form onSubmit={submit} className="space-y-4">
//       <div><label htmlFor="signup-name" className="mt-auth-label">Full name</label><input id="signup-name" className="mt-auth-input" autoComplete="name" value={form.name} onChange={e=>update('name',e.target.value)} placeholder="Your full name" required autoFocus /></div>
//       <div><label htmlFor="signup-email" className="mt-auth-label">Email address</label><input id="signup-email" className="mt-auth-input" type="email" autoComplete="email" value={form.email} onChange={e=>update('email',e.target.value)} placeholder="you@example.com" required /></div>
//       <div><label htmlFor="signup-password" className="mt-auth-label">Password</label><div className="relative"><input id="signup-password" className="mt-auth-input !pr-12" type={showPassword?'text':'password'} autoComplete="new-password" value={form.password} onChange={e=>update('password',e.target.value)} minLength={8} required/><button type="button" className="mt-password-toggle" aria-label={showPassword?'Hide password':'Show password'} onClick={()=>setShowPassword(v=>!v)}>{showPassword?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></div>
//       <div><label htmlFor="signup-confirm" className="mt-auth-label">Confirm password</label><div className="relative"><input id="signup-confirm" className="mt-auth-input !pr-12" type={showConfirm?'text':'password'} autoComplete="new-password" value={form.confirm} onChange={e=>update('confirm',e.target.value)} minLength={8} required/><button type="button" className="mt-password-toggle" aria-label={showConfirm?'Hide password':'Show password'} onClick={()=>setShowConfirm(v=>!v)}>{showConfirm?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></div>
//       {error && <div role="alert" className="mt-auth-error">{error}</div>}
//       <button type="submit" disabled={busy} className="mt-auth-submit">{busy?'Creating your account...':'Create account'}{!busy&&<ArrowRight size={18}/>}</button>
//     </form>
//     <p className="mt-6 text-center text-sm text-[#77728A]">Already have an account? <Link className="mt-nav-link font-bold" to="/login">Sign in</Link></p>
//   </AuthThemeShell>;
// }

import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { api, errMsg } from "../api";
import { useAuth } from "../auth";
import AuthThemeShell from "../components/AuthThemeShell";

export default function Signup() {
  const nav = useNavigate();
  const { user } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (user) return <Navigate to="/home" replace />;
  const update=(field,value)=>setForm(current=>({...current,[field]:value}));
  const submit=async(e)=>{
    e.preventDefault(); setError("");
    if (!form.name.trim()) return setError("Enter your full name.");
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    if (form.password.length < 8) return setError("Use at least 8 characters.");
    setBusy(true);
    try {
      await api.post("/auth/register/", { name:form.name.trim(), email:form.email.trim().toLowerCase(), password:form.password });
      nav("/login", { replace:true, state:{ notice:"Account created. Please sign in." } });
    } catch(ex) { setError(errMsg(ex)); } finally { setBusy(false); }
  };
  return <AuthThemeShell title="Make room for ideas." description="Create your account to start a team or join one you've been invited to." eyebrow="LET'S GET STARTED">
    <form onSubmit={submit} className="space-y-4">
      <div><label htmlFor="signup-name" className="mt-auth-label">Full name</label><input id="signup-name" className="mt-auth-input" autoComplete="name" value={form.name} onChange={e=>update('name',e.target.value)} placeholder="Your full name" required autoFocus /></div>
      <div><label htmlFor="signup-email" className="mt-auth-label">Email address</label><input id="signup-email" className="mt-auth-input" type="email" autoComplete="email" value={form.email} onChange={e=>update('email',e.target.value)} placeholder="you@example.com" required /></div>
      <div><label htmlFor="signup-password" className="mt-auth-label">Password</label><div className="relative"><input id="signup-password" className="mt-auth-input !pr-12" type={showPassword?'text':'password'} autoComplete="new-password" value={form.password} onChange={e=>update('password',e.target.value)} minLength={8} required/><button type="button" className="mt-password-toggle" aria-label={showPassword?'Hide password':'Show password'} onClick={()=>setShowPassword(v=>!v)}>{showPassword?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></div>
      <div><label htmlFor="signup-confirm" className="mt-auth-label">Confirm password</label><div className="relative"><input id="signup-confirm" className="mt-auth-input !pr-12" type={showConfirm?'text':'password'} autoComplete="new-password" value={form.confirm} onChange={e=>update('confirm',e.target.value)} minLength={8} required/><button type="button" className="mt-password-toggle" aria-label={showConfirm?'Hide password':'Show password'} onClick={()=>setShowConfirm(v=>!v)}>{showConfirm?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></div>
      {error && <div role="alert" className="mt-auth-error">{error}</div>}
      <button type="submit" disabled={busy} className="mt-auth-submit">{busy?'Creating your account...':'Create account'}{!busy&&<ArrowRight size={18}/>}</button>
    </form>
    <p className="mt-6 text-center text-sm text-[#77728A]">Already have an account? <Link className="mt-nav-link font-bold" to="/login">Sign in</Link></p>
  </AuthThemeShell>;
}
