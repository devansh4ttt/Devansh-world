export type PerformanceTier = 'lite' | 'balanced' | 'ultra';

export interface DeviceCapabilities {
  tier: PerformanceTier;
  isAndroid: boolean;
  isTouch: boolean;
  hasWebGL: boolean;
  allowSvgBackdrop: boolean;
  maxDpr: number;
}

interface NavigatorExtended extends Navigator {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
    effectiveType?: string;
  };
}

export function detectDeviceCapabilities(): DeviceCapabilities {
  if (typeof window === 'undefined') {
    return {
      tier: 'lite',
      isAndroid: false,
      isTouch: false,
      hasWebGL: false,
      allowSvgBackdrop: false,
      maxDpr: 1,
    };
  }

  const nav = navigator as NavigatorExtended;
  const ua = nav.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reducedTransparency = window.matchMedia('(prefers-reduced-transparency: reduce)').matches;
  const narrow = window.matchMedia('(max-width: 820px)').matches;

  const mem = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : isTouch ? 4 : 8;
  const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 4;
  const saveData = Boolean(nav.connection?.saveData);
  const slowNet = nav.connection?.effectiveType === '2g' || nav.connection?.effectiveType === 'slow-2g';

  let hasWebGL = false;
  let weakGpu = false;
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (gl) {
      hasWebGL = true;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
        /* Identify entry-level / software / low-fillrate mobile GPUs */
        if (/(SwiftShader|PowerVR|Mali-G52|Mali-G57|Mali-T|Adreno \(TM\) 5|Adreno \(TM\) 61)/i.test(renderer)) {
          weakGpu = true;
        }
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    hasWebGL = false;
  }

  let tier: PerformanceTier = 'ultra';
  if (reducedMotion || saveData || slowNet || !hasWebGL || mem <= 3 || weakGpu) {
    tier = 'lite';
  } else if (isAndroid || isTouch || narrow || mem <= 6 || cores <= 6) {
    tier = 'balanced';
  }

  /* Avoid Chrome 134+ SVG backdrop-filter repaint stalls on Android / touch GPUs */
  const allowSvgBackdrop = tier === 'ultra' && !isAndroid && !isTouch && !reducedTransparency;

  /* Cap DPR aggressively on Android where 3x DPR multiplies WebGL fragment work by 9x */
  const maxDpr = tier === 'ultra' ? 1.75 : tier === 'balanced' ? 1.15 : 1;

  return {
    tier,
    isAndroid,
    isTouch,
    hasWebGL,
    allowSvgBackdrop,
    maxDpr,
  };
}
