import React, { useCallback, useEffect, useRef } from 'react';
import { CHAPTERS } from '../../config/portfolioData';
import { useKeyboardOpen } from '../../hooks/useKeyboardOpen';
import { useLiquidSheen } from '../../hooks/useLiquidSheen';
import { triggerHaptic } from '../../lib/haptics';
import { useSwipeDeck } from './SwipeDeckProvider';

export function FloatingLiquidDock() {
  const { activeIndex, goTo } = useSwipeDeck();
  const isKeyboardOpen = useKeyboardOpen();
  const dockRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const scrubRef = useRef({ active: false, moved: false, startX: 0, lastX: 0, lastTime: 0, rafId: 0 });

  useLiquidSheen(dockRef);

  const placeLens = useCallback((idx: number, sx = 1, sy = 1) => {
    const dock = dockRef.current;
    const btn = btnRefs.current[idx];
    if (!dock || !btn) return;
    dock.style.setProperty('--lens-x', `${(btn.offsetLeft - 5).toFixed(1)}px`);
    dock.style.setProperty('--lens-w', `${btn.offsetWidth.toFixed(1)}px`);
    dock.style.setProperty('--lens-sx', sx.toFixed(3));
    dock.style.setProperty('--lens-sy', sy.toFixed(3));
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const btn = btnRefs.current[activeIndex];
    /* Keep active tab smoothly centered inside dock on ultra-narrow 320px Android screens */
    if (btn && dockRef.current && dockRef.current.scrollWidth > dockRef.current.clientWidth + 4) {
      btn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    }

    if (!reduced) {
      placeLens(activeIndex, 1.14, 0.92);
      const t = window.setTimeout(() => placeLens(activeIndex, 1, 1), 160);
      return () => window.clearTimeout(t);
    }
    placeLens(activeIndex, 1, 1);
    return undefined;
  }, [activeIndex, placeLens]);

  useEffect(() => {
    const dock = dockRef.current;
    if (!dock) return;
    const ro = new ResizeObserver(() => placeLens(activeIndex, 1, 1));
    ro.observe(dock);
    placeLens(activeIndex, 1, 1);
    return () => ro.disconnect();
  }, [activeIndex, placeLens]);

  const nearestIdx = (relX: number) => {
    let best = activeIndex;
    let bestD = Infinity;
    btnRefs.current.forEach((btn, i) => {
      if (!btn) return;
      const d = Math.abs(relX - (btn.offsetLeft + btn.offsetWidth / 2));
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const s = scrubRef.current;
    s.active = true;
    s.moved = false;
    s.startX = e.clientX;
    s.lastX = e.clientX;
    s.lastTime = performance.now();
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.dataset.scrubbing = 'true';
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = scrubRef.current;
    const dock = dockRef.current;
    if (!s.active || !dock) return;
    if (Math.abs(e.clientX - s.startX) > 6) s.moved = true;
    if (!s.moved) return;

    const rect = dock.getBoundingClientRect();
    const relX = e.clientX - rect.left + dock.scrollLeft;
    const now = performance.now();
    const vx = (e.clientX - s.lastX) / Math.max(8, now - s.lastTime);
    s.lastX = e.clientX;
    s.lastTime = now;

    const lensW = btnRefs.current[activeIndex]?.offsetWidth || 62;
    const clamped = Math.max(0, Math.min(dock.scrollWidth - lensW - 10, relX - lensW / 2 - 5));
    const stretch = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0
      : Math.min(0.2, Math.abs(vx) * 0.16);

    if (!s.rafId) {
      s.rafId = requestAnimationFrame(() => {
        s.rafId = 0;
        dock.style.setProperty('--lens-x', `${clamped.toFixed(1)}px`);
        dock.style.setProperty('--lens-sx', (1 + stretch).toFixed(3));
        dock.style.setProperty('--lens-sy', (1 - stretch * 0.45).toFixed(3));
      });
    }

    const n = nearestIdx(relX);
    if (n !== activeIndex) { triggerHaptic('scrub'); goTo(n); }
  };

  const finishScrub = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = scrubRef.current;
    const dock = dockRef.current;
    if (!s.active || !dock) return;
    s.active = false;
    dock.dataset.scrubbing = 'false';
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);

    const rect = dock.getBoundingClientRect();
    const n = nearestIdx(e.clientX - rect.left + dock.scrollLeft);
    goTo(n);
    placeLens(n, 1, 1);
  };

  return (
    <div
      className={`floating-nav-wrap ${isKeyboardOpen ? 'is-keyboard-hidden' : ''}`}
      data-no-swipe="true"
    >
      <nav
        ref={dockRef}
        className="floating-nav-dock liquid-glass liquid-glass--bezel"
        aria-label="Primary portfolio chapters. Press and drag horizontally to scrub."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishScrub}
        onPointerCancel={finishScrub}
      >
        <div className="floating-nav-lens" aria-hidden="true" />
        {CHAPTERS.map((chap, idx) => (
          <button
            key={chap.id}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            className="floating-nav-btn"
            aria-current={idx === activeIndex ? 'step' : undefined}
            onClick={() => { if (idx !== activeIndex) triggerHaptic('tap'); goTo(idx); }}
          >
            {chap.shortLabel}
          </button>
        ))}
      </nav>
    </div>
  );
}
