import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { LIFE_PHOTOS } from '../../../config/portfolioData';
import { ChevronIcon, GalleryModeMorphIcon } from '../../../components/icons/BrandIcons';
import { LiquidSegmented } from '../../../components/ui/LiquidSegmented';

const CATEGORIES = [
  { id: 'All', label: 'All (12)' },
  { id: 'Travel', label: 'Travel' },
  { id: 'Celebration', label: 'Celebration' },
  { id: 'Everyday', label: 'Everyday' },
  { id: 'Portrait', label: 'Portrait' },
];

export function DesktopLifeScene() {
  const [filter, setFilter] = useState('All');
  const [layout, setLayout] = useState<'grid' | 'filmstrip'>('grid');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const visible = filter === 'All' ? LIFE_PHOTOS : LIFE_PHOTOS.filter((p) => p.category === filter);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      else if (e.key === 'ArrowRight') setLightboxIdx((i) => (i === null ? null : (i + 1) % visible.length));
      else if (e.key === 'ArrowLeft') setLightboxIdx((i) => (i === null ? null : (i - 1 + visible.length) % visible.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, visible.length]);

  const activeLb = lightboxIdx !== null ? visible[lightboxIdx] : null;

  return (
    <section style={{ display: 'grid', gap: '18px', width: '100%' }} aria-label="Off-screen visual archive">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', flexWrap: 'wrap' }}>
        <div>
          <p className="scene-kicker tabular">05 / VISUAL ARCHIVE ({String(visible.length).padStart(2, '0')} FRAMES)</p>
          <h2 className="scene-heading" style={{ marginTop: '4px' }}>Moments Off-Screen</h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <LiquidSegmented options={CATEGORIES} activeId={filter} onSelect={setFilter} ariaLabel="Filter photo archive" />
          <button
            type="button"
            className="gallery-mode-toggle liquid-glass liquid-glass--bezel"
            onClick={() => setLayout((m) => (m === 'grid' ? 'filmstrip' : 'grid'))}
            aria-pressed={layout === 'grid'}
          >
            <GalleryModeMorphIcon mode={layout === 'grid' ? 'masonry' : 'coverflow'} />
            <span>{layout === 'grid' ? 'STRIP' : 'GRID'}</span>
          </button>
        </div>
      </div>

      <div className={layout === 'grid' ? 'd-life-grid' : 'd-filmstrip'}>
        {visible.map((photo, idx) => (
          <figure key={photo.id} className="d-life-card" onClick={() => setLightboxIdx(idx)}>
            <div className="d-life-card__media">
              <img src={photo.src} alt={`${photo.title}: ${photo.caption}`} loading="lazy" decoding="async" />
              <figcaption className="d-life-card__cap liquid-glass">
                <strong>{photo.title}</strong>
                <span>{photo.category}</span>
              </figcaption>
            </div>
          </figure>
        ))}
      </div>

      <AnimatePresence>
        {activeLb && lightboxIdx !== null && (
          <motion.div
            className="lightbox-backdrop"
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => { if (e.target === e.currentTarget) setLightboxIdx(null); }}
          >
            <div className="lightbox-stage">
              <div className="lightbox-topbar">
                <span className="scene-kicker tabular" style={{ color: '#d5dbe6' }}>
                  {String(lightboxIdx + 1).padStart(2, '0')} / {String(visible.length).padStart(2, '0')} · {activeLb.category.toUpperCase()}
                </span>
                <span className="lightbox-swipe-tip">ESC TO CLOSE · ARROW KEYS TO BROWSE</span>
              </div>
              <div className="lightbox-media-frame">
                <img src={activeLb.src} alt={activeLb.caption} />
              </div>
              <div className="lightbox-caption">
                <strong>{activeLb.title}</strong>
                <small>{activeLb.caption}</small>
              </div>
              <div className="lightbox-controls">
                <button type="button" className="circle-btn" onClick={() => setLightboxIdx((lightboxIdx - 1 + visible.length) % visible.length)} aria-label="Previous"><ChevronIcon direction="left" /></button>
                <button type="button" className="btn btn--ghost btn--sm lightbox-close-btn" onClick={() => setLightboxIdx(null)}>Close</button>
                <button type="button" className="circle-btn" onClick={() => setLightboxIdx((lightboxIdx + 1) % visible.length)} aria-label="Next"><ChevronIcon direction="right" /></button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
