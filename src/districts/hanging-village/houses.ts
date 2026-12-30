// The houses of the Hanging Village, drawn over the city's plain ones. Everything is timber and rope and small enough to carry up a ladder: boards of
// many ages, tin on the roof, two long legs with a rope round each head. The underside is drawn as well as the front: people hang there on purpose.
import type { Solid } from '../../core/place';
import type { Veil } from '../../core/physics';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { plant, stool, wallWith, window, type Hole } from '../../look/parts/parts';
import { topOf, type House } from './where';

type RGB = [number, number, number];
const wood = (tint: RGB, more: Partial<Paint> = {}): Paint => ({ scan: 'wood-planks', tint, wet: .2, grime: .45, ...more }), dark = (tint: RGB = [1, .82, .68]): Paint => ({ scan: 'wood-dark', tint, wet: .2, grime: .4 });
/** the boards of a house: tarred, plain, silver from the sun, and three that were painted once */
const SKINS: readonly RGB[] = [[.95, .74, .56], [1.45, 1.12, .82], [1.3, 1.26, 1.18], [.62, .98, .94], [1.35, .62, .46], [1.5, 1.28, .72]];
const TINS: readonly RGB[] = [[.92, .5, .38], [.7, .82, .82], [1.05, .98, .9], [.6, .74, .66]];
export const HEMP: Paint = { scan: 'rope-hemp', tint: [.97, .97, .96], wet: .48, grime: .52 }, IRON: Paint = { scan: 'metal-flaking', tint: [.55, .5, .48], wet: .5, grime: .5 };
const WARM = [1, .66, .34] as const;
/** the same number for the same words, 0 to 1 */
export const luck = (id: string, n: number): number => { let h = 2166136261 ^ n * 7919; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const pick = <T>(of: readonly T[], v: number): T => of[Math.min(of.length - 1, Math.floor(v * of.length))]!;

/** three turns of rope round a post at `at`, `r` thick */
export function lashing(s: Shape, [x, y, z]: V3, r: number, turns = 3, by: Paint = HEMP): void {
  for (let k = 0; k < turns; k++) { const line: V3[] = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI * 2; line.push([x + Math.cos(a) * r, y + k * .062 + Math.sin(a) * .012, z + Math.sin(a) * r]); } s.tube(line, .03, by, 5); }
}
/** Pole bindings. The section ends inside the wood on both sides so
 * we can omit the buried strip. Close the loop with the same tangent
 * on both sides of the seam, even where the rope dips. */
