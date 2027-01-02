import React, { useEffect, useRef } from 'react';
import { useLiquidSheen } from '../../hooks/useLiquidSheen';
import { triggerHaptic } from '../../lib/haptics';

export interface RotaryDialOption {
  id: string;
  label: string;
  swatch?: string;
}

interface LiquidRotaryDialProps {
  options: RotaryDialOption[];
  activeId: string;
  onSelect: (id: string) => void;
  ariaLabel: string;
}

const STEP_PX = 42;
const TICKS = Array.from({ length: 21 }, (_, i) => i - 10);

export function LiquidRotaryDial({ options, activeId, onSelect, ariaLabel }: LiquidRotaryDialProps) {
  const dialRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const activeIdx = Math.max(0, options.findIndex((o) => o.id === activeId));
  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    baseOffset: 0,
    lastIdx: activeIdx,
    rafId: 0,
    nextOffset: 0,
  });

  useLiquidSheen(dialRef);

  const commitOffset = (px: number) => {
    const strip = stripRef.current;
    if (!strip) return;
    strip.style.setProperty('--dial-x', `${px.toFixed(1)}px`);
  };

  useEffect(() => {
    dragRef.current.lastIdx = activeIdx;
    const centerIndex = (options.length - 1) / 2;
    const targetOffset = (centerIndex - activeIdx) * STEP_PX;
    commitOffset(targetOffset);
  }, [activeIdx, options.length]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const d = dragRef.current;
    const centerIndex = (options.length - 1) / 2;
    d.active = true;
    d.moved = false;
    d.startX = e.clientX;
    d.baseOffset = (centerIndex - activeIdx) * STEP_PX;
    d.lastIdx = activeIdx;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.dataset.dragging = 'true';
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;

    const dx = e.clientX - d.startX;
    if (Math.abs(dx) > 5) d.moved = true;

    const centerIndex = (options.length - 1) / 2;
    const minOff = (centerIndex - (options.length - 1)) * STEP_PX - 14;
    const maxOff = centerIndex * STEP_PX + 14;
    const clamped = Math.max(minOff, Math.min(maxOff, d.baseOffset + dx));
    d.nextOffset = clamped;

    if (!d.rafId) {
      d.rafId = requestAnimationFrame(() => {
        d.rafId = 0;
        commitOffset(d.nextOffset);
      });
    }

    const rawIdx = Math.round(centerIndex - clamped / STEP_PX);
    const nextIdx = Math.max(0, Math.min(options.length - 1, rawIdx));
    if (nextIdx !== d.lastIdx) {
      d.lastIdx = nextIdx;
      triggerHaptic('scrub');
      onSelect(options[nextIdx].id);
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    const moved = d.moved;
    const finalIdx = d.lastIdx;
    d.active = false;
    e.currentTarget.dataset.dragging = 'false';
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (!moved) {
      const nextIdx = (activeIdx + 1) % options.length;
      triggerHaptic('tap');
      onSelect(options[nextIdx].id);
      return;
    }

    const centerIndex = (options.length - 1) / 2;
    commitOffset((centerIndex - finalIdx) * STEP_PX);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      const nextIdx = Math.min(options.length - 1, activeIdx + 1);
      if (nextIdx !== activeIdx) {
        triggerHaptic('tap');
        onSelect(options[nextIdx].id);
      }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      const nextIdx = Math.max(0, activeIdx - 1);
      if (nextIdx !== activeIdx) {
        triggerHaptic('tap');
        onSelect(options[nextIdx].id);
      }
    }
  };

  const activeOpt = options[activeIdx] || options[0];
  const degree = Math.round((activeIdx - (options.length - 1) / 2) * 20);

  return (
    <div className="rotary-dial-wrap" data-no-swipe="true">
      <div className="rotary-dial-meta tabular">
        <span className="rotary-dial-meta__swatch-wrap">
          {activeOpt?.swatch && (
            <span
              className="rotary-dial-meta__dot"
              style={{
                background:
                  activeOpt.swatch === 'transparent'
                    ? 'conic-gradient(#1a1c22 0 90deg, #f5f3ee 90deg 180deg, #7a8392 180deg 270deg, #26364a 270deg 360deg)'
                    : activeOpt.swatch,
              }}
            />
          )}
          <strong>{activeOpt?.label}</strong>
        </span>
        <span>{degree >= 0 ? `+${degree}°` : `${degree}°`} · DRAG DIAL</span>
      </div>

      <div
        ref={dialRef}
        role="slider"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-valuemin={1}
        aria-valuemax={options.length}
        aria-valuenow={activeIdx + 1}
        aria-valuetext={activeOpt?.label}
        className="rotary-dial liquid-glass liquid-glass--bezel"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onKeyDown={onKeyDown}
      >
        <div className="rotary-dial__reticle" aria-hidden="true" />
        <div ref={stripRef} className="rotary-dial__strip" aria-hidden="true">
          {TICKS.map((t) => (
            <span
              key={t}
              className={`rotary-tick ${t % 3 === 0 ? 'rotary-tick--major' : ''}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
