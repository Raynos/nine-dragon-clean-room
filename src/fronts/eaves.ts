// The skyline beyond the detailed street. Each part is fixed to the
// same clear bay as in Middle. The coordinates on the wall let the
// vertex shader ease it back into the plaster at the end of its range.
import type { Bay, Front } from './form';
import { hash } from './plain';

export const PART = { slab: 0, parapet: 1, rail: 2, hood: 3, cooler: 4, pipe: 5, sill: 6, board: 7 } as const;
export const STRIDE = 12;
const slab = [.30, .288, .257], metal = [.087, .098, .091], old = [.135, .071, .048];
const enamel = [.432, .445, .382], alloy = [.245, .252, .241];

export function eavesOf(placed: readonly { f: Front; b: Bay; rgb: number }[], phone: boolean): Float32Array<ArrayBuffer> {
  const out: number[] = [];
  let face: Front | undefined, nx = 0, nz = 0, paint = slab;
  const add = (kind: number, x: number, y: number, w: number, h: number, d: number, tone: readonly number[], scale: number) => {
    const [a, b, c] = face!.at;
    out.push(a + nz*x, b + y, c - nx*x, nx, w, h, d, nz, tone[0]! * scale, tone[1]! * scale, tone[2]! * scale, kind);
  };
  for (const { f, b, rgb } of placed) {
    if (b.walk || f.before || b.wide < 1.2) continue;
    if (face !== f) {
      face = f;
      const angle = f.turn * Math.PI / 180;
      nx = Math.sin(angle);
      nz = Math.cos(angle);
      paint = [16, 8, 0].map(k => .062 + .74 * (((rgb >>> k) & 255) / 255) ** 2);
    }
    const centre = b.x + b.wide / 2, edge = b.hole, factor = .66 + .48 * hash(b.seed + 393);
    if (edge) {
      const foot = b.y + edge.y;
      if (b.fill.is === 'balcony') {
        add(PART.slab, centre, foot - .11, b.wide * .88, .14, .95, slab, factor);
        if (b.fill.rail === 'wall') add(PART.parapet, centre, foot + .48, b.wide * .87, 1.04, .95, paint, factor);
        else add(PART.rail, centre, foot + .95, b.wide * .87, .093, .95, metal, factor);
      } else if (!phone && b.fill.is === 'window' && edge.wide > 1.4) {
        add(PART.sill, b.x + edge.x + edge.wide / 2, foot - .062, edge.wide + .16, .125, .2, slab, factor);
      }
    }
    for (const t of b.hung) {
      const x = centre + t.x, y = b.y + t.y + t.high * .5;
      switch (t.is) {
        case 'hood':
          add(PART.hood, x, y, t.wide, .078, t.out, hash(t.seed + 31) < .5 ? alloy : paint, factor);
          break;
        case 'airbox':
          add(PART.cooler, x, y, t.wide, t.high, t.out, enamel, factor);
          break;
        case 'pipe':
          if (!phone) add(PART.pipe, x, y, t.wide, t.high, t.out, hash(t.seed + 51) < .4 ? old : metal, factor);
          break;
        case 'cage':
          if (!phone) add(PART.board, x, y - t.high * .5, t.wide, .082, t.out, metal, factor);
          break;
      }
    }
  }
  return new Float32Array(out);
}
