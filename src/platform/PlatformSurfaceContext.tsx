import React, { createContext, useContext, useEffect, useState } from 'react';

export type SurfaceKind = 'android' | 'desktop';
export type SurfaceOverride = 'auto' | 'android' | 'desktop';
export type RatioClass =
  | 'android-compact'
  | 'android-tall'
  | 'android-landscape'
  | 'android-expanded'
  | 'desktop-standard'
  | 'desktop-ultrawide';

export interface PlatformSurfaceState {
  surface: SurfaceKind;
  override: SurfaceOverride;
  ratioClass: RatioClass;
  aspectRatio: number;
  width: number;
  height: number;
  isTouch: boolean;
  setOverride: (next: SurfaceOverride) => void;
}

const STORAGE_KEY = 'devansh-v6-surface';
const PlatformSurfaceContext = createContext<PlatformSurfaceState | null>(null);

function computeMetrics(override: SurfaceOverride): Omit<PlatformSurfaceState, 'setOverride' | 'override'> {
  if (typeof window === 'undefined') {
    return {
      surface: 'desktop',
      ratioClass: 'desktop-standard',
      aspectRatio: 1.6,
      width: 1280,
      height: 800,
      isTouch: false,
    };
  }

  const width = Math.max(320, window.innerWidth);
  const height = Math.max(320, window.innerHeight);
  const aspectRatio = width / height;
  const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const isAndroidUA = /Android/i.test(navigator.userAgent || '');

  let surface: SurfaceKind = 'desktop';
  if (override !== 'auto') {
    surface = override;
  } else if (height <= 500 && aspectRatio > 1.35) {
    /* Short landscape phone / split-window Android */
    surface = 'android';
  } else if (aspectRatio < 1.08) {
    /* Portrait phones (20:9, 19.5:9, 16:9), portrait tablets, AND Android Chrome Desktop Site mode in portrait */
    surface = 'android';
  } else if ((isTouch || isAndroidUA) && width < 1040) {
    /* Landscape foldables / mid-size touch tablets */
    surface = 'android';
  } else if (width < 980) {
    surface = 'android';
  } else {
    surface = 'desktop';
  }

  let ratioClass: RatioClass;
  if (surface === 'android') {
    if (height <= 500 && aspectRatio > 1.35) {
      ratioClass = 'android-landscape';
    } else if (width <= 390) {
      ratioClass = 'android-compact';
    } else if (width >= 600) {
      ratioClass = 'android-expanded';
    } else {
      ratioClass = 'android-tall';
    }
  } else {
    ratioClass = aspectRatio > 1.92 || width >= 1920 ? 'desktop-ultrawide' : 'desktop-standard';
  }

  return {
    surface,
    ratioClass,
    aspectRatio: Math.round(aspectRatio * 100) / 100,
    width,
    height,
    isTouch,
  };
}

export function PlatformSurfaceProvider({ children }: { children: React.ReactNode }) {
  const [override, setOverrideState] = useState<SurfaceOverride>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'android' || saved === 'desktop' || saved === 'auto') return saved;
    } catch {
      /* ignore */
    }
    return 'auto';
  });

  const [metrics, setMetrics] = useState(() => computeMetrics(override));

  const setOverride = (next: SurfaceOverride) => {
    setOverrideState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    const sync = () => setMetrics(computeMetrics(override));
    sync();

    let rafId = 0;
    const onResize = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          sync();
        });
      }
    };

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, [override]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.surface = metrics.surface;
    root.dataset.ratioClass = metrics.ratioClass;
  }, [metrics.surface, metrics.ratioClass]);

  return (
    <PlatformSurfaceContext.Provider
      value={{
        ...metrics,
        override,
        setOverride,
      }}
    >
      {children}
    </PlatformSurfaceContext.Provider>
  );
}

export function usePlatformSurface() {
  const ctx = useContext(PlatformSurfaceContext);
  if (!ctx) throw new Error('usePlatformSurface must be used inside PlatformSurfaceProvider');
  return ctx;
}
