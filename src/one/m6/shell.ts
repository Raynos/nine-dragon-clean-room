// What stands round the falling stair and over the corridors, only to be seen: the kit's house has a wall on one side of its stair and evening sky on all
// others. Here are the neighbours' flats across the stair with their doors and papers, broken floors, light in the cracks, and one large hole for the sun.
// All in the frame of the twelve new floors (`upper`, which stands at y 13), so that it goes when they do; the shaft in the corridors' own.
import { Euler, Quaternion } from 'three/webgpu';
import { dice as rolls } from '../../look/stand/street';
import type { Paint, Shape } from '../../look/parts/shape';
import type { Finish } from '../../look/things/room';
import type { Pattern, Sheet } from './paper';

const BROKEN: Paint = { scan: 'concrete-dark', tint: [1.3, 1.2, 1.1], grime: 0.6 }, RAW: Paint = { scan: 'concrete-stained', grime: 0.9 }, BOARDS: Paint = { scan: 'wood-dark', grime: 0.8 }, BRICK: Paint = { scan: 'tile-brown', tint: [1.1, 0.7, 0.55], grime: 0.8 };
const GLOW: Paint = { scan: 'plain', tint: [1, 0.42, 0.11], glow: 0.26 }, CLAY: Paint = { scan: 'tile-brown', tint: [1.45, 0.72, 0.5], grime: 0.55 }, IRON: Paint = { scan: 'plain', tint: [0.09, 0.05, 0.035], metal: 0.6 }, DARK: Paint = { scan: 'plain', tint: [0.03, 0.026, 0.022] };
/** a storey (m), and the floors that he sees from the stair, in this frame */
const HIGH = 3.1, STOREYS = [-1, 0, 1, 2] as const;
/** the wall across the stair, the one ahead of him, the ceiling, and the big hole in the wall ahead (z, y) */
export const SHELL = { z: 1.05, x0: -3, x1: 7.3, end: 13.1, z0: -4.9, top: 10.3, hole: { z: -1.9, y: 5.6, wide: 1.7, tall: 2.5 } } as const;

/** Inner face of the wall behind the upper landing, in metres along x. */
export const LANDING_WALL = -3.4;

