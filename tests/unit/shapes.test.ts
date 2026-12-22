import { describe, expect, it } from 'vitest';
import { bonePoint, faceShape, joints, matchShape, pointsFromMask, poseShape, scatterShape } from '../../src/dots/shapes';
import { place } from '../../src/dots/layout';

const mask = { width: 4, height: 2, data: new Uint8ClampedArray(32).fill(255) };

describe('shapes', () => {
  for (const count of [4096, 9216]) {
    it(`always give ${count} points`, () => {
      expect(faceShape(count, null)).toHaveLength(count);
      expect(pointsFromMask(mask, count)).toHaveLength(count);
      expect(matchShape(mask, count)).toHaveLength(count);
      expect(poseShape(count)).toHaveLength(count);
      expect(scatterShape(count)).toHaveLength(count);
    });
  }

  it('hides the portrait when the photo is missing', () => {
    expect(faceShape(4096, null).every((p) => p.r === 0)).toBe(true);
  });

  it('gives brighter parts of the photo bigger dots, and fades the edges', () => {
    const data = new Uint8ClampedArray(64 * 64 * 4).fill(255);
    const bright = faceShape(4096, { width: 64, height: 64, data });
    const dark = faceShape(4096, { width: 64, height: 64, data: data.map(() => 60) as Uint8ClampedArray });
    const centre = 32 * 64 + 32;
    expect(bright[centre].r).toBeGreaterThan(dark[centre].r);
    expect(bright[0].r).toBe(0);
  });

  it('survives an empty mask', () => {
    const empty = { width: 4, height: 2, data: new Uint8ClampedArray(32) };
    expect(pointsFromMask(empty, 10).every((p) => Number.isFinite(p.x) && p.r === 0)).toBe(true);
  });

  it('keeps mask points inside the shape box', () => {
    for (const p of pointsFromMask(mask, 500)) {
      expect(Math.abs(p.x)).toBeLessThan(0.52);
      expect(Math.abs(p.y)).toBeLessThan(0.52);
    }
  });
});

describe('squat', () => {
  const hip = 2;
  it('stands at 0 and is deepest halfway through', () => {
    const depth = (t: number) => joints(t)[hip][1];
    const deepest = Math.PI / 1.5;
    expect(depth(deepest)).toBeGreaterThan(depth(0));
    expect(depth(deepest)).toBeGreaterThan(depth(deepest - 0.3));
    expect(depth(deepest)).toBeGreaterThan(depth(deepest + 0.3));
  });

  it('keeps bone dots near their bone', () => {
    const pose = joints(1);
    for (const p of poseShape(500)) {
      const [x, y] = bonePoint(p, pose);
      expect(Math.abs(x)).toBeLessThan(0.6);
      expect(Math.abs(y)).toBeLessThan(0.6);
    }
  });
});

describe('layout', () => {
  const textRight = (w: number) => {
    const gutter = Math.max(Math.min(Math.max(20, w * 0.05), 72), w / 2 - 660);
    return gutter + Math.min((w - gutter * 2) * 0.5, 640);
  };

  it('caps the portrait at 600px on big screens', () => {
    expect(place('face', 1900, 902).size).toBeLessThanOrEqual(600);
    expect(place('face', 3840, 2160).size).toBeLessThanOrEqual(600);
  });

  for (const [w, h] of [[1024, 700], [1280, 720], [1900, 902]]) {
    it(`keeps shapes off the text at ${w}x${h}`, () => {
      const { cx, size } = place('face', w, h);
      expect(cx - size / 2).toBeGreaterThanOrEqual(textRight(w) - 1);
      expect(cx + size / 2).toBeLessThanOrEqual(w);
    });
  }

  it('keeps the greeting clear of the text on a sideways phone', () => {
    const { cy, size } = place('hello', 844, 390);
    expect(cy + (size * 190) / 700 / 2).toBeLessThan(390 * 0.62);
  });

  it('sits in the top part of a phone screen', () => {
    const { cy, size } = place('face', 390, 800);
    expect(cy + size / 2).toBeLessThan(800 * 0.55);
  });
});
