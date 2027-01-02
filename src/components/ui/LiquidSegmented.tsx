import React, { useCallback, useEffect, useRef } from 'react';
import { useLiquidSheen } from '../../hooks/useLiquidSheen';
import { triggerHaptic } from '../../lib/haptics';

export interface LiquidSegmentOption {
  id: string;
  label: string;
}

interface LiquidSegmentedProps {
  options: LiquidSegmentOption[];
  activeId: string;
  onSelect: (id: string) => void;
  ariaLabel: string;
}

export function LiquidSegmented({ options, activeId, onSelect, ariaLabel }: LiquidSegmentedProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const scrubRef = useRef({ active: false, moved: false, startX: 0, lastX: 0, lastTime: 0, rafId: 0 });

  useLiquidSheen(lensRef);

  const activeIndex = Math.max(0, options.findIndex((o) => o.id === activeId));

  const place = useCallback((index: number, sx = 1, sy = 1) => {
    const track = trackRef.current;
    const btn = btnRefs.current[index];
    if (!track || !btn) return;
    track.style.setProperty('--lens-x', `${(btn.offsetLeft - 4).toFixed(1)}px`);
    track.style.setProperty('--lens-w', `${btn.offsetWidth.toFixed(1)}px`);
    track.style.setProperty('--lens-sx', sx.toFixed(3));
    track.style.setProperty('--lens-sy', sy.toFixed(3));
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      place(activeIndex, 1.12, 0.94);
      const t = window.setTimeout(() => place(activeIndex, 1, 1), 150);
      return () => window.clearTimeout(t);
    }
    place(activeIndex, 1, 1);
    return undefined;
  }, [activeIndex, place]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const ro = new ResizeObserver(() => place(activeIndex, 1, 1));
    ro.observe(track);
    place(activeIndex, 1, 1);
    return () => ro.disconnect();
  }, [activeIndex, place]);

  const nearestIdx = (relX: number) => {
    let bestIdx = activeIndex;
    let bestDist = Infinity;
    btnRefs.current.forEach((btn, i) => {
      if (!btn) return;
      const d = Math.abs(relX - (btn.offsetLeft + btn.offsetWidth / 2));
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    });
    return bestIdx;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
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

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = scrubRef.current;
    const track = trackRef.current;
    if (!s.active || !track) return;
    if (Math.abs(e.clientX - s.startX) > 6) s.moved = true;
    if (!s.moved) return;

    const rect = track.getBoundingClientRect();
    const relX = e.clientX - rect.left + track.scrollLeft;
    const now = performance.now();
    const vx = (e.clientX - s.lastX) / Math.max(8, now - s.lastTime);
    s.lastX = e.clientX;
    s.lastTime = now;

    const lensW = btnRefs.current[activeIndex]?.offsetWidth || 84;
    const clampedLeft = Math.max(0, Math.min(track.scrollWidth - lensW - 8, relX - lensW / 2 - 4));
    const stretch = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0
      : Math.min(0.18, Math.abs(vx) * 0.14);

    if (!s.rafId) {
      s.rafId = requestAnimationFrame(() => {
        s.rafId = 0;
        track.style.setProperty('--lens-x', `${clampedLeft.toFixed(1)}px`);
        track.style.setProperty('--lens-sx', (1 + stretch).toFixed(3));
        track.style.setProperty('--lens-sy', (1 - stretch * 0.45).toFixed(3));
      });
    }

    const n = nearestIdx(relX);
    if (options[n] && options[n].id !== activeId) { triggerHaptic('scrub'); onSelect(options[n].id); }
  };

  const finishScrub = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = scrubRef.current;
    const track = trackRef.current;
    if (!s.active || !track) return;
    s.active = false;
    track.dataset.scrubbing = 'false';
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);

    const rect = track.getBoundingClientRect();
    const n = nearestIdx(e.clientX - rect.left + track.scrollLeft);
    if (options[n]) {
      onSelect(options[n].id);
      place(n, 1, 1);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (activeIndex + 1) % options.length;
      onSelect(options[next].id);
      btnRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (activeIndex - 1 + options.length) % options.length;
      onSelect(options[prev].id);
      btnRefs.current[prev]?.focus();
    }
  };

  return (
    <div className="liquid-segmented-scroll" data-no-swipe="true">
      <div
        ref={trackRef}
        className="liquid-segmented"
        role="tablist"
        aria-label={ariaLabel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishScrub}
        onPointerCancel={finishScrub}
        onKeyDown={handleKeyDown}
      >
        <div ref={lensRef} className="liquid-segmented__lens liquid-glass liquid-glass--bezel" aria-hidden="true" />
        {options.map((opt, idx) => (
          <button
            key={opt.id}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            className="liquid-segmented__btn"
            aria-selected={idx === activeIndex}
            tabIndex={idx === activeIndex ? 0 : -1}
            onClick={() => { if (opt.id !== activeId) triggerHaptic('tap'); onSelect(opt.id); }}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
