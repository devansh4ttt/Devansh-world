import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CHAPTERS } from '../../config/portfolioData';
import { ChapterDefinition } from '../../types/portfolio';

interface SwipeDeckValue {
  activeIndex: number;
  direction: number;
  activeChapter: ChapterDefinition;
  dragOffsetX: number;
  dragHint: 'next' | 'prev' | null;
  goTo: (index: number) => void;
  next: () => void;
  prev: () => void;
  bindPointerHandlers: {
    onPointerDown: (e: React.PointerEvent) => void;
    onPointerMove: (e: React.PointerEvent) => void;
    onPointerUp: (e: React.PointerEvent) => void;
    onPointerCancel: (e: React.PointerEvent) => void;
  };
}

const SwipeDeckContext = createContext<SwipeDeckValue | null>(null);

function isInteractiveControl(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest('input, textarea, select, button, a, [data-no-swipe="true"]'));
}

export function SwipeDeckProvider({ children }: { children: React.ReactNode }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [dragHint, setDragHint] = useState<'next' | 'prev' | null>(null);

  const pointerStart = useRef<{ x: number; y: number; active: boolean; axis: 'none' | 'x' | 'y' } | null>(null);

  const goTo = useCallback((targetIdx: number) => {
    setActiveIndex((prev) => {
      const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, targetIdx));
      if (clamped !== prev) setDirection(clamped > prev ? 1 : -1);
      return clamped;
    });
  }, []);

  const next = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);
  const prev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isInteractiveControl(e.target)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goTo(activeIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goTo(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, goTo]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (isInteractiveControl(e.target)) return;
    /* Reserve 28px on left and right edges so Android Predictive Back gesture never clashes */
    const edgeZone = 28;
    if (e.clientX < edgeZone || e.clientX > window.innerWidth - edgeZone) return;
    pointerStart.current = { x: e.clientX, y: e.clientY, active: true, axis: 'none' };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const start = pointerStart.current;
    if (!start || !start.active) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    /* Lock axis once user moves 12px so normal vertical scrolling never triggers chapter swipes */
    if (start.axis === 'none') {
      if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
      start.axis = Math.abs(dx) > Math.abs(dy) * 1.45 ? 'x' : 'y';
    }
    if (start.axis !== 'x') return;

    const atEdge = (activeIndex === 0 && dx > 0) || (activeIndex === CHAPTERS.length - 1 && dx < 0);
    const resistance = atEdge ? 0.14 : 0.25;
    setDragOffsetX((dx * resistance) / (1 + Math.abs(dx) * 0.004));

    if (Math.abs(dx) > 46) {
      if (dx < 0 && activeIndex < CHAPTERS.length - 1) setDragHint('next');
      else if (dx > 0 && activeIndex > 0) setDragHint('prev');
      else setDragHint(null);
    } else {
      setDragHint(null);
    }
  };

  const endSwipe = (e: React.PointerEvent) => {
    const start = pointerStart.current;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const wasHorizontal = start.axis === 'x';
    pointerStart.current = null;
    setDragOffsetX(0);
    setDragHint(null);

    if (wasHorizontal && Math.abs(dx) > 68 && Math.abs(dx) > Math.abs(dy) * 1.45) {
      if (dx < 0) next();
      else prev();
    }
  };

  return (
    <SwipeDeckContext.Provider
      value={{
        activeIndex,
        direction,
        activeChapter: CHAPTERS[activeIndex],
        dragOffsetX,
        dragHint,
        goTo,
        next,
        prev,
        bindPointerHandlers: {
          onPointerDown,
          onPointerMove,
          onPointerUp: endSwipe,
          onPointerCancel: endSwipe,
        },
      }}
    >
      {children}
    </SwipeDeckContext.Provider>
  );
}

export function useSwipeDeck() {
  const ctx = useContext(SwipeDeckContext);
  if (!ctx) throw new Error('useSwipeDeck must be used inside SwipeDeckProvider');
  return ctx;
}