export function postLashing(s: Shape, [x,y,z]: V3, pole: number, turns: number): void {
  const r = pole + .016;
  const cut = [[.027,.015], [-.008,.029], [-.028,0], [-.008,-.029], [.027,-.015]] as const;
  for (let k = 0; k < turns; k++) {
    const line = Array.from({ length: 8 }, (_, i): V3 => {
      const a = Math.PI * 2 * i / 8;
      return [x + Math.cos(a)*r, y + k*.062 + Math.sin(a)*.012, z + Math.sin(a)*r];
    });
    s.sweep(cut, line, HEMP, { soft: true, closed: false, loop: true });
  }
}
const INDIGO: Paint = { scan: 'plain', tint: [.03, .078, .13], wet: 0, grime: .5 }, IVORY: Paint = { scan: 'plain', tint: [.62, .5, .33], wet: 0, grime: .3 }, TORN: Paint = { scan: 'plain', tint: [.46, .06, .034], wet: 0, grime: .4 };
/** A woven blind before a door that stands ajar: faded indigo with the village's knot on it, and a red hem the wind has torn. It hangs from a cane at its own origin, `wide` across, and looks to +z */
export function blind(s: Shape, wide: number, long: number, id: string): void {
  const n = 10, w = wide / 2, fold = (i: number, y: number): number => Math.sin(i * 1.25 + luck(id, 3) * 6) * .022 * (.35 + y / long); s.tube([[-w - .09, 0, 0], [w + .09, 0, 0]], .02, { scan: 'wood-planks', tint: [1.2, .9, .6], wet: .1 }, 7, true);
  for (const k of [0, 1, 2, 3]) lashing(s, [-w + .06 + k * (wide - .12) / 3, -.03, 0], .026, 1);
  const piece = (i: number, y0: number, y1: number, by: Paint): void => { const a = -w + wide * i / n, b = a + wide / n; s.quad([a, -y1, fold(i, y1)], [b, -y1, fold(i + 1, y1)], [b, -y0, fold(i + 1, y0)], [a, -y0, fold(i, y0)], by); s.quad([b, -y1, fold(i + 1, y1) - .004], [a, -y1, fold(i, y1) - .004], [a, -y0, fold(i, y0) - .004], [b, -y0, fold(i + 1, y0) - .004], by); };
  for (let i = 0; i < n; i++) { const c = luck(id, 10 + i); for (let k = 0; k < 4; k++) piece(i, .03 + (long - .03) * k / 4, .03 + (long - .03) * (k + 1) / 4, { ...INDIGO, tint: [.03 + c * .012, .078 + c * .02, .13 + c * .025] }); piece(i, long, long + .1 + (i % 3 === 2 ? .02 : .09) + c * .06, TORN); }
  // the knot: one cord that goes round in four loops and through itself in the middle
  const r = Math.min(wide * .36, .33), mid = -long * .47; s.tube(Array.from({ length: 49 }, (_, i): V3 => { const a = i / 48 * Math.PI * 2, d = r * (.3 + .7 * Math.abs(Math.cos(2 * a))) , t = a + Math.sin(4 * a) * .16; return [Math.cos(t) * d, mid + Math.sin(t) * d, .034 + Math.sin(8 * a) * .008]; }), .026, IVORY, 6);
  for (const e of [-1, 1]) s.tube([[-r * .3, mid - e * r * .3, .046], [r * .3, mid + e * r * .3, .052]], .024, IVORY, 6, true);
}
/** a rope that hangs a little between two places */
export function slack(s: Shape, a: V3, b: V3, down: number, r = .022, by: Paint = HEMP, n = 7): void {
  s.tube(Array.from({ length: n + 1 }, (_, i): V3 => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * down * t * (1 - t), a[2] + (b[2] - a[2]) * t]; }), r, by, 5);
}
/** a lamp of oiled paper in a frame of cane, on a hook. `light` is where its light goes, which stays where it is when the wind has the lamp */
const light = (s: Shape, at: V3, power: number): void => { s.lamp({ at: [at[0], at[1] - .32, at[2] + .1], colour: WARM, power, reach: 6, kind: 'lamp' }); };
/** A lantern of oiled paper on a frame of cane: dark paper that glows by itself, or its own lamp close by paints it plain white */
export function lantern(s: Shape, [x0, y0, z0]: V3, [x1, y1, z1]: V3): void {
  s.box([x0, y0, z0], [x1, y1, z1], { scan: 'plain', tint: [.42, .17, .04], glow: .62 }, { bevel: .03 });
  const cane = dark([1.3, .9, .5]); for (let i = 1; i < 4; i++) { const y = y0 + (y1 - y0) * i / 4; s.box([x0 - .005, y - .005, z0 - .005], [x1 + .005, y + .005, z1 + .005], cane, { skip: 'yY' }); }
}
function lamp(s: Shape, at: V3, power: number): void {
  if (power) light(s, at, power);
  s.at(at, 0, () => { s.tube([[0, 0, 0], [0, .2, 0]], .008, IRON, 4); lantern(s, [-.1, -.27, -.1], [.1, -.02, .1]);
    for (const y of [-.29, -.02]) s.box([-.12, y, -.12], [.12, y + .025, .12], dark()); });
}
/** a bird in a cage under the eaves: that is what they have here where others have a wireless */
function cage(s: Shape, at: V3): void {
  s.at(at, 0, () => { const r = .13; s.tube([[0, .1, 0], [0, .34, 0]], .006, IRON, 4); for (const y of [-.24, .02]) s.tube(Array.from({ length: 11 }, (_, i): V3 => [Math.cos(i * .6283) * r, y, Math.sin(i * .6283) * r]), .008, dark([1.6, 1.1, .6]), 4);
    for (let i = 0; i < 10; i++) { const a = i * .6283; s.tube([[Math.cos(a) * r, -.24, Math.sin(a) * r], [Math.cos(a) * r, .02, Math.sin(a) * r], [Math.cos(a) * r * .4, .11, Math.sin(a) * r * .4]], .004, dark([1.7, 1.2, .7]), 3); }
    s.box([-r, -.26, -r], [r, -.24, r], dark()); s.box([-.03, -.16, -.055], [.03, -.09, .055], { scan: 'plain', tint: [.7, .42, .05] }, { bevel: .025 }); });
}

