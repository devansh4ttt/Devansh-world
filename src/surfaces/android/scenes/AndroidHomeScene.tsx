import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { OUTFITS, PROFILE } from '../../../config/portfolioData';
import { ChevronIcon } from '../../../components/icons/BrandIcons';
import { CipherText } from '../../../components/ui/CipherText';
import { LiquidLoupe, LoupeState } from '../../../components/ui/LiquidLoupe';
import { useLiquidSheen } from '../../../hooks/useLiquidSheen';
import { triggerHaptic } from '../../../lib/haptics';
import { subscribeTilt } from '../../../lib/tiltSensor';
import { useCharacter } from '../../../features/character/CharacterContext';
import { useSwipeDeck } from '../../../features/navigation/SwipeDeckProvider';
import { OutfitSpecSheet } from '../../../features/sections/OutfitSpecSheet';

export function AndroidHomeScene() {
  const { goTo } = useSwipeDeck();
  const { outfit, outfitDirection, setOutfitById, stepOutfit, colorVariant, setColorById, poseLabel } =
    useCharacter();

  const [fallbackMap, setFallbackMap] = useState<Record<string, boolean>>({});
  const [previousSrc, setPreviousSrc] = useState<string | null>(null);
  const [specOpen, setSpecOpen] = useState(false);
  const [loupe, setLoupe] = useState<LoupeState | null>(null);

  const lastActiveRef = useRef('');
  const cardRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const bgTypeRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const loupeTimerRef = useRef<number>(0);

  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    dx: 0,
    axis: 'none' as 'none' | 'x' | 'y',
    loupeMode: false,
  });

  useLiquidSheen(dockRef);

  const curIdx = Math.max(0, OUTFITS.findIndex((o) => o.id === outfit.id));
  const activeSrc = fallbackMap[outfit.id] ? outfit.fallbackAsset : outfit.studioAsset;

  useEffect(() => {
    if (lastActiveRef.current && lastActiveRef.current !== activeSrc) {
      setPreviousSrc(lastActiveRef.current);
    }
    lastActiveRef.current = activeSrc;
  }, [activeSrc]);

  useEffect(() => {
    return () => {
      if (loupeTimerRef.current) window.clearTimeout(loupeTimerRef.current);
    };
  }, []);

  /* Gyroscope tilt drives 3D card lean, counter-parallax on DEVANSH type, and machined rim angle */
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    return subscribeTilt((sample) => {
      const el = cardRef.current;
      if (!el || dragRef.current.active) return;
      const bg = bgTypeRef.current;
      if (!sample.active) {
        el.style.setProperty('--tilt-x', '0deg');
        el.style.setProperty('--tilt-y', '0deg');
        el.style.setProperty('--rim-angle', '128deg');
        if (bg) {
          bg.style.setProperty('--bg-px', '0px');
          bg.style.setProperty('--bg-py', '0px');
        }
        return;
      }
      el.style.setProperty('--tilt-y', `${(sample.x * 7).toFixed(2)}deg`);
      el.style.setProperty('--tilt-x', `${(-sample.y * 5.2).toFixed(2)}deg`);
      el.style.setProperty('--rim-angle', `${(128 + sample.x * 62 + sample.y * 28).toFixed(1)}deg`);
      if (bg) {
        bg.style.setProperty('--bg-px', `${(-sample.x * 16).toFixed(1)}px`);
        bg.style.setProperty('--bg-py', `${(-sample.y * 9).toFixed(1)}px`);
      }
    });
  }, []);

  const updateLoupePosition = (clientX: number, clientY: number) => {
    const inner = innerRef.current;
    if (!inner) return;
    const rect = inner.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const relX = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const relY = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    setLoupe({
      active: true,
      src: activeSrc,
      clientX,
      clientY,
      relX,
      relY,
      imgW: rect.width,
      imgH: rect.height,
    });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    if (loupeTimerRef.current) window.clearTimeout(loupeTimerRef.current);

    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      dx: 0,
      axis: 'none',
      loupeMode: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);

    const sx = e.clientX;
    const sy = e.clientY;
    loupeTimerRef.current = window.setTimeout(() => {
      if (!dragRef.current.active || dragRef.current.axis !== 'none') return;
      dragRef.current.loupeMode = true;
      triggerHaptic('confirm');
      updateLoupePosition(sx, sy);
    }, 360);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    const el = cardRef.current;
    if (!d.active || !el) return;

    if (d.loupeMode) {
      updateLoupePosition(e.clientX, e.clientY);
      return;
    }

    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (d.axis === 'none') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (loupeTimerRef.current) {
        window.clearTimeout(loupeTimerRef.current);
        loupeTimerRef.current = 0;
      }
      d.axis = Math.abs(dx) > Math.abs(dy) * 1.15 ? 'x' : 'y';
      if (d.axis === 'x') el.dataset.dragging = 'true';
    }
    if (d.axis !== 'x') return;

    d.dx = dx;
    const damped = (dx * 0.44) / (1 + Math.abs(dx) * 0.0026);
    el.style.setProperty('--swipe-x', `${damped.toFixed(1)}px`);
    el.style.setProperty('--swipe-rot', `${(damped * 0.045).toFixed(2)}deg`);
  };

  const endPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (loupeTimerRef.current) {
      window.clearTimeout(loupeTimerRef.current);
      loupeTimerRef.current = 0;
    }
    const el = cardRef.current;
    const d = dragRef.current;
    if (!d.active || !el) return;

    const wasLoupe = d.loupeMode;
    const dx = d.dx;
    const wasX = d.axis === 'x';
    d.active = false;
    d.axis = 'none';
    d.loupeMode = false;
    setLoupe(null);
    el.dataset.dragging = 'false';
    el.style.setProperty('--swipe-x', '0px');
    el.style.setProperty('--swipe-rot', '0deg');
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (!wasLoupe && wasX && Math.abs(dx) > 38) {
      triggerHaptic('tap');
      stepOutfit(dx < 0 ? 1 : -1);
    }
  };

  return (
    <section className="a-home" aria-label="Devansh Mishra Android Lookbook">
      <div ref={bgTypeRef} className="a-home__backdrop-type" aria-hidden="true">
        <span>{PROFILE.firstName}</span>
      </div>

      <div className="a-home__card-wrap" data-no-swipe="true">
        <div className="a-home__float">
          <div
            ref={cardRef}
            className="a-lookbook-card metallic-rim"
            style={{ '--outfit-key-tint': outfit.keyLightTint } as React.CSSProperties}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endPointer}
            onPointerCancel={endPointer}
          >
            <div ref={innerRef} className="a-lookbook-inner">
              <div className="portrait-rim-light" aria-hidden="true" />

              <div className="a-pips" role="tablist" aria-label="Outfit looks">
                {OUTFITS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    className="a-pip"
                    aria-selected={idx === curIdx}
                    aria-label={`Look ${idx + 1}: ${item.name}`}
                    onClick={() => {
                      triggerHaptic('tap');
                      setOutfitById(item.id, true);
                    }}
                  >
                    <span />
                  </button>
                ))}
              </div>

              {previousSrc && (
                <img
                  src={previousSrc}
                  alt=""
                  aria-hidden="true"
                  className="portrait-img"
                  decoding="async"
                  style={{ position: 'absolute', inset: 0 }}
                />
              )}

              <motion.img
                key={activeSrc}
                src={activeSrc}
                alt={`Devansh Mishra in ${outfit.name}`}
                className="portrait-img"
                fetchPriority="high"
                style={{ position: 'relative', zIndex: 1 }}
                initial={{
                  opacity: 0,
                  clipPath: outfitDirection >= 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)',
                }}
                animate={{ opacity: 1, clipPath: 'inset(0 0 0 0%)' }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                onError={() => {
                  if (!fallbackMap[outfit.id]) setFallbackMap((p) => ({ ...p, [outfit.id]: true }));
                }}
              />

              <div
                className="portrait-garment-grade"
                style={{ backgroundColor: colorVariant.hex, opacity: colorVariant.opacity, zIndex: 2 }}
                aria-hidden="true"
              />

              <motion.span
                key={`astreak-${activeSrc}`}
                className="specular-wipe-streak"
                aria-hidden="true"
                initial={{ x: outfitDirection >= 0 ? '120%' : '-120%', opacity: 0.72 }}
                animate={{ x: outfitDirection >= 0 ? '-135%' : '135%', opacity: 0 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              />

              <button
                type="button"
                className="a-arrow a-arrow--prev liquid-glass"
                onClick={() => {
                  triggerHaptic('tap');
                  stepOutfit(-1);
                }}
                aria-label="Previous outfit"
              >
                <ChevronIcon direction="left" />
              </button>
              <button
                type="button"
                className="a-arrow a-arrow--next liquid-glass"
                onClick={() => {
                  triggerHaptic('tap');
                  stepOutfit(1);
                }}
                aria-label="Next outfit"
              >
                <ChevronIcon direction="right" />
              </button>

              <div className="a-hud liquid-glass">
                <div className="a-hud__meta">
                  <span className="a-hud__code tabular">
                    <CipherText text={outfit.paletteCode} /> · {String(curIdx + 1).padStart(2, '0')}/{String(OUTFITS.length).padStart(2, '0')}
                  </span>
                  <strong>{outfit.name}</strong>
                </div>
                <button
                  type="button"
                  className="a-tone-btn"
                  onClick={() => {
                    triggerHaptic('tap');
                    setSpecOpen(true);
                  }}
                >
                  <span>DIAL</span>
                  <span
                    className="a-tone-dot"
                    style={{
                      background:
                        colorVariant.id === 'original'
                          ? 'conic-gradient(#1a1c22 0 90deg, #f5f3ee 90deg 180deg, #7a8392 180deg 270deg, #26364a 270deg 360deg)'
                          : colorVariant.hex,
                    }}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div ref={dockRef} className="a-wardrobe-dock liquid-glass liquid-glass--bezel" data-no-swipe="true">
        <div className="a-outfit-thumbs" role="group" aria-label="Switch outfit">
          {OUTFITS.map((item) => {
            const tSrc = fallbackMap[item.id] ? item.fallbackAsset : item.studioAsset;
            return (
              <button
                key={item.id}
                type="button"
                className="a-thumb-btn"
                aria-pressed={item.id === outfit.id}
                onClick={() => {
                  triggerHaptic('tap');
                  setOutfitById(item.id, true);
                }}
              >
                <span className="a-thumb-img">
                  <img
                    src={tSrc}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    onError={() => {
                      if (!fallbackMap[item.id]) setFallbackMap((p) => ({ ...p, [item.id]: true }));
                    }}
                  />
                </span>
                <span className="a-thumb-lbl">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <div className="a-home-quickbar">
          <span>
            <strong>17 · KV Fatehgarh</strong> · Ethical Hacking &amp; Edge Web
          </span>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => {
              triggerHaptic('tap');
              goTo(1);
            }}
          >
            Story
          </button>
        </div>
      </div>

      <p className="a-loupe-tip">SWIPE TO CHANGE LOOK · HOLD PHOTO FOR 1.8X LOUPE</p>

      <LiquidLoupe loupe={loupe} />

      <OutfitSpecSheet
        open={specOpen}
        onClose={() => setSpecOpen(false)}
        outfit={outfit}
        outfitIndex={curIdx}
        totalOutfits={OUTFITS.length}
        poseLabel={poseLabel}
        colorVariant={colorVariant}
        onSelectColor={setColorById}
        onOpenStory={() => goTo(1)}
        onOpenWork={() => goTo(3)}
      />
    </section>
  );
}
