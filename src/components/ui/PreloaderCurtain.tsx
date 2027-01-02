import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BrandMark } from '../icons/BrandIcons';
import { OUTFITS } from '../../config/portfolioData';

export function PreloaderCurtain() {
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    try {
      if (window.sessionStorage.getItem('devansh-v6-intro') === '1') return false;
    } catch {
      /* ignore */
    }
    return true;
  });
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!visible) return;
    let rafId = 0;
    let ready = 0;
    const start = performance.now();

    OUTFITS.forEach((o) => {
      const img = new Image();
      const mark = () => { ready += 1; };
      img.onload = mark;
      img.onerror = mark;
      img.src = o.studioAsset;
    });

    const tick = (now: number) => {
      const tPct = Math.min(1, (now - start) / 620);
      const aPct = ready / Math.max(1, OUTFITS.length);
      setProgress(Math.round(Math.min(1, tPct * 0.72 + aPct * 0.28) * 100));
      if (tPct >= 1 && (ready >= 1 || now - start > 1000)) {
        setProgress(100);
        try { window.sessionStorage.setItem('devansh-v6-intro', '1'); } catch { /* ignore */ }
        window.setTimeout(() => setVisible(false), 120);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => { if (rafId) cancelAnimationFrame(rafId); };
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="preloader-curtain"
          initial={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }}
          exit={{ clipPath: 'inset(0% 0% 100% 0%)', opacity: 0.96 }}
          transition={{ duration: 0.54, ease: [0.22, 1, 0.36, 1] }}
          role="status"
          aria-label="Loading Devansh Mishra portfolio"
        >
          <div className="preloader-inner">
            <div className="preloader-brand">
              <BrandMark size={32} />
              <span>DEVANSH MISHRA</span>
            </div>
            <div className="preloader-bar" aria-hidden="true">
              <div className="preloader-bar__fill" style={{ transform: `scaleX(${(progress / 100).toFixed(3)})` }} />
            </div>
            <div className="preloader-meta tabular">
              <span>DUAL SURFACE V6.0</span>
              <span>{String(progress).padStart(3, '0')}%</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
