import { useEffect, useRef, useState } from 'react';

export function PrecisionCursor() {
  const [enabled, setEnabled] = useState(false);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine) and (hover: hover)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (finePointer && !reduced) setEnabled(true);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let rafId = 0;
    let visible = false;
    let tx = -100;
    let ty = -100;
    let rx = -100;
    let ry = -100;
    let mode: 'default' | 'interactive' | 'drag' = 'default';
    let cue = '';

    const tick = () => {
      rafId = 0;
      rx += (tx - rx) * 0.22;
      ry += (ty - ry) * 0.22;
      if (dotRef.current) {
        dotRef.current.style.opacity = visible ? '1' : '0';
        dotRef.current.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      }
      if (ringRef.current) {
        ringRef.current.style.opacity = visible ? '1' : '0';
        ringRef.current.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
        ringRef.current.dataset.mode = mode;
      }
      if (labelRef.current) labelRef.current.textContent = cue;

      if (visible && (Math.abs(tx - rx) > 0.35 || Math.abs(ty - ry) > 0.35)) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      visible = true;
      tx = e.clientX;
      ty = e.clientY;
      const el = e.target as HTMLElement | null;
      const custom = el?.closest('[data-cursor]') as HTMLElement | null;
      const inter = el?.closest('a, button, input, textarea, [role="tab"], [role="switch"], [role="button"]');
      if (custom?.dataset.cursor === 'drag') {
        mode = 'drag';
        cue = 'SWIPE';
      } else if (inter) {
        mode = 'interactive';
        cue = '';
      } else {
        mode = 'default';
        cue = '';
      }
      schedule();
    };

    const onLeave = () => {
      visible = false;
      schedule();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="precision-cursor-layer" aria-hidden="true">
      <div ref={ringRef} className="precision-cursor-ring" data-mode="default">
        <span ref={labelRef} className="precision-cursor-cue" />
      </div>
      <div ref={dotRef} className="precision-cursor-dot" />
    </div>
  );
}
