import React, { useRef, useState } from 'react';
import { env } from '../../../config/env';
import { PROFILE } from '../../../config/portfolioData';
import { PortfolioQrSvg } from '../../../components/icons/PortfolioQrSvg';
import { HoldConfirmButton } from '../../../components/ui/HoldConfirmButton';
import { MagneticButton } from '../../../components/ui/MagneticButton';
import { useSceneChoreography } from '../../../hooks/useSceneChoreography';
import { triggerMilestoneBurst } from '../../../lib/particleBurst';

interface DesktopContactSceneProps {
  onOpenPrivacy: () => void;
  onOpenShare: () => void;
}

export function DesktopContactScene({ onOpenPrivacy, onOpenShare }: DesktopContactSceneProps) {
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [status, setStatus] = useState('');
  const [shake, setShake] = useState(false);

  const scopeRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLButtonElement>(null);
  const submitRef = useRef<HTMLDivElement>(null);

  useSceneChoreography(scopeRef, 'd-contact');

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setStatus('Email copied to clipboard.');
      triggerMilestoneBurst(copyRef.current);
    } catch {
      setStatus(PROFILE.email);
    }
  };

  const handleCopyDossier = () => {
    const dossier = [
      `${PROFILE.name} (${PROFILE.age}) - ${PROFILE.grade}`,
      `${PROFILE.school} | ${PROFILE.location}`,
      `Email: ${PROFILE.email}`,
      `Portfolio: ${env.siteUrl}`,
      `GitHub: ${PROFILE.githubUrl}`,
      `Instagram: ${PROFILE.instagramHandle}`,
    ].join('\n');
    navigator.clipboard?.writeText(dossier).catch(() => {});
    setStatus('Full dossier copied.');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || msg.trim().length < 6) {
      setShake(false);
      window.requestAnimationFrame(() => setShake(true));
      setStatus('Enter your name and a message of at least 6 characters.');
      return;
    }
    const subject = encodeURIComponent(`Portfolio Note from ${name.trim()}`);
    const body = encodeURIComponent(`${msg.trim()}\n\nSent by ${name.trim()}`);
    setStatus('Opening your default email client...');
    triggerMilestoneBurst(submitRef.current);
    window.location.href = `mailto:${PROFILE.email}?subject=${subject}&body=${body}`;
  };

  return (
    <section ref={scopeRef} className="d-spread d-spread--equal" aria-label="Contact Devansh Mishra">
      <div style={{ display: 'grid', gap: '18px' }}>
        <p className="scene-kicker tabular">06 / DIRECT LINE</p>
        <div className="gsap-line-mask">
          <h2 className="scene-heading gsap-line-inner">Start a Conversation</h2>
        </div>
        <p className="scene-copy gsap-fade">
          Reach out for web builds, security engineering discussions, Python or Node.js automation pipelines, or studio collaborations.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <button ref={copyRef} type="button" className="btn btn--primary btn--sm" onClick={() => { void handleCopyEmail(); }}>
            Copy {PROFILE.email}
          </button>
          <HoldConfirmButton
            label="Hold: Copy Dossier"
            holdingLabel="Keep holding..."
            doneLabel="Copied"
            onConfirm={handleCopyDossier}
          />
          <MagneticButton className="btn btn--ghost btn--sm" href={PROFILE.githubUrl} target="_blank" rel="noopener noreferrer">
            GitHub @{PROFILE.githubHandle}
          </MagneticButton>
          <MagneticButton className="btn btn--ghost btn--sm" href={PROFILE.instagramUrl} target="_blank" rel="noopener noreferrer">
            Instagram {PROFILE.instagramHandle}
          </MagneticButton>
        </div>

        {/* Inline Scannable Client Pass for Desktop Visitors */}
        <div className="d-contact-qr-row gsap-fade">
          <div className="d-contact-qr-box">
            <PortfolioQrSvg size={94} />
          </div>
          <div style={{ display: 'grid', gap: '4px' }}>
            <span className="scene-kicker">MOBILE HANDOFF PASS</span>
            <strong style={{ fontSize: '0.9rem' }}>Scan to open Android App Surface</strong>
            <button type="button" className="btn btn--ghost btn--sm" style={{ width: 'fit-content', marginTop: '4px' }} onClick={onOpenShare}>
              Expand QR &amp; vCard
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '16px', fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
          <span className="tabular">&copy; {new Date().getFullYear()} {PROFILE.name}</span>
          <button type="button" onClick={onOpenPrivacy} style={{ background: 'transparent', border: 0, textDecoration: 'underline', cursor: 'pointer', color: 'var(--ink-secondary)' }}>
            Privacy Policy
          </button>
        </div>
      </div>

      <form
        className={`contact-form gsap-fade ${shake ? 'is-shaking' : ''}`}
        style={{ borderRadius: '12px' }}
        onSubmit={handleSubmit}
        onAnimationEnd={() => setShake(false)}
        noValidate
      >
        <div className="field-meta">
          <label htmlFor="dc-name">Your Name</label>
          <span className="tabular">{name.trim().length >= 2 ? 'Ready' : 'Min 2 chars'}</span>
        </div>
        <input id="dc-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name or studio" autoComplete="name" />

        <div className="field-meta">
          <label htmlFor="dc-msg">Message</label>
          <span className="tabular">{msg.trim().length} / 300</span>
        </div>
        <textarea id="dc-msg" value={msg} maxLength={300} onChange={(e) => setMsg(e.target.value)} placeholder="Share a project idea, question, or message" />

        <div ref={submitRef} style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <MagneticButton type="submit" className="btn btn--primary btn--sm">
            Open Email Draft
          </MagneticButton>
          {status && <span role="status" aria-live="polite" style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>{status}</span>}
        </div>
      </form>
    </section>
  );
}
