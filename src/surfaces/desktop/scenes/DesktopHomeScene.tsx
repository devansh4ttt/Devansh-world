import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { GARMENT_COLORS, OUTFITS, PROFILE } from '../../../config/portfolioData';
import { ChevronIcon } from '../../../components/icons/BrandIcons';
import { CipherText } from '../../../components/ui/CipherText';
import { LiquidRotaryDial } from '../../../components/ui/LiquidRotaryDial';
import { MagneticButton } from '../../../components/ui/MagneticButton';
import { useLiquidSheen } from '../../../hooks/useLiquidSheen';
import { useCharacter } from '../../../features/character/CharacterContext';
import { useSwipeDeck } from '../../../features/navigation/SwipeDeckProvider';

export function DesktopHomeScene() {
  const { goTo } = useSwipeDeck();
  const { outfit, outfitDirection, setOutfitById, stepOutfit, colorVariant, setColorById, poseLabel } =
    useCharacter();

  const [fallbackMap, setFallbackMap] = useState<Record<string, boolean>>({});
  const [previousSrc, setPreviousSrc] = useState<string | null>(null);

  const lastActiveRef = useRef('');
  const frameRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);

  useLiquidSheen(dockRef);

  const curIdx = Math.max(0, OUTFITS.findIndex((o) => o.id === outfit.id));
  const activeSrc = fallbackMap[outfit.id] ? outfit.fallbackAsset : outfit.studioAsset;

  useEffect(() => {
    if (lastActiveRef.current && lastActiveRef.current !== activeSrc) {
      setPreviousSrc(lastActiveRef.current);
    }
    lastActiveRef.current = activeSrc;
  }, [activeSrc]);

  const onMouseMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;

    if (frameRef.current) {
      frameRef.current.style.setProperty('--tilt-y', `${(nx * 6.5).toFixed(2)}deg`);
      frameRef.current.style.setProperty('--tilt-x', `${(-ny * 4.8).toFixed(2)}deg`);
      const angle = (Math.atan2(ny, nx) * 180) / Math.PI + 90;
      frameRef.current.style.setProperty('--rim-angle', `${angle.toFixed(1)}deg`);
    }
    if (bgRef.current) {
      bgRef.current.style.setProperty('--bg-px', `${(-nx * 22).toFixed(1)}px`);
      bgRef.current.style.setProperty('--bg-py', `${(-ny * 12).toFixed(1)}px`);
    }
  };

  const onMouseLeave = () => {
    if (frameRef.current) {
      frameRef.current.style.setProperty('--tilt-x', '0deg');
      frameRef.current.style.setProperty('--tilt-y', '0deg');
      frameRef.current.style.setProperty('--rim-angle', '128deg');
    }
    if (bgRef.current) {
      bgRef.current.style.setProperty('--bg-px', '0px');
      bgRef.current.style.setProperty('--bg-py', '0px');
    }
  };

  return (
    <section
      className="d-hero"
      aria-label="Devansh Mishra Editorial Studio Cover"
      onPointerMove={onMouseMove}
      onPointerLeave={onMouseLeave}
    >
      {/* Step 1: Monumental Edge-to-Edge Backdrop Typography */}
      <div ref={bgRef} className="d-hero__monumental" aria-hidden="true">
        <h1>{PROFILE.firstName}</h1>
      </div>

      {/* Step 4: Four Verifiable Corner Specs Framing ~60% Negative Space */}
      <div className="d-hero__corners" aria-hidden="true">
        <div className="d-corner d-corner--tl">
          <span>{PROFILE.cornerSpecs[0].label}</span>
          <strong>{PROFILE.cornerSpecs[0].value}</strong>
        </div>
        <div className="d-corner d-corner--tr">
          <span>{PROFILE.cornerSpecs[1].label}</span>
          <strong>{PROFILE.cornerSpecs[1].value}</strong>
        </div>
        <div className="d-corner d-corner--bl">
          <span>{PROFILE.cornerSpecs[2].label}</span>
          <strong>{PROFILE.cornerSpecs[2].value}</strong>
        </div>
        <div className="d-corner d-corner--br">
          <span>{PROFILE.cornerSpecs[3].label}</span>
          <strong>{PROFILE.cornerSpecs[3].value}</strong>
        </div>
      </div>

      {/* Step 2 & 6: Central Z-Axis Layered Portrait with Directional Arrows */}
      <div className="d-hero__stage">
        <button type="button" className="circle-btn" onClick={() => stepOutfit(-1)} aria-label="Previous look">
          <ChevronIcon direction="left" />
        </button>

        <div className="d-hero__float">
          <div
            ref={frameRef}
            className="d-portrait-frame metallic-rim"
            style={{ '--outfit-key-tint': outfit.keyLightTint } as React.CSSProperties}
          >
            <div className="d-portrait-inner">
              <div className="portrait-rim-light" aria-hidden="true" />

              {previousSrc && (
                <img src={previousSrc} alt="" aria-hidden="true" className="portrait-img" style={{ position: 'absolute', inset: 0 }} />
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
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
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
                key={`dstreak-${activeSrc}`}
                className="specular-wipe-streak"
                aria-hidden="true"
                initial={{ x: outfitDirection >= 0 ? '120%' : '-120%', opacity: 0.72 }}
                animate={{ x: outfitDirection >= 0 ? '-135%' : '135%', opacity: 0 }}
                transition={{ duration: 0.46, ease: [0.22, 1, 0.36, 1] }}
              />

              <div className="d-portrait-hud liquid-glass tabular">
                <CipherText text={`${outfit.paletteCode} · ${poseLabel.toUpperCase()}`} />
                <span>0{curIdx + 1} / 0{OUTFITS.length}</span>
              </div>
            </div>
          </div>
        </div>

        <button type="button" className="circle-btn" onClick={() => stepOutfit(1)} aria-label="Next look">
          <ChevronIcon direction="right" />
        </button>
      </div>

      {/* Step 5: Single True Liquid Glass Studio Control Bar */}
      <div ref={dockRef} className="d-hero__dock liquid-glass liquid-glass--bezel">
        <div className="d-outfit-bar" role="group" aria-label="Switch studio look">
          {OUTFITS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="d-outfit-pill"
              aria-pressed={item.id === outfit.id}
              onClick={() => setOutfitById(item.id, true)}
            >
              {item.shortLabel}
            </button>
          ))}
        </div>

        <LiquidRotaryDial
          options={GARMENT_COLORS.map((c) => ({ id: c.id, label: c.label, swatch: c.hex }))}
          activeId={colorVariant.id}
          onSelect={setColorById}
          ariaLabel="Dial garment fabric grade"
        />

        <MagneticButton className="btn btn--primary btn--sm" onClick={() => goTo(1)}>
          Explore Biography
        </MagneticButton>
      </div>
    </section>
  );
}
