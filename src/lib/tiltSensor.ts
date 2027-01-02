export interface TiltSample {
  x: number; /* -1 (tilted left) to +1 (tilted right) */
  y: number; /* -1 (tilted away) to +1 (tilted toward user) */
  active: boolean;
}

type TiltListener = (sample: TiltSample) => void;

const STORAGE_KEY = 'devansh-v4-gyro';

const state: {
  enabled: boolean;
  listening: boolean;
  supported: boolean;
  needsPermission: boolean;
  baseBeta: number | null;
  baseGamma: number | null;
  targetX: number;
  targetY: number;
  currentX: number;
  currentY: number;
  rafId: number;
  listeners: Set<TiltListener>;
} = {
  enabled: true,
  listening: false,
  supported: typeof window !== 'undefined' && 'DeviceOrientationEvent' in window,
  needsPermission:
    typeof window !== 'undefined' &&
    typeof DeviceOrientationEvent !== 'undefined' &&
    typeof (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> })
      .requestPermission === 'function',
  baseBeta: null,
  baseGamma: null,
  targetX: 0,
  targetY: 0,
  currentX: 0,
  currentY: 0,
  rafId: 0,
  listeners: new Set(),
};

try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === '0') state.enabled = false;
} catch {
  /* ignore */
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function emit(): void {
  const payload: TiltSample = {
    x: state.currentX,
    y: state.currentY,
    active: state.enabled && state.listening,
  };
  state.listeners.forEach((fn) => fn(payload));
}

function stepLoop(): void {
  state.rafId = 0;
  const tx = state.enabled && state.listening ? state.targetX : 0;
  const ty = state.enabled && state.listening ? state.targetY : 0;

  state.currentX += (tx - state.currentX) * 0.14;
  state.currentY += (ty - state.currentY) * 0.14;

  emit();

  if (
    (state.enabled && state.listening) ||
    Math.abs(tx - state.currentX) > 0.004 ||
    Math.abs(ty - state.currentY) > 0.004
  ) {
    state.rafId = requestAnimationFrame(stepLoop);
  }
}

function scheduleLoop(): void {
  if (typeof window === 'undefined') return;
  if (!state.rafId) state.rafId = requestAnimationFrame(stepLoop);
}

function onOrientation(e: DeviceOrientationEvent): void {
  if (!state.enabled) return;
  if (typeof e.beta !== 'number' || typeof e.gamma !== 'number') return;

  /* Auto-calibrate to user's comfortable phone holding angle on first reading */
  if (state.baseBeta === null || state.baseGamma === null) {
    state.baseBeta = clamp(e.beta, 15, 78);
    state.baseGamma = clamp(e.gamma, -20, 20);
  }

  /* Slowly drift calibration center so posture shifts stay centered */
  state.baseBeta += (clamp(e.beta, 15, 78) - state.baseBeta) * 0.004;
  state.baseGamma += (clamp(e.gamma, -20, 20) - state.baseGamma) * 0.004;

  const dGamma = e.gamma - state.baseGamma;
  const dBeta = e.beta - state.baseBeta;

  state.targetX = clamp(dGamma / 24, -1, 1);
  state.targetY = clamp(dBeta / 24, -1, 1);
  scheduleLoop();
}

export function startTiltSensor(): void {
  if (typeof window === 'undefined' || !state.supported || state.listening) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  /* On iOS 13+, wait for explicit user gesture permission; on Android, attach directly */
  if (state.needsPermission) return;

  state.listening = true;
  state.baseBeta = null;
  state.baseGamma = null;
  window.addEventListener('deviceorientation', onOrientation, { passive: true });
}

export function stopTiltSensor(): void {
  if (typeof window === 'undefined' || !state.listening) return;
  state.listening = false;
  window.removeEventListener('deviceorientation', onOrientation);
  state.targetX = 0;
  state.targetY = 0;
  scheduleLoop();
}

export async function setTiltEnabled(next: boolean): Promise<boolean> {
  if (next && state.needsPermission) {
    try {
      const req = (
        DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }
      ).requestPermission;
      if (req) {
        const res = await req();
        if (res !== 'granted') {
          state.enabled = false;
          return false;
        }
        state.needsPermission = false;
      }
    } catch {
      state.enabled = false;
      return false;
    }
  }

  state.enabled = next;
  try {
    localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
  } catch {
    /* ignore */
  }

  if (next) startTiltSensor();
  else stopTiltSensor();

  return state.enabled;
}

export function getTiltEnabled(): boolean {
  return state.enabled;
}

export function getCurrentTilt(): TiltSample {
  return {
    x: state.currentX,
    y: state.currentY,
    active: state.enabled && state.listening,
  };
}

export function subscribeTilt(listener: TiltListener): () => void {
  state.listeners.add(listener);
  if (state.enabled && !state.listening && !state.needsPermission) {
    startTiltSensor();
  }
  return () => {
    state.listeners.delete(listener);
    if (state.listeners.size === 0) {
      stopTiltSensor();
    }
  };
}
