import { useEffect, RefObject } from 'react';
import { subscribeTilt } from '../lib/tiltSensor';

export function useLiquidSheen(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let rafId = 0;
    let nextX = 50;
    let nextY = 18;
    let pointerActive = false;

    const commit = () => {
      rafId = 0;
      el.style.setProperty('--lg-x', `${nextX.toFixed(1)}%`);
      el.style.setProperty('--lg-y', `${nextY.toFixed(1)}%`);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerActive = true;
      nextX = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      nextY = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
      if (!rafId) rafId = requestAnimationFrame(commit);
    };

    const onLeave = () => {
      pointerActive = false;
      nextX = 50;
      nextY = 18;
      if (!rafId) rafId = requestAnimationFrame(commit);
    };

    /* On Android phones, live gyroscope tilt shifts the specular glass sheen naturally */
    const unsubTilt = subscribeTilt((sample) => {
      if (pointerActive) return;
      if (!sample.active) return;
      nextX = Math.max(8, Math.min(92, 50 + sample.x * 38));
      nextY = Math.max(8, Math.min(82, 24 + sample.y * 34));
      if (!rafId) rafId = requestAnimationFrame(commit);
    });

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      unsubTilt();
      if (rafId) cancelAnimationFrame(rafId);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [ref]);
}