export function shell(s: Shape, sheets: Sheet[], wears: readonly Finish[], leaf: (s: Shape, x: number, y: number, z: number, side: 1 | -1, n: number) => void): void {
  const r = rolls(611), { z, x0, x1, end, z0, top, hole } = SHELL, papers: readonly (Pattern | null)[] = ['stripes', 'gold', null, 'roses', 'blue', 'news'];
  // across the stair: four storeys of flats, each bay somebody else's. In some the door is shut, in one it stands open on a lit room, and where two bays meet the wall has cracked
  for (const [k, f] of STOREYS.entries()) for (let i = 0; i < 4; i++) {
    const a = x0 + i * 2.6, b = Math.min(x1, a + 2.6), y = f * HIGH, up = a < 1 ? Math.min(y + HIGH, 7) : y + HIGH; if (up - y < 1) continue; const w = wears[(k * 2 + i) % wears.length], n = k * 5 + i, open = n % 7 === 3, mid = (a + b) / 2;
    if (open) { s.box([a, y, z], [mid - 0.5, up, z + 0.12], w.wall); s.box([mid + 0.5, y, z], [b, up, z + 0.12], w.wall); s.box([mid - 0.5, y + 2.1, z], [mid + 0.5, up, z + 0.12], w.wall); s.box([mid - 0.6, y, z + 0.5], [mid + 0.6, y + 2.2, z + 0.56], GLOW); }
    else { s.box([a, y, z], [b, up, z + 0.12], w.wall); if (n % 3) leaf(s, mid, y, z, -1, n); }
    s.box([a, y, z - 0.02], [mid - 0.62, y + 1, z], w.low); s.box([mid + 0.62, y, z - 0.02], [b, y + 1, z], w.low); s.box([a, y + 0.98, z - 0.035], [mid - 0.62, y + 1.04, z], w.band); s.box([mid + 0.62, y + 0.98, z - 0.035], [b, y + 1.04, z], w.band);
    const pattern = papers[n % papers.length]; if (pattern && !open) for (const [l, h] of [[a, mid - 0.62], [mid + 0.62, b]] as const) sheets.push({ section: 'upper', pattern, lo: [l, y + 1.04, z - 0.008], hi: [h, up - 0.12, z - 0.008], flat: 2, side: -1 });
    if (i && n % 2) for (let c = 0, u = a, v = y + 0.3; c < 7 && v < up - 0.3; c++) { const nu = u + 0.22 * (r() - 0.5), nv = v + 0.3 + 0.2 * r(); s.tube([[u, v, z - 0.012], [nu, nv, z - 0.012]], 0.012 + 0.012 * r(), GLOW, 4, true); u = nu; v = nv; }
    // the floor of each storey, broken off in front of it: slab, bricks, iron and a board or two
    for (let u = a; u < b - 0.05; u += 0.34) { const out = 0.18 + 0.5 * r() * r(), t = 0.2 + 0.08 * r(); s.box([u, y - t, z - out], [Math.min(b, u + 0.34), y, z], RAW, { top: BROKEN }); if (r() < 0.25) s.tube([[u + 0.1, y - 0.12, z - out], [u + 0.1 + 0.2 * (r() - 0.5), y - 0.25 - 0.3 * r(), z - out - 0.2 - 0.3 * r()]], 0.01, BOARDS, 4, true); }
  }
  // ahead of him: old brick with the evening in it. The wall is a brick and a half thick and laid in courses: round the hole every course ends in a whole or half brick of its own, the leaf on his side has lost more than the outer one, and some bricks hang half out
  const ROW = 0.1, LONG = 0.25, reach = (y: number, side: number): number => { const t = (y - hole.y) / hole.tall, f = Math.max(0, 1 - Math.abs(t) ** 2.4) ** 0.5; return hole.wide * f * (1 + 0.16 * Math.sin(y * 2.3 + side * 1.7) + 0.09 * Math.sin(y * 6.1 - side)); };
  const y0 = hole.y - hole.tall, y1 = hole.y + hole.tall; for (const [lo, hi] of [[-4, y0], [y1, top]] as const) s.box([end, lo, z0 - 0.3], [end + 0.36, hi, z + 0.12], BRICK);
  for (const [leaf, x, thick, more] of [[0, end, 0.17, 0.2], [1, end + 0.18, 0.18, 0]] as const) for (let k = 0; k * ROW < y1 - y0 - 0.01; k++) {
    const y = y0 + k * ROW, open = reach(y + ROW / 2, leaf); for (const side of [-1, 1] as const) {
      const lay = (k % 2) * (LONG / 2), want = hole.z + side * (open + more * r()), n = Math.round((want - lay) / LONG), cut = lay + n * LONG + (r() < 0.3 ? (side * LONG) / 2 : 0), l = side < 0 ? z0 - 0.3 : cut, h = side < 0 ? cut : z + 0.12; if (h - l < 0.02) continue;
      s.box([x, y, l], [x + thick, y + ROW, h], BRICK);
      // (the brick at its end: another colour, a finger out of line, or tipped and about to go)
      const out = 0.05 * (r() - 0.5), e = side < 0 ? cut : cut - LONG; if (r() < 0.55) s.box([x - 0.012 + out, y + 0.008, e - (side < 0 ? LONG - 0.01 : 0)], [x + thick + out, y + ROW - 0.008, e + (side < 0 ? 0 : LONG - 0.01)], r() < 0.5 ? CLAY : BROKEN);
      if (r() < 0.14) s.at([x + 0.08, y + ROW / 2, cut - side * 0.09], 0, () => s.box([-0.06, -0.045, -0.115], [0.06, 0.045, 0.115], CLAY), new Quaternion().setFromEuler(new Euler(side * (0.2 + 0.35 * r()), 0.4 * (r() - 0.5), 0)));
      if (leaf === 1 && r() < 0.1) s.tube([[x + 0.05, y, cut + side * 0.1], [x + 0.02, y - 0.02, cut - side * 0.25], [x - 0.12, y - 0.16 - 0.2 * r(), cut - side * (0.4 + 0.25 * r())]], 0.011, IRON, 5);
    }
  }
  // a floor that ran through it, snapped, and two pipes that did not
  s.box([end - 0.35, hole.y - 0.75, hole.z - hole.wide - 0.1], [end + 0.5, hole.y - 0.53, hole.z - 0.35], RAW, { top: BROKEN }); s.tube([[end + 0.05, hole.y - 0.62, hole.z - 0.4], [end - 0.05, hole.y - 0.9, hole.z + 0.35]], 0.012, BOARDS, 4, true); for (const q of [0.55, 0.78]) s.tube([[end + 0.3, -4, hole.z + q], [end + 0.3, top, hole.z + q + 0.05]], 0.045, BOARDS, 7, true);
  for (const y of [0, HIGH, 2 * HIGH]) for (const [l, h] of [[z0, hole.z - hole.wide], [hole.z + hole.wide, z]] as const) s.box([end - 0.12 - 0.3 * r(), y - 0.22, l], [end, y, h], RAW, { top: BROKEN });
  // the wall behind the stair goes on to that one, and up to the ceiling
  const plain = wears[0]; s.box([9.6, -4, z0], [end, top, z0 + 0.2], plain.wall); s.box([1, 9.35, z0], [9.6, top, z0 + 0.2], plain.wall); s.box([9.6, 3.2, z0 + 0.2], [end, 3.26, z0 + 0.225], plain.band);
  // (the stair sinks as it breaks, with its own wall: behind that, and past its upper end, there is more house)
  for (let k = -1; k < 3; k++) for (let i = 0; i < 6; i++) { const w = wears[(k + 1 + i) % wears.length], a = -3.4 + i * 2.75; s.box([a, k * HIGH, z0 - 0.45], [Math.min(end, a + 2.75), k * HIGH + 1, z0 - 0.3], w.low); s.box([a, k * HIGH + 1, z0 - 0.45], [Math.min(end, a + 2.75), k === 2 ? top : (k + 1) * HIGH, z0 - 0.3], w.wall); }
  s.box([-3.6, -4, z0 - 0.45], [LANDING_WALL, top, -2.25], plain.wall);
  s.box([-3.6, -4, -2.25], [LANDING_WALL, 7, z + 0.12], plain.wall);
  s.box([-3.5, top, z0 - 0.45], [1, top + 0.12, -2.25], BOARDS);
  // over it: boards on joists, with a piece gone from the middle
  for (let u = 1; u < end; u += 0.4) { const gone = u > 4.2 && u < 7.4, m = -2.4 + 0.5 * r(), g = gone ? 0.7 + 0.7 * r() : 0; if (!gone) s.box([u, top, z0 - 0.45], [u + 0.4, top + 0.12, z + 0.12], BOARDS); else { s.box([u, top, z0 - 0.45], [u + 0.4, top + 0.12, m - g], BOARDS); s.box([u, top, m + g], [u + 0.4, top + 0.12, z + 0.12], BOARDS); } }
  for (let u = 1.5; u < end; u += 1.6) { const drop = u > 4.2 && u < 7.4 ? 0.5 * r() : 0; s.tube([[u, top - 0.1, z0 + 0.1], [u + 0.1 * r(), top - 0.1 - drop, z]], 0.09, BOARDS, 4, true); }
}

