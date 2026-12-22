// The gorge under and beside the cable car, for the maps: the same houses that go by outside (rides/cable-gorge.ts), seen from above, the river
// between them, the two lines and the pylons. The car stands still in its page and the city goes past it, so this is painted once and pushed along.
import { lineAt, outline, PYLONS, REAL, ROUND, SECOND, type Block } from '../../rides/cable-gorge';
import real from '../../rides/gorge-real.json';
import type { Ground } from './chart';

/** picture points to a metre, and how far to both sides of the line it goes (m) */
const SCALE = 2.5, WIDE = 130, HALF = ROUND / 2, LEAST = 1.6;
interface Sheet { picture: HTMLCanvasElement; x: number; z: number; w: number; h: number }

/** seen from the car: what lies deep down is dark, what stands as high as he does is light */
const shade = (top: number): [string, string] => { const k = Math.max(0, Math.min(1, (top + 130) / 150)), mix = (a: number, b: number): number => Math.round(a + (b - a) * k); return [`rgb(${mix(38, 92)} ${mix(37, 79)} ${mix(43, 70)})`, `rgb(${mix(66, 176)} ${mix(60, 142)} ${mix(60, 92)})`]; };
function sheet(blocks: readonly Block[], x: number, z: number, w: number, h: number): Sheet {
  const picture = document.createElement('canvas'), g = picture.getContext('2d')!; picture.width = Math.ceil(w * SCALE); picture.height = Math.ceil(h * SCALE);
  g.fillStyle = '#13202b'; g.fillRect(0, 0, picture.width, picture.height); g.lineWidth = 1;
  for (const b of [...blocks].filter((b) => Math.min(b.hx, b.hz) > LEAST && b.kind !== 7).sort((a, b) => a.y + a.hy - b.y - b.hy)) {
    const [fill, edge] = shade(b.y + b.hy); g.setTransform(SCALE, 0, 0, SCALE, (b.x - x) * SCALE, (b.z - z) * SCALE); g.rotate(b.yaw ?? 0); g.fillStyle = fill; g.strokeStyle = edge; g.lineWidth = 0.5; g.fillRect(-b.hx, -b.hz, 2 * b.hx, 2 * b.hz); g.strokeRect(-b.hx, -b.hz, 2 * b.hx, 2 * b.hz);
  }
  return { picture, x, z, w, h };
}
function drawn(): Block[] {
  const raw = Uint8Array.from(atob(real.boxes), (c) => c.charCodeAt(0)), v = new DataView(raw.buffer), out: Block[] = [];
  for (let i = 0; i + 18 <= raw.length; i += 18) { const n = (k: number): number => v.getInt16(i + k * 2, true) / 10; out.push({ x: n(0), y: n(1), z: n(2), hx: n(3) / 2, hy: n(4) / 2, hz: n(5) / 2, yaw: n(6) * Math.PI / 180 }); }
  return out;
}

export function gorge(): Ground {
  const round = sheet(outline('gorge').blocks, -WIDE, -HALF, 2 * WIDE, ROUND), city = sheet(drawn(), -WIDE - 40, -20, 2 * WIDE + 80, 440), lay = (g: CanvasRenderingContext2D, s: Sheet, x: number, z: number): void => { g.drawImage(s.picture, s.x + x, s.z + z, s.w, s.h); };
  return {
    reach: 58,
    draw(g, { gone, end }) {
      const from = end === undefined || end === null ? Infinity : end - REAL, near = Number.isFinite(from), at = lineAt(near ? gone - from : -1), z = near ? from + at.z : gone, past = ((z % ROUND) + ROUND) % ROUND;
      // (what repeats stays behind where the drawn city begins)
      g.save(); if (near) { g.beginPath(); g.rect(-400, -400, 800, 400 - at.z); g.clip(); } for (const k of [-1, 0, 1, 2]) if (Math.abs(k * ROUND - past) < HALF + 260) lay(g, round, 0, k * ROUND - past); g.restore();
      if (near) { g.save(); g.beginPath(); g.rect(-400, -at.z, 800, 800); g.clip(); lay(g, city, -at.x, -at.z); g.restore(); }
      g.lineCap = 'round'; const rope = (x: number): void => { g.beginPath(); for (let d = -200; d <= 200; d += 8) { const p = near ? lineAt(gone - from + d) : { x: 0, z: z + d }, q = [p.x - (near ? at.x : 0) + x, p.z - (near ? at.z : z)] as const; if (d === -200) g.moveTo(...q); else g.lineTo(...q); } g.strokeStyle = '#0a0809'; g.lineWidth = 2.2; g.stroke(); g.strokeStyle = '#c9a052'; g.lineWidth = 0.9; g.stroke(); };
      rope(0); if (!near) rope(SECOND); g.fillStyle = '#e2b765'; g.strokeStyle = '#0a0809'; g.lineWidth = 0.6;
      for (let q = Math.ceil((z - 200) / PYLONS) * PYLONS; q < z + 200; q += PYLONS) if (!near || q < from) { g.fillRect(-4, q - z - 1.2, SECOND + 8, 2.4); g.strokeRect(-4, q - z - 1.2, SECOND + 8, 2.4); }
    },
  };
}