/** what the wind has: a lamp, a cage, a bucket. Its own shape with the hook at 0, where the hook is in the city, and how long it hangs */
export interface Hung { shape: Shape; at: V3; turn: number; long: number }
/** how far before the middle of the floor the front wall stands, the floor ends, and the back of the house lies on the rock */
export const FRONT = 1.21, EDGE = 2.75, BACK = -2.75;
/** One house in its own frame: x along the cliff, z out of it, 0 the top of its floor. `near`: he comes to its door, so it gets all the small things */
export function house(s: Shape, h: House, near: boolean): void {
  const E = h.edge ?? EDGE, L = (n: number): number => luck(h.id, n), w = h.wide / 2, W = w - .15, H = h.tall ? 5.75 : 2.95, skin = wood(pick(SKINS, L(1))), frame = dark(L(2) < .5 ? [1, .82, .68] : [.7, .9, .84]), tin: Paint = { scan: 'roof-tin', tint: pick(TINS, L(3)), wet: .4, grime: .6 };
  s.at([h.x, topOf(h), h.z], h.turn, () => {
    // ---- the front: a door that slides, one or two windows with shutters, boards
    const doorAt = (L(4) < .5 ? -1 : 1) * (W - .85), D = .47, holes: Hole[] = [[doorAt - D, .06, doorAt + D, 2.08]], spare = doorAt < 0 ? [doorAt + D + .55, W - .4] as const : [-W + .4, doorAt - D - .55] as const, wide = spare[1] - spare[0], n = wide > 3 ? 2 : 1;
    for (let i = 0; i < n; i++) { const c = spare[0] + wide * (i + .5) / n, k = Math.min(.62, wide / n / 2 - .3); holes.push([c - k, .92, c + k, 1.98]); }
    if (h.tall) for (let i = 0; i < 3; i++) { const c = -W + W * 2 * (i + .5) / 3; holes.push([c - .5, 3.6, c + .5, 4.75]); }
    s.at([0, 0, FRONT], 0, () => {
      wallWith(s, [-W, 0, W, H], holes, skin, .12, frame);
      holes.slice(1).forEach(([a, b, c, d], i) => {
        const lit = L(20 + i) < .72; window(s, { at: [a, b], wide: c - a, tall: d - b, lit: lit ? .55 + L(30 + i) * .4 : .04, room: Math.floor(L(40 + i) * 12), panes: 2, sill: false, tint: [1.1, .82, .6] });
        s.box([a - .1, b - .08, 0], [c + .1, b, .16], frame, { bevel: .012 }); s.box([a - .1, d, 0], [c + .1, d + .07, .1], frame);
        // shutters, folded back, some not quite: ajar they stood across the way and hid whoever walked there
        for (const e of [-1, 1]) { const x = e < 0 ? a : c, open = L(50 + i * 2 + (e > 0 ? 1 : 0)) < .8 ? 172 : 158, q = (c - a) / 2; s.at([x, b, .03], e < 0 ? 180 + open : -open, () => s.at([0, 0, 0], 0, () => { const [x0, x1] = e < 0 ? [0, q] : [-q, 0]; s.box([x0, 0, -.018], [x1, d - b, .018], wood([.75, .8, .7]), { bevel: .006 }); for (const y of [.14, d - b - .2]) s.box([x0 + .02, y, .018], [x1 - .02, y + .07, .036], frame, { skip: 'z' }); })); }
        if (near && L(60 + i) < .7) s.box([a - .04, b - .3, .06], [c + .04, b - .1, .3], frame, { bevel: .01 }), [0, 1, 2].forEach((k) => s.at([a + .14 + k * (c - a - .28) / 2, b - .14, .18], k * 70, () => plant(s, { size: .2, seed: k + L(61) * 9, pot: false })));
      });
      const [a, b, c, d] = holes[0]!, ajar = near && L(5) < .4 ? .42 : 0;
      s.at([ajar * (doorAt < 0 ? 1 : -1), 0, -.03], 0, () => { s.box([a, b, -.05], [c, d, 0], wood([1.05, .78, .55]), { bevel: .01 }); for (const x of [a + .05, c - .13]) s.box([x, b + .02, 0], [x + .08, d - .02, .02], frame, { skip: 'z' }); for (const y of [b + .05, 1.02, d - .13]) s.box([a + .05, y, 0], [c - .05, y + .08, .02], frame, { skip: 'z' });
        s.quad([a + .15, 1.14, .012], [c - .15, 1.14, .012], [c - .15, d - .16, .012], [a + .15, d - .16, .012], { scan: 'plain', tint: [1, .67, .36], glow: L(6) < .75 ? .11 : .01 }); s.box([(a + c) / 2 - .012, 1.12, .012], [(a + c) / 2 + .012, d - .14, .028], frame, { skip: 'z' }); s.box([a + .13, 1.52, .012], [c - .13, 1.545, .028], frame, { skip: 'z' }); });
      if (ajar) { s.pane({ at: [a, b, -.11], wide: c - a, tall: d - b, room: Math.floor(L(7) * 12), lit: .8 }); s.at([(a + c) / 2, d - .03, .13], 0, () => blind(s, c - a + .06, 1.42, `${h.id}blind`)); }
      s.box([a - .1, d, 0], [c + .1, d + .09, .12], frame, { bevel: .01 }); s.box([a - .12, 0, 0], [c + .12, .06, .3], wood([1.5, 1.2, .9]), { bevel: .015 });
      for (const x of [-W, W - .13]) s.box([x, 0, 0], [x + .13, H, .05], frame, { skip: 'yYz' }); s.box([-W, H - .16, 0], [W, H, .06], frame, { skip: 'z' });
      // the line everybody clips on to: iron eyes in the wall over the doors
      s.tube([[-w - .02, 2.36, .13], [w + .02, 2.36, .13]], .011, { scan: 'plain', tint: [.45, .46, .48], metal: 1, wet: .6 }, 5); for (let x = -w + .35; x < w; x += 1.45) { s.box([x - .025, 2.33, 0], [x + .025, 2.39, .15], IRON); }
    });
    // ---- the sides and the storey line
    for (const e of [-1, 1]) s.at([e * W, 0, (FRONT + BACK) / 2], e * 90, () => { const q = (FRONT - BACK) / 2, hole: Hole = [-.45 + e * .2, 1, .45 + e * .2, 1.9], has = L(70 + e) < .6; wallWith(s, [-q, 0, q, H], has ? [hole] : [], skin, .1, frame); if (has) window(s, { at: [hole[0], hole[1]], wide: .9, tall: .9, lit: L(72 + e) < .5 ? .7 : .05, room: Math.floor(L(74 + e) * 12), panes: 2, sill: false, tint: [1.1, .82, .6] }); });
    if (h.tall) s.box([-W - .05, 2.86, FRONT - .02], [W + .05, 3.02, FRONT + .1], frame, { bevel: .01 });
    // ---- the roof: two slopes of tin on rafters, the front one out over the way, patched, held down with stones and a rope
    const ridge = H + 1.05 + L(8) * .35, rz = -.55, fy = h.tall ? H + .05 : H - .28, fz = h.tall ? FRONT + .75 : E + .22, by = H + .12, bz = BACK - .15, R = w + .32, sheets = Math.max(4, Math.round(R * 2 / .82));
    for (let i = 0; i < sheets; i++) {
      const x0 = -R + R * 2 * i / sheets, x1 = x0 + R * 2 / sheets + .05, up = i % 2 * .018, old = L(80 + i) < .24 ? { ...tin, tint: pick(TINS, L(100 + i)) } : tin, lip = (L(120 + i) - .5) * .16, slope: Paint = { ...old, turn: true };
      s.quad([x0, fy + up, fz + lip], [x1, fy + up, fz + lip], [x1, ridge + up, rz], [x0, ridge + up, rz], old); s.quad([x1, fy + up - .03, fz + lip], [x0, fy + up - .03, fz + lip], [x0, ridge + up - .03, rz], [x1, ridge + up - .03, rz], { ...old, wet: 0 });
      s.quad([x1, by + up, bz], [x0, by + up, bz], [x0, ridge + up, rz], [x1, ridge + up, rz], old); if (i === 0 || i === sheets - 1) { const x = i ? x1 : x0; s.box([x - .04, fy - .06, fz - .02], [x + .04, fy + .03, fz + .06], frame); } void slope;
    }
    s.box([-R, ridge - .03, rz - .12], [R + .05, ridge + .045, rz + .12], tin, { bevel: .03 });
    for (const e of [-1, 1]) { const x = e * W, g = (a: V3, b: V3, c: V3): void => { if (e > 0) s.quad(a, b, c, c, skin); else s.quad(b, a, c, c, skin); }; g([x, H - .05, FRONT], [x, H - .05, BACK], [x, ridge - .06, rz]); }
    for (let x = -R + .15; x <= R; x += (R * 2 - .3) / Math.round(R * 1.6)) s.tube([[x, fy - .09, fz - .06], [x, ridge - .1, rz]], .035, frame, 5);
    s.box([-R + .05, fy - .19, fz - .3], [R - .05, fy - .08, fz - .2], frame, { bevel: .01 });
    if (near) for (let i = 0; i < 4; i++) { const t = .3 + L(140 + i) * .45, x = -R + .5 + (R * 2 - 1) * (i + L(144 + i) * .6) / 4, y = fy + (ridge - fy) * t, z = fz + (rz - fz) * t; s.at([x, y + .04, z], L(148 + i) * 180, () => s.box([-.13, -.05, -.1], [.13, .08, .1], { scan: 'rock-dark', tint: [1.4, 1.35, 1.3], wet: .4 }, { bevel: .045 })); }
    // ---- the front edge: posts up to the roof, a rail of whatever was there, lashed and not nailed
    if (!h.tall) for (const x of [-w + .12, w - .12]) { s.tube([[x, -.25, E - .12], [x, fy - .1, E - .12]], .062, dark([1.25, .95, .7]), 8); if (near) postLashing(s, [x, .92, E - .12], .062, 3); }
    s.tube([[-w + .02, 1, E - .12], [w - .02, .97, E - .12]], .042, wood([1.5, 1.15, .8]), 7, true); s.tube([[-w + .02, .13, E - .12], [w - .02, .13, E - .12]], .03, dark(), 6);
    const m = Math.round(h.wide / .3); for (let i = 1; i < m; i++) { const x = -w + h.wide * i / m, k = L(160 + i); if (k < .62) s.tube([[x, .13, E - .12], [x + (k - .3) * .1, .99, E - .12]], .017, dark([1.3, 1, .75]), 5); else s.box([x - .05, .13, E - .135], [x + .05, .98, E - .105], wood([1.4, 1.2, 1]), { skip: 'yY' }); }
    const lampAt: V3 = [doorAt * .55, fy - .12, E - .5]; if (near) light(s, lampAt, 26); else lamp(s, lampAt, 9);
    if (near) { s.at([-doorAt * .92, 0, FRONT + .32], 0, () => stool(s)); s.at([doorAt < 0 ? W - .25 : -W + .25, 0, E - .38], 0, () => plant(s, { size: .42, seed: L(10) * 50 })); }
    under(s, h, near);
  });
}
/** what hangs below a floor: beams across, joists, the two legs with their braces, the rope round each head */
function under(s: Shape, h: House, near: boolean): void {
  const E = h.edge ?? EDGE, L = (n: number): number => luck(h.id, n), w = h.wide / 2, old = dark([1.15, .9, .7]), log = wood([1.1, .86, .64]);
  // the floor itself: boards from house to house, their ends uneven over the edge
  const n = Math.round(h.wide / .235); for (let i = 0; i < n; i++) { const x = -w + h.wide * i / n, k = .8 + L(200 + i) * .55; s.box([x + .006, -.05, BACK], [x + h.wide / n - .006, .03 + (L(230 + i) - .5) * .008, E + (L(260 + i) - .35) * .09], wood([1.35 * k, 1.08 * k, .82 * k], { turn: true, wet: .35 }), { skip: 'z' }); }
  for (const z of [E - .2, FRONT, -.7]) s.box([-w - .12, -.29, z - .09], [w + .12, -.05, z + .09], old, { bevel: .015 });
  const j = Math.max(3, Math.round(h.wide / 1.25)); for (let i = 0; i <= j; i++) { const x = -w + .15 + (h.wide - .3) * i / j; s.box([x - .05, -.44, BACK + .4], [x + .05, -.29, E + .18], old, { bevel: .01 }); }
  // the ledge at the back
  s.box([-w, -1.25, BACK - .3], [w, -.05, .02], { scan: 'rock-dark', tint: [1.25, 1.2, 1.12], wet: .3, grime: .4 }, { skip: 'zY', bevel: .05 });
  for (const e of [-1, 1]) {
    const x = e * (w - .7), foot: V3 = [x, -h.foot, h.foot > 3 ? .34 : .16], head: V3 = [x, -.36, 2.38];
    s.tube([foot, [x, (foot[1] + head[1]) / 2, (foot[2] + head[2]) / 2 + (h.foot > 3 ? .03 : 0)], head], .15, log, 9, true); s.box([x - .32, foot[1] - .5, -.6], [x + .32, foot[1] + .08, .62], { scan: 'concrete-plain', tint: [.85, .82, .76], wet: .4, grime: .8 }, { bevel: .04, skip: 'z' });
    lashing(s, [x, -.72, 2.25], .175, near ? 4 : 3); if (h.foot > 3) { lashing(s, [x, -2.75, 1.5], .17, 3); s.tube([[x, -2.8, 1.45], [x, -1.15, -.1]], .075, log, 7); }
  }
  if (h.foot > 3) { const a = w - .7; s.tube([[-a, -1.1, 2.1], [a, -3.6, 1.12]], .06, log, 6); s.tube([[a, -1.1, 2.12], [-a, -3.6, 1.14]], .06, log, 6); s.tube([[-a - .3, -2.72, 1.5], [a + .3, -2.72, 1.5]], .07, log, 7, true);
    // a hatch, a bucket on its line, and what one keeps in the cool below the floor
    const x = (L(11) - .5) * w; s.box([x - .42, -.47, .5], [x + .42, -.43, 1.02], old);
    for (let i = 0; i < 3; i++) s.at([-x * .8 + i * .28, -.62, 1.55], i * 40, () => s.box([-.1, -.3 - L(13 + i) * .2, -.1], [.1, .14, .1], { scan: 'plain', tint: pick([[.42, .3, .16], [.5, .12, .07], [.2, .28, .2]] as RGB[], L(16 + i)) }, { bevel: .05 })); }
}
/** where a house has its door, along its front: m to the right of its middle for whoever looks at it from outside */
export const doorOf = (h: House): number => (luck(h.id, 4) < .5 ? -1 : 1) * (h.wide / 2 - 1);
/** What swings at a house in the wind: the lamp and the cage under its eaves, the bucket under its floor. Drawn on the page, for it moves; the lamp's light stays with the house */
export function swings(h: House, near: boolean): Hung[] {
  const E = h.edge ?? EDGE, L = (n: number): number => luck(h.id, n), w = h.wide / 2, W = w - .15, doorAt = (L(4) < .5 ? -1 : 1) * (W - .85), fy = h.tall ? 5.8 : 2.67, all: Hung[] = [], t = h.turn * Math.PI / 180;
  const hang = ([x, y, z]: V3, long: number, draw: (own: Shape) => void): void => { const own = new Shape(); draw(own); all.push({ shape: own, at: [h.x + Math.cos(t) * x + Math.sin(t) * z, topOf(h) + y, h.z - Math.sin(t) * x + Math.cos(t) * z], turn: h.turn, long }); };
  if (near) { hang([doorAt * .55, fy - .12, E - .5], .5, (own) => lamp(own, [0, -.2, 0], 0)); if (L(9) < .75) hang([-doorAt * .8, fy - .1, E - .42], .6, (own) => cage(own, [0, -.34, 0])); }
  if (h.foot > 3) { const x = (L(11) - .5) * w, deep = 2.8 + L(12) * 1.4; hang([x + .7, -.3, .8], deep, (own) => { own.tube([[0, 0, 0], [0, -deep, 0]], .009, HEMP, 4); own.tube([[0, -deep - .32, 0], [0, -deep, 0]], .14, { scan: 'metal-sheet', tint: [.7, .85, .95], wet: .7 }, 9, true); }); }
  return all;
}
/** The front slope of a house's roof, for the lens alone: over the way it stood above the sheets in a fight, and they covered half the picture. From the eaves to a step behind the front wall */
export function roofLid(h: House): Veil {
  const E = h.edge ?? EDGE, H = h.tall ? 5.75 : 2.95, z0 = h.tall ? FRONT + .75 : E + .22, y0 = h.tall ? H + .05 : H - .28, up = (H + 1.05 + luck(h.id, 8) * .35 - y0) / (z0 + .55), z1 = FRONT - .8, y1 = y0 + (z0 - z1) * up;
  const t = h.turn * Math.PI / 180, a = Math.atan(up), z = (z0 + z1) / 2, sy = Math.sin(t / 2), cy = Math.cos(t / 2), sx = Math.sin(a / 2), cx = Math.cos(a / 2);
  return { x: h.x + Math.sin(t) * z, y: topOf(h) + (y0 + y1) / 2 + .03, z: h.z + Math.cos(t) * z, hx: h.wide / 2 + .32, hy: .05, hz: Math.hypot(z0 - z1, y1 - y0) / 2, rot: { x: cy * sx, y: sy * cx, z: -sy * sx, w: cy * cx } };
}
/** The rail along a gallery's edge, solid as it is drawn above: the city has none of its own there, and he walked out through it */
export function galleryRail(h: House): Solid {
  const t = h.turn * Math.PI / 180, z = (h.edge ?? EDGE) - .12;
  return { x: h.x + Math.sin(t) * z, y: topOf(h) + .5, z: h.z + Math.cos(t) * z, hx: h.wide / 2, hy: .5, hz: .045, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) }, tone: 'wall' };
}
