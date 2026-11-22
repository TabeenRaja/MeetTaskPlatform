import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, ArrowRight, Mic, ShieldCheck } from "lucide-react";
import { Logo } from "./Logo";
import { MeetingStage, PipelineSteps, Ripples, useStageClock } from "./Meetinganimation";
import "../styles/meettask-theme.css";

const STEPS = [
  [Mic, "Capture", "Meeting recording"],
  [ShieldCheck, "Review", "Team Lead approval"],
  [ArrowRight, "Deliver", "Actionable tasks"],
];

/** Presentation only: the meeting animation is your original Meetinganimation component. */
export default function AuthThemeShell({ children, title, description, eyebrow = "YOUR MEETTASK ACCOUNT" }) {
  const [stage, setStage] = useStageClock();
  const { pathname } = useLocation();
  return (
    <div className="mt-auth min-h-screen lg:grid lg:grid-cols-[48fr_52fr]">
      <aside className="mt-auth-visual relative flex flex-col justify-between overflow-hidden px-6 py-7 text-white sm:px-10 lg:min-h-screen lg:px-12 lg:py-10">
        <Ripples />
        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link to="/" aria-label="MeetTask home" className="rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-300"><Logo dark size={43}/></Link>
          <Link to="/" className="mt-toplink inline-flex items-center gap-2 text-xs font-semibold text-[#CCC8E9] transition hover:text-white"><ArrowLeft size={15}/> Home</Link>
        </div>
        <div className="relative z-10 mx-auto my-auto w-full max-w-[640px] py-10 lg:py-7">
          <span className="mt-auth-kicker">FROM DISCUSSION TO DELIVERY</span>
          <h1 className="mt-auth-headline mt-5 font-extrabold leading-[1.04] tracking-[-.065em]">Clarity after<br/>the <span className="text-[#BAAFFC]">conversation.</span></h1>
          <p className="mt-5 max-w-lg text-[15px] leading-7 text-[#C8CAE0]">Record meaningful conversations, review meeting minutes, and keep every next step in motion.</p>
          <div className="mt-auth-animation mt-8">
            <PipelineSteps steps={STEPS} stage={stage} onSelect={setStage}/>
            <MeetingStage stage={stage} className="mt-5 max-w-xl"/>
          </div>
        </div>
       
      </aside>
      <section className="mt-auth-formside flex min-h-[600px] flex-col">
        <header className="mt-auth-form-header flex items-center justify-between gap-3 px-6 py-6 sm:px-10 lg:px-14">
          <span className="text-xs font-semibold text-[#938DA9]">MEETTASK / {pathname === '/login' ? 'SIGN IN' : pathname === '/signup' ? 'SIGN UP' : 'RECOVERY'}</span>
          <div className="flex items-center gap-3 text-xs font-bold">
            {pathname !== '/login' && <Link className="mt-nav-link" to="/login">Log in</Link>}
            {pathname !== '/signup' && <Link className="mt-nav-pill" to="/signup">Get started <ArrowRight size={13}/></Link>}
          </div>
        </header>
        <div className="flex flex-1 items-center justify-center px-6 pb-10 pt-6 sm:px-10 lg:px-14">
          <div className="mt-auth-form-content w-full max-w-[450px]">
            <p className="mt-auth-eyebrow">{eyebrow}</p>
            <h2 className="mt-3 text-[clamp(32px,3vw,43px)] font-extrabold tracking-[-.055em] text-[#25223E]">{title}</h2>
            <p className="mt-2 text-sm leading-7 text-[#77728A]">{description}</p>
            <div className="mt-8">{children}</div>
          </div>
        </div>
      <footer className="mt-site-footer"><div className="mt-site-footer-inner" style={{width:"min(450px,calc(100% - 48px))",justifyContent:"center"}}><span>© {new Date().getFullYear()} MeetTask · From conversations to action.</span></div></footer>
      </section>
    </div>
  );
}
