export type ThemeMode = 'dark' | 'light';

export type ChapterId = 'home' | 'story' | 'skills' | 'work' | 'life' | 'contact';

export type CharacterPoseId =
  | 'confident'
  | 'relaxed'
  | 'thoughtful'
  | 'professional'
  | 'working'
  | 'poised'
  | 'friendly';

export type OutfitId =
  | 'black-formal'
  | 'white-minimal'
  | 'casual-streetwear'
  | 'smart-developer'
  | 'minimal-techwear';

export interface ChapterDefinition {
  index: string;
  id: ChapterId;
  label: string;
  shortLabel: string;
  pose: CharacterPoseId;
  poseLabel: string;
  defaultOutfitId: OutfitId;
  lightAngle: string;
}

export interface OutfitPreset {
  id: OutfitId;
  name: string;
  shortLabel: string;
  styleNote: string;
  fabricSpec: string;
  paletteCode: string;
  studioAsset: string;
  fallbackAsset: string;
  keyLightTint: string;
  rimLightTint: string;
  glassAttenuationDark: string;
  glassAttenuationLight: string;
  poseHint: CharacterPoseId;
}

export interface GarmentColorVariant {
  id: string;
  label: string;
  hex: string;
  opacity: number;
}

export interface StoryChapter {
  id: string;
  label: string;
  kicker: string;
  headline: string;
  body: string;
  highlights: string[];
  pose: CharacterPoseId;
  outfitId: OutfitId;
}

export interface TimelineEntry {
  id: string;
  period: string;
  category: string;
  title: string;
  detail: string;
}

export interface SkillItem {
  id: string;
  name: string;
  domain: 'Core' | 'Web' | 'Data & Security' | 'AI & Systems';
  summary: string;
  context: string;
  usedIn: string[];
}

export interface ProjectEntry {
  id: string;
  name: string;
  category: string;
  year: string;
  description: string;
  challenge: string;
  architecture: string;
  outcome: string;
  stack: string[];
  previewImage: string;
  liveUrl: string | null;
  repoUrl: string | null;
  statusNote: string;
}

export interface LifePhoto {
  id: string;
  src: string;
  title: string;
  caption: string;
  category: 'Travel' | 'Portrait' | 'Celebration' | 'Everyday';
}
