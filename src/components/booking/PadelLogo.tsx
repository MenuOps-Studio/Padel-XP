export function PadelLogo() {
  return (
    <div className="flex items-center gap-2" aria-label="Padel XP">
      <svg
        aria-hidden="true"
        className="h-9 w-9 shrink-0"
        viewBox="0 0 42 42"
        fill="none"
      >
        <g transform="rotate(-34 18 19)">
          <rect x="13" y="4" width="11" height="16" rx="5.5" className="fill-primary" />
          <path d="M18.5 19.5V31" className="stroke-primary" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="17" cy="9" r="1" className="fill-card" />
          <circle cx="20.5" cy="13" r="1" className="fill-card" />
        </g>
        <g transform="rotate(36 24 20)">
          <rect x="19" y="5" width="11" height="16" rx="5.5" className="fill-charcoal" />
          <path d="M24.5 20.5V32" className="stroke-charcoal" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="23" cy="10" r="1" className="fill-card" />
          <circle cx="27" cy="14" r="1" className="fill-card" />
        </g>
        <circle cx="31.5" cy="30.5" r="5.5" className="fill-padel-yellow" />
        <path d="M28 27.5C31 29 33 31.5 34 34" className="stroke-padel-yellow-foreground/60" strokeWidth="0.8" />
      </svg>
      <div className="font-display text-[1.55rem] leading-none tracking-[-0.075em]">
        <span className="font-extrabold italic text-primary">padel</span>
        <span className="ml-0.5 font-medium text-charcoal">xp</span>
      </div>
    </div>
  );
}
