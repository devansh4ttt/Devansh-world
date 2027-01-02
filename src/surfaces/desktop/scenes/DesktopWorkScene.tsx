import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PROJECTS } from '../../../config/portfolioData';
import { ChevronIcon } from '../../../components/icons/BrandIcons';
import { CipherText } from '../../../components/ui/CipherText';
import { LiquidSegmented } from '../../../components/ui/LiquidSegmented';
import { MagneticButton } from '../../../components/ui/MagneticButton';
import { useGithubStats } from '../../../hooks/useGithubStats';
import { useSceneChoreography } from '../../../hooks/useSceneChoreography';

export function DesktopWorkScene() {
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState(1);
  const scopeRef = useRef<HTMLDivElement>(null);
  const { stats } = useGithubStats();
  const project = PROJECTS[idx];

  useSceneChoreography(scopeRef, idx);

  const select = (nextIdx: number) => {
    const wrapped = (nextIdx + PROJECTS.length) % PROJECTS.length;
    setDir(wrapped >= idx ? 1 : -1);
    setIdx(wrapped);
  };

  return (
    <section ref={scopeRef} style={{ display: 'grid', gap: '20px', width: '100%' }} aria-label="Featured projects showcase">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
        <LiquidSegmented
          options={PROJECTS.map((p) => ({ id: p.id, label: p.name }))}
          activeId={project.id}
          onSelect={(id) => {
            const target = PROJECTS.findIndex((p) => p.id === id);
            if (target >= 0) select(target);
          }}
          ariaLabel="Select project case study"
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="scene-kicker tabular">0{idx + 1} / 0{PROJECTS.length}</span>
          <button type="button" className="circle-btn circle-btn--xs" onClick={() => select(idx - 1)} aria-label="Previous project">
            <ChevronIcon direction="left" />
          </button>
          <button type="button" className="circle-btn circle-btn--xs" onClick={() => select(idx + 1)} aria-label="Next project">
            <ChevronIcon direction="right" />
          </button>
        </div>
      </div>

      <div className="d-spread d-spread--equal">
        <div style={{ display: 'grid', gap: '14px' }}>
          <div className="d-work-plate metallic-rim">
            <div className="d-work-plate__inner">
              <AnimatePresence mode="wait">
                <motion.img
                  key={project.id}
                  src={project.previewImage}
                  alt={`${project.name} preview`}
                  initial={{ opacity: 0.25, clipPath: dir >= 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }}
                  animate={{ opacity: 1, clipPath: 'inset(0 0 0 0%)' }}
                  exit={{ opacity: 0.15 }}
                  transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                />
              </AnimatePresence>

              <motion.span
                key={`dwstreak-${project.id}`}
                className="specular-wipe-streak"
                aria-hidden="true"
                initial={{ x: dir >= 0 ? '120%' : '-120%', opacity: 0.68 }}
                animate={{ x: dir >= 0 ? '-135%' : '135%', opacity: 0 }}
                transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
              />

              <div className="d-portrait-hud liquid-glass">
                <CipherText text={project.category.toUpperCase()} />
                <span className="tabular">{project.year}</span>
              </div>
            </div>
          </div>

          {stats && stats.latestRepos.length > 0 && (
            <div className="gh-edge-strip">
              <div className="gh-edge-strip__head">
                <span className="scene-kicker tabular">LIVE CLOUDFLARE EDGE · @{stats.handle} ({stats.publicRepos} REPOS)</span>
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
        </div>

        {/* Full Inline Swiss Engineering Ledger (Challenge / Architecture / Outcome) */}
        <article className="d-panel">
          <div className="gsap-line-mask">
            <h2 className="scene-heading gsap-line-inner">{project.name}</h2>
          </div>
          <p className="scene-copy gsap-fade">{project.description}</p>

          <ul className="d-swiss-list gsap-fade">
            <li>
              <span className="d-swiss-list__key">CHALLENGE</span>
              <span>{project.challenge}</span>
            </li>
            <li>
              <span className="d-swiss-list__key">ARCHITECTURE</span>
              <span>{project.architecture}</span>
            </li>
            <li>
              <span className="d-swiss-list__key">OUTCOME</span>
              <span>{project.outcome}</span>
            </li>
          </ul>

          <ul className="stack-tag-list">
            {project.stack.map((t) => <li key={t} className="stack-tag">{t}</li>)}
          </ul>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '4px' }}>
            {project.repoUrl && (
              <MagneticButton className="btn btn--primary btn--sm" href={project.repoUrl} target="_blank" rel="noopener noreferrer">
                Inspect GitHub Repo
              </MagneticButton>
            )}
            {project.liveUrl && (
              <MagneticButton className="btn btn--ghost btn--sm" href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                Open Live Build
              </MagneticButton>
            )}
          </div>
        </article>
      </div>
    </section>
  );
}
