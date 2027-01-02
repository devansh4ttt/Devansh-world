import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLiquidSheen } from '../../hooks/useLiquidSheen';
import { ProjectEntry } from '../../types/portfolio';

interface ProjectCaseSheetProps {
  project: ProjectEntry | null;
  onClose: () => void;
}

export function ProjectCaseSheet({ project, onClose }: ProjectCaseSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, startY: 0, dy: 0 });

  useLiquidSheen(sheetRef);

  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, onClose]);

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
      {project && (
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
            className="outfit-sheet case-sheet liquid-glass liquid-glass--bezel"
            role="dialog"
            aria-modal="true"
            aria-label={`${project.name} case study`}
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
                <p className="scene-kicker tabular">
                  {project.category.toUpperCase()} · {project.year}
                </p>
                <h2 className="outfit-sheet__title">{project.name}</h2>
              </div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>
                Close
              </button>
            </div>

            <div className="case-sheet__blocks">
              <div className="case-sheet__block">
                <span className="scene-kicker">CHALLENGE</span>
                <p>{project.challenge}</p>
              </div>
              <div className="case-sheet__block">
                <span className="scene-kicker">ARCHITECTURE</span>
                <p>{project.architecture}</p>
              </div>
              <div className="case-sheet__block">
                <span className="scene-kicker">OUTCOME</span>
                <p>{project.outcome}</p>
              </div>
            </div>

            <ul className="stack-tag-list" style={{ marginTop: 0 }}>
              {project.stack.map((tech) => (
                <li key={tech} className="stack-tag">
                  {tech}
                </li>
              ))}
            </ul>

            <div className="outfit-sheet__actions">
              {project.repoUrl && (
                <a className="btn btn--primary btn--sm" href={project.repoUrl} target="_blank" rel="noopener noreferrer">
                  GitHub Repo
                </a>
              )}
              {project.liveUrl && (
                <a className="btn btn--ghost btn--sm" href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                  Live Site
                </a>
              )}
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
