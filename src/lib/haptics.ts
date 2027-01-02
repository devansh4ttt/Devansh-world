import { playGlassSound } from './glassAudio';

export type HapticKind = 'tap' | 'scrub' | 'confirm';

const STORAGE_KEY = 'devansh-v4-haptics';

let enabledState = true;

try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === '0') enabledState = false;
} catch {
  /* ignore storage errors */
}

export function getHapticsEnabled(): boolean {
  return enabledState;
}

export function setHapticsEnabled(next: boolean): void {
  enabledState = next;
  try {
    localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
  } catch {
    /* ignore */
  }
}

export function triggerHaptic(kind: HapticKind = 'tap'): void {
  /* Synthesized glass audio runs independently when opted-in inside OPTICS */
  playGlassSound(kind);

  if (!enabledState || typeof navigator === 'undefined') return;
  if (typeof navigator.vibrate !== 'function') return;
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  try {
    if (kind === 'scrub') navigator.vibrate(5);
    else if (kind === 'confirm') navigator.vibrate([10, 22, 14]);
    else navigator.vibrate(9);
  } catch {
    /* ignore blocked vibration before user gesture */
  }
}
