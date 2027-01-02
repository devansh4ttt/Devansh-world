import React, { useEffect, useRef, useState } from 'react';
import { triggerHaptic } from '../../lib/haptics';
import { triggerMilestoneBurst } from '../../lib/particleBurst';

interface HoldConfirmButtonProps {
  label: string;
  holdingLabel?: string;
  doneLabel?: string;
  holdMs?: number;
  className?: string;
  onConfirm: () => void;
}

export function HoldConfirmButton({
  label,
  holdingLabel = 'Hold...',
  doneLabel = 'Done',
  holdMs = 650,
  className = 'btn btn--ghost btn--sm',
  onConfirm,
}: HoldConfirmButtonProps) {
  const [phase, setPhase] = useState<'idle' | 'holding' | 'done'>('idle');
  const btnRef = useRef<HTMLButtonElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const animRef = useRef({
    active: false,
    startTime: 0,
    rafId: 0,
    tick1: false,
    tick2: false,
    doneTimer: 0,
  });

  const setRingProgress = (p: number) => {
    const circle = ringRef.current;
    if (!circle) return;
    circle.style.strokeDashoffset = (100 - Math.max(0, Math.min(1, p)) * 100).toFixed(2);
  };

  useEffect(() => {
    const state = animRef.current;
    return () => {
      if (state.rafId) cancelAnimationFrame(state.rafId);
      if (state.doneTimer) window.clearTimeout(state.doneTimer);
    };
  }, []);

  const cancelHold = () => {
    const s = animRef.current;
    if (!s.active) return;
    s.active = false;
    if (s.rafId) {
      cancelAnimationFrame(s.rafId);
      s.rafId = 0;
    }
    setPhase('idle');
    setRingProgress(0);
  };

  const completeHold = () => {
    const s = animRef.current;
    s.active = false;
    if (s.rafId) {
      cancelAnimationFrame(s.rafId);
      s.rafId = 0;
    }
    setRingProgress(1);
    setPhase('done');
    triggerHaptic('confirm');
    triggerMilestoneBurst(btnRef.current);
    onConfirm();

    if (s.doneTimer) window.clearTimeout(s.doneTimer);
    s.doneTimer = window.setTimeout(() => {
      setPhase('idle');
      setRingProgress(0);
    }, 1100);
  };

  const startHold = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      completeHold();
      return;
    }

    const s = animRef.current;
    if (s.doneTimer) window.clearTimeout(s.doneTimer);
    s.active = true;
    s.startTime = performance.now();
    s.tick1 = false;
    s.tick2 = false;
    setPhase('holding');
    triggerHaptic('scrub');
    e.currentTarget.setPointerCapture(e.pointerId);

    const step = (now: number) => {
      if (!s.active) return;
      const p = Math.min(1, (now - s.startTime) / holdMs);
      setRingProgress(p);

      if (p >= 0.36 && !s.tick1) {
        s.tick1 = true;
        triggerHaptic('scrub');
      }
      if (p >= 0.72 && !s.tick2) {
        s.tick2 = true;
        triggerHaptic('tap');
      }
      if (p >= 1) {
        completeHold();
        return;
      }
      s.rafId = requestAnimationFrame(step);
    };

    s.rafId = requestAnimationFrame(step);
  };

  const endPointer = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    cancelHold();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      completeHold();
    }
  };

  const text = phase === 'done' ? doneLabel : phase === 'holding' ? holdingLabel : label;

  return (
    <button
      ref={btnRef}
      type="button"
      className={`hold-confirm-btn ${className}`.trim()}
      data-phase={phase}
      onPointerDown={startHold}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onPointerLeave={cancelHold}
      onKeyDown={onKeyDown}
      aria-label={`${label}. Press and hold to confirm, or press Enter with keyboard.`}
    >
      <svg className="hold-ring-svg" width="18" height="18" viewBox="0 0 22 22" aria-hidden="true">
        <circle className="hold-ring-track" cx="11" cy="11" r="8.5" />
        <circle
          ref={ringRef}
          className="hold-ring-fill"
          cx="11"
          cy="11"
          r="8.5"
          pathLength={100}
          style={{ strokeDasharray: 100, strokeDashoffset: 100 }}
        />
      </svg>
      <span>{text}</span>
    </button>
  );
}
