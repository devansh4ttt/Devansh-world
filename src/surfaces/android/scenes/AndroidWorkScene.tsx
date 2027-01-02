import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PROJECTS } from '../../../config/portfolioData';
import { ChevronIcon } from '../../../components/icons/BrandIcons';
import { CipherText } from '../../../components/ui/CipherText';
import { LiquidSegmented } from '../../../components/ui/LiquidSegmented';
import { useGithubStats } from '../../../hooks/useGithubStats';
import { triggerHaptic } from '../../../lib/haptics';
import { ProjectCaseSheet } from '../../../features/sections/ProjectCaseSheet';

export function AndroidWorkScene() {
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState(1);
  const [caseOpen, setCaseOpen] = useState(false);

  const frameRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, dx: 0, axis: 'none' as 'none' | 'x' | 'y' });
  const { stats } = useGithubStats();
  const project = PROJECTS[idx];

  const select = (nextIdx: number) => {
    const wrapped = (nextIdx + PROJECTS.length) % PROJECTS.length;
    setDir(wrapped >= idx ? 1 : -1);
    setIdx(wrapped);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, dx: 0, axis: 'none' };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    const el = frameRef.current;
    if (!d.active || !el) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (d.axis === 'none') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      d.axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : 'y';
      if (d.axis === 'x') el.dataset.dragging = 'true';
    }
    if (d.axis !== 'x') return;
    d.dx = dx;
    el.style.transform = `translate3d(${((dx * 0.4) / (1 + Math.abs(dx) * 0.0028)).toFixed(1)}px, 0, 0)`;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    const el = frameRef.current;
    if (!d.active || !el) return;
    const dx = d.dx;
    const wasX = d.axis === 'x';
    d.active = false;
    d.axis = 'none';
    el.dataset.dragging = 'false';
    el.style.transform = '';
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (wasX && Math.abs(dx) > 40) {
      triggerHaptic('tap');
      select(idx + (dx < 0 ? 1 : -1));
    }
  };

  return (
    <section className="a-stack" aria-label="Featured projects">
      <div
        ref={frameRef}
        className="a-work-frame metallic-rim"
        data-no-swipe="true"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="a-work-inner">
          <div className="a-pips" role="tablist" aria-label="Project list">
            {PROJECTS.map((p, i) => (
              <button key={p.id} type="button" role="tab" className="a-pip" aria-selected={i === idx} aria-label={p.name} onClick={() => select(i)}>
                <span />
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.img
              key={project.id}
              src={project.previewImage}
              alt={`${project.name} preview`}
              decoding="async"
              initial={{ opacity: 0.25, clipPath: dir >= 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }}
              animate={{ opacity: 1, clipPath: 'inset(0 0 0 0%)' }}
              exit={{ opacity: 0.15 }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            />
          </AnimatePresence>

          <motion.span
            key={`awstreak-${project.id}`}
            className="specular-wipe-streak"
            aria-hidden="true"
            initial={{ x: dir >= 0 ? '120%' : '-120%', opacity: 0.65 }}
            animate={{ x: dir >= 0 ? '-135%' : '135%', opacity: 0 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          />

          <button type="button" className="a-arrow a-arrow--prev liquid-glass" onClick={() => select(idx - 1)} aria-label="Previous project">
            <ChevronIcon direction="left" />
          </button>
          <button type="button" className="a-arrow a-arrow--next liquid-glass" onClick={() => select(idx + 1)} aria-label="Next project">
            <ChevronIcon direction="right" />
          </button>

          <div className="a-work-caption liquid-glass">
            <CipherText text={project.category.toUpperCase()} />
            <span className="tabular">{project.year}</span>
          </div>
        </div>
      </div>

      <LiquidSegmented
        options={PROJECTS.map((p) => ({ id: p.id, label: p.name }))}
        activeId={project.id}
        onSelect={(id) => {
          const i = PROJECTS.findIndex((p) => p.id === id);
          if (i >= 0) select(i);
        }}
        ariaLabel="Project selector"
      />

      <div className="a-card">
        <p className="scene-kicker tabular">04 / PROJECT 0{idx + 1} OF 0{PROJECTS.length}</p>
        <h2 className="scene-heading">{project.name}</h2>
        <p className="scene-copy">{project.description}</p>
        <ul className="stack-tag-list">
          {project.stack.map((t) => <li key={t} className="stack-tag">{t}</li>)}
        </ul>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }} data-no-swipe="true">
          <button type="button" className="btn btn--primary btn--sm" onClick={() => { triggerHaptic('tap'); setCaseOpen(true); }}>
            Case Study Sheet
          </button>
          {project.repoUrl && (
            <a className="btn btn--ghost btn--sm" href={project.repoUrl} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          )}
          {project.liveUrl && (
            <a className="btn btn--ghost btn--sm" href={project.liveUrl} target="_blank" rel="noopener noreferrer">
              Live Site
            </a>
          )}
        </div>
      </div>

      {stats && stats.latestRepos.length > 0 && (
        <div className="gh-edge-strip" data-no-swipe="true">
          <div className="gh-edge-strip__head">
            <span className="scene-kicker tabular">GITHUB EDGE · @{stats.handle} ({stats.publicRepos})</span>
            <span className="gh-edge-badge tabular">{stats.edgeColo}</span>
          </div>
          <div className="gh-edge-repos">
            {stats.latestRepos.slice(0, 3).map((repo) => (
              <a key={repo.name} href={repo.url} target="_blank" rel="noopener noreferrer" className="gh-repo-chip">
                <strong>{repo.name}</strong>
                <span className="tabular">{repo.language}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      <ProjectCaseSheet project={caseOpen ? project : null} onClose={() => setCaseOpen(false)} />
    </section>
  );
}
