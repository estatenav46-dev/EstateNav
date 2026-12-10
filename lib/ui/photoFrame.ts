// Many covers are pages cut from developer brochures: the real photo sits inside a white or
// coloured page margin with a heading or page number. This finds that photo so a frame can
// show only it. It looks for a long straight edge with an even, light or solid-colour margin
// outside it, and leaves ordinary photos (sky, dark roads, buildings at the edge) alone.

export type PhotoBox = { l: number; t: number; r: number; b: number };

/** The photo's box as fractions of the image, or null when the picture already fills its file.
 * The image must be loaded with crossOrigin="anonymous" (Cloudinary allows it). */
export function detectPhotoBox(img: HTMLImageElement): PhotoBox | null {
  if (!img.naturalWidth || !img.naturalHeight) return null;
  const W = 240, H = Math.max(40, Math.round((img.naturalHeight / img.naturalWidth) * W));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  let px: Uint8ClampedArray;
  try {
    ctx.drawImage(img, 0, 0, W, H);
    px = ctx.getImageData(0, 0, W, H).data;
  } catch {
    return null;
  }
  const g = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) g[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
  const at = (x: number, y: number) => g[y * W + x];
  // A brochure margin is one even colour: white/light paper or a solid band (orange, blue).
  // Not dark (night sky, road) and not a mix of building colours.
  const margin = (x0: number, y0: number, x1: number, y1: number) => {
    if (x1 - x0 < 1 || y1 - y0 < 1) return false;
    const lum: number[] = [];
    const sat: number[] = [];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = (y * W + x) * 4, R = px[i], G = px[i + 1], Bc = px[i + 2];
      lum.push(g[y * W + x]); sat.push(Math.max(R, G, Bc) - Math.min(R, G, Bc));
    }
    const sorted = [...lum].sort((a, b) => a - b), med = sorted[sorted.length >> 1];
    const near = lum.filter((v) => Math.abs(v - med) <= 22).length / lum.length;
    const medSat = [...sat].sort((a, b) => a - b)[sat.length >> 1];
    return near >= 0.72 && (med >= 195 || (medSat >= 70 && med >= 60));
  };
  // longest run (gaps of 2 allowed) of strong edge along a line
  const runV = (x: number) => { let best = 0, cur = 0, gap = 0; for (let y = 0; y < H; y++) { let e = 0; for (let d = -1; d <= 1; d++) { const xx = x + d; if (xx < 1 || xx >= W - 1) continue; e = Math.max(e, Math.abs(at(xx + 1, y) - at(xx - 1, y))); } if (e > 22) { cur += 1 + gap; gap = 0; } else if (cur && gap < 2) gap++; else { cur = 0; gap = 0; } best = Math.max(best, cur); } return best / H; };
  const runH = (y: number) => { let best = 0, cur = 0, gap = 0; for (let x = 0; x < W; x++) { let e = 0; for (let d = -1; d <= 1; d++) { const yy = y + d; if (yy < 1 || yy >= H - 1) continue; e = Math.max(e, Math.abs(at(x, yy + 1) - at(x, yy - 1))); } if (e > 22) { cur += 1 + gap; gap = 0; } else if (cur && gap < 2) gap++; else { cur = 0; gap = 0; } best = Math.max(best, cur); } return best / W; };
  const MAXV = Math.round(W * 0.3), MAXH = Math.round(H * 0.3);
  let l = 0, r = W, t = 0, b = H;
  for (let x = MAXV; x >= 3; x--) if (runV(x) >= 0.55 && margin(0, 0, x - 1, H)) { l = x + 2; break; }
  for (let x = W - MAXV; x <= W - 4; x++) if (runV(x) >= 0.55 && margin(x + 2, 0, W, H)) { r = x - 2; break; }
  for (let y = MAXH; y >= 3; y--) if (runH(y) >= 0.55 && margin(0, 0, W, y - 1)) { t = y + 2; break; }
  for (let y = H - MAXH; y <= H - 4; y++) if (runH(y) >= 0.55 && margin(0, y + 2, W, H)) { b = y - 2; break; }
  if (l === 0 && r === W && t === 0 && b === H) return null;
  if ((r - l) * (b - t) < W * H * 0.4) return null;
  return { l: l / W, t: t / H, r: r / W, b: b / H };
}
