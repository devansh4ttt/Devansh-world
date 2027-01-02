import { useEffect, useRef } from 'react';
import { PROFILE } from '../../config/portfolioData';

export function PrivacyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="legal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacyTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      data-no-swipe="true"
    >
      <div className="legal-sheet liquid-glass">
        <div className="legal-sheet__head">
          <div>
            <p className="scene-kicker">LEGAL NOTICE</p>
            <h2 id="privacyTitle" className="scene-heading" style={{ fontSize: '1.5rem', marginTop: '4px' }}>
              Privacy Policy
            </h2>
          </div>
          <button ref={closeRef} type="button" className="btn btn--ghost btn--sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="legal-sheet__body">
          <p>
            This personal portfolio for {PROFILE.name} is hosted as static edge assets on Cloudflare Workers. It uses
            zero advertising trackers, zero third-party analytics, and zero tracking cookies.
          </p>
          <p>
            Your Day or Night theme choice is saved locally in your browser via localStorage and never leaves your
            device.
          </p>
          <p>
            The Contact form opens a standard mailto draft in your own email app. For any inquiries, write to{' '}
            <a href={`mailto:${PROFILE.email}`} style={{ textDecoration: 'underline' }}>
              {PROFILE.email}
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
