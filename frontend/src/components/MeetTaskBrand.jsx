import React from 'react';
import { Link } from 'react-router-dom';
import '../styles/meetTaskPublic.css';

export default function MeetTaskBrand({ compact = false, to = '/', light = false }) {
  return (
    <Link className={`mt-brand ${light ? 'mt-brand-light' : ''}`} to={to} aria-label="MeetTask home">
      <svg className="mt-brand-mark" viewBox="0 0 56 56" fill="none" aria-hidden="true">
        <rect x="5" y="5" width="46" height="46" rx="16" fill="#177F61" />
        <path d="M16 19h24M16 26h15" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M17 34h10" stroke="#BCEBD3" strokeWidth="3.4" strokeLinecap="round" />
        <circle cx="36.5" cy="36.5" r="10.5" fill="#D5F5E3" stroke="#177F61" strokeWidth="2.2" />
        <path d="m31.8 36.3 3.2 3.1 6-6.6" stroke="#177F61" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {!compact && <span>meet<span className="mt-brand-accent">task</span></span>}
    </Link>
  );
}
