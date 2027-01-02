import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export interface LoupeState {
  active: boolean;
  src: string;
  clientX: number;
  clientY: number;
  relX: number;
  relY: number;
  imgW: number;
  imgH: number;
}

interface LiquidLoupeProps {
  loupe: LoupeState | null;
}

const LENS_SIZE = 118;
const ZOOM = 1.85;

export function LiquidLoupe({ loupe }: LiquidLoupeProps) {
  const lensRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = lensRef.current;
    if (!el || !loupe?.active) return;

    const x = Math.max(LENS_SIZE / 2 + 8, Math.min(window.innerWidth - LENS_SIZE / 2 - 8, loupe.clientX));
    const y = Math.max(LENS_SIZE / 2 + 16, loupe.clientY - 78);

    const bgW = loupe.imgW * ZOOM;
    const bgH = loupe.imgH * ZOOM;
    const posX = LENS_SIZE / 2 - loupe.relX * bgW;
    const posY = LENS_SIZE / 2 - loupe.relY * bgH;

    el.style.transform = `translate3d(${(x - LENS_SIZE / 2).toFixed(1)}px, ${(y - LENS_SIZE / 2).toFixed(1)}px, 0)`;
    el.style.backgroundSize = `${bgW.toFixed(1)}px ${bgH.toFixed(1)}px`;
    el.style.backgroundPosition = `${posX.toFixed(1)}px ${posY.toFixed(1)}px`;
  }, [loupe]);

  return (
    <AnimatePresence>
      {loupe?.active && (
        <motion.div
          ref={lensRef}
          className="liquid-loupe-lens"
          style={{ backgroundImage: `url("${loupe.src}")` }}
          initial={{ opacity: 0, scale: 0.72 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden="true"
        />
      )}
    </AnimatePresence>
  );
}
