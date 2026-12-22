import type { ShapeName } from './shapes';

export const PHONE_WIDTH = 820;

export interface Box {
  cx: number;
  cy: number;
  size: number;
}

/** Where a shape sits on screen, and how wide it is. */
export function place(shape: ShapeName, w: number, h: number): Box {
  if (shape === 'hello') return { cx: w / 2, cy: h * 0.4, size: Math.min(w * 0.86, h * 1.5, 980) };
  if (w <= PHONE_WIDTH) return { cx: w / 2, cy: h * 0.3, size: Math.min(w * 0.86, h * 0.44) };
  const content = Math.min(w * 0.9, 1320);
  const size = Math.min(content * 0.46, h * 0.74, 600); // a bigger portrait looks harsh
  return { cx: w / 2 + content / 2 - size / 2, cy: h * 0.52, size };
}
