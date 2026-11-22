export function LogoMark({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className="shrink-0">
      <defs><linearGradient id="mt-logo-gradient" x1="5" y1="5" x2="59" y2="59" gradientUnits="userSpaceOnUse"><stop stopColor="#2F78BE"/><stop offset="1" stopColor="#1A4E83"/></linearGradient></defs>
      <rect width="64" height="64" rx="16" fill="url(#mt-logo-gradient)" />
      <path d="M16 17h31a5 5 0 0 1 5 5v17a5 5 0 0 1-5 5H30l-11 8v-8h-3a5 5 0 0 1-5-5V22a5 5 0 0 1 5-5Z" fill="#fff" />
      <path d="M20 26h23M20 32h15" stroke="#1F5C99" strokeWidth="3" strokeLinecap="round" />
      <circle cx="45" cy="43" r="12" fill="#D6F4E7" stroke="white" strokeWidth="2.5" />
      <path d="m39.5 43 3.6 3.4 7-8" stroke="#238B6A" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function Logo({ dark = false, size = 40, tagline = false }) {
  return <span className="inline-flex items-center gap-3 whitespace-nowrap"><LogoMark size={size}/><span className="leading-tight"><span className={`block text-[21px] font-extrabold tracking-[-.055em] ${dark ? 'text-white' : 'text-[#17233A]'}`}>meet<span className={dark ? 'text-[#7FB0DD]' : 'text-[#1F5C99]'}>task</span></span>{tagline && <span className={`mt-0.5 block text-[9px] font-semibold uppercase tracking-[.25em] ${dark ? 'text-slate-400' : 'text-[#8B96A8]'}`}>Intelligence</span>}</span></span>;
}