// The skyline beyond the detailed street. Each part is fixed to the
// same clear bay as in Middle. The coordinates on the wall let the
// vertex shader ease it back into the plaster at the end of its range.
import type { Bay, Front } from './form';
import { hash, ofTower, washOf } from './plain';
import { GAY, LINEN } from './linen';

export const PART = { slab: 0, parapet: 1, rail: 2, hood: 3, cooler: 4, post: 5, end: 6, pipe: 7, sill: 8, board: 9, rod: 10, linen: 11 } as const;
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
        const parapet = b.fill.rail === 'wall';
        const y = f.at[1] + b.y;
        const wash = b.dice ? washOf(b.dice.house, y, rgb, ofTower(f.at[0], y, f.at[2])) : paint;
        const coat = hash(b.seed + 89) < .5 ? wash : GAY[Math.floor(hash(b.seed*7 + 61)*GAY.length)]!;
        if (parapet) add(PART.parapet, centre, foot + .48, b.wide * .87, 1.04, .95, coat, factor*1.14);
        else add(PART.rail, centre, foot + .95, b.wide * .87, .093, .95, metal, factor);
        for (const dx of [-1, 1]) {
          const end = centre + dx * (b.wide * .435 - .037);
          if (!parapet) add(PART.post, end, foot + .45, .061, .98, .95, metal, factor);
          if (!phone) add(PART.end, end, foot + (parapet ? .48 : .95), .074, parapet ? 1.04 : .093, .91, parapet ? coat : metal, factor);
        }
      } else if (!phone && b.fill.is === 'window' && edge.wide > 1.4) {
        add(PART.sill, b.x + edge.x + edge.wide / 2, foot - .062, edge.wide + .16, .125, .2, slab, factor);
      }
    }
    for (const t of b.hung) {
      const x = centre + t.x, y = b.y + t.y + t.high * .5;
      switch (t.is) {
        case 'washing': {
          if (phone) break;
          // The street version in Middle draws this same rod and load.
          const top = b.y + t.y + t.high, right = x + t.wide/2;
          add(PART.rod, x, top - .018, t.wide, .036, .75, metal, factor);
          let left = x - t.wide/2 + .06;
          for (let j = 0; j < 7; j++) {
            const w = .28 + .3*hash(t.seed+60+j), h = .45 + .5*hash(t.seed+70+j);
            if (left+w > right) break;
            if (hash(t.seed+80+j) < .8) {
              const dye = LINEN[Math.floor(hash(t.seed+90+j)*LINEN.length)]!;
              add(PART.linen, left+w/2, top-h/2, w, h, .775, dye, factor);
            }
            left += w + .06;
          }
          break;
        }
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
