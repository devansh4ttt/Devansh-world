import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { JOURNEY_TIMELINE, STORY_CHAPTERS } from '../../../config/portfolioData';
import { SelectionQuotePill } from '../../../components/ui/SelectionQuotePill';
import { useSceneChoreography } from '../../../hooks/useSceneChoreography';
import { useCharacter } from '../../../features/character/CharacterContext';

export function DesktopStoryScene() {
  const [chapterId, setChapterId] = useState(STORY_CHAPTERS[0].id);
  const scopeRef = useRef<HTMLDivElement>(null);
  const { outfit, setOutfitById, setPose, colorVariant } = useCharacter();

  const activeIdx = Math.max(0, STORY_CHAPTERS.findIndex((c) => c.id === chapterId));
  const chapter = STORY_CHAPTERS[activeIdx] || STORY_CHAPTERS[0];

  useSceneChoreography(scopeRef, chapter.id);

  const selectChapter = (idx: number) => {
    const target = STORY_CHAPTERS[idx];
    if (!target) return;
    setChapterId(target.id);
    setPose(target.pose);
    setOutfitById(target.outfitId);
  };

  return (
    <section ref={scopeRef} className="d-spread" aria-label="Biography magazine spread">
      {/* Left Sticky Editorial Portrait + Chapter Index Rail */}
      <aside className="d-panel">
        <div style={{ display: 'grid', gridTemplateColumns: '150px minmax(0, 1fr)', gap: '18px', alignItems: 'center' }}>
          <div style={{ aspectRatio: '3 / 4', borderRadius: '6px', overflow: 'hidden', position: 'relative', background: '#16181d' }}>
            <AnimatePresence mode="wait">
              <motion.img
                key={outfit.studioAsset}
                src={outfit.studioAsset}
                alt={`Devansh Mishra, ${chapter.label}`}
                className="portrait-img"
                initial={{ opacity: 0.25, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.2 }}
                transition={{ duration: 0.26 }}
              />
            </AnimatePresence>
            <div className="portrait-garment-grade" style={{ backgroundColor: colorVariant.hex, opacity: colorVariant.opacity }} aria-hidden="true" />
          </div>
          <div style={{ display: 'grid', gap: '6px' }}>
            <span className="scene-kicker tabular">02 / BIOGRAPHY</span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', lineHeight: 1.1 }}>Devansh Mishra</h2>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>
              Class 12 CBSE · KV Fatehgarh · Farrukhabad, UP
            </p>
          </div>
        </div>

        <div className="d-story-index" role="tablist" aria-label="Biography chapters">
          {STORY_CHAPTERS.map((c, idx) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              className="d-story-idx-btn"
              aria-selected={c.id === chapter.id}
              onClick={() => selectChapter(idx)}
            >
              <span>{c.label}</span>
              <span className="tabular" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-muted)' }}>0{idx + 1}</span>
            </button>
          ))}
        </div>
      </aside>

      {/* Right Wide-Margin Editorial Column + Inline Milestone Ledger */}
      <div style={{ display: 'grid', gap: '20px', minWidth: 0 }}>
        <article className="d-panel story-selectable">
          <p className="scene-kicker tabular">{chapter.kicker}</p>
          <div className="gsap-line-mask">
            <h2 className="scene-heading gsap-line-inner">{chapter.headline}</h2>
          </div>
          <p className="scene-copy gsap-fade">{chapter.body}</p>

          <ul className="d-swiss-list gsap-fade">
            {chapter.highlights.map((h, i) => (
              <li key={h}>
                <span className="d-swiss-list__key tabular">NOTE 0{i + 1}</span>
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </article>

        <div className="d-panel">
          <span className="scene-kicker tabular">MILESTONE LEDGER (05)</span>
          <ul className="d-swiss-list">
            {JOURNEY_TIMELINE.map((t) => (
              <li key={t.id}>
                <span className="d-swiss-list__key tabular">{t.period}</span>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.9rem' }}>{t.title}</strong>
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>{t.detail}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <SelectionQuotePill containerRef={scopeRef} />
    </section>
  );
}
