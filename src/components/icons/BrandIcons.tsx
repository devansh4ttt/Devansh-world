export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="7" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M9.5 22V10h4.2c3.2 0 5.3 2.4 5.3 6s-2.1 6-5.3 6H9.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M22 10v12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
    </svg>
  );
}

export function ChevronIcon({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ transform: direction === 'right' ? 'translateX(1px)' : 'translateX(-1px)' }}
    >
      {direction === 'left' ? (
        <path d="M14.5 5.5L8 12l6.5 6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M9.5 5.5L16 12l-6.5 6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

export function OpticsIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="3.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function SunMoonMorphIcon() {
  return (
    <svg className="sun-moon-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <defs>
        <mask id="dmSunMoonMask">
          <rect x="0" y="0" width="24" height="24" fill="white" />
          <circle className="moon-cutout" cx="16.5" cy="8.5" r="5.5" fill="black" />
        </mask>
      </defs>
      <circle className="sun-core" cx="12" cy="12" r="5.2" fill="currentColor" mask="url(#dmSunMoonMask)" />
      <g className="sun-rays" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
        <line x1="12" y1="2.2" x2="12" y2="4.4" />
        <line x1="12" y1="19.6" x2="12" y2="21.8" />
        <line x1="2.2" y1="12" x2="4.4" y2="12" />
        <line x1="19.6" y1="12" x2="21.8" y2="12" />
        <line x1="5.1" y1="5.1" x2="6.6" y2="6.6" />
        <line x1="17.4" y1="17.4" x2="18.9" y2="18.9" />
        <line x1="18.9" y1="5.1" x2="17.4" y2="6.6" />
        <line x1="6.6" y1="17.4" x2="5.1" y2="18.9" />
      </g>
    </svg>
  );
}

export function GalleryModeMorphIcon({ mode }: { mode: 'coverflow' | 'masonry' }) {
  return (
    <svg
      className="gallery-morph-svg"
      data-mode={mode}
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect className="gm-rect gm-r1" x="8" y="4" width="8" height="16" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <rect className="gm-rect gm-r2" x="2.5" y="6.5" width="3.5" height="11" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
      <rect className="gm-rect gm-r3" x="18" y="6.5" width="3.5" height="11" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
      <rect className="gm-rect gm-r4" x="10.5" y="10.5" width="3" height="3" rx="1" fill="currentColor" />
    </svg>
  );
}

export function TerminalIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="2.5" y="4" width="19" height="16" rx="3.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7.5 9.5L10.5 12L7.5 14.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13 14.5H16.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function ShareQrIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M14 14h3v3h-3zM19 14h2v2h-2zM14 19h2v2h-2zM18 18h3v3h-3z" fill="currentColor" />
    </svg>
  );
}
