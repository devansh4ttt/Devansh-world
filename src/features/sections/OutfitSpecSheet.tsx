import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GARMENT_COLORS } from '../../config/portfolioData';
import { LiquidRotaryDial } from '../../components/ui/LiquidRotaryDial';
import { useLiquidSheen } from '../../hooks/useLiquidSheen';
import { GarmentColorVariant, OutfitPreset } from '../../types/portfolio';

interface OutfitSpecSheetProps {
  open: boolean;
  onClose: () => void;
  outfit: OutfitPreset;
  outfitIndex: number;
  totalOutfits: number;
  poseLabel: string;
  colorVariant: GarmentColorVariant;
  onSelectColor: (id: string) => void;
  onOpenStory: () => void;
  onOpenWork: () => void;
}

export function OutfitSpecSheet({
  open,
  onClose,
  outfit,
  outfitIndex,
  totalOutfits,
  poseLabel,
  colorVariant,
  onSelectColor,
  onOpenStory,
  onOpenWork,
}: OutfitSpecSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, startY: 0, dy: 0 });

  useLiquidSheen(sheetRef);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    dragRef.current = { active: true, startY: e.clientY, dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || !sheetRef.current) return;
    const dy = Math.max(0, e.clientY - dragRef.current.startY);
    dragRef.current.dy = dy;
    sheetRef.current.style.transform = `translate3d(0, ${dy.toFixed(1)}px, 0)`;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || !sheetRef.current) return;
    const dy = dragRef.current.dy;
    dragRef.current.active = false;
    sheetRef.current.style.transform = '';
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (dy > 72) onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="outfit-sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          data-no-swipe="true"
        >
          <motion.section
            ref={sheetRef}
            className="outfit-sheet liquid-glass liquid-glass--bezel"
            role="dialog"
            aria-modal="true"
            aria-label={`${outfit.name} wardrobe details`}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <div className="outfit-sheet__grabber" aria-hidden="true" />

            <div className="outfit-sheet__head">
              <div>
                <p className="scene-kicker tabular">
                  LOOK {String(outfitIndex + 1).padStart(2, '0')} / {String(totalOutfits).padStart(2, '0')} · {outfit.paletteCode}
                </p>
                <h2 className="outfit-sheet__title">{outfit.name}</h2>
              </div>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={onClose}
                aria-label="Close outfit details"
              >
                Done
              </button>
            </div>

            <p className="outfit-sheet__desc">{outfit.styleNote}</p>

            <div className="outfit-sheet__specs">
              <div>
                <span>MATERIAL</span>
                <strong>{outfit.fabricSpec}</strong>
              </div>
              <div>
                <span>STANCE</span>
                <strong>{poseLabel}</strong>
              </div>
            </div>

            {/* Tactile Knurled Liquid Rotary Dial for Live Garment Fabric Grading */}
            <div className="outfit-sheet__tones">
              <div className="outfit-sheet__tones-head">
                <span>FABRIC TONE DIAL</span>
                <span className="tabular">{colorVariant.label}</span>
              </div>
              <LiquidRotaryDial
                options={GARMENT_COLORS.map((c) => ({ id: c.id, label: c.label, swatch: c.hex }))}
                activeId={colorVariant.id}
                onSelect={onSelectColor}
                ariaLabel="Dial garment fabric tone grade"
              />
            </div>

            <div className="outfit-sheet__actions">
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => {
                  onClose();
                  onOpenStory();
                }}
              >
                Read Biography
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  onClose();
                  onOpenWork();
                }}
              >
                View Projects
              </button>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
