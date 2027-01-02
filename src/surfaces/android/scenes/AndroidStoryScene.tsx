import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { JOURNEY_TIMELINE, STORY_CHAPTERS } from '../../../config/portfolioData';
import { ChevronIcon } from '../../../components/icons/BrandIcons';
import { LiquidSegmented } from '../../../components/ui/LiquidSegmented';
import { SelectionQuotePill } from '../../../components/ui/SelectionQuotePill';
import { triggerHaptic } from '../../../lib/haptics';
import { useCharacter } from '../../../features/character/CharacterContext';

const STORY_MODES = [
  { id: 'chapters', label: 'Chapters' },
  { id: 'timeline', label: 'Timeline (05)' },
];

export function AndroidStoryScene() {
  const [chapterId, setChapterId] = useState(STORY_CHAPTERS[0].id);
  const [viewMode, setViewMode] = useState<'chapters' | 'timeline'>('chapters');
  const [swipeDir, setSwipeDir] = useState(1);

  const scopeRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, dx: 0, axis: 'none' as 'none' | 'x' | 'y' });

  const { outfit, setOutfitById, setPose } = useCharacter();

  const activeIdx = Math.max(0, STORY_CHAPTERS.findIndex((c) => c.id === chapterId));
  const chapter = STORY_CHAPTERS[activeIdx] || STORY_CHAPTERS[0];

  const selectChapter = (nextIdx: number) => {
    const wrapped = (nextIdx + STORY_CHAPTERS.length) % STORY_CHAPTERS.length;
    setSwipeDir(wrapped >= activeIdx ? 1 : -1);
    const target = STORY_CHAPTERS[wrapped];
    setChapterId(target.id);
    setPose(target.pose);
    setOutfitById(target.outfitId);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, dx: 0, axis: 'none' };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    const el = cardRef.current;
    if (!d.active || !el) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (d.axis === 'none') {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      d.axis = Math.abs(dx) > Math.abs(dy) * 1.25 ? 'x' : 'y';
      if (d.axis === 'x') el.dataset.dragging = 'true';
    }
    if (d.axis !== 'x') return;
    d.dx = dx;
    const damped = (dx * 0.35) / (1 + Math.abs(dx) * 0.003);
    el.style.transform = `translate3d(${damped.toFixed(1)}px, 0, 0)`;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    const el = cardRef.current;
    if (!d.active || !el) return;
    const dx = d.dx;
    const wasX = d.axis === 'x';
    d.active = false;
    d.axis = 'none';
    el.dataset.dragging = 'false';
    el.style.transform = '';
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (wasX && Math.abs(dx) > 42) {
      triggerHaptic('tap');
      selectChapter(activeIdx + (dx < 0 ? 1 : -1));
    }
  };

  return (
    <section ref={scopeRef} className="a-stack" aria-label="Biography of Devansh Mishra">
      <div className="a-avatar-strip liquid-glass">
        <img src={outfit.studioAsset} alt={`Devansh Mishra, ${chapter.label}`} decoding="async" />
        <div className="a-avatar-strip__text">
          <span className="scene-kicker tabular">{chapter.kicker}</span>
          <strong>Devansh Mishra · {chapter.label}</strong>
        </div>
        <div className="a-avatar-strip__nav" data-no-swipe="true">
          <button type="button" className="circle-btn circle-btn--xs" onClick={() => selectChapter(activeIdx - 1)} aria-label="Previous chapter">
            <ChevronIcon direction="left" />
          </button>
          <button type="button" className="circle-btn circle-btn--xs" onClick={() => selectChapter(activeIdx + 1)} aria-label="Next chapter">
            <ChevronIcon direction="right" />
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <LiquidSegmented
          options={STORY_MODES}
          activeId={viewMode}
          onSelect={(id) => setViewMode(id === 'timeline' ? 'timeline' : 'chapters')}
          ariaLabel="Switch biography view"
        />
        <span className="scene-kicker tabular">
          {viewMode === 'chapters' ? `0${activeIdx + 1} / 0${STORY_CHAPTERS.length}` : '05 MILESTONES'}
        </span>
      </div>

      {viewMode === 'chapters' ? (
        <>
          <div className="connected-track" aria-hidden="true">
            <div className="connected-track__fill" style={{ transform: `scaleX(${((activeIdx + 1) / STORY_CHAPTERS.length).toFixed(3)})` }} />
          </div>

          <LiquidSegmented
            options={STORY_CHAPTERS.map((c) => ({ id: c.id, label: c.label }))}
            activeId={chapter.id}
            onSelect={(id) => {
              const i = STORY_CHAPTERS.findIndex((c) => c.id === id);
              if (i >= 0) selectChapter(i);
            }}
            ariaLabel="Biography chapters"
          />

          <div
            ref={cardRef}
            className="a-card a-swipe-card"
            data-no-swipe="true"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <AnimatePresence mode="wait" custom={swipeDir}>
              <motion.article
                key={chapter.id}
                initial={{ opacity: 0, x: swipeDir * 22 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: swipeDir * -22 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="story-selectable"
                style={{ display: 'grid', gap: '10px' }}
              >
                <p className="scene-kicker tabular">{chapter.kicker}</p>
                <h2 className="scene-heading">{chapter.headline}</h2>
                <p className="scene-copy">{chapter.body}</p>
                <ul className="a-highlights">
                  {chapter.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </motion.article>
            </AnimatePresence>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '8px', borderTop: '1px solid var(--border-hair)' }}>
              <span className="scene-kicker">SWIPE CARD FOR NEXT</span>
              <div className="a-dots" aria-hidden="true">
                {STORY_CHAPTERS.map((c, i) => (
                  <span key={c.id} className={i === activeIdx ? 'is-active' : ''} />
                ))}
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="a-stack" style={{ gap: '10px' }}>
          {JOURNEY_TIMELINE.map((t, i) => (
            <article key={t.id} className="a-timeline-card">
              <div className="a-timeline-card__rail">
                <span className="a-timeline-card__idx tabular">0{i + 1}</span>
                <span className="a-timeline-card__period tabular">{t.period}</span>
              </div>
              <div className="a-timeline-card__body">
                <span className="scene-kicker">{t.category}</span>
                <h3>{t.title}</h3>
                <p>{t.detail}</p>
              </div>
            </article>
          ))}
        </div>
      )}

      <SelectionQuotePill containerRef={scopeRef} />
    </section>
  );
}
