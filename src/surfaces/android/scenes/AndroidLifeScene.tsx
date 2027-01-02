import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { LIFE_PHOTOS } from '../../../config/portfolioData';
import { ChevronIcon, GalleryModeMorphIcon } from '../../../components/icons/BrandIcons';
import { LiquidSegmented } from '../../../components/ui/LiquidSegmented';
import { triggerHaptic } from '../../../lib/haptics';

const CATEGORIES = [
  { id: 'All', label: 'All (12)' },
  { id: 'Travel', label: 'Travel' },
  { id: 'Celebration', label: 'Celebration' },
  { id: 'Everyday', label: 'Everyday' },
  { id: 'Portrait', label: 'Portrait' },
];

export function AndroidLifeScene() {
  const [filter, setFilter] = useState('All');
  const [viewMode, setViewMode] = useState<'coverflow' | 'masonry'>('coverflow');
  const [activeCard, setActiveCard] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [lbDir, setLbDir] = useState(1);

  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const progressRef = useRef<HTMLDivElement>(null);
  const lbBackdropRef = useRef<HTMLDivElement>(null);
  const lbStageRef = useRef<HTMLDivElement>(null);
  const lbDrag = useRef({ active: false, startX: 0, startY: 0, dx: 0, dy: 0, axis: 'none' as 'none' | 'x' | 'y' });

  const visiblePhotos = filter === 'All' ? LIFE_PHOTOS : LIFE_PHOTOS.filter((p) => p.category === filter);

  useEffect(() => {
    if (viewMode !== 'coverflow') return;
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({ left: 0, behavior: 'auto' });
    setActiveCard(0);
    let rafId = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const update = () => {
      rafId = 0;
      const tRect = track.getBoundingClientRect();
      const center = tRect.left + tRect.width / 2;
      let bestD = Infinity;
      let bestI = 0;
      cardRefs.current.forEach((card, i) => {
        if (!card) return;
        const r = card.getBoundingClientRect();
        const shift = Math.max(-1.6, Math.min(1.6, (r.left + r.width / 2 - center) / Math.max(190, r.width)));
        const absS = Math.abs(shift);
        card.style.setProperty('--hl-shift', reduced ? '0' : shift.toFixed(3));
        card.style.setProperty('--hl-abs', reduced ? '0' : absS.toFixed(3));
        if (absS < bestD) { bestD = absS; bestI = i; }
      });
      setActiveCard(bestI);
      if (progressRef.current) {
        const maxS = Math.max(1, track.scrollWidth - track.clientWidth);
        const pct = Math.max(0.1, Math.min(1, (track.scrollLeft + track.clientWidth * 0.1) / (maxS + track.clientWidth * 0.1)));
        progressRef.current.style.transform = `scaleX(${pct.toFixed(3)})`;
      }
    };

    const schedule = () => { if (!rafId) rafId = requestAnimationFrame(update); };
    track.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    schedule();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      track.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [filter, visiblePhotos.length, viewMode]);

  const stepLb = (delta: number) => {
    setLbDir(delta >= 0 ? 1 : -1);
    setLightboxIdx((i) => (i === null ? null : (i + delta + visiblePhotos.length) % visiblePhotos.length));
  };

  const onLbDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    lbDrag.current = { active: true, startX: e.clientX, startY: e.clientY, dx: 0, dy: 0, axis: 'none' };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onLbMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = lbDrag.current;
    const stage = lbStageRef.current;
    const bg = lbBackdropRef.current;
    if (!d.active || !stage) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (d.axis === 'none') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      d.axis = Math.abs(dy) > Math.abs(dx) * 1.15 ? 'y' : 'x';
      stage.dataset.dragging = 'true';
    }
    if (d.axis === 'y') {
      const clampedY = Math.max(-20, dy);
      d.dy = clampedY;
      const p = Math.min(1, Math.max(0, clampedY / 240));
      stage.style.transform = `translate3d(0, ${clampedY.toFixed(1)}px, 0) scale(${(1 - p * 0.14).toFixed(3)})`;
      if (bg) bg.style.backgroundColor = `rgba(6, 7, 10, ${(0.92 - p * 0.54).toFixed(3)})`;
    } else {
      d.dx = dx;
      stage.style.transform = `translate3d(${((dx * 0.45) / (1 + Math.abs(dx) * 0.002)).toFixed(1)}px, 0, 0)`;
    }
  };

  const onLbUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = lbDrag.current;
    const stage = lbStageRef.current;
    const bg = lbBackdropRef.current;
    if (!d.active || !stage) return;
    const { dx, dy, axis } = d;
    d.active = false;
    d.axis = 'none';
    stage.dataset.dragging = 'false';
    stage.style.transform = '';
    if (bg) bg.style.backgroundColor = '';
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (axis === 'y' && dy > 82) setLightboxIdx(null);
    else if (axis === 'x' && Math.abs(dx) > 46) stepLb(dx < 0 ? 1 : -1);
  };

  const activeLb = lightboxIdx !== null ? visiblePhotos[lightboxIdx] : null;

  return (
    <section className="a-stack" aria-label="Personal photo archive">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '10px' }}>
        <div>
          <p className="scene-kicker tabular">
            05 / ARCHIVE ({viewMode === 'coverflow' ? `${String(Math.min(activeCard + 1, visiblePhotos.length)).padStart(2, '0')}/${String(visiblePhotos.length).padStart(2, '0')}` : `${String(visiblePhotos.length).padStart(2, '0')} FRAMES`})
          </p>
          <h2 className="scene-heading" style={{ marginTop: '4px' }}>Moments Off-Screen</h2>
        </div>

        <button
          type="button"
          className="gallery-mode-toggle liquid-glass liquid-glass--bezel"
          onClick={() => { triggerHaptic('tap'); setViewMode((m) => (m === 'coverflow' ? 'masonry' : 'coverflow')); }}
          aria-pressed={viewMode === 'masonry'}
          data-no-swipe="true"
        >
          <GalleryModeMorphIcon mode={viewMode} />
          <span>{viewMode === 'coverflow' ? 'GRID' : 'DECK'}</span>
        </button>
      </div>

      <LiquidSegmented options={CATEGORIES} activeId={filter} onSelect={setFilter} ariaLabel="Filter photos" />

      {viewMode === 'coverflow' ? (
        <div style={{ display: 'grid', gap: '10px' }}>
          <div ref={trackRef} className="a-coverflow-track" data-no-swipe="true">
            {visiblePhotos.map((photo, idx) => (
              <figure key={photo.id} ref={(el) => { cardRefs.current[idx] = el; }} className="a-coverflow-card">
                <button type="button" className="a-coverflow-btn" onClick={() => setLightboxIdx(idx)} aria-label={`Inspect ${photo.title}`}>
                  <img src={photo.src} alt={`${photo.title}: ${photo.caption}`} loading="lazy" decoding="async" />
                </button>
                <figcaption className="a-coverflow-meta">
                  <strong>{photo.title}</strong>
                  <span>{photo.category}</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="connected-track" aria-hidden="true">
            <div ref={progressRef} className="connected-track__fill" style={{ transform: 'scaleX(0.15)' }} />
          </div>
        </div>
      ) : (
        <div className="a-masonry-grid" data-no-swipe="true">
          {visiblePhotos.map((photo, idx) => (
            <figure key={photo.id} className="a-masonry-tile">
              <button type="button" className="a-masonry-btn" onClick={() => setLightboxIdx(idx)} aria-label={`Inspect ${photo.title}`}>
                <img src={photo.src} alt={`${photo.title}: ${photo.caption}`} loading="lazy" decoding="async" />
                <span className="a-masonry-tag liquid-glass">{photo.category}</span>
              </button>
            </figure>
          ))}
        </div>
      )}

      <AnimatePresence>
        {activeLb && lightboxIdx !== null && (
          <motion.div
            ref={lbBackdropRef}
            className="lightbox-backdrop"
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => { if (e.target === e.currentTarget) setLightboxIdx(null); }}
            data-no-swipe="true"
          >
            <div ref={lbStageRef} className="lightbox-stage lightbox-stage--gesture" onPointerDown={onLbDown} onPointerMove={onLbMove} onPointerUp={onLbUp} onPointerCancel={onLbUp}>
              <div className="lightbox-topbar">
                <span className="scene-kicker tabular" style={{ color: '#d5dbe6' }}>
                  {String(lightboxIdx + 1).padStart(2, '0')} / {String(visiblePhotos.length).padStart(2, '0')}
                </span>
                <span className="lightbox-swipe-tip">SWIPE DOWN TO CLOSE</span>
              </div>
              <div className="lightbox-media-frame">
                <AnimatePresence mode="wait" custom={lbDir}>
                  <motion.img
                    key={activeLb.id}
                    src={activeLb.src}
                    alt={activeLb.caption}
                    initial={{ opacity: 0, x: lbDir * 28 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: lbDir * -28 }}
                    transition={{ duration: 0.2 }}
                  />
                </AnimatePresence>
              </div>
              <div className="lightbox-caption">
                <strong>{activeLb.title}</strong>
                <small>{activeLb.caption}</small>
              </div>
              <div className="lightbox-controls">
                <button type="button" className="circle-btn" onClick={() => stepLb(-1)} aria-label="Previous"><ChevronIcon direction="left" /></button>
                <button type="button" className="btn btn--ghost btn--sm lightbox-close-btn" onClick={() => setLightboxIdx(null)}>Close</button>
                <button type="button" className="circle-btn" onClick={() => stepLb(1)} aria-label="Next"><ChevronIcon direction="right" /></button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
