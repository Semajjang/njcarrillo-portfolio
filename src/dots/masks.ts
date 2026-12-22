// Draws the outlines that shapes.ts turns into dots.
import { faceShape, matchShape, pointsFromMask, poseShape, scatterShape, type Pixels, type Point, type ShapeName } from './shapes';

function draw(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void): Pixels {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = ctx.strokeStyle = '#fff';
  ctx.lineCap = 'round';
  paint(ctx);
  return ctx.getImageData(0, 0, width, height);
}

const paw = () =>
  draw(300, 300, (ctx) => {
    const toe = (x: number, y: number, rx: number, ry: number, turn: number) => {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
      ctx.fill();
    };
    toe(62, 140, 27, 38, -0.45);
    toe(116, 78, 29, 42, -0.12);
    toe(184, 78, 29, 42, 0.12);
    toe(238, 140, 27, 38, 0.45);
    ctx.beginPath();
    ctx.moveTo(150, 138);
    ctx.bezierCurveTo(196, 138, 236, 198, 226, 234);
    ctx.bezierCurveTo(216, 266, 182, 250, 150, 250);
    ctx.bezierCurveTo(118, 250, 84, 266, 74, 234);
    ctx.bezierCurveTo(64, 198, 104, 138, 150, 138);
    ctx.fill();
  });

const documents = () =>
  draw(340, 230, (ctx) => {
    for (const left of [8, 228]) {
      ctx.lineWidth = 4;
      ctx.strokeRect(left, 40, 104, 150);
      ctx.lineWidth = 7;
      [84, 60, 78, 52, 70].forEach((end, i) => {
        ctx.beginPath();
        ctx.moveTo(left + 16, 66 + i * 22);
        ctx.lineTo(left + end, 66 + i * 22);
        ctx.stroke();
      });
    }
  });

const greeting = () =>
  draw(700, 190, (ctx) => {
    ctx.font = '700 150px "Funnel Display Variable", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Let’s talk', 350, 95);
  });

/** The photo cropped to the face and shrunk to one pixel per dot. */
function portrait(photo: HTMLImageElement, cells: number): Pixels {
  const side = photo.naturalWidth;
  return draw(cells, cells, (ctx) => ctx.drawImage(photo, side * 0.075, 0, side * 0.8, side * 0.8, 0, 0, cells, cells));
}

export function buildShapes(count: number, photo: HTMLImageElement | null): Record<ShapeName, Point[]> {
  return {
    face: faceShape(count, photo && portrait(photo, Math.round(Math.sqrt(count)))),
    paw: pointsFromMask(paw(), count),
    match: matchShape(documents(), count),
    pose: poseShape(count),
    calm: scatterShape(count),
    hello: pointsFromMask(greeting(), count, () => 0.45 + Math.random() * 0.5),
  };
}
