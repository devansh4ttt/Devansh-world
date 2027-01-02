import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { env } from '../../config/env';
import { PROFILE } from '../../config/portfolioData';
import { PortfolioQrSvg } from '../../components/icons/PortfolioQrSvg';
import { useLiquidSheen } from '../../hooks/useLiquidSheen';
import { triggerHaptic } from '../../lib/haptics';
import { triggerMilestoneBurst } from '../../lib/particleBurst';

interface ShareCardModalProps {
  open: boolean;
  onClose: () => void;
}

export function ShareCardModal({ open, onClose }: ShareCardModalProps) {
  const [feedback, setFeedback] = useState('');
  const sheetRef = useRef<HTMLDivElement>(null);
  const shareBtnRef = useRef<HTMLButtonElement>(null);
  const dragRef = useRef({ active: false, startY: 0, dy: 0 });

  useLiquidSheen(sheetRef);

  useEffect(() => {
    if (!open) return;
    setFeedback('');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleNativeShare = async () => {
    const shareUrl = env.siteUrl;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${PROFILE.name} | Digital Identity`,
          text: `${PROFILE.name} - Web Builder & Aspiring Ethical Hacker (${PROFILE.location})`,
          url: shareUrl,
        });
        triggerHaptic('confirm');
        triggerMilestoneBurst(shareBtnRef.current);
        setFeedback('Shared successfully.');
        return;
      } catch {
        /* User cancelled or share failed; fall through only if not AbortError */
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      triggerHaptic('confirm');
      triggerMilestoneBurst(shareBtnRef.current);
      setFeedback('Portfolio link copied to clipboard.');
    } catch {
      setFeedback(shareUrl);
    }
  };

  const handleDownloadVcard = () => {
    const vcardLines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:Mishra;Devansh;;;',
      `FN:${PROFILE.name}`,
      'ORG:web0studio',
      'TITLE:Web Builder & Aspiring Ethical Hacker',
      `EMAIL;TYPE=INTERNET:${PROFILE.email}`,
      `URL:${env.siteUrl}`,
      `NOTE:GitHub ${PROFILE.githubUrl} | Instagram ${PROFILE.instagramHandle}`,
      'END:VCARD',
    ].join('\r\n');

    const blob = new Blob([vcardLines], { type: 'text/vcard;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = 'Devansh-Mishra.vcf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    triggerHaptic('confirm');
    setFeedback('Saved Devansh-Mishra.vcf contact card.');
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    dragRef.current = { active: true, startY: e.clientY, dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || !sheetRef.current) return;
    const dy = Math.max(0, e.clientY - dragRef.current.startY);
    dragRef.current.dy = dy;
    sheetRef.current.style.transform = `translate3d(0, ${dy.toFixed(1)}px, 0)`;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || !sheetRef.current) return;
    const dy = dragRef.current.dy;
    dragRef.current.active = false;
    sheetRef.current.style.transform = '';
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (dy > 72) onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="outfit-sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          data-no-swipe="true"
        >
          <motion.section
            ref={sheetRef}
            className="outfit-sheet share-card-sheet liquid-glass liquid-glass--bezel metallic-rim"
            role="dialog"
            aria-modal="true"
            aria-label="Digital Share Card and QR code for Devansh Mishra"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <div className="outfit-sheet__grabber" aria-hidden="true" />

            <div className="outfit-sheet__head">
              <div>
                <p className="scene-kicker tabular">IN-PERSON CLIENT PASS · WEB0STUDIO</p>
                <h2 className="outfit-sheet__title">{PROFILE.name}</h2>
              </div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>
                Done
              </button>
            </div>

            <div className="share-qr-stage">
              <div className="share-qr-frame">
                <PortfolioQrSvg size={184} />
              </div>
              <p className="share-qr-url tabular">{env.siteUrl.replace(/^https?:\/\//, '')}</p>
              <span className="share-qr-hint">POINT ANY PHONE CAMERA TO OPEN LIVE PORTFOLIO</span>
            </div>

            <div className="outfit-sheet__actions">
              <button
                ref={shareBtnRef}
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => {
                  void handleNativeShare();
                }}
              >
                Share Link
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={handleDownloadVcard}>
                Save Contact (.vcf)
              </button>
            </div>

            {feedback && (
              <p className="share-card-feedback" role="status" aria-live="polite">
                {feedback}
              </p>
            )}
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
