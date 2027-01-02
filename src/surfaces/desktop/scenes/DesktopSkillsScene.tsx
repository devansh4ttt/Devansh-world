import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SKILLS } from '../../../config/portfolioData';
import { LiquidSegmented } from '../../../components/ui/LiquidSegmented';
import { useSceneChoreography } from '../../../hooks/useSceneChoreography';

const DOMAIN_FILTERS = [
  { id: 'All', label: 'All (08)' },
  { id: 'Core', label: 'Core' },
  { id: 'Web', label: 'Web' },
  { id: 'Data & Security', label: 'Security & Data' },
  { id: 'AI & Systems', label: 'AI & Systems' },
];

const COORDS: Record<string, { x: number; y: number }> = {
  python: { x: 112, y: 52 },
  javascript: { x: 256, y: 36 },
  html: { x: 404, y: 48 },
  css: { x: 492, y: 118 },
  sql: { x: 446, y: 202 },
  security: { x: 294, y: 218 },
  git: { x: 146, y: 204 },
  aiml: { x: 64, y: 128 },
};

const LINKS: Array<[string, string]> = [
  ['python', 'aiml'],
  ['python', 'sql'],
  ['javascript', 'html'],
  ['html', 'css'],
  ['javascript', 'security'],
  ['security', 'sql'],
  ['git', 'javascript'],
  ['aiml', 'javascript'],
];

const HUB = { x: 280, y: 126 };

