'use client';

import Image, { type ImageProps } from 'next/image';
import { useEffect, useRef, useState, type CSSProperties, type SyntheticEvent } from 'react';
import { detectPhotoBox, type PhotoBox } from '@/lib/ui/photoFrame';

// A fill image that zooms past brochure margins: once the photo loads, it finds the real
// picture inside the page (see lib/ui/photoFrame.ts) and makes that fill the frame.
// Ordinary photos are shown exactly as before. Results are remembered per photo.
type Found = { box: PhotoBox | null; w: number; h: number };
const found = new Map<string, Found>();
const STORE = 'estatenav:photo-frames';
let loaded = false;
const remembered = (key: string): Found | undefined => {
  if (!loaded && typeof window !== 'undefined') {
    loaded = true;
    try {
      for (const [k, v] of Object.entries(JSON.parse(window.localStorage.getItem(STORE) ?? '{}') as Record<string, Found>)) found.set(k, v);
    } catch {
      /* storage unavailable */
    }
  }
  return found.get(key);
};
const remember = (key: string, value: Found) => {
  found.set(key, value);
  try {
    const all = Object.fromEntries(Array.from(found).slice(-300));
    window.localStorage.setItem(STORE, JSON.stringify(all));
  } catch {
    /* storage unavailable */
  }
};

export function FramedImage({ src, onLoad, style, frameClassName = '', ...props }: Omit<ImageProps, 'fill'> & { frameClassName?: string }) {
  const key = typeof src === 'string' ? src : '';
  const frame = useRef<HTMLSpanElement>(null);
  const [result, setResult] = useState<Found | undefined>(undefined);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    setResult(remembered(key));
    // Never keep a photo hidden for long if it cannot be read.
    const t = window.setTimeout(() => setResult((r) => r ?? { box: null, w: 0, h: 0 }), 1500);
    return () => window.clearTimeout(t);
  }, [key]);

  useEffect(() => {
    const el = frame.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handleLoad = (e: SyntheticEvent<HTMLImageElement>) => {
    onLoad?.(e);
    if (!key || found.has(key)) return setResult(found.get(key) ?? { box: null, w: 0, h: 0 });
    const img = e.currentTarget;
    const value = { box: detectPhotoBox(img), w: img.naturalWidth, h: img.naturalHeight };
    remember(key, value);
    setResult(value);
  };

  // Size and place the whole image so the found box covers the frame, centred. The size goes on a
  // wrapper, not the image: Next.js rejects width or height on a `fill` image, and in development
  // that crashed the whole page.
  let placed: CSSProperties = { position: 'absolute', inset: 0 };
  const box = result?.box;
  if (box && size && result.w && result.h && size.w && size.h) {
    const bw = (box.r - box.l) * result.w;
    const bh = (box.b - box.t) * result.h;
    const scale = Math.max(size.w / bw, size.h / bh);
    const w = result.w * scale;
    const h = result.h * scale;
    placed = {
      position: 'absolute',
      width: w,
      height: h,
      left: size.w / 2 - (box.l * result.w + bw / 2) * scale,
      top: size.h / 2 - (box.t * result.h + bh / 2) * scale,
    };
  }

  return (
    <span ref={frame} className={`absolute inset-0 overflow-hidden transition-opacity duration-300 ${frameClassName}`} style={{ opacity: result ? 1 : 0 }}>
      <span style={placed}>
        <Image {...props} src={src} fill crossOrigin="anonymous" onLoad={handleLoad} style={style} />
      </span>
    </span>
  );
}
