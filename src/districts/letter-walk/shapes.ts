// The letter walk's shapes, for a worker (src/zone/city/shapes.ts). Under everything lies the tower's own work: pale slabs, a dark strip, jade rails, bronze.
// On it is what the people brought: strings of letters from lamp to lamp, a bun shop, benches, and at the far end what was never carried up.
import { signShape } from '../../look/doors/fronts';
import { Block } from '../../look/kit/block';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { turned } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { BRASS, BRONZE, PALE, STONE, post, railing } from '../new-tower/foot';
import { TOWER } from '../new-tower/plan';
import { BENCH, BENCHES, COUNTER, DEEP, EDGE, FIRST, HEAPS, LAST, POSTS, ROOM, SLICES, START, TEA, TEA_AT, THICK, UP, WIDE, YARD, bay, frame, half, on, rails, side, solids } from './plan';

const RAD = Math.PI / 180, STEP = 360 / TOWER.slices, WARM = [1, .64, .32] as const;
const STRIP: Paint = { scan: 'paving-granite', tint: [.2, .25, .36], wet: 1, grime: .05 }, UNDER: Paint = { scan: 'concrete-plain', tint: [.62, .62, .6], wet: 0, grime: .4 }, JADE: Paint = { scan: 'plain', tint: [.03, .066, .056], wet: .35, grime: .3 }, PIPE: Paint = { scan: 'plain', tint: [.2, .24, .2], metal: .3, wet: .4, grime: .7 };
const WOOD: Paint = { scan: 'plain', tint: [.16, .075, .032], wet: .35, grime: .4 }, PANEL: Paint = { ...WOOD, tint: [.21, .1, .045] }, PLANK: Paint = { scan: 'plain', tint: [.3, .17, .08], wet: .2, grime: .5 }, KRAFT: Paint = { scan: 'plain', tint: [.33, .215, .12], grime: .4 }, SHEET: Paint = { scan: 'plain', tint: [.55, .52, .44], grime: .25 }, ROPE: Paint = { scan: 'plain', tint: [.42, .3, .15], grime: .4 };
const FROST: Paint = { scan: 'plain', tint: [1, .6, .3], glow: .035 }, PLASTER: Paint = { scan: 'plain', tint: [.56, .47, .33], grime: .35 }, GLASS: Paint = { scan: 'plain', tint: [1, .72, .42], glow: .5 }, SACK: Paint = { scan: 'plain', tint: [.34, .29, .19], grime: .6 };
/** the paper they write on, and what the post office stamps on it */
const PAPERS: readonly Paint[] = ([[.72, .64, .47], [.78, .74, .64], [.5, .6, .68], [.74, .5, .44], [.7, .66, .36], [.72, .64, .47]] as V3[]).map((tint) => ({ scan: 'plain', tint, wet: .15, grime: .1 })), STAMP: Paint = { scan: 'plain', tint: [.5, .03, .02] }, INK: Paint = { scan: 'plain', tint: [.05, .05, .09] };

/** a letter, its upper edge's middle at the origin, its address to +z */
function letter(s: Shape, seed: number, k = 1): void {
  const by = PAPERS[seed % PAPERS.length]!, w = .085 * k, h = .125 * k, q = (e: number, a: number, b: number, c: number, d: number, z: number, p: Paint): void => s.quad([e * a, b, e * z], [e * c, b, e * z], [e * c, d, e * z], [e * a, d, e * z], p);
  for (const e of [1, -1]) q(e, -w, -h, w, 0, .001, by); q(1, w * .45, -h * .42, w * .85, -h * .1, .003, STAMP);
  for (const y of [.5, .64, .78]) q(1, -w * .8, -h * y - .006, w * (.1 + (seed * 3 + y * 50) % 4 * .12), -h * y, .003, INK);
}
/** Letters that wait for the room to open: on a line from one lamp to the next, held by pegs */
function line(s: Shape, a: V3, b: V3, sag: number, seed: number): void {
  const r = dice(seed), long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(long / .27), turn = Math.atan2(-(b[2] - a[2]), b[0] - a[0]) / RAD, p = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  s.tube(Array.from({ length: 13 }, (_, i) => p(i / 12)), .006, ROPE, 4);
  for (let i = 1; i < n; i++) { if (r() < .13) continue; s.at(p((i + (r() - .5) * .5) / n), turn + (r() - .5) * 34 + (r() < .5 ? 180 : 0), () => { letter(s, Math.floor(r() * 97) + i, 1 + r() * .3); s.box([-.008, -.03, -.009], [.008, .012, .009], PLANK); }); }
}
/** a board of ours: its lower middle at the origin, its face to +z */
function board(s: Shape, id: string, tall: number, glow = 0): void { const w = tall * signShape(id); s.box([-w / 2 - .05, -.05, 0], [w / 2 + .05, tall + .05, .05], WOOD, { bevel: .012 }); s.board({ id, at: [-w / 2, 0, .056], wide: w, tall, glow }); }

