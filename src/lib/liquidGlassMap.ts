/* Generates a mathematically computed Convex Squircle Bezel SVG displacement map
   (y = (1 - (1 - x)^4)^(1/4)) so Chromium/Android Chrome bends pixels realistically
   around the curved rim of floating Liquid Glass docks, lenses, and droplet switches. */

export function generateSquircleDisplacementMap(width = 256, height = 96, bezelRatio = 0.24): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;

  const minSide = Math.min(width, height);
  const radius = minSide * 0.48;
  const bezel = Math.max(8, minSide * bezelRatio);
  const halfW = width / 2;
  const halfH = height / 2;
  const boxHalfW = halfW - radius;
  const boxHalfH = halfH - radius;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - halfW;
      const py = y + 0.5 - halfH;

      /* Signed distance to rounded pill/capsule boundary */
      const qx = Math.abs(px) - boxHalfW;
      const qy = Math.abs(py) - boxHalfH;
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const outside = Math.hypot(ox, oy);
      const inside = Math.min(Math.max(qx, qy), 0);
      const sdf = outside + inside - radius; /* <= 0 inside shape */

      let dx = 0;
      let dy = 0;

      if (sdf <= 0) {
        const distFromEdge = -sdf;
        if (distFromEdge < bezel) {
          /* Normalized distance from rim (0 at rim -> 1 at flat interior) */
          const t = Math.max(0.001, Math.min(1, distFromEdge / bezel));
          /* Derivative magnitude of convex squircle profile y = (1 - (1-t)^4)^(1/4) */
          const u = 1 - t;
          const denom = Math.pow(Math.max(0.0001, 1 - Math.pow(u, 4)), 0.75);
          const slope = Math.min(1.8, (Math.pow(u, 3) / denom) * 0.75);

          /* Inward normal pointing away from rim */
          let nx = 0;
          let ny = 0;
          if (ox > 0 || oy > 0) {
            const len = Math.max(0.0001, Math.hypot(ox, oy));
            nx = (px >= 0 ? 1 : -1) * (ox / len);
            ny = (py >= 0 ? 1 : -1) * (oy / len);
          } else if (qx > qy) {
            nx = px >= 0 ? 1 : -1;
          } else {
            ny = py >= 0 ? 1 : -1;
          }

          /* Map outward refraction vector smoothly into [-1, 1] */
          dx = Math.max(-1, Math.min(1, -nx * slope * 0.65));
          dy = Math.max(-1, Math.min(1, -ny * slope * 0.65));
        }
      }

      const idx = (y * width + x) * 4;
      data[idx] = Math.round(128 + dx * 127);     /* R -> X displacement */
      data[idx + 1] = Math.round(128 + dy * 127); /* G -> Y displacement */
      data[idx + 2] = 128;                        /* B neutral */
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}
