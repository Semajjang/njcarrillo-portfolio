import { describe, expect, it } from 'vitest';
import { createDots, step, type Scene } from '../../src/dots/motion';
import { place } from '../../src/dots/layout';
import { matchShape, poseShape, scatterShape, type Point } from '../../src/dots/shapes';

const w = 1280;
const h = 720;
const scene = (seconds: number): Scene => ({ box: place('paw', w, h), width: w, height: h, seconds });
const away = { x: -999, y: -999 };
const points: Point[] = Array.from({ length: 200 }, (_, i) => ({ kind: 'fixed', x: (i % 20) / 20 - 0.5, y: i / 200 - 0.5, level: 0.5, r: 1.5 }));

function run(fps: number, seconds: number, pointer = away) {
  const dots = createDots(points.length, w, h);
  for (let f = 0; f < fps * seconds; f++) step(dots, points, scene(f / fps), pointer, 1000 / fps);
  return dots;
}
const errors = (dots: ReturnType<typeof run>) => {
  const { cx, cy, size } = scene(0).box;
  return dots.map((d, i) => {
    const p = points[i] as { x: number; y: number };
    return Math.hypot(d.x - (cx + p.x * size), d.y - (cy + p.y * size));
  });
};

describe('step', () => {
  for (const fps of [60, 20]) {
    it(`settles within 2px after 3 seconds at ${fps} frames per second`, () => {
      expect(Math.max(...errors(run(fps, 3)))).toBeLessThan(2);
    });
  }

  it('moves at the same speed on 60Hz and 165Hz screens', () => {
    const distance = (fps: number) => {
      const dots = createDots(points.length, w, h);
      dots.forEach((d) => Object.assign(d, { x: 0, y: 0, pull: 0.07 }));
      for (let f = 0; f < Math.round(fps * 0.1); f++) step(dots, points, scene(0), away, 1000 / fps);
      return dots[110].x;
    };
    expect(distance(165) / distance(60)).toBeGreaterThan(0.8);
    expect(distance(165) / distance(60)).toBeLessThan(1.25);
  });

  it('keeps every dot on finite coordinates after a 10 second gap', () => {
    for (const shape of [points, matchShape({ width: 2, height: 2, data: new Uint8ClampedArray(16).fill(255) }, 200), poseShape(200), scatterShape(200)]) {
      const dots = createDots(200, w, h);
      step(dots, shape, scene(0), away, 16);
      step(dots, shape, scene(10), away, 10_000);
      for (const d of dots) {
        expect(Number.isFinite(d.x) && Number.isFinite(d.y)).toBe(true);
        expect(Math.abs(d.x)).toBeLessThan(w * 2);
        expect(Math.abs(d.y)).toBeLessThan(h * 2);
      }
    }
  });

  it('pushes dots away from the pointer', () => {
    const { cx, cy, size } = scene(0).box;
    const p = points[110] as { x: number; y: number };
    const pointer = { x: cx + p.x * size + 5, y: cy + p.y * size };
    expect(errors(run(60, 3, pointer))[110]).toBeGreaterThan(10);
  });

  it('puts dots straight in place when there is no motion', () => {
    const dots = createDots(points.length, w, h);
    step(dots, points, scene(0), away, 0, true);
    expect(Math.max(...errors(dots))).toBeLessThan(0.001);
    expect(dots[0].r).toBeGreaterThan(0);
  });
});
