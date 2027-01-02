import React, { useEffect, useRef } from 'react';
import { useLiquidSheen } from '../../hooks/useLiquidSheen';
import { triggerHaptic } from '../../lib/haptics';

interface LiquidSwitchProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

export function LiquidSwitch({ id, label, checked, onChange }: LiquidSwitchProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    progress: checked ? 1 : 0,
    rafId: 0,
  });

  useLiquidSheen(thumbRef);

  const applyVars = (p: number, sx: number, sy: number) => {
    const el = trackRef.current;
    if (!el) return;
    el.style.setProperty('--sw-progress', p.toFixed(3));
    el.style.setProperty('--thumb-sx', sx.toFixed(3));
    el.style.setProperty('--thumb-sy', sy.toFixed(3));
  };

  useEffect(() => {
    dragRef.current.progress = checked ? 1 : 0;
    applyVars(checked ? 1 : 0, 1, 1);
  }, [checked]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const d = dragRef.current;
    d.active = true;
    d.moved = false;
    d.startX = e.clientX;
    d.lastX = e.clientX;
    d.lastTime = performance.now();
    d.velocity = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.dataset.dragging = 'true';
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    const dx = e.clientX - d.startX;
    if (Math.abs(dx) > 4) d.moved = true;

    const now = performance.now();
    const dt = Math.max(8, now - d.lastTime);
    d.velocity = (e.clientX - d.lastX) / dt;
    d.lastX = e.clientX;
    d.lastTime = now;

    const base = checked ? 1 : 0;
    d.progress = Math.max(0, Math.min(1, base + dx / 24));

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stretch = reduced ? 0 : Math.min(0.22, Math.abs(d.velocity) * 0.24);
    const sx = 1 + stretch;
    const sy = 1 - stretch * 0.62;

    if (!d.rafId) {
      d.rafId = requestAnimationFrame(() => {
        d.rafId = 0;
        applyVars(d.progress, sx, sy);
      });
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    d.active = false;
    e.currentTarget.dataset.dragging = 'false';
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    let next = checked;
    if (!d.moved) next = !checked;
    else if (d.velocity > 0.35) next = true;
    else if (d.velocity < -0.35) next = false;
    else next = d.progress >= 0.5;

    applyVars(next ? 1 : 0, 1, 1);
    if (next !== checked) { triggerHaptic('tap'); onChange(next); }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      onChange(!checked);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(false);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(true);
    }
  };

  return (
    <div className="liquid-switch-row" data-no-swipe="true">
      <label htmlFor={id} className="liquid-switch__label" onClick={() => onChange(!checked)}>
        {label}
      </label>
      <div
        ref={trackRef}
        id={id}
        role="switch"
        tabIndex={0}
        aria-checked={checked}
        aria-label={label}
        className="liquid-switch"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onKeyDown={handleKeyDown}
      >
        <span className="liquid-switch__fill" aria-hidden="true" />
        <span ref={thumbRef} className="liquid-switch__thumb liquid-glass" aria-hidden="true" />
      </div>
    </div>
  );
}
