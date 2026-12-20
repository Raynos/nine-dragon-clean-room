// Painted brass timing discs. Two stencils follow the nearest open course.
// The prompts, minimap and discs all use the same pair of starting points.
import * as T from 'three/webgpu';
import { CHALLENGES, type Challenges, type RunMode, type StartLine } from '../chapter/challenges';
import type { Vec } from '../core/hook';
import { ORDER, type District } from '../ground/atlas';
import { lettering } from './fixtures';

const SIZE = 384, TAU = Math.PI * 2;
const YAW: Record<District, number> = { square: 90, station: 180, market: 135, steps: 180, ward: 90, vein: 180 };
const near = (p: Vec, q: Vec) => Math.hypot(p.x - q.x, (p.y - q.y) * 2, p.z - q.z);

function stencil(c: CanvasRenderingContext2D, mode: RunMode, seconds: number, best: number | null) {
  const timed = mode === 'timed', ink = '#101918', brass = '#d9ad60';
  const rim = timed ? '#ff9c4b' : '#69e6cc', glaze = timed ? '#772e1b' : '#105349';
  c.save();
  c.clearRect(0, 0, SIZE, SIZE);
  c.translate(SIZE / 2, SIZE / 2);
  function line(color: string, w: number, ...points: number[]) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.stroke();
  }
  function disc(r: number, color: string, width = 0) {
    c.beginPath(); c.arc(0, 0, r, 0, TAU);
    if (width) { c.lineWidth = width; c.strokeStyle = color; c.stroke(); }
    else { c.fillStyle = color; c.fill(); }
  }
  disc(186, ink);
  disc(181, brass, 4);
  disc(154, glaze);
  disc(151, rim, 5);
  disc(141, ink, 2);
  c.save();
  for (let i = 0; i < 60; i++) {
    c.rotate(TAU / 60);
    if (i % 15 === 14) {
      c.save();
      c.translate(0, -166); disc(9, brass); disc(6, ink, 2); line(ink, 3, -2, -4, 2, 4);
      c.restore();
    } else if (i % 5 === 4) line(rim, 8, 0, -174, 0, -156);
    else line('#998969', 3, 0, -172, 0, -163);
  }
  c.restore();
  c.translate(0, -78);
  if (timed) {
    disc(37, ink); disc(33, rim, 7);
    line(rim, 7, -10, -43, 10, -43); line(rim, 7, 0, -29, 0, -42);
    line('#fff5d9', 7, 0, -25, 0, 0, 16, 10);
  } else {
    // Folded wings above the practice lane.
    for (const side of [-1, 1]) {
      line(rim, 8, side * 56, -26, side * 16, -20, 0, 0, side * 34, -4, side * 56, -26);
      line(rim, 7, side * 29, 6, side * 10, 10, 0, 25);
    }
  }
  c.translate(0, 78);
  c.textAlign = 'center'; c.fillStyle = '#fff9da';
  c.font = '900 56px sans-serif';
  c.fillText(timed ? '計時' : '練習', 0, 21);
  c.fillStyle = ink; c.fillRect(-124, 32, 248, 43);
  c.fillStyle = rim; c.font = '900 34px sans-serif';
  c.fillText(timed ? 'TIME TRIAL' : 'PRACTICE', 0, 66, 230);
  c.fillStyle = '#ffe9b4'; c.font = 'bold 25px monospace';
  c.fillText(!timed ? 'FREE' : best === null ? `${seconds} s` : `★ ${best.toFixed(2)}`, 0, 108, 154);
  c.restore();
}

function mark(mode: RunMode, scene: T.Scene) {
  const mat = lettering(SIZE, SIZE, () => {});
  mat.transparent = true; mat.depthWrite = false; mat.toneMapped = false;
  const plane = new T.Mesh(new T.PlaneGeometry(1.46, 1.46), mat);
  plane.name = 'Course start · ' + mode;
  plane.rotation.order = 'YXZ';
  plane.rotation.x = -Math.PI / 2;
  plane.visible = false;
  scene.add(plane);
  let last = '';
  return { plane, show(line: StartLine, distance: number, best: number | null) {
    const p = line[mode], key = line.district + '/' + best;
    if (key !== last) {
      const map = mat.map!;
      stencil((map.image as HTMLCanvasElement).getContext('2d')!, mode, CHALLENGES[line.district].limit, best);
      map.needsUpdate = true;
      last = key;
    }
    plane.rotation.y = YAW[line.district] * Math.PI / 180;
    plane.position.set(p.x, p.y + .042, p.z);
    plane.visible = true;
    mat.opacity = .94 * Math.min(1, (28 - distance) / 7);
  } };
}

export class StartLines {
  private readonly signs;
  constructor(scene: T.Scene, private readonly challenges: Challenges) {
    this.signs = [mark('timed', scene), mark('practice', scene)];
  }
  update(eye: Vec): void {
    let line: StartLine | null = null, distance = 28;
    for (const d of ORDER) {
      const start = this.challenges.start(d);
      if (!start) continue;
      const r = near(eye, start.timed);
      if (r < distance) { line = start; distance = r; }
    }
    for (const sign of this.signs) {
      if (line) sign.show(line, distance, this.challenges.best(line.district));
      else sign.plane.visible = false;
    }
  }
}
