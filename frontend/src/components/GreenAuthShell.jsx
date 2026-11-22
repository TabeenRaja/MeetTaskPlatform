import React from 'react';
import { ArrowLeft, Check, ClipboardList, Mic2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import MeetTaskBrand from './MeetTaskBrand';
import '../styles/meetTaskPublic.css';

const heights = [9,17,23,13,30,38,26,14,20,9,27,40,20,12,26,37,23,13,17,29,41,19,15,30];
export function LiveWave({ small = false, muted = false }) {
  return <div className={`mt-live-wave ${small?'mt-live-wave-small':''} ${muted?'mt-live-wave-muted':''}`} aria-hidden="true">
    {heights.map((h, i) => <i key={i} style={{ '--wave-height':`${h}px`, '--wave-delay':`${-i*0.075}s` }} />)}
  </div>;
}

export function FormNotice({ type='error', children }) {
  if (!children) return null;
  return <div className={`mt-form-notice mt-form-notice-${type}`} role={type==='error'?'alert':'status'}>{children}</div>;
}

export default function GreenAuthShell({eyebrow, title, description, children, footer}) {
  return <div className="mt-public mt-auth-screen">
    <aside className="mt-auth-aside">
      <div className="mt-auth-aside-inner">
        <MeetTaskBrand light />
        <div className="mt-auth-aside-story">
          <div className="mt-eyebrow">CONVERSATIONS, MADE USEFUL</div>
          <h2>Good conversations.<br/><span>Great follow-through.</span></h2>
          <p>One calm space for the meetings you record, the decisions you make, and the tasks that come next.</p>
          <div className="mt-auth-preview">
            <div className="mt-auth-preview-top"><span className="mt-auth-preview-dot"/> Weekly catch-up <span className="mt-status">Captured</span></div>
            <div className="mt-auth-wave"><LiveWave /></div>
            <div className="mt-auth-preview-row"><div className="mt-auth-preview-icon"><ClipboardList size={17}/></div><div><strong>Meeting minutes</strong><small>Clear notes from real conversations</small></div><Check size={18} className="mt-success-icon"/></div>
            <div className="mt-auth-preview-row"><div className="mt-auth-preview-icon"><ArrowRight size={17}/></div><div><strong>Next steps</strong><small>Proposed tasks, ready for review</small></div><Check size={18} className="mt-success-icon"/></div>
          </div>
        </div>
        <div className="mt-auth-aside-foot"><Mic2 size={15}/> Record · Review · Move forward</div>
      </div>
    </aside>
    <main className="mt-auth-main">
      <div className="mt-auth-mobile-brand"><MeetTaskBrand /></div>
      <div className="mt-auth-form-wrap">
        <Link to="/" className="mt-back-link"><ArrowLeft size={16}/> Back to MeetTask</Link>
        <div className="mt-eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p className="mt-auth-description">{description}</p>
        {children}
        {footer && <div className="mt-auth-form-footer">{footer}</div>}
      </div>
    </main>
  </div>;
}
