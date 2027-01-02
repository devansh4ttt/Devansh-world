import { useEffect, useState } from 'react';
import { detectDeviceCapabilities } from '../../lib/deviceTier';
import { generateSquircleDisplacementMap } from '../../lib/liquidGlassMap';

/* Mounts the Convex Squircle Bezel SVG displacement filter strictly on high-tier desktop GPUs
   and sets data-perf-tier on <html> so every Android phone runs at locked 60fps. */
export function LiquidFilterMount() {
  const [mapUrl, setMapUrl] = useState<string>('');

  useEffect(() => {
    const caps = detectDeviceCapabilities();
    const root = document.documentElement;
    root.dataset.perfTier = caps.tier;
    root.dataset.svgBezel = caps.allowSvgBackdrop ? 'on' : 'off';

    if (caps.allowSvgBackdrop) {
      setMapUrl(generateSquircleDisplacementMap(256, 96, 0.26));
    }
  }, []);

  if (!mapUrl) return null;

  return (
    <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }}>
      <defs>
        <filter
          id="liquid-glass-bezel"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={mapUrl}
            x="0"
            y="0"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            result="bezelMap"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="bezelMap"
            scale="12"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
