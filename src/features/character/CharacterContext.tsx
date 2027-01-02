import React, { createContext, useContext, useEffect, useState } from 'react';
import { env } from '../../config/env';
import { GARMENT_COLORS, OUTFITS } from '../../config/portfolioData';
import { assetUrl } from '../../lib/assetPath';
import { CharacterPoseId, GarmentColorVariant, OutfitId, OutfitPreset } from '../../types/portfolio';
import { useSwipeDeck } from '../navigation/SwipeDeckProvider';

interface CharacterContextValue {
  outfit: OutfitPreset;
  outfitDirection: number;
  setOutfitById: (id: OutfitId, manual?: boolean) => void;
  stepOutfit: (delta: number) => void;
  colorVariant: GarmentColorVariant;
  setColorById: (id: string) => void;
  pose: CharacterPoseId;
  setPose: (p: CharacterPoseId) => void;
  poseLabel: string;
  scene3dEnabled: boolean;
  setScene3dEnabled: (v: boolean) => void;
  waterRippleEnabled: boolean;
  setWaterRippleEnabled: (v: boolean) => void;
  autoSyncOutfit: boolean;
  setAutoSyncOutfit: (v: boolean) => void;
  glbAvailable: boolean;
}

const POSE_LABELS: Record<CharacterPoseId, string> = {
  confident: 'Editorial Stance',
  relaxed: 'Relaxed Focus',
  thoughtful: 'Off-Screen',
  professional: 'Systems View',
  working: 'Builder Mode',
  poised: 'Security Focus',
  friendly: 'Direct Line',
};

const CharacterContext = createContext<CharacterContextValue | null>(null);

export function CharacterProvider({ children }: { children: React.ReactNode }) {
  const { activeChapter } = useSwipeDeck();
  const [outfitId, setOutfitId] = useState<OutfitId>('black-formal');
  const [outfitDirection, setOutfitDirection] = useState(1);
  const [colorId, setColorId] = useState('original');
  const [pose, setPose] = useState<CharacterPoseId>('confident');
  const [scene3dEnabled, setScene3dEnabled] = useState(true);
  const [waterRippleEnabled, setWaterRippleEnabled] = useState(true);
  const [autoSyncOutfit, setAutoSyncOutfit] = useState(true);
  const [glbAvailable, setGlbAvailable] = useState(false);

  useEffect(() => {
    if (!env.enableGlbModel) return;
    fetch(assetUrl('assets/models/character_3d.glb'), { method: 'HEAD' })
      .then((res) => { if (res.ok) setGlbAvailable(true); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    OUTFITS.forEach((o) => {
      const img = new Image();
      img.src = o.studioAsset;
    });
  }, []);

  const setOutfitById = (nextId: OutfitId, manual = false) => {
    const curIdx = OUTFITS.findIndex((o) => o.id === outfitId);
    const nextIdx = OUTFITS.findIndex((o) => o.id === nextId);
    setOutfitDirection(nextIdx >= curIdx ? 1 : -1);
    setOutfitId(nextId);
    if (manual && OUTFITS[nextIdx]) setPose(OUTFITS[nextIdx].poseHint);
  };

  const stepOutfit = (delta: number) => {
    const curIdx = OUTFITS.findIndex((o) => o.id === outfitId);
    const nextIdx = (curIdx + delta + OUTFITS.length) % OUTFITS.length;
    setOutfitDirection(delta >= 0 ? 1 : -1);
    setOutfitId(OUTFITS[nextIdx].id);
    setPose(OUTFITS[nextIdx].poseHint);
  };

  useEffect(() => {
    setPose(activeChapter.pose);
    if (autoSyncOutfit) setOutfitById(activeChapter.defaultOutfitId, false);
  }, [activeChapter, autoSyncOutfit]);

  const outfit = OUTFITS.find((o) => o.id === outfitId) || OUTFITS[0];
  const colorVariant = GARMENT_COLORS.find((c) => c.id === colorId) || GARMENT_COLORS[0];

  return (
    <CharacterContext.Provider
      value={{
        outfit,
        outfitDirection,
        setOutfitById,
        stepOutfit,
        colorVariant,
        setColorById: setColorId,
        pose,
        setPose,
        poseLabel: POSE_LABELS[pose],
        scene3dEnabled,
        setScene3dEnabled,
        waterRippleEnabled,
        setWaterRippleEnabled,
        autoSyncOutfit,
        setAutoSyncOutfit,
        glbAvailable,
      }}
    >
      {children}
    </CharacterContext.Provider>
  );
}

export function useCharacter() {
  const ctx = useContext(CharacterContext);
  if (!ctx) throw new Error('useCharacter must be used inside CharacterProvider');
  return ctx;
}
