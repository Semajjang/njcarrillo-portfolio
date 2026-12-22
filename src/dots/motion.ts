// Moves dots towards their targets. No browser APIs, so this can be unit tested.
import { PHONE_WIDTH, type Box } from './layout';
import { bonePoint, flowPoint, joints, type Point, type Pose, type Vec } from './shapes';

export interface Dot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  /** How strongly the dot is pulled to its target. Varies so dots don't move as one block. */
  pull: number;
}

export interface Scene {
  box: Box;
  width: number;
  height: number;
  seconds: number;
}

const STEP_MS = 1000 / 60;
const MAX_STEPS = 8; // after a pause, catch up by 133ms at most
const DAMPING = 0.74;
const POINTER_REACH = 90;

export function createDots(count: number, width: number, height: number): Dot[] {
  return Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: 0,
    vy: 0,
    r: 0,
    pull: 0.045 + Math.random() * 0.05,
  }));
}

function target(p: Point, scene: Scene, pose: Pose): Vec {
  if (p.kind === 'scatter') return [p.x * scene.width, (p.y * scene.height + scene.seconds * 6 * p.r) % scene.height];
  let at: Vec;
  if (p.kind === 'flow') at = flowPoint(p, scene.seconds);
  else if (p.kind === 'joint' || p.kind === 'bone') at = bonePoint(p, pose);
  else at = [p.x, p.y];
  return [scene.box.cx + at[0] * scene.box.size, scene.box.cy + at[1] * scene.box.size];
}

function radius(p: Point, scene: Scene): number {
  if (p.kind === 'cell') return (p.r * scene.box.size) / p.cells;
  const phone = scene.width <= PHONE_WIDTH ? 0.75 : 1;
  return p.r * phone * (p.kind === 'scatter' ? 1 : Math.max(0.75, scene.box.size / 700));
}

/** Moves every dot by dt milliseconds. With `still`, dots go straight to their targets. */
export function step(dots: Dot[], points: Point[], scene: Scene, pointer: { x: number; y: number }, dt: number, still = false): void {
  const pose = joints(scene.seconds);
  // Work in 60Hz steps, or part of one, so the speed is the same on every screen.
  const elapsed = Math.min(MAX_STEPS, Math.max(0, dt / STEP_MS));
  const steps = Math.max(1, Math.ceil(elapsed));
  const part = elapsed / steps;
  const damping = DAMPING ** part;
  const grow = 1 - 0.92 ** elapsed;

  for (let i = 0; i < dots.length; i++) {
    const dot = dots[i];
    const [x, y] = target(points[i], scene, pose);
    const r = radius(points[i], scene);
    if (still) {
      Object.assign(dot, { x, y, r, vx: 0, vy: 0 });
      continue;
    }
    for (let s = 0; s < steps; s++) {
      let fx = (x - dot.x) * dot.pull;
      let fy = (y - dot.y) * dot.pull;
      const px = dot.x - pointer.x;
      const py = dot.y - pointer.y;
      const near = px * px + py * py;
      if (near < POINTER_REACH ** 2 && near > 1) {
        const distance = Math.sqrt(near);
        const push = (1 - distance / POINTER_REACH) * 3.4;
        fx += (px / distance) * push;
        fy += (py / distance) * push;
      }
      dot.vx = (dot.vx + fx * part) * damping;
      dot.vy = (dot.vy + fy * part) * damping;
      dot.x += dot.vx * part;
      dot.y += dot.vy * part;
    }
    dot.r += (r - dot.r) * grow;
  }
}
