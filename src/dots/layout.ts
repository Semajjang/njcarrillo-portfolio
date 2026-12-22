export const PHONE_WIDTH = 820;

export interface Box {
  cx: number;
  cy: number;
  size: number;
}

const HEADER = 70;

/**
 * Where a shape sits on screen, and how wide it is: above the text on an upright phone, beside it everywhere else.
 * `textTop` is where the text begins on an upright phone.
 */
export function place(w: number, h: number, textTop = h * 0.56): Box {
  if (w <= PHONE_WIDTH && h > w) {
    const bottom = textTop - 16;
    const size = Math.max(0, Math.min(w * 0.86, h * 0.44, bottom - HEADER));
    return { cx: w / 2, cy: Math.max(HEADER + size / 2, Math.min(h * 0.3, bottom - size / 2)), size };
  }
  const content = Math.min(w * 0.9, 1320);
  const size = Math.min(content * 0.46, h * 0.74, 600); // a bigger portrait looks harsh
  return { cx: w / 2 + content / 2 - size / 2, cy: Math.max(h * 0.52, HEADER + size / 2), size };
}
