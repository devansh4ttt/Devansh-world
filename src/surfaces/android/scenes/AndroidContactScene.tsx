import React, { useRef, useState } from 'react';
import { env } from '../../../config/env';
import { PROFILE } from '../../../config/portfolioData';
import { ShareQrIcon } from '../../../components/icons/BrandIcons';
import { HoldConfirmButton } from '../../../components/ui/HoldConfirmButton';
import { triggerHaptic } from '../../../lib/haptics';
import { triggerMilestoneBurst } from '../../../lib/particleBurst';

interface AndroidContactSceneProps {
  onOpenPrivacy: () => void;
  onOpenShare: () => void;
}

export function AndroidContactScene({ onOpenPrivacy, onOpenShare }: AndroidContactSceneProps) {
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [status, setStatus] = useState('');
  const [shake, setShake] = useState(false);

  const copyRef = useRef<HTMLButtonElement>(null);
  const submitRef = useRef<HTMLDivElement>(null);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setStatus('Email copied.');
      triggerHaptic('confirm');
      triggerMilestoneBurst(copyRef.current);
    } catch {
      setStatus(PROFILE.email);
    }
  };

  const handleCopyDossier = () => {
    const text = [
      `${PROFILE.name} (${PROFILE.age}) - ${PROFILE.grade}`,
      `${PROFILE.school} · ${PROFILE.location}`,
      `Email: ${PROFILE.email}`,
      `Portfolio: ${env.siteUrl}`,
      `GitHub: ${PROFILE.githubUrl}`,
      `Instagram: ${PROFILE.instagramHandle}`,
    ].join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
    setStatus('Full dossier copied.');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || msg.trim().length < 6) {
      setShake(false);
      window.requestAnimationFrame(() => setShake(true));
      setStatus('Enter your name and a message (min 6 chars).');
      return;
    }
    const subject = encodeURIComponent(`Portfolio Note from ${name.trim()}`);
    const body = encodeURIComponent(`${msg.trim()}\n\nSent by ${name.trim()}`);
    setStatus('Opening your email app...');
    triggerHaptic('confirm');
    triggerMilestoneBurst(submitRef.current);
    window.location.href = `mailto:${PROFILE.email}?subject=${subject}&body=${body}`;
  };

  return (
    <section className="a-stack" aria-label="Contact Devansh Mishra">
      <div className="a-card">
        <p className="scene-kicker tabular">06 / DIRECT LINE</p>
        <h2 className="scene-heading">Start a Conversation</h2>
        <p className="scene-copy">
          Reach out for web projects, cybersecurity discussions, Python or Node.js automation, or collaborations.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }} data-no-swipe="true">
          <button ref={copyRef} type="button" className="btn btn--primary btn--sm" onClick={() => { void handleCopyEmail(); }}>
            Copy Email
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => { triggerHaptic('tap'); onOpenShare(); }}>
            <ShareQrIcon />
            <span>QR Pass</span>
          </button>
          <HoldConfirmButton
            label="Hold: Copy Dossier"
            holdingLabel="Hold..."
            doneLabel="Copied"
            onConfirm={handleCopyDossier}
          />
          <a className="btn btn--ghost btn--sm" href={PROFILE.instagramUrl} target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
          <a className="btn btn--ghost btn--sm" href={PROFILE.githubUrl} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
        </div>
      </div>

      <form
        className={`contact-form ${shake ? 'is-shaking' : ''}`}
        onSubmit={handleSubmit}
        onAnimationEnd={() => setShake(false)}
        data-no-swipe="true"
        noValidate
      >
        <div className="field-meta">
          <label htmlFor="ac-name">Your Name</label>
          <span className="tabular">{name.trim().length >= 2 ? 'Ready' : 'Min 2 chars'}</span>
        </div>
        <input id="ac-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name or studio" autoComplete="name" />

        <div className="field-meta">
          <label htmlFor="ac-msg">Message</label>
          <span className="tabular">{msg.trim().length} / 300</span>
        </div>
        <textarea id="ac-msg" value={msg} maxLength={300} onChange={(e) => setMsg(e.target.value)} placeholder="Project idea or note" />

        <div ref={submitRef} style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <button type="submit" className="btn btn--primary btn--sm">Open Email Draft</button>
          {status && <span role="status" aria-live="polite" style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>{status}</span>}
        </div>
      </form>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingInline: '6px', fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
        <span className="tabular">&copy; {new Date().getFullYear()} {PROFILE.name}</span>
        <button type="button" onClick={onOpenPrivacy} style={{ background: 'transparent', border: 0, textDecoration: 'underline', cursor: 'pointer', color: 'var(--ink-secondary)' }}>
          Privacy Policy
        </button>
      </div>
    </section>
  );
}
