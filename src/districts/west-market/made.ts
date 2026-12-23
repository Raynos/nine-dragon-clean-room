// What a porters' market needs and no kit has: a hoist tower of bamboo, the market's scale, sacks, carrying poles with their loads, a
// gate, and a stall under a roof of cloth. Each is drawn round its own foot, +z is its front. Metres.
import type { Block } from '../../look/kit/block';
import { neonSign } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { dyed, p, pick, plain, soft, turned } from '../../look/things/make';

export const BAMBOO: Paint = p('wood-planks', [1.75, 1.32, .72], { grime: .55, wet: .2 });
const OLD: Paint = p('wood-planks', [1.25, 1.02, .66], { grime: .7, wet: .2 }), PLANK: Paint = p('wood-planks', [1.35, 1.1, .85], { grime: .7, wet: .15 }), BEAM: Paint = p('wood-dark', [1.5, .8, .55], { grime: .5, wet: .2 }), RED: Paint = p('wood-planks', [.95, .13, .08], { grime: .5, wet: .4 });
const ROPE: Paint = dyed([.36, .29, .17], { grime: .5 }), IRON: Paint = p('metal-flaking', [.55, .5, .47], { grime: .8, wet: .3 }), TIN: Paint = p('roof-tin', [1.25, .8, .62], { grime: .8 }), STRAW: Paint = dyed([.42, .32, .15], { grime: .4 }), GLOW: Paint = { scan: 'plain', tint: [1, .62, .26], glow: .75 };
const JUTE = [[.4, .31, .19], [.45, .37, .25], [.36, .27, .16], [.47, .43, .34]] as const, WARM = [1, .66, .34] as const;
const pole = (s: Shape, a: V3, b: V3, r = .045, paint = BAMBOO): void => s.tube([a, b], r, paint, 7, true);
/** three turns of rope where poles cross */
const lash = (s: Shape, at: V3, r = .075): void => s.tube([[at[0] - r, at[1] - r, at[2]], [at[0], at[1] + r * .4, at[2] + r * 1.2], [at[0] + r, at[1] + r, at[2]], [at[0], at[1] - r * .4, at[2] - r * 1.2], [at[0] - r, at[1] - r, at[2]]], .017, ROPE, 4);

