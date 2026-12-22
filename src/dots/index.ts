// Draws the dots, and changes their shape as the page scrolls.
import { PHONE_WIDTH, place, type Box } from './layout';
import { buildShapes } from './masks';
import { createDots, step, type Dot } from './motion';
import { ACCENT, type Point, type ShapeName } from './shapes';

const SHADES = 10;
const STILL_SECONDS = 2.1; // the bottom of a squat, for reduced motion

type Rgb = [number, number, number];

/** Dot colours from dim to bright, then the accent colour. */
function palette(): string[] {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string) => {
    const hex = style.getPropertyValue(name).trim();
    return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
  };
  const mix = (a: Rgb, b: Rgb, t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t))})`;
  const [bg, dot, ink, accent] = ['--bg', '--dot', '--ink', '--accent'].map(read);
  const shades = Array.from({ length: SHADES }, (_, i) => {
    const t = i / (SHADES - 1);
    return t < 0.6 ? mix(bg, dot, 0.12 + (t / 0.6) * 0.88) : mix(dot, ink, (t - 0.6) / 0.4);
  });
  return [...shades, `rgb(${accent})`];
}

async function loadPhoto(src: string | undefined): Promise<HTMLImageElement | null> {
  if (!src) return null;
  const photo = new Image();
  photo.src = src;
  return photo.decode().then(() => photo, () => null);
}

export function startDots(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...document.querySelectorAll<HTMLElement>('[data-shape]')];
  const colours = palette();
  const pointer = { x: -999, y: -999 };
  const listeners = new AbortController();
  const { signal } = listeners;

  let photo: HTMLImageElement | null = null;
  let shapes: Record<ShapeName, Point[]>;
  let dots: Dot[] = [];
  let shape: ShapeName = 'face';
  let width = 0;
  let height = 0;
  let last = 0;
  let request = 0;
  /** An element that marks where the current shape goes. Without one, it sits beside the text. */
  let spot: Element | null = null;
  /** Where the current text begins once its section fills the screen. */
  let textTop: number | undefined;

  function build() {
    const count = width <= PHONE_WIDTH ? 64 * 64 : 96 * 96;
    shapes = buildShapes(count, photo);
    if (dots.length !== count) dots = [...dots.slice(0, count), ...createDots(Math.max(0, count - dots.length), width, height)];
    canvas.dataset.count = String(count);
  }

  function currentBox(): Box {
    if (!spot) return place(width, height, textTop);
    const { left, top, width: size, height: tall } = spot.getBoundingClientRect();
    return { cx: left + size / 2, cy: top + tall / 2, size };
  }

  function draw(now: number) {
    const still = reduced.matches;
    const scene = { box: currentBox(), width, height, seconds: still ? STILL_SECONDS : now / 1000 };
    const points = shapes[shape];
    step(dots, points, scene, pointer, now - last, still);
    last = now;

    const groups: Dot[][] = colours.map(() => []);
    points.forEach(({ level }, i) => {
      if (dots[i].r > 0.2) groups[level === ACCENT ? SHADES : Math.round(level * (SHADES - 1))].push(dots[i]);
    });
    ctx!.clearRect(0, 0, width, height);
    groups.forEach((group, i) => {
      ctx!.fillStyle = colours[i];
      ctx!.beginPath();
      for (const { x, y, r } of group) {
        ctx!.moveTo(x + r, y);
        ctx!.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx!.fill();
    });
  }

  function loop(now: number) {
    draw(now);
    request = requestAnimationFrame(loop);
  }

  /** Restarts the loop, or draws once when nothing should move. */
  function refresh() {
    cancelAnimationFrame(request);
    if (document.hidden) return;
    if (reduced.matches) draw(performance.now());
    else request = requestAnimationFrame(loop);
  }

  function measureText() {
    const text = document.querySelector<HTMLElement>(`[data-shape="${shape}"] .text`);
    textTop = text ? height - parseFloat(getComputedStyle(text.parentElement!).paddingBottom) - text.offsetHeight : undefined;
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    width = innerWidth;
    height = innerHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (canvas.dataset.count !== String(width <= PHONE_WIDTH ? 64 * 64 : 96 * 96)) build();
    measureText();
    refresh();
  }

  function pickShape() {
    // The greeting waits a little longer, so it doesn't cover the end of the section before it.
    const reached = (s: HTMLElement) => s.getBoundingClientRect().top < innerHeight * (s.dataset.shape === 'hello' ? 0.35 : 0.55);
    const current = sections.findLast(reached) ?? sections[0];
    const next = current.dataset.shape as ShapeName;
    if (canvas.dataset.current === next) return;
    shape = next;
    measureText();
    spot = current.querySelector('[data-dots-here]');
    canvas.dataset.current = next;
    document.documentElement.dataset.showing = next; // lets the page style itself to match
    if (reduced.matches) refresh();
  }

  const font = document.fonts.load('700 150px "Funnel Display Variable"').catch(() => {});
  const loading = loadPhoto(canvas.dataset.photo).then((loaded) => (photo = loaded));
  const patience = new Promise((done) => setTimeout(done, 1500));

  Promise.race([Promise.all([font, loading]), patience]).then(() => {
    if (signal.aborted) return;
    const startedWith = photo;
    resize();
    pickShape();
    addEventListener('scroll', pickShape, { passive: true, signal });
    addEventListener('resize', () => (resize(), pickShape()), { signal });
    addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { pointer.x = e.clientX; pointer.y = e.clientY; } }, { signal });
    document.documentElement.addEventListener('pointerleave', () => (pointer.x = pointer.y = -999), { signal });
    document.addEventListener('visibilitychange', refresh, { signal });
    // Tabbing to something that only shows with its shape should scroll there.
    for (const section of sections)
      section.addEventListener('focusin', () => section.querySelector('[data-dots-here]') && canvas.dataset.current !== section.dataset.shape && section.scrollIntoView(), { signal });
    reduced.addEventListener('change', refresh, { signal });
    loading.then(() => {
      if (signal.aborted || photo === startedWith) return;
      build(); // the photo arrived late
      refresh();
    });
  });

  return () => {
    listeners.abort();
    cancelAnimationFrame(request);
  };
}
