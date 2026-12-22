// Target points for each shape. Positions are relative to the shape's centre,
// where 1 is the shape's full width. No browser APIs, so this can be unit tested.

export type ShapeName = 'face' | 'paw' | 'match' | 'pose' | 'calm' | 'hello';
export type Vec = [number, number];
export type Pose = Vec[];

/** Pixels from a canvas, or anything shaped like them. */
export interface Pixels {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

interface Look {
  /** Brightness from 0 to 1. ACCENT uses the accent colour. */
  level: number;
  /** Radius in pixels, or in grid cells for the portrait. */
  r: number;
}
export type BonePoint = Look &
  ({ kind: 'joint'; joint: number; dx: number; dy: number } | { kind: 'bone'; from: number; to: number; along: number; across: number });
export type FixedPoint = Look & { kind: 'fixed'; x: number; y: number };
export type Point =
  | FixedPoint
  | (Look & { kind: 'cell'; x: number; y: number; cells: number })
  | (Look & { kind: 'flow'; start: number; from: Vec; to: Vec; jitter: number })
  | (Look & { kind: 'scatter'; x: number; y: number })
  | BonePoint;

export const ACCENT = 2;

const random = Math.random;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const times = <T>(count: number, make: (i: number) => T): T[] => Array.from({ length: count }, (_, i) => make(i));

function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** A square halftone of the photo: brighter areas get bigger, brighter dots. */
export function faceShape(count: number, photo: Pixels | null): Point[] {
  const cells = Math.round(Math.sqrt(count));
  return times(count, (i) => {
    const col = i % cells;
    const row = Math.floor(i / cells);
    const x = col / (cells - 1) - 0.5;
    const y = row / (cells - 1) - 0.5;
    if (!photo) return { kind: 'cell', x, y, cells, level: 0, r: 0 };
    const k = i * 4;
    const light = (photo.data[k] * 0.35 + photo.data[k + 1] * 0.5 + photo.data[k + 2] * 0.15) / 255;
    const tone = clamp((light - 0.07) * 1.5) ** 0.9;
    const edge = smooth(clamp((0.5 - Math.hypot(x, y)) * 5));
    return { kind: 'cell', x, y, cells, level: 0.16 + tone * 0.66, r: (0.07 + tone * 0.33) * edge };
  });
}

/** Spreads dots over the painted part of a mask. */
export function pointsFromMask(mask: Pixels, count: number, level = () => 0.35 + random() * 0.5): FixedPoint[] {
  const { width, height, data } = mask;
  const filled: Vec[] = [];
  for (let y = 0; y < height; y += 2)
    for (let x = 0; x < width; x += 2)
      if (data[(y * width + x) * 4 + 3] > 120) filled.push([x / width - 0.5, ((y / height - 0.5) * height) / width]);
  if (!filled.length) return times(count, () => ({ kind: 'fixed', x: 0, y: 0, level: 0, r: 0 }));
  return times(count, () => {
    const [x, y] = filled[Math.floor(random() * filled.length)];
    const wobble = () => (random() - 0.5) * 0.008;
    return { kind: 'fixed', x: x + wobble(), y: y + wobble(), level: level(), r: 0.9 + random() * 1.1 };
  });
}

/** Two documents, with dots flowing between the lines that match. Coordinates fit the mask in masks.ts. */
export function matchShape(documents: Pixels, count: number): Point[] {
  const at = (x: number, y: number): Vec => [x / 340 - 0.5, (y - 115) / 340];
  const links: [Vec, Vec][] = [
    [at(92, 66), at(244, 88)],
    [at(68, 88), at(244, 132)],
    [at(86, 110), at(244, 66)],
    [at(78, 154), at(244, 110)],
  ];
  const flowing = Math.floor(count * 0.22);
  const flow = times<Point>(flowing, (i) => {
    const [from, to] = links[i % links.length];
    return { kind: 'flow', start: random(), from, to, jitter: (random() - 0.5) * 0.008, level: ACCENT, r: 1.5 };
  });
  return shuffle([...flow, ...pointsFromMask(documents, count - flowing)]);
}

/** Where a flowing dot is at a given time in seconds. */
export function flowPoint(p: Extract<Point, { kind: 'flow' }>, t: number): Vec {
  const u = (p.start + t * 0.16) % 1;
  return [p.from[0] + (p.to[0] - p.from[0]) * u, p.from[1] + (p.to[1] - p.from[1]) * smooth(u) + p.jitter];
}

// Joint order: head, shoulder, hip, knee, ankle, elbow, hand.
const BONES = [
  { from: 0, to: 1, width: 0.03 },
  { from: 1, to: 2, width: 0.028 },
  { from: 2, to: 3, width: 0.03 },
  { from: 3, to: 4, width: 0.022 },
  { from: 1, to: 5, width: 0.022 },
  { from: 5, to: 6, width: 0.018 },
];

export function poseShape(count: number): BonePoint[] {
  const disc = (radius: number) => {
    const angle = random() * Math.PI * 2;
    const r = Math.sqrt(random()) * radius;
    return { dx: Math.cos(angle) * r, dy: Math.sin(angle) * r };
  };
  return shuffle(
    times<BonePoint>(count, (i) => {
      if (i < count * 0.16) return { kind: 'joint', joint: 0, ...disc(0.062), level: 0.6 + random() * 0.35, r: 1.5 };
      if (i < count * 0.3) return { kind: 'joint', joint: 1 + (i % 6), ...disc(0.024), level: ACCENT, r: 1.6 };
      const { from, to, width } = BONES[i % BONES.length];
      return { kind: 'bone', from, to, along: random(), across: (random() - 0.5) * 2 * width, level: 0.3 + random() * 0.5, r: 1.4 };
    }),
  );
}

/** The figure's joints during a squat, at a given time in seconds. */
export function joints(t: number): Pose {
  const s = (1 - Math.cos(t * 1.5)) / 2; // 0 standing, 1 deepest
  const ankle: Vec = [-0.04, 0.42];
  const knee: Vec = [ankle[0] + 0.09 * s + 0.01, 0.2 + 0.03 * s];
  const hip: Vec = [ankle[0] - 0.17 * s, -0.02 + 0.18 * s];
  const shoulder: Vec = [hip[0] + 0.13 * s + 0.01, hip[1] - 0.25 + 0.03 * s];
  const head: Vec = [shoulder[0] + 0.03 + 0.02 * s, shoulder[1] - 0.11];
  const elbow: Vec = [shoulder[0] + 0.03 + 0.1 * s, shoulder[1] + 0.12 - 0.1 * s];
  const hand: Vec = [elbow[0] + 0.02 + 0.09 * s, elbow[1] + 0.11 - 0.12 * s];
  return [head, shoulder, hip, knee, ankle, elbow, hand];
}

export function bonePoint(p: BonePoint, pose: Pose): Vec {
  if (p.kind === 'joint') return [pose[p.joint][0] + p.dx, pose[p.joint][1] + p.dy];
  const a = pose[p.from];
  const b = pose[p.to];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = Math.hypot(dx, dy);
  return [a[0] + dx * p.along - (dy / length) * p.across, a[1] + dy * p.along + (dx / length) * p.across];
}

/** Faint dots across the whole screen, behind the experience text. */
export function scatterShape(count: number): Point[] {
  return times(count, () => ({ kind: 'scatter', x: random(), y: random(), level: 0.04 + random() * 0.1, r: 0.7 + random() * 0.8 }));
}