export function DesktopSkillsScene() {
  const [domain, setDomain] = useState('All');
  const [activeId, setActiveId] = useState(SKILLS[0].id);
  const scopeRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const nodeRefs = useRef<Record<string, SVGGElement | null>>({});
  const magnetRef = useRef<{ active: boolean; px: number; py: number; rafId: number; offsets: Record<string, { x: number; y: number }> }>({
    active: false,
    px: HUB.x,
    py: HUB.y,
    rafId: 0,
    offsets: {},
  });

  const filtered = domain === 'All' ? SKILLS : SKILLS.filter((s) => s.domain === domain);
  const active = SKILLS.find((s) => s.id === activeId) || filtered[0] || SKILLS[0];

  useSceneChoreography(scopeRef, 'd-skills');

  useEffect(() => {
    const m = magnetRef.current;
    return () => { if (m.rafId) cancelAnimationFrame(m.rafId); };
  }, []);

  const stepMagnet = () => {
    const m = magnetRef.current;
    m.rafId = 0;
    let moving = false;
    SKILLS.forEach((skill) => {
      const pt = COORDS[skill.id];
      const g = nodeRefs.current[skill.id];
      if (!pt || !g) return;
      let tx = 0;
      let ty = 0;
      if (m.active) {
        const dx = m.px - pt.x;
        const dy = m.py - pt.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < 190) {
          const strength = (1 - dist / 190) * 16;
          tx = (dx / dist) * strength;
          ty = (dy / dist) * strength;
        }
      }
      const cur = m.offsets[skill.id] || { x: 0, y: 0 };
      cur.x += (tx - cur.x) * 0.18;
      cur.y += (ty - cur.y) * 0.18;
      m.offsets[skill.id] = cur;
      g.setAttribute('transform', `translate(${cur.x.toFixed(2)}, ${cur.y.toFixed(2)})`);
      if (Math.abs(tx - cur.x) > 0.15 || Math.abs(ty - cur.y) > 0.15) moving = true;
    });
    if (m.active || moving) m.rafId = requestAnimationFrame(stepMagnet);
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const m = magnetRef.current;
    m.active = true;
    m.px = ((e.clientX - rect.left) / rect.width) * 560;
    m.py = ((e.clientY - rect.top) / rect.height) * 256;
    if (!m.rafId) m.rafId = requestAnimationFrame(stepMagnet);
  };

  const onLeave = () => {
    magnetRef.current.active = false;
    if (!magnetRef.current.rafId) magnetRef.current.rafId = requestAnimationFrame(stepMagnet);
  };

  return (
    <section ref={scopeRef} style={{ display: 'grid', gap: '20px', width: '100%' }} aria-label="Technical skills architecture">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', flexWrap: 'wrap' }}>
        <div>
          <p className="scene-kicker tabular">03 / TECHNICAL ARCHITECTURE</p>
          <div className="gsap-line-mask" style={{ marginTop: '4px' }}>
            <h2 className="scene-heading gsap-line-inner">Tools, Cryptography &amp; Systems</h2>
          </div>
        </div>

        <LiquidSegmented
          options={DOMAIN_FILTERS}
          activeId={domain}
          onSelect={(d) => {
            setDomain(d);
            const list = d === 'All' ? SKILLS : SKILLS.filter((s) => s.domain === d);
            if (list.length && !list.some((s) => s.id === activeId)) setActiveId(list[0].id);
          }}
          ariaLabel="Filter engineering domain"
        />
      </div>

      <div className="d-spread d-spread--wide-left">
        <div className="d-panel gsap-fade">
          <svg
            ref={svgRef}
            className="skills-topology-svg"
            viewBox="0 0 560 256"
            role="img"
            aria-label="Magnetic constellation topology"
            onPointerMove={onMove}
            onPointerLeave={onLeave}
          >
            <ellipse cx={HUB.x} cy={HUB.y} rx="212" ry="96" pathLength={100} className="topo-orbit topo-ink-draw" />
            <ellipse cx={HUB.x} cy={HUB.y} rx="124" ry="56" pathLength={100} className="topo-orbit topo-orbit--inner topo-ink-draw topo-ink-draw--delay" />
            {LINKS.map(([a, b]) => {
              const p1 = COORDS[a];
              const p2 = COORDS[b];
              if (!p1 || !p2) return null;
              return <line key={`${a}-${b}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} className={a === active.id || b === active.id ? 'topo-link topo-link--active' : 'topo-link'} />;
            })}
            {SKILLS.map((s) => {
              const pt = COORDS[s.id];
              if (!pt) return null;
              const inDom = domain === 'All' || s.domain === domain;
              return <line key={`sp-${s.id}`} x1={HUB.x} y1={HUB.y} x2={pt.x} y2={pt.y} className={s.id === active.id ? 'topo-spoke topo-spoke--active' : 'topo-spoke'} style={{ opacity: inDom ? undefined : 0.16 }} />;
            })}
            <g>
              <circle cx={HUB.x} cy={HUB.y} r="32" className="topo-hub-ring" />
              <circle cx={HUB.x} cy={HUB.y} r="25" className="topo-hub-core" />
              <text x={HUB.x} y={HUB.y - 3} textAnchor="middle" className="topo-hub-title">STACK</text>
              <text x={HUB.x} y={HUB.y + 11} textAnchor="middle" className="topo-hub-sub">08 NODES</text>
            </g>
            {SKILLS.map((skill) => {
              const pt = COORDS[skill.id];
              if (!pt) return null;
              const isActive = skill.id === active.id;
              const inDom = domain === 'All' || skill.domain === domain;
              const short = skill.id === 'javascript' ? 'JS' : skill.id === 'security' ? 'E2EE' : skill.id === 'aiml' ? 'AI' : skill.id === 'git' ? 'GIT' : skill.name;
              return (
                <g
                  key={skill.id}
                  ref={(el) => { nodeRefs.current[skill.id] = el; }}
                  className={isActive ? 'topo-node topo-node--active' : 'topo-node'}
                  style={{ opacity: inDom ? 1 : 0.34 }}
                  role="button"
                  tabIndex={0}
                  aria-label={skill.name}
                  onMouseEnter={() => setActiveId(skill.id)}
                  onClick={() => setActiveId(skill.id)}
                  onFocus={() => setActiveId(skill.id)}
                >
                  <circle cx={pt.x} cy={pt.y} r="26" fill="transparent" />
                  <circle cx={pt.x} cy={pt.y} r={isActive ? 23 : 19} className="topo-node-halo" />
                  <circle cx={pt.x} cy={pt.y} r={isActive ? 17 : 14} className="topo-node-bg" />
                  <text x={pt.x} y={pt.y + 3.5} textAnchor="middle" className="topo-node-label">{short}</text>
                </g>
              );
            })}
          </svg>
        </div>

        <AnimatePresence mode="wait">
          <motion.article
            key={active.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="d-panel"
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.55rem' }}>{active.name}</h3>
              <span className="scene-kicker">{active.domain}</span>
            </div>
            <p className="scene-copy">{active.summary}</p>
            <ul className="d-swiss-list">
              <li>
                <span className="d-swiss-list__key">CONTEXT</span>
                <span>{active.context}</span>
              </li>
              <li>
                <span className="d-swiss-list__key">APPLIED IN</span>
                <span>{active.usedIn.join(' · ')}</span>
              </li>
            </ul>
          </motion.article>
        </AnimatePresence>
      </div>
    </section>
  );
}
