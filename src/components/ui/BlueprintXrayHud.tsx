import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { detectDeviceCapabilities } from '../../lib/deviceTier';
import { usePlatformSurface } from '../../platform/PlatformSurfaceContext';

interface BlueprintXrayHudProps {
  active: boolean;
  onClose: () => void;
}

export function BlueprintXrayHud({ active, onClose }: BlueprintXrayHudProps) {
  const { surface, ratioClass, width, height } = usePlatformSurface();
  const [fps, setFps] = useState(60);
  const [tier, setTier] = useState('BALANCED');

  useEffect(() => {
    const root = document.documentElement;
    if (active) {
      root.dataset.xray = 'on';
      setTier(detectDeviceCapabilities().tier.toUpperCase());
    } else {
      delete root.dataset.xray;
    }
    return () => {
      delete root.dataset.xray;
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;

    let frames = 0;
    let lastSample = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      frames += 1;
      if (now - lastSample >= 500) {
        const measured = Math.round((frames * 1000) / Math.max(1, now - lastSample));
        setFps(Math.min(144, measured));
        frames = 0;
        lastSample = now;
      }
      rafId = requestAnimationFrame(tick);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    rafId = requestAnimationFrame(tick);
    window.addEventListener('keydown', onKey);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKey);
    };
  }, [active, onClose]);

  return (
    <AnimatePresence>
      {active && (
        <>
          <motion.div
            className="xray-grid-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            aria-hidden="true"
          />

          <motion.aside
            className="xray-hud liquid-glass liquid-glass--bezel tabular"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            role="status"
            aria-label="Blueprint X-Ray engineering overlay active"
            data-no-swipe="true"
          >
            <span>{surface.toUpperCase()}</span>
            <span>{ratioClass.toUpperCase()}</span>
            <span>{fps} FPS</span>
            <span>{width}x{height}</span>
            <span>{tier}</span>
            <button type="button" className="xray-hud__close" onClick={onClose} aria-label="Exit X-Ray mode">
              EXIT
            </button>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