/** Over the uppermost corridor, where he comes in: a dark shaft of old brick instead of the sky, and rubble along the edges of every ceiling (the corridors' frame, a storey each 3.2 m) */
export function shaft(s: Shape): void {
  const r = rolls(77), y0 = 3.1, y1 = 9.5; s.box([-7.3, 0.3, -2.2], [-7, y1, 2.2], BRICK); s.box([-1.2, 3.3, -2.2], [-0.9, y1, 2.2], BRICK); for (const z of [-2.2, 1.9]) s.box([-7, y0, z], [-1.2, y1, z + 0.3], BRICK, { skip: z > 0 ? 'Z' : 'z' });
  for (let f = 0; f < 5; f++) for (const side of [-1, 1] as const) for (let x = -7; x < 6.95; x += 0.3) { if (f === 0 && x < -1.2) continue; const y = -f * 3.2 + (f ? 2.92 : 3.1), h = 0.05 + 0.13 * r(), d = 0.06 + 0.14 * r(), a = Math.min(side * 1.92, side * (1.92 - d)), b = Math.max(side * 1.92, side * (1.92 - d)); s.box([x, y - h, a], [Math.min(7, x + 0.3), y + 0.04, b], r() < 0.3 ? BRICK : BROKEN); }
  for (let f = 0; f < 5; f++) for (const x of [-7, 6.9]) s.box([x, -f * 3.2 + 2.75, -1.92], [x + 0.1, -f * 3.2 + 3.15, 1.92], f === 0 && x < 0 ? DARK : BROKEN);
}

/** The old floors, on the side where the kit has nothing: what is left of the house's outer wall by the far end, storey by storey, torn off towards the stair, with a window that the evening comes in at; and a lamp-lit doorway in the end wall. (The frame of `old`) */
export function outside(s: Shape, wears: readonly Finish[]): void {
  const r = rolls(48), H = 3.2; for (let f = 0; f < 4; f++) {
    const y = -f * H, w = wears[f % wears.length], upto = [0.6, 2.4, -0.4, 1.8][f], bot = y - H + 0, base = f === 0 ? -0.4 : y - 0.4; void bot;
    for (let k = 0; k < 31; k++) {
      const lo = base + k * 0.1, hi = lo + 0.1; if (hi > y + 2.75) break; const edge = upto - 1.1 * (k / 31) * (f % 2 ? 1 : -0.6) + 0.35 * Math.sin(k * 0.9 + f) + 0.25 * r(), cut = Math.round(edge / 0.25) * 0.25 + (k % 2) * 0.125, paint = lo < y + 1 ? w.low : w.wall;
      // (the window: 1.1 m wide, from hip height)
      const parts = lo > y + 0.85 && lo < y + 2.05 ? [[-4.6, -3.1], [-2, cut]] : [[-4.6, cut]]; for (const [a, b] of parts) if (b > a) { s.box([a, lo, -1.86], [b, hi, -1.72], paint); s.box([a, lo, -2.04], [b - 0.12 * r(), hi, -1.86], BRICK); }
    }
    for (const x of [-3.12, -2.55, -2.04]) s.box([x, y + 0.85, -1.9], [x + 0.05, y + 2.05, -1.84], BOARDS); s.box([-3.15, y + 1.42, -1.9], [-1.95, y + 1.47, -1.84], BOARDS); s.box([-3.25, y + 0.8, -1.88], [-1.85, y + 0.86, -1.6], BOARDS);
  }
}