export const TOWER = { half: 1.7, decks: [3.3, 6.6, 9.9, 13.2, 16.5], top: 19.4, arm: 1.75 } as const;
/** The hoist: bamboo lashed with rope, a floor every 3.3 m with half of it open, a tin roof, and on top the market's sign. Loads go up and down before its front (moving.ts) */
export function hoistTower(b: Block, seed = 5): void {
  const s = b.walls, r = dice(seed), { half: h, decks, top, arm } = TOWER, step = 1.65;
  for (const x of [-h, 0, h]) for (const z of [-h, 0, h]) { if (!x && !z) continue; const thick = x && z ? .058 : .043; for (let y = 0; y < top; y += 5) pole(s, [x + (r() - .5) * .04, y - .15, z + (r() - .5) * .04], [x + (r() - .5) * .05, Math.min(top + .35, y + 5.25), z + (r() - .5) * .05], thick, r() < .3 ? OLD : BAMBOO); }
  for (let y = step; y < top; y += step) for (const [a, c] of [[[-h, -h], [h, -h]], [[-h, h], [h, h]], [[-h, -h], [-h, h]], [[h, -h], [h, h]]] as const) {
    // (the front is open at a man's height on the ground: they carry in there)
    if (c[1] === h && a[1] === h && y < 2) continue; const e = .3, dx = Math.sign(c[0] - a[0]) * e, dz = Math.sign(c[1] - a[1]) * e, w = (r() - .5) * .06; pole(s, [a[0] - dx, y + w, a[1] - dz], [c[0] + dx, y - w, c[1] + dz], .038, r() < .3 ? OLD : BAMBOO); lash(s, [a[0], y, a[1]]);
  }
  // struts across each side, changing their lean from storey to storey
  for (let i = 0; i < decks.length; i++) { const y0 = decks[i - 1] ?? 0, y1 = decks[i]!, k = i % 2 ? 1 : -1; for (const e of [-1, 1]) pole(s, [e * (h + .06), y0, -h * k], [e * (h + .06), y1, h * k], .034, OLD); pole(s, [-h * k, y0, -h - .06], [h * k, y1, -h - .06], .034, OLD); if (i) pole(s, [h * k, y0, h + .06], [-h * k, y1, h + .06], .034, OLD); }
  decks.forEach((y, i) => {
    const left = i % 2 === 0, last = i === decks.length - 1, x0 = last ? -h : left ? -h : -.15, x1 = last ? h : left ? .15 : h; for (let x = x0; x < x1 - .05; x += .23) s.box([x, y - .06 - r() * .012, -h - .12 - r() * .1], [Math.min(x1, x + .215), y - .02, h + .1 + r() * .14], r() < .3 ? OLD : PLANK, { bevel: .006 });
    // what waits on it, and a lamp
    const at = (x0 + x1) / 2; for (let k = 0; k < 2 + r() * 2; k++) load(b, pick(r, ['sack', 'basket', 'sack'] as const), [at + (r() - .5) * .9, y - .02, -h + .45 + k * .52], r() * 360, seed + i * 9 + k);
    s.tube([[-at * .6, y + 1.55, h - .1], [-at * .6, y + 1.2, h - .1]], .008, IRON, 4); turned(s, [-at * .6, y + .92, h - .1], [[.05, 0], [.13, .05], [.15, .14], [.12, .24], [.04, .29]], GLOW, 12); s.lamp({ at: [-at * .6, y + .9, h + .25], colour: WARM, power: i % 2 ? 22 : 30, reach: 8, kind: 'lamp' });
  });
  // the roof, two slopes of tin, and the arm with its wheel
  const e = h + .55; for (const k of [-1, 1]) { const a: V3 = [-e, top + .2, k * e], c: V3 = [e, top + .2, k * e], d: V3 = [e, top + 1.25, 0], f: V3 = [-e, top + 1.25, 0]; if (k > 0) { s.quad(a, c, d, f, TIN); s.quad([-e, top + .16, k * e], f.map((v, i) => i === 1 ? v - .04 : v) as unknown as V3, d.map((v, i) => i === 1 ? v - .04 : v) as unknown as V3, [e, top + .16, k * e], TIN); } else { s.quad(c, a, f, d, TIN); s.quad(a.map((v, i) => i === 1 ? v - .04 : v) as unknown as V3, [e, top + .16, k * e], d.map((v, i) => i === 1 ? v - .04 : v) as unknown as V3, f.map((v, i) => i === 1 ? v - .04 : v) as unknown as V3, TIN); } }
  for (const x of [-.75, .75]) { s.box([x - .06, top - .32, -h], [x + .06, top - .16, h + arm + .2], BEAM, { bevel: .015 }); pole(s, [x, top - 2.1, h], [x, top - .3, h + arm * .8], .04, OLD); s.at([x, top - .45, h + arm], 90, () => { s.tube(Array.from({ length: 15 }, (_, i): V3 => [Math.cos(i / 14 * 6.283) * .19, Math.sin(i / 14 * 6.283) * .19, 0]), .035, IRON, 6); s.tube([[0, 0, -.07], [0, 0, .07]], .03, IRON, 6, true); s.tube([[0, 0, .05], [0, .24, .05]], .014, IRON, 4); }); }
  // 市, market: one steers by it from the bridge and from the far side of the gorge
  s.at([0, top + 1.05, .35], 0, () => neonSign(s, '市', { size: 2.5, colour: [1, .16, .07], edge: [1, .62, .16], both: true, power: 60, glow: .85, stand: .06, board: p('wood-planks', [.42, .1, .07], { grime: .7, wet: .5 }) })); for (const x of [-1.2, 1.2]) pole(s, [x, top + .3, .35], [x, top + 3.9, .22], .05, IRON); for (const x of [-1.2, 1.2]) pole(s, [x, top + 3, .3], [x, top + .45, -h], .035, IRON);
}
/** one load as a porter brings it: a sack of rice, a wicker basket, or a bale in matting */
export function load(b: Block, what: 'sack' | 'basket' | 'bale', at: V3, turn: number, seed: number): void {
  const s = b.walls, r = dice(seed * 13 + 1);
  if (what === 'basket') { b.draw('basket', at, turn, { seed }); return; }
  s.at(at, turn, () => { if (what === 'sack') { const c = pick(r, JUTE); soft(s, [0, 0, 0], [.74, .23, .45], dyed(c, { grime: .6 }), seed, 14, 3.2); s.tube([[.36, .12, 0], [.45, .13, .01]], .03, dyed(c, { grime: .8 }), 5, true); } else { s.box([-.36, 0, -.24], [.36, .4, .24], STRAW, { bevel: .05 }); for (const x of [-.18, .18]) s.box([x - .012, -.004, -.25], [x + .012, .41, .25], ROPE); } });
}
/** sacks in courses, each turned across the one below: `wide` sacks in a row and `high` courses. The upper ones step back */
export function sacks(b: Block, o: { wide: number; high: number; seed: number }): void {
  const r = dice(o.seed * 7 + 3); for (let y = 0; y < o.high; y++) for (let i = 0; i < o.wide - (y > o.high / 2 ? 1 : 0); i++) for (const z of [0, 1]) if (y < o.high - 1 || r() < .7) load(b, 'sack', [(i - (o.wide - 1) / 2) * .78 + (y % 2 ? .18 : 0) + (r() - .5) * .05, y * .205, -.24 - z * .47 + (r() - .5) * .04], (r() - .5) * 9 + (r() < .5 ? 180 : 0), o.seed * 31 + y * 7 + i * 3 + z);
}
/** a carrying pole with a load on each end, laid down as its porter left it; `on` a trestle it lies at a shoulder's height */
export function yoke(b: Block, o: { seed: number; cans?: boolean }): void {
  const s = b.walls, L = .82; s.tube([[-L - .22, .98, 0], [-L, 1, 0], [0, 1.09, 0], [L, 1, 0], [L + .22, .98, 0]], .027, BAMBOO, 7, true);
  for (const x of [-.12, .12]) { pole(s, [x - .3, 0, x * 2], [x * -.2, 1.13, 0], .024, OLD); pole(s, [x + .3, 0, -x * 2], [x * .2, 1.13, 0], .024, OLD); }
  for (const k of [-1, 1]) { const x = k * L; for (const [dx, dz] of [[-.2, 0], [.2, 0], [0, .2], [0, -.2]] as const) s.tube([[x, 1, 0], [x + dx, .5, dz]], .007, ROPE, 3); if (o.cans) { turned(s, [x, .06, 0], [[.17, 0], [.2, .02], [.2, .4], [.21, .42], [.18, .42], [.17, .3], [0, .3]], p('metal-flaking', [.8, .88, .92], { grime: .5, wet: .5 }), 16); } else b.draw('basket', [x, .06, 0], o.seed * 40, { seed: o.seed + (k > 0 ? 1 : 0) }); }
}
/** the public scale: a beam on two legs, two boards on chains, sacks on one and iron on the other */
export function beamScale(b: Block, seed = 3): void {
  const s = b.walls; for (const x of [-1.75, 1.75]) { pole(s, [x, 0, -.75], [x * .95, 3.35, 0], .07, BEAM); pole(s, [x, 0, .75], [x * .95, 3.35, 0], .07, BEAM); s.box([x - .05, .7, -.6], [x + .05, .8, .6], BEAM, { bevel: .01 }); lash(s, [x * .95, 3.28, 0], .13); }
  s.box([-2.05, 3.3, -.09], [2.05, 3.5, .09], RED, { bevel: .02 }); s.tube([[0, 3.3, 0], [0, 3.02, 0]], .03, IRON, 6);
  // the beam dips towards the sacks; its hand stands off the middle of a brass arc
  const tip = .16, at = (x: number): number => 2.95 - x / 1.35 * tip; s.sweep([[-.035, -.055], [.035, -.055], [.035, .055], [-.035, .055]], [[-1.42, at(-1.42), 0], [0, at(0), 0], [1.42, at(1.42), 0]], BEAM, { closed: true, ends: true }); s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = Math.PI * (.32 + .36 * i / 8); return [Math.cos(a) * .42, 2.95 - Math.sin(a) * .42, .05]; }), .014, plain([.62, .4, .14], { metal: 1, wet: .6 }), 5); s.tube([[0, 2.95, .06], [-.06, 2.5, .06]], .012, IRON, 4, true);
  for (const k of [-1, 1]) { const x = k * 1.35, y = at(x), low = y - 2.32; for (const [dx, dz] of [[-.42, -.42], [.42, -.42], [.42, .42], [-.42, .42]] as const) s.tube([[x, y, 0], [x + dx, low + .06, dz]], .009, IRON, 4); s.box([x - .5, low, -.5], [x + .5, low + .06, .5], PLANK, { bevel: .01 }); if (k > 0) s.at([x, low + .06, .23], 0, () => sacks(b, { wide: 1, high: 3, seed })); else for (const [dx, dz, q] of [[-.2, -.15, .15], [.18, -.1, .12], [0, .2, .1], [-.24, .22, .07]] as const) turned(s, [x + dx, low + .06, dz], [[q, 0], [q, q * 1.3], [q * .5, q * 1.5], [q * .4, q * 1.9], [0, q * 1.95]], IRON, 12); }
}
/** a stand of carrying poles, each man's in its place, and his towel over it */
export function poleRack(s: Shape, seed: number, n = 9): void {
  const r = dice(seed), W = n * .17 / 2 + .1; for (const x of [-W, W]) { s.box([x - .04, 0, -.05], [x + .04, 1.25, .05], BEAM, { bevel: .01 }); s.box([x - .05, 0, -.3], [x + .05, .07, .3], BEAM, { bevel: .01 }); } for (const y of [.42, 1.12]) s.box([-W, y, -.03], [W, y + .06, .03], BEAM, { bevel: .008 });
  for (let i = 0; i < n; i++) { const x = -W + .19 + i * .17, a = (r() - .5) * .12; if (r() < .15) continue; s.tube([[x, .02, .3], [x + a, 1.95 + r() * .25, -.13]], .024 + r() * .006, r() < .4 ? OLD : BAMBOO, 6, true); if (r() < .4) { const c = pick(r, [[.5, .47, .42], [.36, .08, .06], [.1, .2, .32]] as const), y = 1.2 + r() * .25; s.box([x - .07, y - .3, -.02], [x + .07, y, .1], dyed(c, { grime: .5 }), { bevel: .02 }); } }
}
const CANS = [plain([.055, .23, .245], { wet: .45, grime: .4 }), plain([.45, .085, .042], { wet: .45, grime: .4 })] as const, CHIPPED = plain([.42, .25, .1], { metal: .7, wet: .5, grime: .5 });
/** a porter's water can: a round one of tin, .36 m wide and .55 m high, with a lid and two handles; its paint is off where it stands and where it is held */
export function can(s: Shape, at: V3, turn: number, seed: number): void {
  const paint = CANS[seed % 2]!; s.at(at, turn, () => {
    turned(s, [0, 0, 0], [[.166, 0], [.18, .014], [.18, .045], [.17, .058], [.17, .35], [.176, .362], [.17, .375], [.15, .425], [.098, .468], [.092, .492], [.118, .497], [.118, .525], [.07, .54], [.022, .543], [.02, .562], [0, .566]], paint, 16, { paints: [CHIPPED, CHIPPED, CHIPPED, paint, paint, paint, paint, paint, paint, CHIPPED, CHIPPED, paint, paint, CHIPPED, CHIPPED] });
    for (const k of [-1, 1]) s.tube([[k * .15, .415, -.045], [k * .195, .46, -.04], [k * .195, .46, .04], [k * .15, .415, .045]], .011, CHIPPED, 5, true);
  });
}
/** What porters put down when they rest: cans side by side, a white kettle on a box, straw shoes in pairs. From the origin along +x */
export function rests(s: Shape, seed: number, cans: number, shoes: number): void {
  const r = dice(seed); for (let i = 0; i < cans; i++) can(s, [.2 + Math.floor(i / 2) * .43 + (i % 2) * .12 + r() * .04, 0, (i % 2) * .41 - .06 + r() * .05], r() * 180, seed + i + Math.floor(i / 2));
  const x = .5 + Math.ceil(cans / 2) * .43; s.box([x - .17, 0, -.17], [x + .17, .3, .17], PLANK, { bevel: .01 }); const white = plain([.72, .62, .46], { wet: .6 }); turned(s, [x, .3, 0], [[.085, 0], [.115, .03], [.12, .09], [.085, .15], [.045, .165], [.05, .175], [0, .2]], white, 14); s.tube([[x + .1, .36, 0], [x + .17, .41, 0], [x + .2, .47, 0]], .017, white, 6, true); s.tube([[x - .08, .44, 0], [x - .06, .56, 0], [x + .06, .56, 0], [x + .08, .44, 0]], .008, IRON, 5);
  for (let i = 0; i < shoes; i++) for (const k of [0, 1]) s.at([x - .12 + i * .42 + k * .13, 0, .42 + r() * .06], (r() - .5) * 24, () => { s.box([-.05, 0, -.14], [.05, .025, .14], SHOE, { bevel: .01 }); s.tube([[-.05, .025, .02], [0, .085, .06], [.05, .025, .02]], .018, SHOE, 5); s.tube([[-.045, .025, -.1], [0, .06, -.14], [.045, .025, -.1]], .012, SHOE, 4); });
}
const SHOE = plain([.5, .28, .09], { grime: .4 });
/** rope as it is sold: coils on each other */
export function coils(s: Shape, seed: number, n = 3): void { const r = dice(seed); for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) { const q = .27 - j * .035 + r() * .02, x = (r() - .5) * .04; s.tube(Array.from({ length: 17 }, (_, i): V3 => [x + Math.cos(i / 16 * 6.283) * q, .035 + k * .13 + j * .035, Math.sin(i / 16 * 6.283) * q]), .032, ROPE, 5); } }
/** A board on a frame that stands on a roof and is lit from below: what the row is known for */
export function roofBoard(b: Block, sign: string, wide: number, high: number, seed: number): void {
  const s = b.walls; for (const x of [-wide * .36, wide * .36]) { pole(s, [x, -.2, -.12], [x, high + .9, -.12], .045, IRON); pole(s, [x, high + .4, -.14], [x, 0, -1], .035, IRON); } s.box([-wide / 2 - .06, .5, -.1], [wide / 2 + .06, .58 + high + .04, -.05], BEAM, { bevel: .01 }); b.draw('board', [0, .54, -.05], 0, { seed, wide, high, open: true, sign });
  for (const x of [-wide * .3, wide * .3]) { s.tube([[x, .5, -.05], [x, .32, .3], [x, .4, .62]], .015, IRON, 5); s.tube([[x, .36, .62], [x, .5, .56]], .07, IRON, 8, true); s.lamp({ at: [x, .7, .7], colour: [1, .74, .46], power: 26, reach: 5, kind: 'lamp' }); }
}
/** The bridge's own railing: timber posts, two ropes thick as a wrist, a lantern on every third post. From the origin along +x */
export function ropeRail(s: Shape, long: number, seed: number): void {
  const n = Math.max(1, Math.round(long / 2.4)), at = (i: number): number => long * i / n; for (let i = 0; i <= n; i++) { const x = at(i); s.box([x - .07, -.1, -.07], [x + .07, 1.12, .07], RED, { bevel: .015 }); s.box([x - .09, 1.12, -.09], [x + .09, 1.17, .09], IRON); if (i % 3 === 1) { pole(s, [x, 1.1, 0], [x, 2.75, 0], .035, OLD); s.tube([[x, 2.7, 0], [x + .32, 2.72, 0]], .02, OLD, 5); lamp(s, [x + .3, 2.24, 0], .16, i % 2 ? [1, .2, .06] : [1, .48, .12]); if (i % 6 === 1) s.lamp({ at: [x + .3, 2, .25], colour: [1, .52, .26], power: 34, reach: 9, kind: 'lamp' }); } }
  for (const y of [.55, 1]) for (let i = 0; i < n; i++) s.tube(Array.from({ length: 5 }, (_, k): V3 => [at(i) + (at(i + 1) - at(i)) * k / 4, y - Math.sin(k / 4 * Math.PI) * (.05 + (seed + i) % 3 * .02), 0]), .028, ROPE, 5);
}
/** The gate at the end of the bridge, 7.4 m between its posts: red timber, a roof of dark tiles, lanterns. He walks through under 4.2 m */
export function gate(b: Block): void {
  const s = b.walls, W = 3.72, tile: Paint = p('roof-tin', [.42, .5, .46], { grime: .8, wet: .4 });
  for (const x of [-W, W]) { turned(s, [x, 0, 0], [[.34, 0], [.34, .18], [.27, .3], [.24, .34], [.21, .4], [.2, 5.3]], RED, 16); turned(s, [x, 0, 0], [[.36, 0], [.36, .2], [.28, .32], [.23, .36]], p('concrete-stained', [1.05, 1, .95], { grime: .6 }), 16); for (const k of [-1, 1]) pole(s, [x, 2.2, k * .15], [x, .1, k * 1.05], .07, RED); }
  s.box([-W - .7, 4.25, -.11], [W + .7, 4.6, .11], RED, { bevel: .025 }); s.box([-W - .45, 5.05, -.13], [W + .45, 5.4, .13], RED, { bevel: .025 }); for (let i = -3; i <= 3; i++) s.box([i * 1.03 - .06, 4.6, -.07], [i * 1.03 + .06, 5.05, .07], RED, { bevel: .01 });
  // the roof: ribs of tiles over two slopes, turned up at their ends
  const X = W + 1.25, up = (x: number): number => 5.55 + (Math.abs(x) / X) ** 4 * .42; const n = 34; for (let i = 0; i < n; i++) { const x0 = -X + 2 * X * i / n, x1 = x0 + 2 * X / n, y0 = up(x0), y1 = up(x1); s.quad([x0, y0, 1.05], [x1, y1, 1.05], [x1, y1 + .72, 0], [x0, y0 + .72, 0], tile); s.quad([x1, y1, -1.05], [x0, y0, -1.05], [x0, y0 + .72, 0], [x1, y1 + .72, 0], tile); s.quad([x0, y0 - .05, -1.05], [x1, y1 - .05, -1.05], [x1, y1 - .05, 1.05], [x0, y0 - .05, 1.05], BEAM); s.tube([[x0, y0 + .02, 1.09], [x0, y0 + .75, 0], [x0, y0 + .02, -1.09]], .045, tile, 6, true); }
  s.sweep([[-.09, 0], [.09, 0], [.09, .2], [-.09, .2]], Array.from({ length: 13 }, (_, i): V3 => { const x = -X + 2 * X * i / 12; return [x, up(x) + .7, 0]; }), tile, { closed: true, ends: true });
  for (const x of [-2.75, -1.45, 1.45, 2.75]) { s.tube([[x, 4.25, 0], [x, 4.02, 0]], .008, IRON, 4); lamp(s, [x, 3.55, 0], .22); } for (const z of [-.6, .6]) s.lamp({ at: [0, 3.7, z], colour: [1, .6, .3], power: 45, reach: 11, kind: 'lamp' });
}
/** a paper lantern that hangs from `at` + its height, without a light of its own: lamps are given where they count */
export function lamp(s: Shape, at: V3, q = .2, tint: Paint['tint'] = [1, .2, .06]): void { turned(s, at, [[q * .35, 0], [q * .8, q * .3], [q, q * .85], [q * .95, q * 1.2], [q * .7, q * 1.7], [q * .35, q * 1.95]], { scan: 'plain', tint, glow: .42 }, 10); turned(s, [at[0], at[1] - .02, at[2]], [[q * .36, 0], [q * .36, .04]], plain([.6, .38, .12], { wet: .6 }), 8); turned(s, [at[0], at[1] + q * 1.94, at[2]], [[q * .36, 0], [q * .36, .04], [0, .045]], plain([.6, .38, .12], { wet: .6 }), 8); s.tube([[at[0], at[1] - .02, at[2]], [at[0], at[1] - .24, at[2]]], .018, plain([.7, .1, .04]), 4, true); }
export type Wares = 'fruit' | 'grain' | 'tea' | 'pots' | 'rope';
const GRAIN = [[.78, .72, .58], [.36, .06, .04], [.2, .27, .08], [.07, .055, .05], [.62, .3, .08], [.6, .5, .3], [.3, .16, .08], [.72, .56, .2]] as const, GLAZE = [[.2, .09, .04], [.34, .17, .07], [.05, .13, .2], [.42, .36, .26], [.07, .15, .1]] as const, TINS = [[.36, .04, .03], [.05, .17, .11], [.5, .33, .07], [.06, .1, .22]] as const;
/** an open sack with its edge rolled down, full of rice, beans or tea, and the price on a stick */
export function openSack(s: Shape, seed: number, q = .25): void {
  const r = dice(seed * 17 + 5), c = dyed(pick(r, JUTE), { grime: .5 }), g = pick(r, GRAIN), h = .34 + r() * .12; turned(s, [0, 0, 0], [[q * .86, 0], [q * 1.04, .06], [q * 1.02, h * .7], [q * 1.1, h - .03], [q * 1.12, h + .02], [q * .98, h + .04], [q * .9, h - .01]], c, 14); turned(s, [0, h - .02, 0], [[q * .94, 0], [q * .7, .055], [q * .35, .115], [0, .14]], dyed(g, { grime: .1 }), 14);
  s.tube([[q * .3, h, -q * .3], [q * .32, h + .34, -q * .36]], .006, OLD, 3); s.box([q * .32 - .085, h + .24, -q * .36], [q * .32 + .085, h + .37, -q * .36 + .008], plain([.75, .7, .56])); s.box([q * .32 - .05, h + .285, -q * .36 + .007], [q * .32 + .04, h + .3, -q * .36 + .01], plain([.4, .04, .03])); s.box([q * .32 - .03, h + .325, -q * .36 + .007], [q * .32 + .055, h + .34, -q * .36 + .01], plain([.05, .04, .04]));
}
/** what lies on a bare table .74 m high, `wide` long: + z is towards the buyer */
const BRASS = plain([.5, .33, .12], { metal: .8, wet: .6, grime: .4 });
function wares(s: Shape, what: Wares, wide: number, seed: number): void {
  const r = dice(seed * 29 + 2), W = wide / 2 - .1, top = .745;
  // round baskets, rice between the beans, a scoop in every second one, and what is dear in tins at the end
  if (what === 'grain') {
    const n = Math.max(2, Math.round((wide - .5) / .62)), W2 = W - .14, tin = plain([.13, .2, .13], { wet: .55 });
    for (let i = 0; i < n; i++) for (const k of [0, 1]) { const x = -W + .26 + i * (W2 * 2 - .5) / Math.max(1, n - .4), z = .27 + k * .5, y = top + (1 - k) * .1, q = .235 + r() * .02, g = GRAIN[(seed + i + k) % 2 ? 0 : [1, 2, 7, 5][(seed + i * 2 + k) % 4]!]!; if (!k) s.box([x - .2, top, z - .18], [x + .2, y, z + .18], PLANK, { bevel: .008 });
      turned(s, [x, y, z], [[q * .8, 0], [q * .97, .07], [q * 1.05, .125], [q * 1.05, .145], [q * .94, .148]], STRAW, 13); turned(s, [x, y + .06, z], [[q * .95, 0], [q * 1.03, .012], [q * .97, .024]], ROPE, 11); turned(s, [x, y + .12, z], [[q * .95, 0], [q * .72, .045], [q * .34, .092], [0, .106]], dyed(g, { grime: .12 }), 13);
      // (grains that lie loose on the heap: they break its smooth line)
      for (let c = 0; c < 9 * k; c++) { const a = r() * 6.283, d = Math.sqrt(r()) * q * .88, h = .12 + .106 * (1 - (d / q) ** 1.6), e = .009 + r() * .008; turned(s, [x + Math.cos(a) * d, y + h - .004, z + Math.sin(a) * d], [[e * 1.15, 0], [0, e * 1.4]], dyed([g[0] * (.8 + r() * .45), g[1] * (.8 + r() * .45), g[2] * (.8 + r() * .45)], { grime: .05 }), 3); }
      if ((i + k) % 2 === 0) { const a = r() * 6.283, c = Math.cos(a), v = Math.sin(a); s.tube([[x + c * .04, y + .2, z + v * .04], [x + c * .24, y + .33, z + v * .24]], .012, OLD, 6, true); s.tube([[x - c * .07, y + .175, z - v * .07], [x + c * .05, y + .215, z + v * .05]], .042, BEAM, 8, true); } }
    for (let k = 0; k < 3; k++) turned(s, [W - .08, top, .2 + k * .2], [[.066, 0], [.07, .01], [.07, .155], [.072, .185], [.062, .21], [0, .215]], tin, 10, { paints: [tin, tin, BRASS, tin, tin] });
  }
  if (what === 'tea') { for (let i = 0, x = -W + .1; x < W - .05; i++, x += .25) { const h = .3 + (i * 5 % 3) * .05, c = TINS[(seed + i) % TINS.length]!; turned(s, [x, top, .22], [[.1, 0], [.105, .01], [.105, h], [.09, h + .012], [.09, h + .05], [0, h + .06]], plain([c[0], c[1], c[2]], { wet: .6 }), 12); turned(s, [x, top + h * .3, .22], [[.107, 0], [.107, h * .4]], plain([.62, .46, .18], { wet: .4 }), 12); } for (let i = 0, x = -W + .2; x < W - .1; i++, x += .46) { turned(s, [x, top, .68], [[.17, 0], [.2, .05], [.21, .09], [.19, .085]], STRAW, 14); turned(s, [x, top + .06, .68], [[.19, 0], [.1, .055], [0, .08]], dyed([[.09, .1, .04], [.16, .09, .04], [.22, .2, .08]][(seed + i) % 3] as unknown as V3, { grime: .3 }), 12); } }
  if (what === 'pots') for (let x = -W + .15, i = 0; x < W; x += .32, i++) for (const z of [.25, .68]) { const c = GLAZE[(seed + i * 2 + (z > .5 ? 1 : 0)) % GLAZE.length]!, q = .1 + r() * .05, tall = .7 + r() * 1.1; for (let k = 0; k < (tall < 1 ? 3 : 1); k++) turned(s, [x + (r() - .5) * .03, top + k * q * .75, z], [[q * .6, 0], [q, q * tall * .5], [q * .95, q * tall], [q * .62, q * tall * 1.45], [q * .7, q * tall * 1.6], [q * .55, q * tall * 1.55], [q * .4, q * tall]], plain([c[0], c[1], c[2]], { wet: .7 }), 14); }
  if (what === 'rope') { for (let x = -W + .3, i = 0; x < W; x += .62, i++) s.at([x, top, .5], i * 40, () => coils(s, seed + i, 1 + (i + seed) % 3)); }
}
/** A stall under cloth: the kit's table and wares, two poles at its back that carry the kit's awning, a bulb. Its back is the origin, it sells to +z */
export function roofedStall(b: Block, o: { seed: number; wide: number; high?: number; reach?: number; cloth?: 'red' | 'teal' | 'rose'; lit?: boolean; /** its bulb hangs under a shade of tin */ tin?: boolean; ground: number; sells?: Wares; /** room for the seller between the poles at its back and the table, m */ behind?: number }): void {
  const s = b.walls, back = o.behind ?? 0, h = o.high ?? 2.75, W = o.wide / 2 + .12; { const sells = o.sells ?? 'fruit'; b.draw('stall', [0, 0, .06 + back], 0, { seed: o.seed, wide: o.wide, bare: sells !== 'fruit', pieces: sells === 'fruit' }); if (sells !== 'fruit') { s.at([0, 0, back], 0, () => wares(s, sells, o.wide, o.seed)); if (sells === 'grain') for (let i = 0; i < (back ? 2 : 3); i++) s.at(back ? [(i ? 1 : -1) * (o.wide / 2 + .32), 0, 1.05] : [-o.wide * .3 + i * o.wide * .3, 0, 1.36 + (i % 2) * .1], i * 50, () => openSack(s, o.seed + i)); if (sells === 'rope') for (let i = 0; i < 5; i++) { const x = -o.wide * .38 + i * o.wide * .19; s.tube([[x, h - .1, .1], [x + .02, h - .75, .13]], .03, ROPE, 5); turned(s, [x + .02, h - 1.1, .13], [[.13, 0], [.11, .14], [.03, .36]], STRAW, 8); } } } for (const x of [-W, W]) pole(s, [x, 0, .02], [x, h + .04, .02], .042, OLD); pole(s, [-W - .1, h - .06, .02], [W + .1, h - .06, .02], .036, BAMBOO); lash(s, [-W, h - .06, .02]); lash(s, [W, h - .06, .02]);
  // (the kit makes an awning's poles as long as it hangs over the block's own ground: `ground`, in the block's heights)
  s.at([0, 0, 0], 0, () => b.at([0, -o.ground, 0], 0, () => b.draw('awning', [0, h + o.ground, .05], 0, { seed: o.seed, wide: o.wide + .3, reach: o.reach ?? 1.6, cloth: o.cloth }))); const cool = o.tin && (o.sells ?? 'fruit') === 'fruit', glass: V3 = cool ? [.72, .92, 1] : [1, .78, .46];
  s.tube([[.2, h - .08, .1], [.25, h - .4, .7]], .006, IRON, 4); turned(s, [.25, h - .52, .7], [[0, 0], [.035, .01], [.045, .045], [.03, .08], [.014, .11]], { scan: 'plain', tint: glass, glow: .9 }, 8);
  // (a shade of tin keeps the light on the goods and off the paving; white over fruit, warm over what is cooked or dried)
  if (o.tin) { turned(s, [.25, h - .49, .7], [[.2, 0], [.205, .012], [.05, .13], [.02, .15]], { scan: 'metal-green', tint: [.75, .9, .8], grime: .5 }, 12); turned(s, [.25, h - .5, .7], [[.05, .1], [.195, .012]], plain([.8, .78, .7]), 12); }
  if (o.lit !== false) s.lamp({ at: [.25, h - .62, .75], colour: o.tin ? cool ? [.77, .9, .94] : [1, .78, .5] : WARM, power: o.tin ? o.sells === 'grain' ? 11 : cool ? 20 : 15 : 26, reach: o.tin ? 4.4 : 6.5, kind: 'lamp' });
}
