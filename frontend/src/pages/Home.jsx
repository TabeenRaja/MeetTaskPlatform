import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, AudioLines, CalendarDays, Check, CheckCheck, CheckCircle2, ChevronDown, ClipboardCheck, Clock3, FileText, ListTodo, Mic2, Pause, Play, ShieldCheck, Square, Users, Zap } from 'lucide-react';
import { useAuth } from '../auth';


import { Logo } from '../components/Logo';
import '../styles/meetTaskPublic.css';
import '../styles/meettask-theme.css';
import '../styles/meettask-violet-home.css';



// Exact same animated bar concept used by the existing prototype.
const waveHeights = [9,17,23,13,30,38,26,14,20,9,27,40,20,12,26,37,23,13,17,29,41,19,15,30,17,26,12,34,22,16];
function LiveWave({ small = false, muted = false }) {
  return <div className={`mt-live-wave ${small?'mt-live-wave-small':''} ${muted?'mt-live-wave-muted':''}`} aria-hidden="true">
    {waveHeights.map((h, i) => <i key={i} style={{ '--wave-height':`${h}px`, '--wave-delay':`${-i*.075}s` }} />)}
  </div>;
}

const sampleTranscript = [
  'Sara: Let’s finalize the interface by Friday.',
  'Ali: I’ll prepare the demo for our review.',
  'Sara: Great. We can review both items together.'
];

function useReveals() {
  useEffect(() => {
    const elements = document.querySelectorAll('.mt-reveal');
    if (!('IntersectionObserver' in window)) { elements.forEach(el=>el.classList.add('mt-in-view')); return; }
    const observer = new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('mt-in-view');observer.unobserve(e.target);}}),{threshold:.12,rootMargin:'0px 0px -30px 0px'});
    elements.forEach(el=>observer.observe(el));
    return ()=>observer.disconnect();
  }, []);
}
function IconBox({Icon, shade='mint'}) {return <span className={`mt-icon-box mt-icon-box-${shade}`}><Icon size={23} strokeWidth={1.8}/></span>}

function RecordingDemo() {
  const [mode,setMode] = useState('ready');
  const [seconds,setSeconds] = useState(0);
  const [line,setLine] = useState(0);
  const intervalRef = useRef(null);
  useEffect(()=>{
    if(mode!=='recording') return;
    intervalRef.current = window.setInterval(()=>setSeconds(s=>s+1),1000);
    return ()=>window.clearInterval(intervalRef.current);
  },[mode]);
  useEffect(()=>{
    if(mode!=='recording') return;
    const id=window.setInterval(()=>setLine(n=>Math.min(n+1,sampleTranscript.length)),2400);
    return ()=>window.clearInterval(id);
  },[mode]);
  function start() {setSeconds(0);setLine(0);setMode('recording')}
  function stop() {setMode('captured');setLine(sampleTranscript.length)}
  function showNotes() {setMode('notes');setLine(sampleTranscript.length)}
  const stamp=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
  return <div className="mt-recording-window mt-reveal">
    <div className="mt-window-top"><div className="mt-window-name"><Mic2 size={16}/> Team catch-up <span>/ Meeting preview</span></div><div className={`mt-window-state ${mode==='recording'?'mt-window-state-live':''}`}><span/>{mode==='ready'?'Ready':mode==='recording'?'Recording':mode==='notes'?'Notes generated':'Captured'}</div></div>
    <div className="mt-recording-body">
      <div className="mt-recording-status"><span className="mt-recording-symbol"><AudioLines size={28}/></span><h3>{mode==='ready'?'Ready when you are':mode==='recording'?'Capturing your conversation':mode==='notes'?'From audio to action':'Recording complete'}</h3><p>{mode==='notes'?'A draft summary and action items are ready to review.':mode==='ready'?'Your ideas deserve a clear next step.':'This preview simulates an in-person meeting recording.'}</p></div>
      <div className={`mt-wave-wrap ${mode==='recording'?'is-recording':''}`}><LiveWave muted={mode==='notes'}/></div>
      <div className="mt-recording-timer" aria-live="off">{stamp}</div>
      <div className="mt-demo-controls">
        {mode!=='recording'&&<button className="mt-primary" onClick={start}><Play size={16} fill="currentColor"/>{mode==='ready'?'Start demo recording':'Record again'}</button>}
        {mode==='recording'&&<button className="mt-primary" onClick={stop}><Square size={14} fill="currentColor"/> Stop recording</button>}
        <button className="mt-outline" onClick={showNotes} disabled={mode==='ready'||mode==='recording'}><FileText size={17}/> Generate notes</button>
      </div>
      <div className="mt-demo-transcript" aria-live="polite">{mode==='notes'?<div className="mt-generated-note"><strong>Meeting minutes — Draft</strong><p>The team agreed to finalize the interface and prepare the demo for review.</p><div><CheckCircle2 size={16}/> Finalize the interface — Sara</div><div><CheckCircle2 size={16}/> Prepare the demo — Ali</div><small>Proposed action items · Awaiting Team Lead approval</small></div>:line===0?<span className="mt-transcript-placeholder">A short example transcript will appear as the recording progresses…</span>:sampleTranscript.slice(0,line).map((t,i)=><p key={i}>{t}</p>)}</div>
    </div>
  </div>;
}