function deck(s: Shape, wet: Shape): void {
  for (const n of SLICES) {
    const { at, turn } = frame(n), l = (z: number): number => side(n, z)[0], r = (z: number): number => side(n, z)[1], h = -l(WIDE), e = r(WIDE);
    wet.at(at, turn, () => {
      for (const [c, d, by] of [[0, 2.2, STONE], [2.2, 3.9, STRIP], [3.9, WIDE, STONE]] as const) wet.quad([l(d), 0, d], [r(d), 0, d], [r(c), 0, c], [l(c), 0, c], by, { normal: [0, 1, 0], uv: [[l(d), -d], [r(d), -d], [r(c), -c], [l(c), -c]] });
      for (const z of [2.2, 3.9]) wet.box([l(z), 0, z - .04], [r(z), .008, z + .04], BRONZE, { skip: 'y' });
      // (and where two slices meet, a thin line of bronze)
      if (n > FIRST) wet.quad([half(WIDE) - .02, .006, WIDE], [half(WIDE) + .02, .006, WIDE], [half(0) + .02, .006, 0], [half(0) - .02, .006, 0], BRONZE, { normal: [0, 1, 0] });
    });
    s.at(at, turn, () => {
      // the edge over the drop, as at the bridge: a deep pale band with ribs
      s.box([-h, -.95, WIDE - .04], [e, .02, WIDE + .1], PALE, { skip: 'z' }); s.box([-h, -1.02, WIDE - .04], [e, -.95, WIDE + .14], BRONZE, { skip: 'z' }); for (let x = -h + .7; x < e - .2; x += 1.72) s.box([x - .1, -.95, WIDE + .08], [x + .1, .02, WIDE + .16], PALE, { skip: 'z' });
      if (n === FIRST) s.box([e - .06, -.95, 1.2], [e + .06, .02, WIDE], PALE);
      s.quad([l(1), -THICK, 1], [r(1), -THICK, 1], [e, -THICK, WIDE], [-h, -THICK, WIDE], UNDER, { normal: [0, -1, 0] });
      // under it brackets that lean back to the slab the tower stands on, a lamp on each, and pipes that go round with the walk
      for (const x of n === FIRST ? [-2.5, .8] : n === LAST ? [] : [-2.5, 2.5]) {
        s.box([x - .13, -.62, 1.2], [x + .13, -THICK, WIDE], JADE, { skip: 'Y' }); s.box([x - .2, -.68, 1.2], [x + .2, -.62, WIDE - .1], JADE); s.box([x - .3, -5, 1.18], [x + .3, -.4, 1.34], JADE);
        s.tube([[x, -.6, WIDE - .5], [x, -4.6, 1.3]], .15, JADE, 8); s.tube([[x, -.6, 3.3], [x, -2.9, 1.3]], .09, JADE, 6); for (const y of [-4.6, -2.9]) s.tube([[x - .26, y, 1.4], [x + .26, y, 1.4]], .11, BRASS, 8, true);
        s.tube([[x, -.68, 4.4], [x, -.84, 4.4]], .05, BRONZE, 8); s.tube([[x, -.82, 4.4], [x, -.86, 4.4]], .22, BRONZE, 12, true); s.tube([[x, -.86, 4.4], [x, -1.02, 4.4]], .1, GLASS, 10, true); s.lamp({ at: [x, -1.15, 4.4], colour: WARM, power: 40, reach: 11, kind: 'lamp' });
      }
      const m = (r(2) + l(2)) / 2; for (const [z, y, q] of [[1.75, -.9, .13], [2.12, -.84, .08], [2.35, -.82, .05]] as const) { s.tube([[l(z), y, z], [r(z), y, z]], q, PIPE, 8); if (n % 2) s.tube([[m - .1, y, z], [m + .1, y, z]], q * 1.35, BRASS, 8, true); }
      for (const run of rails(n)) run.slice(1).forEach(([bx, bz], i) => { const [ax, az] = run[i]!; s.at([ax, 0, az], Math.atan2(-(bz - az), bx - ax) / RAD, () => railing(s, Math.hypot(bx - ax, bz - az))); });
      if (n > FIRST && n < LAST) post(s, [0, 0, POSTS]);
    });
  }
  // the letters, from lamp to lamp; the first line begins on a pole by the gate, the last ends on the last lamp. Before the letter room there is none
  const a = on(FIRST, START - .15, EDGE - .15, 2.62), ends: V3[] = [a, ...SLICES.slice(1, -1).map((n) => on(n, 0, POSTS, 2.86))];
  s.tube([[a[0], UP, a[2]], [a[0], a[1] + .1, a[2]]], .03, WOOD, 6, true); ends.slice(1).forEach((b, i) => { if (i !== ROOM - FIRST) line(s, ends[i]!, b, .34, 40 + i * 7); });
}
/** what closes the upper part of an open bay: the same frosted window as in all the others, from `low` up */
function over(s: Shape, low: number): void {
  const w = 2.7, z = -.45; s.box([-w, 4.6, z - .1], [w, 5, z + .06], BRONZE, { skip: 'xX' }); s.box([-w, low - .1, z - .12], [w, low + .06, z + .1], BRONZE, { skip: 'xX' });
  for (const i of [0, 1, 2, 3]) s.box([-w + i * 1.8 - .05, low, z - .06], [-w + i * 1.8 + .05, 4.6, z + .08], BRONZE, { skip: 'yY' }); for (const e of [1, -1]) s.quad([-e * w, low, z], [e * w, low, z], [e * w, 4.6, z], [-e * w, 4.6, z], FROST);
}
/** buns and tea, sold out of a bay */
function tea(b: Block): void {
  const s = b.walls; over(s, 3.3); for (const e of [-1, 1]) s.box([e > 0 ? 2.35 : -2.7, 0, -.5], [e > 0 ? 2.7 : -2.35, 3.3, -.3], WOOD, { skip: 'y' }); s.box([-2.4, 2.62, -.5], [2.4, 3.3, -.32], WOOD, { bevel: .015 });
  b.draw('shop', [0, 0, TEA_AT], 0, { seed: 14, wide: 4.7, high: 2.6, trade: 'cakes', open: true }); s.at([0, 3.5, -.36], 0, () => board(s, 'day-teahouse', .74, .02));
  // steamers on a stove beside it, and stools
  s.at([3.05, 0, .75], 0, () => {
    s.box([-.36, 0, -.33], [.36, .74, .33], { scan: 'metal-flaking', tint: [.5, .5, .46], wet: .4, grime: .8 }, { bevel: .02 }); for (let i = 0; i < 4; i++) s.tube([[0, .76 + i * .15, 0], [0, .9 + i * .15, 0]], .27 - i * .004, i % 2 ? PLANK : { ...PLANK, tint: [.42, .28, .14] }, 18, true); s.tube([[0, 1.36, 0], [0, 1.42, 0]], .24, PLANK, 18, true);
  });
  b.draw('basket', [3.1, 0, 1.45], 20, { seed: 4 }); b.draw('gas', [3.55, 0, .55], 0, { seed: 5 });
  for (const [x, z] of [[-2.9, 1.1], [-3.35, 1.75], [-2.35, 1.95]] as const) { s.tube([[x, 0, z], [x, .4, z]], .035, JADE, 6); s.tube([[x, .4, z], [x, .45, z]], .17, { scan: 'plain', tint: [.4, .04, .03], wet: .5 }, 14, true); }
  s.lamp({ at: [0, 2.35, .5], colour: [1, .72, .42], power: 55, reach: 8, kind: 'room' });
}
/** Where letters are handed in: a counter, a clerk, and behind him a wall of pigeonholes */
function room(s: Shape, wet: Shape): void {
  over(s, 3.3); const w = bay(-DEEP), z0 = -DEEP;
  wet.quad([-bay(0), .004, 0], [bay(0), .004, 0], [w, .004, z0], [-w, .004, z0], { scan: 'tile-mosaic', tint: [.9, .84, .72], wet: .2, grime: .3 }, { normal: [0, 1, 0], uv: [[-bay(0), 0], [bay(0), 0], [w, DEEP], [-w, DEEP]] });
  s.quad([-w, 0, z0 + .02], [w, 0, z0 + .02], [w, 4.6, z0 + .02], [-w, 4.6, z0 + .02], PLASTER);
  for (const e of [-1, 1]) {
    const a = [e * (bay(-.4) - .02), -.4] as const, b = [e * (w - .02), z0] as const, [p, q] = e < 0 ? [a, b] : [b, a]; for (const [lo, hi, by] of [[0, 1.3, { scan: 'plain', tint: [.05, .13, .1], wet: .3, grime: .3 } as Paint], [1.3, 4.6, PLASTER]] as const) s.quad([p[0], lo, p[1]], [q[0], lo, q[1]], [q[0], hi, q[1]], [p[0], hi, p[1]], by, { normal: [-e, 0, 0] });
  }
  s.quad([-w, 4.55, z0], [w, 4.55, z0], [2.7, 4.55, 0], [-2.7, 4.55, 0], PLASTER, { normal: [0, -1, 0] });
  // the pigeonholes: 12 across, 9 high, and most of them full
  const r = dice(311), nx = 12, ny = 9, W = 3.7, H = 2.35, x0 = -W / 2, y0 = .75, z1 = z0 + .06, f = z0 + .36; s.quad([x0, y0, z1], [x0 + W, y0, z1], [x0 + W, y0 + H, z1], [x0, y0 + H, z1], { ...WOOD, tint: [.05, .025, .012] });
  for (let i = 0; i <= nx; i++) s.box([x0 + W * i / nx - .012, y0, z1], [x0 + W * i / nx + .012, y0 + H, f], WOOD, { skip: 'z' }); for (let j = 0; j <= ny; j++) s.box([x0 - .012, y0 + H * j / ny - .012, z1], [x0 + W + .012, y0 + H * j / ny + .012, f + .004], WOOD, { skip: 'z' });
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = Math.floor(r() * 5); k > 0; k--) { const a = x0 + W * i / nx + .02 + k * .045 + r() * .02, y = y0 + H * j / ny + .012; s.box([a, y, z1 + .06], [a + .018, y + .14 + r() * .06, f - .03 - r() * .05], PAPERS[Math.floor(r() * 6)]!, { skip: 'zy' }); }
  s.box([-w + .05, 0, z0 + .02], [w - .05, .72, f + .08], WOOD, { skip: 'zy', bevel: .015 }); for (let i = 0; i < 6; i++) { const x = -1.95 + i * .65; s.box([x, .08, f + .08], [x + .59, .66, f + .1], PANEL, { bevel: .008 }); s.tube([[x + .3, .5, f + .1], [x + .3, .5, f + .13]], .02, BRASS, 8, true); }
  // the counter: a brass grille over one half of it, and two heaps of post
  const [c, d] = COUNTER, a = -bay(-2.2) + .02, b = bay(-2.2) - .95; s.box([a, 0, c], [b, 1, d], WOOD, { bevel: .015 }); s.box([a, 1, c - .06], [b + .06, 1.06, d + .08], { ...WOOD, tint: [.25, .12, .05], wet: .6 }, { bevel: .015 }); for (let i = 0; i < 4; i++) s.box([a + .12 + i * .78, .12, d], [a + .82 + i * .78, .88, d + .015], PANEL, { bevel: .008, skip: 'z' });
  for (let i = 0; i <= 11; i++) s.tube([[a + .1 + i * .13, 1.06, d - .1], [a + .1 + i * .13, 1.95, d - .1]], .008, BRASS, 5); for (const y of [1.3, 1.95]) s.tube([[a + .04, y, d - .1], [a + 1.6, y, d - .1]], .014, BRASS, 6, true);
  for (const [x, z, n] of [[.45, c + .2, 11], [.75, c + .32, 6], [-.9, c + .15, 8]] as const) for (let i = 0; i < n; i++) s.at([x + (r() - .5) * .02, 1.062 + i * .013, z], (r() - .5) * 22, () => s.box([-.11, 0, -.075], [.11, .012, .075], PAPERS[Math.floor(r() * 6)]!));
  // sacks of it, against the walls
  for (const [x, z, k] of [[2.05, -.9, 1], [1.75, -1.45, .85], [-2.1, -1, .95]] as const) s.at([x, 0, z], x * 40, () => { turned(s, [0, 0, 0], ([[.17, 0], [.25, .06], [.29, .2], [.28, .38], [.23, .55], [.17, .66], [.19, .74], [.2, .78], [.16, .76]] as const).map(([q, y]) => [q * k, y * k] as [number, number]), SACK, 14); s.tube(Array.from({ length: 13 }, (_, i): V3 => [Math.cos(i * Math.PI / 6) * .175 * k, .655 * k, Math.sin(i * Math.PI / 6) * .175 * k]), .012, ROPE, 5); for (let i = 0; i < 5; i++) s.at([(i - 2) * .06, .87 * k, (i % 2) * .08 - .04], i * 40, () => letter(s, i * 5 + 3, 1.3)); });
  for (const x of [-1.1, 1.1]) { s.tube([[x, 4.55, -1.3], [x, 2.75, -1.3]], .008, BRONZE, 4); s.tube([[x, 2.78, -1.3], [x, 2.62, -1.3]], .17, JADE, 14, true); s.tube([[x, 2.62, -1.3], [x, 2.54, -1.3]], .07, GLASS, 10, true); s.lamp({ at: [x, 2.45, -1.3], colour: WARM, power: 42, reach: 7, kind: 'room' }); }
  s.lamp({ at: [0, 3, -3.3], colour: WARM, power: 34, reach: 5, kind: 'room' }); s.at([0, 3.42, -.36], 0, () => board(s, 'letters-in', .62, .02));
}
/** What children draw for whoever is up there: the tower with its windows, a sun, themselves. `w` wide, its middle at the origin */
function drawing(s: Shape, seed: number, w: number): void {
  const h = w * .72, r = dice(seed * 7 + 1), hues: readonly V3[] = [[.55, .06, .04], [.06, .2, .42], [.6, .36, .03], [.05, .28, .14], [.42, .1, .3]], hue = (): Paint => ({ scan: 'plain', tint: hues[Math.floor(r() * 5)]! }), q = (x0: number, y0: number, x1: number, y1: number, z: number, by: Paint): void => s.quad([x0 * w, y0 * h, z], [x1 * w, y0 * h, z], [x1 * w, y1 * h, z], [x0 * w, y1 * h, z], by);
  q(-.5, -.5, .5, .5, .001, PAPERS[1]!); q(-.46, -.46, .46, -.36, .002, { scan: 'plain', tint: [.12, .3, .1] }); const a = -.36 + r() * .3, by = hue(); q(a, -.38, a + .24, .3, .003, by); for (let i = 0; i < 3; i++) for (const x of [.04, .14]) q(a + x, -.26 + i * .18, a + x + .06, -.16 + i * .18, .004, { scan: 'plain', tint: [.75, .55, .08] });
  s.tube([[w * .32, h * .28, 0], [w * .32, h * .28, .003]], w * .08, { scan: 'plain', tint: [.7, .4, .03] }, 12, true); for (let i = 0; i < 1 + seed % 3; i++) { const x = .08 + i * .13; q(x, -.38, x + .07, -.16, .003, hue()); s.tube([[(x + .035) * w, -.1 * h, 0], [(x + .035) * w, -.1 * h, .003]], w * .035, { scan: 'plain', tint: [.45, .25, .14] }, 8, true); }
}
/** what is pinned to the tower's feet, at the height of whoever pinned it. `i`: the foot between slice i - 1 and slice i */
function pinned(s: Shape, i: number, many: number): void {
  const a = i * STEP * RAD, r = dice(i * 13), R = 45 + .1; s.at([TOWER.x + Math.cos(a) * R, UP, TOWER.z + Math.sin(a) * R], 90 - a / RAD, () => {
    for (let k = 0; k < many; k++) { const x = -1.55 + (k + r() * .8) * 3.1 / many, kind = r(), y = kind < .42 ? .85 + r() * .75 : 1.25 + r() * .85; s.at([x, y, .012 + (k % 3) * .004], 0, () => { if (kind < .42) drawing(s, i * 20 + k, .4 + r() * .16); else letter(s, i * 11 + k, 1.2 + r() * .7); s.box([-.009, kind < .42 ? .08 : -.02, .002], [.009, kind < .42 ? .098 : -.002, .014], { scan: 'plain', tint: [.6, .05, .03] }); }); }
  });
}
/** beds and wardrobes that were to be carried up later, under sheets and rope */
function heaps(b: Block): void {
  const s = b.walls;
  for (const [i, [x0, x1, z0, z1, high]] of HEAPS.entries()) {
    const w = x1 - x0, mid = high * .55; s.box([x0, .1, z0], [x1, high, z1], i % 2 ? KRAFT : SHEET, { bevel: .05 }); for (const x of [x0 + .15, x1 - .3]) s.box([x, 0, z0 + .05], [x + .15, .1, z1 - .05], PLANK, { skip: 'yY' });
    for (const k of w > 1.6 ? [.22, .5, .78] : [.3, .7]) { const x = x0 + w * k; for (const z of [z0 - .012, z1 + .012]) s.box([x - .012, .1, z - .008], [x + .012, high, z + .008], ROPE); s.box([x - .012, high - .002, z0 - .012], [x + .012, high + .014, z1 + .012], ROPE); }
    for (const z of [z0 - .012, z1 + .012]) s.box([x0, mid - .012, z - .006], [x1, mid + .012, z + .006], ROPE);
  }
}
export const shapes: Shapes = () => {
  const b = new Block(), s = b.walls, wet = new Shape(), inside = (n: number, draw: () => void): void => { const { at, turn } = frame(n); b.at(at, turn, () => wet.at(at, turn, draw)); };
  deck(s, wet); inside(TEA, () => tea(b)); inside(ROOM, () => room(s, wet)); inside(YARD, () => heaps(b)); inside(YARD - 1, () => b.draw('cart', [-2.6, 0, 1], 90, { seed: 5 }));
  for (const [n, x] of BENCHES) inside(n, () => { const [a, c] = BENCH.z, h = BENCH.high; for (let i = 0; i < 4; i++) s.box([x - BENCH.half, h - .04, a + i * .115], [x + BENCH.half, h, a + i * .115 + .1], PLANK, { bevel: .008 }); for (const e of [-1, 1]) s.box([x + e * .72 - .05, 0, a + .03], [x + e * .72 + .05, h - .04, c - .03], BRONZE); });
  // what it says at the way in: up there is no telephone. On two legs before the railing, to whoever comes from the gate
  inside(FIRST, () => s.at([-3.5, 0, 5.1], 128, () => { const w = signShape('no-phones') * .5; for (const e of [-1, 1]) s.box([e * (w / 2 - .15) - .04, 0, -.05], [e * (w / 2 - .15) + .04, 2.2, 0], WOOD); s.at([0, 1.62, 0], 0, () => board(s, 'no-phones', .5)); s.at([0, .98, 0], 0, () => board(s, 'please-write', .5)); }));
  for (const [i, many] of [[17, 12], [19, 17], [20, 9], [21, 21], [22, 16], [23, 19], [24, 8], [26, 12], [28, 14], [29, 7], [30, 11]] as const) pinned(s, i, many);
  // pots along the wall, before the tower's feet
  for (const n of [19, 20, 21, 23, 24, 28, 30]) inside(n, () => { for (const x of [-3.6, 3.4]) b.draw('pot', [x, 0, .45], n * 40 + x * 30, { seed: n * 5 + Math.round(x), high: .6 }); });
  return { look: { shapes: { 'letter-walk': s }, green: b.leaves, cloth: b.washing, awnings: b.awnings, goods: b.goods, wet, lens: [] }, prints: [], lamps: s.lamps, solids: [], ground: { solids: solids() } };
};
