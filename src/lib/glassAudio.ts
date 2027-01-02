export type GlassSoundKind = 'tap' | 'scrub' | 'confirm';

const STORAGE_KEY = 'devansh-v4-audio';

let audioEnabled = false;
let audioCtx: AudioContext | null = null;

try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === '1') audioEnabled = true;
} catch {
  /* ignore storage restrictions */
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function getGlassAudioEnabled(): boolean {
  return audioEnabled;
}

export function setGlassAudioEnabled(next: boolean): void {
  audioEnabled = next;
  try {
    localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
  } catch {
    /* ignore */
  }
  if (next) {
    /* Warm up AudioContext cleanly inside the user's toggle tap gesture */
    getContext();
  }
}

export function playGlassSound(kind: GlassSoundKind = 'tap'): void {
  if (!audioEnabled || typeof window === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ctx = getContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    if (kind === 'confirm') {
      /* Subtle two-tone crystal harmonic (pure sine partials, ultra-low gain) */
      const freqs = [1180, 1560];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const t0 = now + idx * 0.042;
        osc.frequency.setValueAtTime(f, t0);
        osc.frequency.exponentialRampToValueAtTime(f * 1.04, t0 + 0.075);

        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(0.026, t0 + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.085);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.09);
      });
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'scrub' ? 'triangle' : 'sine';

    const startFreq = kind === 'scrub' ? 1420 : 1040;
    const endFreq = kind === 'scrub' ? 980 : 680;
    const duration = kind === 'scrub' ? 0.028 : 0.045;
    const peakGain = kind === 'scrub' ? 0.015 : 0.024;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.005);
  } catch {
    /* ignore audio errors on restricted devices */
  }
}