const steps=[
  {index:'01',Icon:Mic2,title:'Capture the conversation',text:'Record an in-person meeting, or upload an existing audio file.',shade:'lav'},
  {index:'02',Icon:FileText,title:'Understand what matters',text:'Get a transcript, meeting minutes, and clear proposed action items.',shade:'mint'},
  {index:'03',Icon:ShieldCheck,title:'Review with confidence',text:'A Team Lead reviews the outcomes before tasks become active.',shade:'peach'},
  {index:'04',Icon:ListTodo,title:'Keep work moving',text:'Assign responsibilities, follow progress, and see what gets done.',shade:'blue'},
];

export default function Home() {
  useReveals();
    const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const [endStep, setEndStep] = useState(0);
  const {user}=useAuth();
  const startUrl=user?'/home':'/signup';
  return <div className="mt-public mt-landing-page">
  <header className={`mt-site-header ${scrolled ? "is-scrolled" : ""}`}><div className="mt-site-header-inner">
  <Link to="/" aria-label="MeetTask home"><Logo size={38}/></Link>
  <nav className="mt-site-nav" aria-label="Main navigation"><a href="#how">How it works</a><a href="#recording">See it in action</a><a href="#why">Why MeetTask</a></nav>
  <div className="mt-site-actions">{!user&&<Link to="/login" className="mt-nav-link">Log in</Link>}<Link to={startUrl} className="mt-nav-pill">{user?'My workspace':'Get started'} <ArrowRight size={14}/></Link></div>
</div></header>

    <section className="mt-hero" id="top"><div className="mt-container mt-hero-layout"><div className="mt-hero-copy mt-reveal"><span className="mt-kicker"><span className="mt-pulse-dot"/> MEETING INTELLIGENCE, MADE SIMPLE</span><h1>Great meetings.<br/><span>Clear next steps.</span></h1><p>Capture the conversation, turn it into thoughtful meeting minutes, and keep the work moving—all in one welcoming space.</p><div className="mt-hero-actions"><Link className="mt-primary" to={startUrl}>Start with MeetTask <ArrowRight size={18}/></Link><a className="mt-outline" href="#recording">Watch the workflow <ChevronDown size={17}/></a></div><div className="mt-hero-foot"><span/><span>Made for real conversations and real teams</span></div></div>
    <div className="mt-hero-visual mt-reveal"><div className="mt-hero-halo"/><div className="mt-hero-preview"><div className="mt-preview-head"><span className="mt-dot-trio"><i/><i/><i/></span><span>Meeting overview</span><span className="mt-status">Processed</span></div><div className="mt-preview-meeting"><div className="mt-preview-icon"><AudioLines size={21}/></div><div><strong>Weekly product sync</strong><small>Meeting minutes · Example preview</small></div></div><LiveWave/><div className="mt-preview-divider"/><p className="mt-preview-label">PROPOSED ACTION ITEMS</p><div className="mt-preview-task"><span><Check size={16}/></span> Refine the onboarding flow <small>Sara</small></div><div className="mt-preview-task"><span><Check size={16}/></span> Prepare the project demo <small>Ali</small></div><div className="mt-preview-bottom"><ShieldCheck size={17}/> Pending Team Lead approval</div></div><div className="mt-hero-float mt-hero-float-top"><FileText size={18}/> Minutes are ready to review</div><div className="mt-hero-float mt-hero-float-bottom"><CheckCircle2 size={18}/> Every next step, accounted for</div></div></div><a href="#how" className="mt-scroll-cue">SCROLL TO EXPLORE <span>↓</span></a></section>

    <div className="mt-marquee" aria-hidden="true"><div>RECORD <span>·</span> TRANSCRIBE <span>·</span> REVIEW <span>·</span> ASSIGN <span>·</span> TRACK <span>·</span> RECORD <span>·</span> TRANSCRIBE <span>·</span> REVIEW <span>·</span> ASSIGN <span>·</span> TRACK <span>·</span></div></div>

    <section className="mt-section mt-container" id="how"><div className="mt-section-intro mt-reveal"><div className="mt-eyebrow">A SIMPLE, THOUGHTFUL WORKFLOW</div><h2>From conversation <span>to completion.</span></h2><p>Four connected steps help make sure the best ideas don't disappear when the meeting ends.</p></div><div className="mt-steps-grid">{steps.map((s,i)=><article className="mt-step-card mt-reveal" key={s.index} style={{transitionDelay:`${i*95}ms`}}><div className="mt-step-header"><IconBox Icon={s.Icon} shade={s.shade}/><span>{s.index} / 04</span></div><h3>{s.title}</h3><p>{s.text}</p></article>)}</div></section>

    <section className="mt-feature-section mt-feature-section-mint" id="recording"><div className="mt-container mt-feature-grid"><div className="mt-feature-copy mt-reveal"><div className="mt-eyebrow">01 / CAPTURE</div><h2>Press record.<br/><span>Let ideas flow.</span></h2><p>Great conversations move fast. Capture them and let MeetTask help make sense of the important moments.</p><div className="mt-feature-points"><div><Mic2 size={19}/> Record a meeting or import audio</div><div><AudioLines size={19}/> Follow the recording as it unfolds</div><div><FileText size={19}/> Turn the conversation into draft notes</div></div><span className="mt-feature-fine">Interactive simulation — your microphone is not used.</span></div><RecordingDemo/></div></section>

    <section className="mt-feature-section" id="understand"><div className="mt-container mt-feature-grid mt-feature-grid-reverse"><div className="mt-notes-visual mt-reveal"><div className="mt-notes-top"><span className="mt-dot-trio"><i/><i/><i/></span><small>meetTask / meeting summary</small></div><div className="mt-notes-content"><span className="mt-pill">MEETING INTELLIGENCE</span><h3>Product planning</h3><p>The team discussed the release timeline, upcoming deliverables, and shared responsibilities.</p><div className="mt-note-two-up"><div><span>Proposed actions</span><strong>04</strong></div><div><span>Decisions captured</span><strong>02</strong></div></div><div className="mt-notes-audio"><AudioLines size={21}/><div><strong>Audio processed</strong><LiveWave small/></div><span className="mt-status">Complete</span></div></div></div><div className="mt-feature-copy mt-reveal"><div className="mt-eyebrow">02 / UNDERSTAND</div><h2>Make sense of it.<br/><span>Keep what matters.</span></h2><p>MeetTask generates a transcript, organized meeting minutes, and proposed action items, so the conversation has a useful record.</p><div className="mt-feature-points"><div><Check size={19}/> Transcript and organized meeting minutes</div><div><Check size={19}/> Decisions and proposed action items</div><div><Check size={19}/> Local AI-powered text processing</div></div></div></div></section>

    <section className="mt-feature-section mt-feature-section-soft" id="review"><div className="mt-container mt-feature-grid"><div className="mt-feature-copy mt-reveal"><div className="mt-eyebrow">03 / REVIEW</div><h2>AI suggests.<br/><span>You decide.</span></h2><p>Good teamwork needs clarity. A Team Lead reviews proposed outcomes before tasks are assigned and become active.</p><div className="mt-feature-points"><div><ShieldCheck size={19}/> Review and refine meeting outcomes</div><div><Users size={19}/> Confirm owners and responsibilities</div><div><CheckCircle2 size={19}/> Approve work before it goes live</div></div></div><div className="mt-approval-scene mt-reveal"><div className="mt-approval-window"><div className="mt-approval-title"><ShieldCheck size={18}/> Team Lead review <span>Awaiting review</span></div><h3>Product planning meeting</h3><div className="mt-approval-item"><span className="mt-approval-tick"><Check size={15}/></span><div><strong>Finalize the onboarding design</strong><small>Suggested assignee · Sara</small></div></div><div className="mt-approval-item"><span className="mt-approval-tick"><Check size={15}/></span><div><strong>Prepare the demo presentation</strong><small>Suggested assignee · Ali</small></div></div><div className="mt-approval-actions"><span className="mt-primary">Approve outcomes <Check size={15}/></span><span className="mt-outline">Review details</span></div></div></div></div></section>

    <section className="mt-feature-section" id="track"><div className="mt-container mt-feature-grid mt-feature-grid-reverse"><div className="mt-board-preview mt-reveal"><div className="mt-board-title"><strong>Team task board</strong><span>4 active tasks</span></div><div className="mt-board-cols"><div><h4>To do <span>2</span></h4><article><i/>Write release notes<small>Sara · Friday</small></article><article><i/>Review onboarding<small>Ali · Monday</small></article></div><div><h4>In progress <span>1</span></h4><article><i/>Polish meeting UI<small>Design · This week</small></article></div><div><h4>Done <span>1</span></h4><article><i/>Finalize requirements<small>Completed</small></article></div></div></div><div className="mt-feature-copy mt-reveal"><div className="mt-eyebrow">04 / TRACK</div><h2>From next steps<br/><span>to done.</span></h2><p>Follow the work that came out of a conversation without losing the context behind it.</p><div className="mt-feature-points"><div><ListTodo size={19}/> Clear task ownership</div><div><Clock3 size={19}/> Due dates and progress updates</div><div><CheckCheck size={19}/> A shared view of what's finished</div></div></div></div></section>

    <section className="mt-container mt-bottom-section mt-reveal" id="why">
      <div className="mt-bottom-panel mt-end-experience">
        <div className="mt-end-copy">
          <div className="mt-eyebrow">ONE PLACE FOR WHAT COMES NEXT</div>
          <h2>Meetings are the beginning.<br/><span>Make the follow-through count.</span></h2>
          <p>Record, review, organize, and move forward—together.</p>
          <Link className="mt-primary mt-bottom-cta" to={startUrl}>Explore MeetTask <ArrowRight size={18}/></Link>
        </div>
        <div className="mt-end-preview" aria-label="Interactive meeting workflow preview">
          <div className="mt-end-window-top"><span className="mt-end-dots"><i/><i/><i/></span><span>MeetTask / Workflow preview</span><span className="mt-end-live"><span/> Interactive</span></div>
          <div className="mt-end-progress" aria-hidden="true"><span style={{width:`${(endStep+1)/3*100}%`}} /></div>
          <div className="mt-end-stage" key={endStep}>
            <div className="mt-end-stage-icon">{endStep===0?<AudioLines size={23}/>:endStep===1?<ShieldCheck size={23}/>:<CheckCircle2 size={23}/>}</div>
            <div className="mt-end-stage-title">{['Conversation captured','Ready for review','Progress made'][endStep]}</div>
            <div className="mt-end-stage-sub">{['Your ideas are recorded, not forgotten.','Proposed actions remain under your control.','Everyone can see what happens next.'][endStep]}</div>
            {endStep===0?<div className="mt-end-wave" aria-hidden="true">{waveHeights.slice(0,23).map((h,i)=><i key={i} style={{'--wave-height':`${h}px`,'--wave-delay':`${-i*.08}s`}} />)}</div>:
              endStep===1?<div className="mt-end-result"><span><FileText size={16}/> Draft meeting minutes</span><span><ShieldCheck size={16}/> Team Lead approval</span></div>:
              <div className="mt-end-result"><span><CheckCircle2 size={16}/> Requirements finalized</span><span><CheckCircle2 size={16}/> Demo preparation underway</span></div>}
          </div>
          <div className="mt-end-tabs" role="group" aria-label="Explore meeting workflow stages">
            {['01 Record','02 Review','03 Complete'].map((label,i)=><button key={label} type="button" aria-pressed={endStep===i} className={endStep===i?'is-active':''} onClick={()=>setEndStep(i)}>{label}</button>)}
          </div>
        </div>
      </div>
    </section>
   <footer className="mt-site-footer"><div className="mt-site-footer-inner"><p>Thoughtful meeting intelligence, designed for real teams.</p><span>© {new Date().getFullYear()} MeetTask. From conversations to action.</span></div></footer>
  </div>;
}
