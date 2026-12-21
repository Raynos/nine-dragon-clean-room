// West Market in grey, by hand, from plan.ts. Read it side by side: the Arcade, the gate, the floor, the ramp, the steps and
// the terrace, the four sides. Walls of homes are text, a letter a window (Build.homes).
//
//            N  homes under Cloud Tower
//      shed   | tailors |  WELL   | homes
//      -------+---- Cloth Way ----+--------       the ring road goes round the ramp
//   shops |   ( the ramp and its )  | Goldfish | platform | line
//         |   (    open middle   )  |  Steps   |
//   cars  |---- the street, stalls and tables -- heart -- SIGN == Lantern Arcade == the Square
//            S  a low row, and the sun over it
import { Build, type Face, type P3, type Shade, type Span } from '../build';
import { EDGE, LINE, STOPS } from '../line';
import { trainGaps } from '../train-gaps';
import type { PlaceDef } from '../types';
import { ARCADE, ARCADE_LONG, AWNINGS, BAYS, BOOTHS, BOX, CARTS, COOKS, down, F, FISH, GROVES, HEART, LIFE, perches, POND, RAMP, rampAt, ROUNDS, SHED, SHOPS, SIGN, SOUTH, spots, STALLS, STEPS, T, TABLES, TANK, TAILORS, TERRACE, VEIN_GATE, VEIN_STAIR, WELL, YARD, YEE } from './plan';

const X = (at: number, out: 1 | -1): Face => ({ along: 'x', at, out }), Z = (at: number, out: 1 | -1): Face => ({ along: 'z', at, out });
const { x: [X0, X1], z: [Z0, Z1] } = BOX, TRACK = STOPS['west-market'].at[0];

/** `train`: one drawn at the platform, for a picture; `people`: grey figures on the places of plan.ts LIFE. The game has real ones */
export function buildMarket(o: { train?: boolean; people?: boolean } = {}): Build {
  const b = new Build();
  holds(b); arcade(b); gate(b); heart(b); floor(b); ramp(b); middle(b); veinGate(b); steps(b); terrace(b); line(b, !!o.train); well(b); fish(b); lanterns(b); north(b); west(b); south(b); yee(b); street(b); fill(b);
  if (o.people) for (const s of LIFE.spots) b.folk(s.at[0], s.at[1], s.at[2], s.doing === 'sit');
  return b;
}
export { spots };
export const place: PlaceDef = {
  id: 'west-market', name: 'West Market', zh: '西市',
  box: { min: [-240, 248, -20], max: [-44, 305, 95] }, build: () => buildMarket(),
  spawn: { at: down(60), yaw: 257 }, spots, perches,
  roads: [
    { id: 'lantern-arcade-west', name: 'Lantern Arcade', path: [down(ARCADE.built), down(ARCADE_LONG)], wide: ARCADE.wide },
    { id: 'market-street', name: 'Market Street', path: [[-145, F, 60], [-170, F, 66], [-214, F, 70], [-224, F, 70]], wide: 10 },
    { id: 'tinkers-row', name: 'Tinkers’ Row', path: [[-224, F, 70], [-224, F, 12]], wide: 12 },
    { id: 'cloth-way', name: 'Cloth Way', path: [[-224, F, 12], [-206, F, 14], [-168, F, 14]], wide: 8 },
    { id: 'steps-foot', name: 'Goldfish Steps', path: [[-168, F, 14], [-168, F, 60]], wide: 10 },
    { id: 'goldfish-steps', name: 'Goldfish Steps', path: [[-157, F, 58], [-157, STEPS.mid, 44], [-157, STEPS.mid, 38], [-157, T, 26], [-157, T, 20]], wide: 10 },
    { id: 'the-ramp', name: 'The Ramp', path: [[-178, F, 58], ...Array.from({ length: 19 }, (_, i) => rampAt((i / 18) * ROUNDS)), [RAMP.to, T, 22]], wide: RAMP.wide },
  ],
  courts: [{ id: 'fish-terrace', name: 'Goldfish Terrace', y: T, poly: [[-162, 8], [TERRACE.edge, 8], [TERRACE.edge, 55], [-154, 55], [-152, 26], [-162, 26]] }],
};

// ---------------------------------------------------------------- small things
/** a wall for the body only: the edge of what is built */
/** how high the Arcade's fences may be: the train crosses its mouth at 274 m */
const UNDER = 11;
const fence = (b: Build, p: P3, q: P3, high = 16): void => b.beam('mass', [p[0], p[1] + high / 2, p[2]], [q[0], q[1] + high / 2, q[2]], 0.3, high, { ghost: true });
/** a counter under a cloth. `s`: which way its front looks along z */
function stall(b: Build, x: number, y: number, z: number, s: 1 | -1, cloth: Shade, k: number, kind = 'stall', long = 4): void {
  b.mark({ kind, at: [x, y, z], yaw: s > 0 ? 0 : Math.PI, size: [long, 2.8, 2], id: `${kind} ${k}` }, () => {
    b.box('wood', [x - long / 2, x + long / 2], [y, y + 0.95], [z - 0.4, z + 0.4]);
    for (let i = 0; i < 4; i++) b.box((['red', 'plant', 'cloth', 'metal'] as const)[(i + k) % 4], [x - long / 2 + 0.1 + i * (long / 4), x - long / 2 - 0.05 + (i + 1) * (long / 4)], [y + 0.95, y + 1.15 + ((i * 7 + k) % 3) * 0.1], [z - 0.32, z + 0.32], { soft: true });
    for (const u of [-1, 1]) b.box('trim', [x + (u * long) / 2 - 0.04, x + (u * long) / 2 + 0.04], [y, y + 2.7], [z + s * 0.5 - 0.04, z + s * 0.5 + 0.04], { soft: true });
    b.beam(cloth, [x, y + 3.1, z - s * 1.4], [x, y + 2.7, z + s * 1.2], long + 0.5, 0.06, { soft: true }); b.drum('glow', x, [y + 2.1, y + 2.5], z + s * 0.7, 0.2, { soft: true });
  });
}
/** a concrete column of the car park, its foot painted red and white */
const column = (b: Build, x: number, z: number, y: number, r = 0.4): void => { b.box('slab', [x - r, x + r], [F, y], [z - r, z + r]); b.box('red', [x - r - 0.02, x + r + 0.02], [F, F + 1.3], [z - r - 0.02, z + r + 0.02], { soft: true }); b.box('pale', [x - r - 0.02, x + r + 0.02], [F + 1.3, F + 1.9], [z - r - 0.02, z + r + 0.02], { soft: true }); };
function tree(b: Build, x: number, z: number, s = 1, y: number = F): void { b.drum('slab', x, [y, y + 0.46], z, 1.46); b.drum('trim', x, [y + 0.46, y + 1.04], z, 1.2); b.drum('plant', x, [y + 1.04, y + 1.16], z, 1.05, { soft: true }); b.drum('wood', x, [y + 0.4, y + 3 * s], z, 0.18); b.box('plant', [x - 1.7 * s, x + 1.6 * s], [y + 2.6 * s, y + 4.1 * s], [z - 1.6 * s, z + 1.7 * s], { soft: true }); b.box('plant', [x - s, x + 1.1 * s], [y + 4 * s, y + 5 * s], [z - 1.1 * s, z + 0.9 * s], { soft: true }); }
/** roofs to hook up to; each lets you down on the ring road again */
function holds(b: Build): void {
  for (const [id, x] of [['a', -206.1], ['b', -184.1], ['c', -159]] as const) { b.lip(`market-south-${id}`, [x, SOUTH.roof, SOUTH.z], [0, 1], 1.8); b.hop([x, SOUTH.roof, SOUTH.z], [0, 1], F + 3.6); }
  for (const [id, z] of [['a', 31], ['b', 50]] as const) b.lip(`market-shops-${id}`, [SHOPS.x[1], SHOPS.roof, z], [-1, 0], 1.8);
  b.lip('market-tailors', [-194.8, TAILORS.roof, TAILORS.z], [0, -1], 1.8); b.hop([-194.8, TAILORS.roof, TAILORS.z], [0, -1], F + 3.6);
  b.lip('market-terrace', [-162, T, 13], [1, 0], 2);
}

// ---------------------------------------------------------------- the Arcade, from where the Square leaves it
function arcade(b: Build): void {
  const from = ARCADE.built + 5, to = ARCADE_LONG + 1.5, half = 4.2;
  const lie = (p: number, q: number, s: number, w: number, y0: number, y1: number, shade: Shade, how = {}): void => b.beam(shade, down(p, s, (y0 + y1) / 2), down(q, s, (y0 + y1) / 2), w, y1 - y0, how);
  lie(from, to, 0, 9, -1.6, 0, 'floor');
  for (let d = from + 2; d < to - 4; d += 8) lie(d, d + 0.14, 0, 8.4, 0, 0.02, 'slab', { soft: true });
  // north side: one rail. South side: open at each bay
  b.rail(down(ARCADE.built + 2, -half), down(ARCADE_LONG - 1, -half)); fence(b, down(ARCADE.built + 3, -half), down(ARCADE_LONG - 0.4, -half), UNDER);
  let at = ARCADE.built + 2;
  for (const [p, q] of [...BAYS, [ARCADE_LONG - 1, ARCADE_LONG - 1] as Span]) { b.rail(down(at, half), down(p, half)); fence(b, down(at, half), down(p, half), UNDER); at = q; }
  BAYS.forEach(([p, q], i) => {
    lie(p, q, half + 2.2, 4.6, -1.2, 0, 'floor'); for (const [u, v] of [[[p, half], [p, 8.6]], [[p, 8.6], [q, 8.6]], [[q, 8.6], [q, half]]] as const) { b.rail(down(u[0], u[1]), down(v[0], v[1])); fence(b, down(u[0], u[1]), down(v[0], v[1])); }
    // a lantern seller against the sky
    const m = (p + q) / 2, [x, , z] = down(m + (i % 2 ? 2 : -2), 7.2); b.mark({ kind: 'lantern-stall', at: [x, F, z], yaw: Math.PI, size: [4, 3.2, 1.4], id: `arcade lanterns ${i}` }, () => { b.box('wood', [x - 1.6, x + 1.6], [F, F + 0.95], [z - 0.35, z + 0.35]); for (const u of [-1.8, 1.8]) b.box('red', [x + u - 0.06, x + u + 0.06], [F, F + 3], [z - 0.06, z + 0.06], { soft: true }); b.box('red', [x - 2, x + 2], [F + 2.9, F + 3.1], [z - 0.6, z + 0.6], { soft: true }); [-1.3, -0.5, 0.4, 1.2].forEach((u, k) => b.drum(k % 2 ? 'glow' : 'gold', x + u, [F + 2.1, F + 2.8], z, 0.3, { soft: true })); });
    // (and a bench beside it, to look down from)
    const [bx, , bz] = down(m + (i % 2 ? -2.6 : 2.6), 7.4); b.box('wood', [bx - 1.1, bx + 1.1], [F, F + 0.46], [bz - 0.25, bz + 0.25]);
  });
  // legs, where it crosses open air
  for (const d of [76, 92, 112, 128]) for (const s of [-3.4, 3.4]) { const [x, , z] = down(d, s); b.box('slab', [x - 0.6, x + 0.6], [236, F - 1.6], [z - 0.6, z + 0.6], { soft: true }); }
}
/** under the line: the car park's own gate, and the sign turning past it */
function gate(b: Build): void {
  const x = -146.4;
  b.mark({ kind: 'gate', at: [x, F, 60.4], yaw: Math.PI / 2, size: [1.4, 9, 13], id: 'market-gate' }, () => {
    for (const z of [54.6, 66.4]) { b.box('slab', [x - 0.8, x + 0.8], [F, F + 9], [z - 0.8, z + 0.8]); for (let i = 0; i < 4; i++) b.box(i % 2 ? 'pale' : 'red', [x - 0.83, x + 0.83], [F + i * 0.8, F + (i + 1) * 0.8], [z - 0.83, z + 0.83], { soft: true }); }
    // (its roof's tails turn up by a storey's half: under the terrace's deck, not through it)
    b.box('slab', [x - 0.6, x + 0.6], [F + 8.2, F + 9], [54, 67]); for (const [z, c] of [[57.4, 'red'], [60.5, 'gold'], [63.6, 'red']] as const) b.box(c, [x + 0.6, x + 0.7], [F + 8.25, F + 8.95], [z - 1, z + 1], { soft: true });
  });
}
/** the heart of the market (plan.ts SIGN): the turning sign on its mast, and the great round tank of goldfish at its foot */
function heart(b: Build): void {
  const { at: [sx, sy, sz], r, high } = SIGN, y0 = sy - high / 2, y1 = sy + high / 2;
  b.mark({ kind: 'turning-sign', at: [sx, y0, sz], yaw: Math.PI / 2, size: [2 * r, high, 2 * r], id: 'gau-lung-sing' }, () => {
    b.drum('trim', sx, [y0 + 0.3, y1 - 0.3], sz, r, { soft: true }); for (const [a, c] of [[y0, y0 + 0.3], [y1 - 0.3, y1]]) b.drum('jade', sx, [a, c], sz, r + 0.2, { soft: true });
    for (const s of [-1, 1]) { b.box('jade', [sx + s * (r + 0.02) - 0.06, sx + s * (r + 0.02) + 0.06], [y0 + 1.2, y1 - 1.2], [sz - 1.7, sz + 1.7], { soft: true }); b.box('jade', [sx - 1.7, sx + 1.7], [y0 + 1.2, y1 - 1.2], [sz + s * (r + 0.02) - 0.06, sz + s * (r + 0.02) + 0.06], { soft: true }); }
    b.drum('trim', sx, [y1, y1 + 1.4], sz, 0.3, { soft: true });
  });
  b.drum('red', sx, [F, y0], sz, 0.34); for (let i = 1; i < 4; i++) b.drum('gold', sx, [F + i * 2.6, F + i * 2.6 + 0.18], sz, 0.42, { soft: true });
  b.drum('red', sx, [y0 - 0.5, y0], sz, 1.3, { soft: true });
  const t = TANK.r, top = F + TANK.high, k = t / Math.SQRT2;
  b.mark({ kind: 'great-tank', at: [sx, F, sz], yaw: Math.PI / 2, size: [2 * t, TANK.high, 2 * t], id: 'great-tank' }, () => {
    b.drum('slab', sx, [F, F + 0.6], sz, t, soft); b.drum('cold', sx, [F + 0.6, top - 0.14], sz, t - 0.16, soft); b.drum('gold', sx, [top - 0.14, top], sz, t - 0.04, soft);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * Math.PI; b.drum('gold', sx + Math.sin(a) * (t - 0.12), [F + 0.6, top - 0.14], sz + Math.cos(a) * (t - 0.12), 0.05, soft); }
    // the fish, as big as a hand and bigger, round and round
    for (let i = 0; i < 18; i++) { const a = i * 2.4, y = F + 0.95 + ((i * 7) % 11) * 0.11, c: P3 = [sx + Math.sin(a) * (t - 0.14), y, sz + Math.cos(a) * (t - 0.14)], w = 0.16 + (i % 3) * 0.05, u: P3 = [Math.cos(a) * w, 0, -Math.sin(a) * w]; b.beam(i % 4 ? 'ember' : 'gold', [c[0] - u[0], c[1], c[2] - u[2]], [c[0] + u[0], c[1] + 0.03, c[2] + u[2]], 0.05, w * 0.9, soft); }
    // (what the body meets: two squares that a round of this size holds)
    b.box('slab', [sx - k, sx + k], [F, top], [sz - k, sz + k], { ghost: true }); b.box('slab', [sx - k, sx + k], [F, top], [sz - k, sz + k], { ghost: true, rot: { x: 0, y: Math.sin(Math.PI / 8), z: 0, w: Math.cos(Math.PI / 8) } });
  });
}

// ---------------------------------------------------------------- the floor: one level, whole but for the well
function floor(b: Build): void {
  b.plate('floor', [X0 - 1, X1 + 0.6], F, [Z0, Z1 + 1], 1.6, [[WELL.x, WELL.z], [VEIN_STAIR.x, VEIN_STAIR.z]]);
  b.mark({ kind: 'closed', at: [-187.6, F, 34.6], yaw: 0, size: [4.8, 0.1, 10.2], id: 'dragon-vein' }, () => b.plate('floor', VEIN_STAIR.x, F, VEIN_STAIR.z, 1.6));
  b.box('slab', [-240, X1 + 0.6], [F - 1.6, F - 0.05], [Z1 + 1, 95], { soft: true }); b.box('slab', [X1 + 0.6, -139], [F - 1.6, F - 0.05], [Z0, 95], { soft: true }); b.box('slab', [-240, X0 - 1], [F - 1.6, F - 0.05], [Z0, Z1 + 1], { soft: true });
  for (let x = X0 + 8; x < X1; x += 12) b.box('slab', [x - 0.06, x + 0.06], [F, F + 0.032], [10, Z1], { soft: true });
  // a car park's painted lines along the street, and arrows round the ramp
  for (const [p, q] of [[[-147, 57.2], [-168, 62]], [[-147, 64.8], [-168, 71]]] as const) b.beam('ochre', [p[0], F + 0.02, p[1]], [q[0], F + 0.02, q[1]], 0.16, 0.03, { soft: true });
  for (const z of [67.6, 80]) b.box('ochre', [-216, -182], [F, F + 0.034], [z - 0.08, z + 0.08], { soft: true });
  for (const x of [-218.6, -229.4]) b.box('ochre', [x - 0.08, x + 0.08], [F, F + 0.034], [12, 62], { soft: true });
}

// ---------------------------------------------------------------- the ramp
function ramp(b: Build): void {
  const N = 54, wide = RAMP.wide, inner = RAMP.r - wide / 2 + 0.1, outer = RAMP.r + wide / 2 - 0.1;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * ROUNDS, a1 = ((i + 1) / N) * ROUNDS, p = rampAt(a0), q = rampAt(a1), k = 0.13, lap = (u: P3, v: P3, y = 0): P3 => [u[0] - (v[0] - u[0]) * k, u[1] - (v[1] - u[1]) * k + y, u[2] - (v[2] - u[2]) * k];
    b.beam('floor', lap(p, q, -0.25), lap(q, p, -0.25), wide, 0.5);
    b.beam('ochre', [p[0], p[1] + 0.02, p[2]], [q[0], q[1] + 0.02, q[2]], 0.14, 0.03, { soft: i % 2 === 0, ghost: i % 2 === 1 });
    // solid underneath while nobody could stand there
    const high = (p[1] + q[1]) / 2 - F - 0.4; if (high > 0.05 && high < 2.6) b.beam('wall', lap([p[0], F + high / 2, p[2]], [q[0], F + high / 2, q[2]]), lap([q[0], F + high / 2, q[2]], [p[0], F + high / 2, p[2]]), wide - 0.1, high);
    if (q[1] > F + 0.6) for (const r of [inner, outer]) b.rail(rampAt(a0, r), rampAt(a1, r), { gap: 4, shade: 'red' });
  }
  // columns, a ring inside and a ring outside, up to the highest turn over them
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI, top = rampAt(a + 2 * Math.PI <= ROUNDS + 0.01 ? a + 2 * Math.PI : a)[1] - 0.45; if (top > F + 1) for (const r of [RAMP.r - wide / 2 - 0.3, RAMP.r + wide / 2 + 0.3]) { const [x, , z] = rampAt(a, r); column(b, x, z, top, 0.35); } }
  // and straight on to the terrace
  const [x0, y0, z] = rampAt(ROUNDS), side: Span = [z - wide / 2, z + wide / 2];
  b.ramp('x', x0 - 0.4, RAMP.to + 0.1, y0 - 0.02, T, side, 0.5); for (const s of [side[0] + 0.1, side[1] - 0.1]) b.rail([x0, y0, s], [RAMP.to, T, s], { gap: 4, shade: 'red' });
  for (const x of [-186, -174]) for (const s of side) column(b, x, s, F + 9.8, 0.35);
  // its mouth: the way up, painted on the column beside it
  b.box('sign', [-184.2, -183.9], [F + 3.2, F + 5], [51, 55], { soft: true }); b.box('gold', [-183.9, -183.85], [F + 3.6, F + 4.6], [52.2, 53.8], { soft: true });
}
/** the way on down to Dragon Vein, under the ramp: a roller door, plainly shut, with a board on it. It goes when the Vein is built. */
function veinGate(b: Build): void {
  const { a, at } = VEIN_GATE, out = [Math.sin(a), -Math.cos(a)] as const, p = (u: number, v: number, w = 0): P3 => [at[0] - out[1] * u + out[0] * w, at[1] + v, at[2] + out[0] * u + out[1] * w];
  b.mark({ kind: 'closed', at: p(0, 0, 0.2), yaw: Math.atan2(out[0], out[1]), size: [5, 2.3, 0.4], id: 'dragon-vein' }, () => {
    b.beam('metal', p(-2.3, 1.05, 0.1), p(2.3, 1.05, 0.1), 0.2, 2.1); for (let i = 0; i < 6; i++) b.beam('trim', p(-2.3, 0.3 + i * 0.34, 0.21), p(2.3, 0.3 + i * 0.34, 0.21), 0.04, 0.04, { soft: true });
    for (const u of [-2.45, 2.45]) b.beam('ochre', p(u - 0.15, 1.1, 0.15), p(u + 0.15, 1.1, 0.15), 0.4, 2.2); b.beam('red', p(-2.6, 0.95, 0.28), p(2.6, 0.95, 0.28), 0.1, 0.2, { soft: true });
    b.beam('sign', p(-1, 1.5, 0.3), p(1, 1.5, 0.3), 0.08, 0.7, { soft: true });
  });
}
/** inside the ramp: open to the sky, a great lantern over tables */
function middle(b: Build): void {
  const { x, z } = RAMP;
  b.mark({ kind: 'great-lantern', at: [x, F + 5, z], yaw: 0, size: [5, 5, 5], id: 'great-lantern' }, () => { b.drum('red', x, [F + 5.6, F + 9.2], z, 2.4, { soft: true }); b.drum('gold', x, [F + 5.2, F + 5.6], z, 1.4, { soft: true }); b.drum('gold', x, [F + 9.2, F + 9.6], z, 1.4, { soft: true }); for (const k of [0, 0.25, 0.5, 0.75, 1]) { const p = rampAt(2 * Math.PI + k * Math.PI, RAMP.r - 4); b.beam('rail', [x, F + 9.6, z], [p[0], p[1] + 1, p[2]], 0.05, 0.05, { soft: true }); } });
  b.drum('slab', x, [F, F + 0.03], z, 6, { soft: true }); b.drum('red', x, [F, F + 0.04], z, 2.6, { soft: true });
}

// ---------------------------------------------------------------- Goldfish Steps and the terrace
function steps(b: Build): void {
  const side: Span = [STEPS.x[0], STEPS.x[1]], { foot, landing: [l0, l1], mid, top } = STEPS;
  b.mark({ kind: 'stair', at: [-157, F, foot], yaw: 0, size: [10, T - F, foot - top], id: 'goldfish-steps' }, () => {
    b.stair('z', foot, l0, F, mid, side, { rails: 'both', railShade: 'red', solid: F }); b.box('floor', side, [F, mid], [l1, l0]); b.stair('z', l1, top, mid, T, side, { rails: 'low', railShade: 'red', solid: F });
    b.rail([side[0] + 0.06, mid, l1], [side[0] + 0.06, mid, l0], { shade: 'red' });
    // (nobody goes under the flights)
    for (const [z0, z1, y0, y1] of [[foot, l0, F, mid], [l1, top, mid, T]]) for (let i = 1; i < 8; i++) { const y = y0 + ((y1 - y0) * i) / 8 - 0.5; if (y > F + 0.2) b.box('wall', side, [F, y], [z1, z0 + ((z1 - z0) * i) / 8], { ghost: true }); }
  });
  b.rail([side[1] - 0.06, mid, 50], [side[1] - 0.06, mid, l0], { shade: 'red' });
  // red awnings over the sellers: the other way up, a double jump at a time
  for (const [z, y, long] of AWNINGS) b.mark({ kind: 'red-roof', at: [side[0] - 1.25, y, z], yaw: -Math.PI / 2, size: [long, 0.1, 2.5], id: `red roof ${z}` }, () => {
    b.beam('red', [side[0] - 0.02, y - 0.04, z], [side[0] - 2.5, y - 0.12, z], long, 0.08); b.box('red', [side[0] - 2.54, side[0] - 2.48], [y - 0.5, y - 0.14], [z - long / 2, z + long / 2], soft);
    for (const u of [0.1 - long / 2, long / 2 - 0.1]) { b.box('trim', [side[0] - 2.46, side[0] - 2.38], [F, y - 0.16], [z + u - 0.04, z + u + 0.04], soft); if (y > F + 6) b.box('trim', [side[0] - 0.12, side[0] - 0.04], [F, y - 0.1], [z + u - 0.04, z + u + 0.04], soft); }
  });
  // goldfish sellers up its sunny side: tanks stacked against the steps, bags of fish on a line
  for (let i = 0; i < 5; i++) { const z = 48.6 - i * 4.6; b.mark({ kind: 'fish-tanks', at: [side[0] - 0.5, F, z], yaw: -Math.PI / 2, size: [3.8, 2.4, 1], id: `fish ${i}` }, () => { b.box('wood', [side[0] - 1, side[0]], [F, F + 0.7], [z - 1.9, z + 1.9]); for (const y of [0.75, 1.6]) if (F + y + 0.7 < mid) for (const u of [-1, 1]) { b.box('cold', [side[0] - 0.9, side[0] - 0.05], [F + y, F + y + 0.7], [z + u - 0.85, z + u + 0.85]); b.box('ember', [side[0] - 0.93, side[0] - 0.9], [F + y + 0.25, F + y + 0.4], [z + u - 0.4, z + u - 0.1], { soft: true }); } }); }
}
function terrace(b: Build): void {
  const { z: [z0, z1], strip, edge, quiet: [q0, q1], quietX } = TERRACE, w = STEPS.x[0];
  // what it stands on: homes, solid
  b.box('mass', [w + 0.7, edge - 0.7], [F, T - 0.5], [z0, z1]); b.box('mass', [strip + 0.02, edge - 0.7], [F, T - 0.5], [z1, q0 - 0.7]);
  b.box('floor', [w, edge], [T - 0.5, T], [z0, z1]); b.box('floor', [strip, edge], [T - 0.5, T], [z1, q0]); b.box('floor', [quietX, edge], [T - 0.5, T], [q0, q1]); b.box('red', [quietX, edge], [T - 0.9, T - 0.5], [q1 - 0.3, q1]);
  b.homes(Z(w, -1), [z0, z1], F, ['wBwPw', 'BwLwB', 'TDTsT'], { back: 0.7, to: T - 0.5, seed: 601, tint: 'amber', shade: 'ochre' });
  b.homes(X(q0, 1), [strip, edge], F, ['wBw', 'PwC', 'TDT'], { back: 0.7, to: T - 0.5, seed: 602, tint: 'amber', shade: 'blush' });
  b.homes(Z(edge, 1), [Z0, q0], F, ['wBwPwtwBwCwwBwPw', 'PwCwBwSwPwXwBwCw', 'BwPwXwBwSwPwCwBw'], { back: 0.7, to: T - 0.5, seed: 603, tint: 'amber', shade: 'mint' });
  // homes at its north end, two storeys over it: Mr. Guo's door
  b.box('mass', [WELL.x[1] + 0.7, edge - 0.7], [F, T + 7], [Z0, z0 - 0.7]); b.homes(X(z0, 1), [WELL.x[1], edge], T, ['BwPwB', 'TDwTD'], { back: 0.7, h: 3.5, seed: 604, tint: 'amber', shade: 'pale' }); b.homes(Z(WELL.x[1], -1), [Z0, z0], 246, ['wBwPwB', 'PwXwCw', 'BwPwSw', 'wCwBwP', 'SwBwPw', 'BwPwXw', 'PwCwBw', 'wBwSwP', 'BwPwCw'], { back: 0.7, to: T + 7, seed: 605, tint: 'amber', shade: 'wall' });
  b.box('metal', [WELL.x[1] - 0.2, edge + 0.2], [T + 7, T + 7.2], [Z0, z0 + 0.3]);
  // rails: round it all but the two ways up and the platform's edge
  const r = { shade: 'red' } as const;
  b.rail([w + 0.06, T, z0], [w + 0.06, T, 18], r); b.rail([strip + 0.06, T, z1], [strip + 0.06, T, q0], r); b.rail([quietX + 0.06, T, q0], [quietX + 0.06, T, q1], r); b.rail([quietX, T, q0 + 0.06], [strip, T, q0 + 0.06], r); b.rail([quietX, T, q1 - 0.06], [edge, T, q1 - 0.06], r);
  trainGaps(b, { edge, off: -1, y: T, run: [22.2, 50.5], mid: STOPS['west-market'].at[2], id: 'trains' });
  b.rail([edge - 0.5, T, 13], [edge - 0.5, T, 22.2], r); // (further in: the cars swing out as they leave the bend)
  for (const [p, q] of [[z0, 13], [50.5, q1]]) b.rail([edge - 0.3, T, p], [edge - 0.3, T, q], r); // (in from the edge: the train's corner comes by)
  // the platform: a line along its edge, a roof on posts, its name
  b.box('ochre', [edge - 0.5, edge - 0.2], [T, T + 0.02], [13, 50.5], { soft: true }); b.box('metal', [edge - 4, edge + 0.4], [T + 4, T + 4.2], [20, 46]); for (const z of [21, 29, 37, 45]) { b.box('red', [edge - 3.8, edge - 3.5], [T, T + 4], [z - 0.15, z + 0.15]); b.drum('glow', edge - 2, [T + 3.2, T + 3.8], z, 0.24, { soft: true }); }
  // (and up on to it by the hook: from there it is a step down to the roof of a train)
  b.hook('market-platform-roof', [edge - 4.4, T + 4.7, 25], [edge - 2.8, T + 4.2, 25]);
  b.mark({ kind: 'sign', at: [edge - 4, T, 33], yaw: -Math.PI / 2, size: [6, 1.1, 0.2], id: 'market-platform' }, () => b.sign(Z(edge - 4, -1), [30.6, 35.4], [T + 2.6, T + 3.95], [0, 0.16]));
  for (const z of [33, 41]) b.box('wood', [strip + 0.24, strip + 0.84], [T, T + 0.46], [z - 1.4, z + 1.4]);
  // flowers for sale before the homes; and at the quiet end a bench, and a bare arm for a lantern
  for (const x of [-148.4, -152.4]) b.mark({ kind: 'flower-stand', at: [x, T, 12], yaw: 0, size: [3, 1.5, 1], id: `flowers ${x}` }, () => { b.box('wood', [x - 1.5, x + 1.5], [T, T + 0.7], [11.5, 12.5]); for (const u of [-1.05, -0.35, 0.35, 1.05]) b.box('plant', [x + u - 0.3, x + u + 0.3], [T + 0.7, T + 1.35], [11.65, 12.35], { soft: true }); });
  b.box('wood', [-147.6, -145.4], [T, T + 0.46], [q0 + 0.5, q0 + 1]); b.box('wood', [-152.6, -152.4], [T, T + 3.6], [q1 - 0.5, q1 - 0.3]); b.box('wood', [-152.6, -152.4], [T + 3.4, T + 3.6], [q1 - 0.5, q1 + 1.4], { soft: true });
}
const soft = { soft: true } as const;
/** the goldfish: what the steps are named for, and where a lantern is hung. A row of paper ribs, so that it is a fish from every side */
function fish(b: Build): void {
  const { at: [x, y, z], long, turn } = FISH, c = Math.cos(turn), s = Math.sin(turn), p = (u: number, v: number, w = 0): P3 => [x + c * u - s * w, y + v, z + s * u + c * w], n = 14;
  b.mark({ kind: 'big-goldfish', at: [x, T, z], yaw: -turn, size: [long + 2.4, 8, 1.4], id: 'big-goldfish' }, () => {
    b.box('red', [x - 0.12, x + 0.12], [T, y - 0.9], [z - 0.12, z + 0.12]);
    // the body: blunt at the head, which looks west, thin at the tail
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, k = Math.sqrt(Math.sin(Math.PI * Math.pow(t, 0.72))), u = (t - 0.5) * long, d = long / n / 2; b.beam('glow', p(u - d, 0), p(u + d, 0), 1.3 * k, 2.5 * k, soft); if (i % 3 === 2) b.beam('gold', p(u + d - 0.04, 0), p(u + d + 0.04, 0), 1.36 * k, 2.58 * k, soft); }
    // the tail in two sails, a fin on the back and one below
    for (const v of [1, -1]) for (let i = 0; i < 4; i++) { const u = long / 2 - 0.25 + i * 0.48; b.beam(i === 3 ? 'gold' : 'glow', p(u, v * (0.1 + i * 0.34)), p(u + 0.5, v * (0.1 + i * 0.34 + 0.2)), 0.16, 0.5 + i * 0.24, soft); }
    for (let i = 0; i < 4; i++) b.beam('gold', p(-0.9 + i * 0.5, 1.35 + (i === 1 || i === 2 ? 0.2 : 0)), p(-0.4 + i * 0.5, 1.35 + (i === 1 ? 0.25 : i === 2 ? 0.1 : 0)), 0.12, 0.8 - i * 0.12, soft);
    b.beam('gold', p(0.1, -1.4), p(0.8, -1.6), 0.12, 0.6, soft);
    for (const w of [-1, 1]) { b.beam('tube', p(-1.65, 0.4, w * 0.4), p(-1.65, 0.4, w * 0.62), 0.62, 0.62, { drum: true, soft: true }); b.beam('dark', p(-1.7, 0.4, w * 0.6), p(-1.7, 0.4, w * 0.67), 0.32, 0.32, { drum: true, soft: true }); }
  });
}
/** a board on one post, turned: its name, and beside it an arrow up or down. `back`: what it says to whoever comes the other way */
function board(b: Build, id: string, [x, y, z]: P3, [nx, nz]: readonly [number, number], w: number, h: number, arrow: 1 | -1, back: string): void {
  const at = (r: number, v: number, out = 0): P3 => [x + nz * r + nx * out, y + v, z - nx * r + nz * out], a = h * 0.8, r = w / 2 + a / 2, s = h * 0.3, t = h * 0.12;
  b.mark({ kind: 'name-board', at: [x, y - h / 2, z], yaw: Math.atan2(nx, nz), size: [w, h, 0.2], id }, () => {
    b.beam('sign', at(-w / 2, 0), at(w / 2, 0), 0.12, h, soft); b.beam('red', at(w / 2, 0), at(w / 2 + a, 0), 0.14, h, soft);
    for (const [p, q] of [[0, -s], [-s * 0.8, s * 0.1], [s * 0.8, s * 0.1]]) b.beam('gold', at(r + p, q * arrow, 0.1), at(r, s * arrow, 0.1), 0.05, t, soft);
  });
  b.mark({ kind: 'name-board', at: at(0, -h / 2, -0.16), yaw: Math.atan2(-nx, -nz), size: [w, h, 0.2], id: back }, () => b.beam('sign', at(-w / 2, 0, -0.16), at(w / 2, 0, -0.16), 0.12, h, soft));
}
/** Red lanterns from the train down to Yee's: along the platform's roof, through a gate just under the head of the steps (at the head itself it would stand before the goldfish), down both sides of them */
function lanterns(b: Build): void {
  const { x: [x0, x1], foot, landing: [l0, l1], mid, top } = STEPS, w = x0 + 0.3, e = x1 - 0.2, g = top + 2.9, edge = TERRACE.edge, c: P3 = [x1 + 0.1, T, top + 0.3];
  const string = (p: P3, q: P3, k: number): void => {
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / 1.5)); b.beam('rail', p, q, 0.04, 0.04, soft);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, [x, y, z] = [0, 1, 2].map((j) => p[j] + (q[j] - p[j]) * t); b.drum((i + k) % 3 === 2 ? 'gold' : 'red', x, [y - 0.82, y - 0.12], z, 0.3, soft); }
  };
  b.mark({ kind: 'night-gate', at: [(x0 + x1) / 2, T - 1.5, g], yaw: 0, size: [10, 6.9, 0.5], id: 'night-market' }, () => {
    for (const x of [w, e]) b.box('red', [x - 0.12, x + 0.12], [T - 2, T + 4.4], [g - 0.12, g + 0.12]);
    b.box('red', [x0 - 0.3, x1 + 0.2], [T + 3.9, T + 4.2], [g - 0.18, g + 0.18], soft); b.box('sign', [-159.6, -154.4], [T + 1.9, T + 3.9], [g - 0.08, g + 0.04], soft);
  });
  // (and up the steps it says where they lead)
  b.mark({ kind: 'name-board', at: [-157, T + 1.9, g + 0.14], yaw: 0, size: [5.2, 2, 0.1], id: 'trains@gate' }, () => b.box('sign', [-159.6, -154.4], [T + 1.9, T + 3.9], [g + 0.1, g + 0.18], soft));
  const posts = (x: number): P3[] => [[x, T + 4.2, g], [x, mid + 5, l1], [x, mid + 4.6, l0], [x, F + 6.4, foot]];
  for (const [i, x] of [w, e].entries()) { const p = posts(x), y = [T, mid, mid, F]; p.forEach((a, k) => { if (k) b.box('red', [x - 0.07, x + 0.07], [y[k], a[1]], [a[2] - 0.07, a[2] + 0.07], soft); if (k < 3) string(a, p[k + 1], k + i); }); string(p[3], [YEE.x + 7, F + 6.4, 60.6], i); }
  string([edge - 3.65, T + 3.95, 45], [edge - 3.65, T + 3.95, 29], 0); string([edge - 3.65, T + 3.95, 29], [c[0], T + 5.3, c[2]], 1); string([c[0], T + 5.3, c[2]], [e, T + 4.2, g], 2);
  // at the rail's end, over the corner where the steps begin: to whoever gets off the train
  board(b, 'night-market', [c[0] - 0.15, T + 3.75, c[2] - 0.15], [Math.SQRT1_2, Math.SQRT1_2], 2.6, 1.3, -1, 'trains@corner'); b.box('red', [c[0] - 0.3, c[0] - 0.16], [T, T + 5.4], [c[2] - 0.3, c[2] - 0.16], soft);
  // what they are called, beside their foot and not over it (whoever climbs looks up the steps, not at a board): to whoever comes from the lanterns
  board(b, 'goldfish-sign', [x0 - 2.6, F + 4.3, 54.2], [-Math.SQRT1_2, Math.SQRT1_2], 3.2, 1.4, 1, 'night-market@foot'); b.box('red', [x0 - 2.5, x0 - 2.36], [F, F + 5], [53.94, 54.08]);
}
/** the monorail past the platform, and on over the Arcade's mouth */
function line(b: Build, train: boolean): void {
  const low = 1.2, from = LINE.findIndex((p) => p[0] === -97);
  for (let i = from; i + 1 < LINE.length; i++) { const p = LINE[i], q = LINE[i + 1]; b.beam('metal', [p[0], p[1] - low / 2, p[2]], [q[0], q[1] - low / 2, q[2]], 1.2, low, { soft: true }); }
  // (felt a hand lower than it is seen: whoever stands on the middle line of a car must stand on the car)
  b.box('metal', [TRACK - 0.6, TRACK + 0.6], [T - low, T - 0.3], [10, 54], { ghost: true });
  // (who steps off the edge stands on the maintenance deck beside the beam, and hops out)
  b.box('slab', [TRACK - EDGE - 0.1, TRACK + 2.3], [T - low - 0.3, T - low], [8, 55.6]); fence(b, [TRACK + 2.3, T - low, 11], [TRACK + 2.3, T - low, 55.6], 12);
  for (const z of [-2, 8, 51, 76]) b.box('slab', [TRACK + (z > 50 ? 1.6 : -0.6), TRACK + (z > 50 ? 2.8 : 0.6)], [246, T - low], [z - 0.6, z + 0.6], { soft: true });
  const car = (z: number): void => { b.box('red', [TRACK - 1.25, TRACK + 1.25], [T + 0.1, T + 1.4], [z - 4.4, z + 4.4], { soft: true }); b.box('cold', [TRACK - 1.2, TRACK + 1.2], [T + 1.4, T + 2.4], [z - 4.3, z + 4.3], { soft: true }); b.box('cloth', [TRACK - 1.25, TRACK + 1.25], [T + 2.4, T + 2.9], [z - 4.4, z + 4.4], { soft: true }); };
  if (train) { car(28.3); car(37.7); }
}

// ---------------------------------------------------------------- the Vein Well and the north side
function well(b: Build): void {
  const { x: [x0, x1], z: [z0, z1] } = WELL, rows = ['wBwPwB', 'PwXwCw', 'BwPwSw', 'wCwBwP'];
  b.homes(X(z1, -1), [x0, x1], 246, rows.map((r) => r + r), { back: 1, to: F - 1.6, seed: 611, tint: 'red' }); b.homes(Z(x0, 1), [z0, z1], 246, rows, { back: 1, to: F - 1.6, seed: 612, tint: 'red' });
  b.rail([x0, F, z1 + 0.1], [x1, F, z1 + 0.1], { shade: 'red' }); for (const [p, q] of [[[x0, z0], [x0, z1]], [[x1, z0], [x1, z1]], [[x0, z0], [x1, z0]]] as const) fence(b, [p[0], F, p[1]], [q[0], F, q[1]], 40);
  // (nobody goes in by the rail until Dragon Vein is there; then its steam puts you down here)
  b.mark({ kind: 'closed', at: [(x0 + x1) / 2, F, z1], yaw: Math.PI, size: [x1 - x0, 1, 0.3], id: 'dragon-vein' }, () => fence(b, [x0, F, z1], [x1, F, z1], 40));
  b.mark({ kind: 'closed', at: [-175, 184, z0 + 6], yaw: 0, size: [20, 70, 3], id: 'dragon-vein' }, () => { for (const x of [-184, -175, -166]) b.drum('red', x, [184, F - 3], z0 + 6, 1.4, { soft: true }); }); b.marks.push({ kind: 'steam', at: [-175, F - 10, -5], yaw: 0, id: 'well-steam' });
}
function north(b: Build): void {
  // the tailors' houses, and cloth from their roofs to the ramp
  const { x: [x0, x1], z, roof } = TAILORS;
  b.box('mass', [x0, x1 - 0.7], [F, roof - 0.2], [Z0, z - 0.7]); b.homes(X(z, 1), [x0, x1], F, ['BwPwB', 'TDTsT'], { back: 0.7, to: roof - 0.2, seed: 621, tint: 'amber', shade: 'blush' }); b.homes(Z(x1, 1), [Z0, z], F, ['wBwPwB', 'wwCwww'], { back: 0.7, to: roof - 0.2, seed: 622, tint: 'amber', shade: 'blush' });
  b.box('metal', [x0, x1 + 0.1], [roof - 0.2, roof], [Z0, z + 0.3]); fence(b, [x0, roof, Z0 + 0.4], [x1, roof, Z0 + 0.4]); b.rail([x1, roof, Z0], [x1, roof, z]); b.rail([x0, roof, z + 0.2], [x1, roof, z + 0.2]); b.tank(-203, roof, -12, 1, 1.8);
  (['red', 'ochre', 'mint', 'red', 'pale'] as Shade[]).forEach((c, i) => { const x = -204.5 + i * 5; b.mark({ kind: 'canopy', at: [x, F + 5.6, 12.6], yaw: 0, size: [3.4, 0.1, 9], id: `cloth ${i}` }, () => { b.beam(c, [x, roof - 0.5, z], [x, F + 5.4, 12.5], 3.4, 0.05, { soft: true }); b.beam(c, [x, F + 5.4, 12.5], [x, F + 6.4, 17.2], 3.4, 0.05, { soft: true }); }); });
  for (const x of [-203, -197.5, -192.5]) stall(b, x, F, 9.6, 1, 'red', 40 - x, 'tailor');
  // the engine shed: a yard with a wide gate, half of it under a roof
  const s = SHED; b.box('wall', [s.x[0], s.gate[0]], [F, F + 5], [s.z[1] - 0.5, s.z[1]]); b.box('wall', [s.gate[1], s.x[1]], [F, F + 5], [s.z[1] - 0.5, s.z[1]]);
  for (const x of s.gate) b.box('red', [x - 0.5, x + 0.5], [F, F + 6.4], [s.z[1] - 0.8, s.z[1] + 0.3]); b.box('metal', [s.gate[0] - 1, s.gate[1] + 1], [F + 6.4, F + 7.4], [s.z[1] - 0.7, s.z[1] + 0.2]); b.box('sign', [-225.5, -218.5], [F + 6.5, F + 7.3], [s.z[1] + 0.2, s.z[1] + 0.3], { soft: true });
  b.homes(Z(s.x[1], -1), [Z0, s.z[1]], F, ['wswws', 'swsws'], { back: 0.7, h: 3.4, seed: 623, shade: 'wall' }); b.homes(X(Z0, 1), [s.x[0], s.x[1]], F, ['wswwswws', 'sswwwwss'], { back: 0.4, h: 4, seed: 624, shade: 'ochre' });
  b.box('metal', [s.x[0], s.x[1]], [s.roof, s.roof + 0.3], [Z0, -10]); for (const x of [-231, -222, -213]) b.box('trim', [x - 0.2, x + 0.2], [F, s.roof], [-10.4, -10]); for (const [x, z] of [[-233, -15], [-211, -15], [-222, -17]] as const) { b.box('metal', [x - 2.6, x + 2.6], [F, F + 2.4], [z - 1.4, z + 1.4]); b.drum('red', x, [F + 2.4, F + 3.2], z, 0.8, { soft: true }); }
}

// ---------------------------------------------------------------- west and south: low, with the sun over them
function west(b: Build): void {
  const { x: [x0, x1], z: [z0, z1], roof, n } = SHOPS, w = (z1 - z0) / n;
  b.box('mass', [x0, x0 + 1], [F, roof - 0.2], [z0, z1]); b.box('metal', [x0 - 0.2, x1 + 0.5], [roof - 0.2, roof], [z0 - 0.2, z1 + 0.2]);
  for (let i = 0; i <= n; i++) b.box('slab', [x0, x1], [F, roof - 0.2], [z0 + i * w - 0.2, z0 + i * w + 0.2]);
  // open fronts: a bench of tools, a shutter half down, something half mended inside
  for (let i = 0; i < n; i++) { const a = z0 + i * w + 0.2, c = a + w - 0.4; b.mark({ kind: 'workshop', at: [x1, F, (a + c) / 2], yaw: Math.PI / 2, size: [w, 4.2, 6], id: `workshop ${i}` }, () => { b.box('warm', [x0 + 1, x0 + 1.05], [F + 0.6, roof - 0.6], [a, c], { soft: true }); b.box('wood', [x1 - 1.2, x1 - 0.4], [F, F + 0.95], [a, c]); b.box((['red', 'mint', 'ochre', 'blush', 'pale'] as Shade[])[i], [x1 - 0.1, x1 + 0.1], [F + 3, roof - 0.2], [a, c]); b.box('metal', [x0 + 2, x0 + 4], [F, F + 1.6], [a + 1, c - 1]); for (const u of [-1.6, 0, 1.6]) b.drum('trim', x1 - 0.8, [F + 0.95, F + 1.3], (a + c) / 2 + u, 0.25, { soft: true }); b.sign(Z(x1 + 0.1, 1), [a + 0.8, c - 0.8], [F + 3.15, F + 3.85], [0, 0.12]); }); }
  fence(b, [X0, F, Z0], [X0, F, Z1], 40); for (const z of [26, 45, 56]) b.tank(x0 + 1.6, roof, z, 0.7, 1.4);
  // between the shops and the shed's gate, and beside the breakers' yard: a low wall and the sky
  b.box('wall', [X0 - 0.3, X0], [F, F + 1.4], [s0(), z0]); tree(b, -234.5, 13, 1.2);
  // the car breakers' corner: cars in stacks, and a crane at the end of the street
  const y = YARD; b.box('wall', [X0 - 0.3, X0], [F, F + 1.4], [z1, Z1]); b.box('wall', [X0, SOUTH.rows[0][0]], [F, F + 1.4], [Z1, Z1 + 0.3]); fence(b, [X0, F, Z1 + 0.1], [X1, F, Z1 + 0.1], 7); fence(b, [X0, F, Z1 + 0.1], [SOUTH.rows[0][0], F, Z1 + 0.1], 40);
  const dyes: Shade[] = ['red', 'mint', 'pale', 'ochre', 'metal', 'blush'];
  for (const [x, z, k, along] of [[y.x[0] + 1.6, 66, 2, 'z'], [y.x[0] + 1.6, 70.6, 2, 'z'], [-231, 82, 3, 'x'], [-225.6, 82.2, 2, 'x'], [-220.6, 82, 1, 'x']] as const) for (let i = 0; i < k; i++) { const u = along === 'x' ? [2.1, 0.9] : [0.9, 2.1]; b.box(dyes[(i * 2 + Math.round(-x)) % 6], [x - u[0], x + u[0]], [F + i * 1.5, F + i * 1.5 + 0.85], [z - u[1], z + u[1]]); b.box('dark', [x - u[0] * 0.6, x + u[0] * 0.6], [F + i * 1.5 + 0.85, F + i * 1.5 + 1.5], [z - u[1] * 0.85, z + u[1] * 0.85]); }
  b.mark({ kind: 'crane', at: [-234.5, F, 77], yaw: Math.PI / 2, size: [3, 14, 12], id: 'breakers-crane' }, () => { b.box('red', [-235.2, -233.8], [F, F + 12.5], [76.3, 77.7]); b.beam('red', [-236, F + 12.2, 77.6], [-226, F + 13.6, 73], 0.7, 0.7, { soft: true }); b.beam('rail', [-226.6, F + 13.4, 73.3], [-226.6, F + 8.4, 73.3], 0.08, 0.08, { soft: true }); b.box('ochre', [-228.6, -224.6], [F + 7, F + 8.3], [72.4, 74.2], { soft: true }); });
}
const s0 = (): number => SHED.z[1];
function south(b: Build): void {
  const { z, roof, rows } = SOUTH, text = [['BwPwB', 'TDTsT'], ['wBwPwBw', 'TTDTsTT'], ['BwPwtwBw', 'TDTsTDTs']], paint: Shade[] = ['mint', 'ochre', 'pale'];
  rows.forEach((u, i) => {
    b.homes(X(z, -1), u, F, text[i], { back: 6, h: (roof - 0.2 - F) / 2, seed: 631 + i, tint: 'amber', shade: paint[i] }); b.box('metal', [u[0] - 0.2, u[1] + 0.2], [roof - 0.2, roof], [z - 0.35, z + 6]); b.rail([u[0], roof, z - 0.28], [u[1], roof, z - 0.28]);
    for (const x of i === 2 ? [u[1]] : u[1] === rows[i + 1]?.[0] ? [u[0]] : u) { b.rail([x, roof, z], [x, roof, z + 6]); fence(b, [x, roof, z], [x, roof, z + 6], 12); } fence(b, [u[0] - 0.3, roof, z + 5.9], [u[1] + 0.3, roof, z + 5.9]); b.tank((u[0] + u[1]) / 2 - 2, roof, z + 4, 0.8, 1.5);
  });
  // a gap in the row: a low wall and the sky
  b.box('wall', [rows[0][1], rows[1][0]], [F, F + 1.3], [z - 0.2, z + 0.2]); fence(b, [rows[0][1] - 1, F, z], [rows[1][0] + 1, F, z], 30); tree(b, -196.5, 81.6, 1);
  // the east side, south of the gate
  b.homes(Z(X1, -1), [67.2, z], F, ['wBwP', 'TDsT'], { back: 3, h: 3.4, seed: 641, tint: 'amber', shade: 'blush' }); b.box('metal', [X1 - 0.3, X1 + 3.2], [F + 6.8, F + 7], [67, z + 6]); fence(b, [X1 + 0.4, F, 65], [X1 + 0.4, F, z], 24); b.box('wall', [X1, X1 + 0.4], [F, F + 2.4], [64.6, 67.2]);
  b.box('wall', [X1 - 0.4, X1], [F, F + 2.4], [50, 55.4]); fence(b, [X1 + 0.2, F, 50], [X1 + 0.2, F, 55.6], 11);
}

// ---------------------------------------------------------------- what is sold
/** the lantern-maker, under a roof of her own lanterns: each a hand's width off true */
function yee(b: Build): void {
  const { x, z } = YEE;
  b.mark({ kind: 'lantern-bench', at: [x, F, z], yaw: Math.PI, size: [5, 1, 1], id: 'yee' }, () => { b.box('wood', [x - 2.4, x + 2.4], [F, F + 0.92], [z - 0.45, z + 0.45]); [-1.8, -0.9, 0.2, 1.4].forEach((u, i) => b.drum(i % 2 ? 'gold' : 'red', x + u, [F + 0.92, F + 1.4 + (i % 3) * 0.14], z, 0.26, { soft: true })); });
  b.mark({ kind: 'lantern-loft', at: [x, F, 66.5], yaw: 0, size: [14, 6.6, 12], id: 'lantern-loft' }, () => {
    for (const u of [-7, 7]) for (const v of [60.6, 72.4]) b.box('red', [x + u - 0.15, x + u + 0.15], [F, F + 6.6], [v - 0.15, v + 0.15]);
    for (const v of [60.6, 64.5, 68.4, 72.4]) b.beam('wood', [x - 7.4, F + 6.6, v], [x + 7.4, F + 6.6, v], 0.12, 0.12, { soft: true });
    for (let i = 0; i < 7; i++) for (let k = 0; k < 4; k++) { const u = x - 6.3 + i * 2.1, v = 60.6 + k * 3.95, drop = 0.5 + ((i * 5 + k * 3) % 4) * 0.42, s = 0.28 + ((i + k) % 3) * 0.12, lean = 0.12; b.drum((['red', 'gold', 'glow', 'red', 'rose'] as Shade[])[(i + k * 2) % 5], u + lean, [F + 6.4 - drop - s * 1.6, F + 6.4 - drop], v, s, { soft: true }); }
  });
}
function street(b: Build): void {
  const dyes: Shade[] = ['red', 'ochre', 'mint', 'red', 'pale'];
  STALLS.forEach((x, i) => { stall(b, x, F, 63.6, 1, dyes[i], i, i ? 'stall' : 'smith'); });
  COOKS.forEach((x, i) => { stall(b, x, F, 82, -1, dyes[(i + 1) % 5], 20 + i, 'cook'); b.drum('metal', x + 0.8, [F + 0.95, F + 1.35], 82, 0.42); });
  for (const [x, z] of TABLES) b.table(x, F, z);
  // lamps down the middle, strings of bulbs from them to the ramp and the south row
  for (const x of [-184, -194, -204, -214]) { b.box('red', [x - 0.08, x + 0.08], [F, F + 4.6], [76.7, 76.86]); b.box('slab', [x - 0.26, x + 0.26], [F, F + 0.7], [76.5, 77.06]); b.drum('glow', x, [F + 3.8, F + 4.5], 76.8, 0.3, { soft: true }); b.beam('rail', [x, F + 4.6, 76.8], [x, F + 6, SOUTH.z - 0.4], 0.04, 0.04, { soft: true }); b.washing([x, F + 4.6, 76.8], [x + 10, F + 4.6, 76.8], 0, 1); }
  for (let x = -219; x < -184; x += 10.6) b.washing([x, F + 6.4, 62.4], [x + 5, F + 5.4, 78], 9, 660 + Math.round(-x));
  b.washing([-231, F + 6, 33], [-216.5, F + 6.6, 33], 8, 651); b.washing([-231, F + 6, 52], [-214, F + 6.6, 52], 8, 652);
}
/** what stands out on the floor, so that nobody crosses bare paving: plan.ts GROVES, CARTS, BOOTHS, and the pond */
function fill(b: Build): void {
  GROVES.forEach(([x, z], i) => b.mark({ kind: 'grove', at: [x, F, z], yaw: 0, size: [3, 5, 3], id: `market grove ${i}` }, () => tree(b, x, z, 0.92 + (i % 3) * 0.1)));
  CARTS.forEach(([x, z, t], i) => b.mark({ kind: 'cart', at: [x, F, z], yaw: t, size: [2, 1.3, 1], id: `market cart ${i}` }, () => {
    const dx = Math.cos(t), dz = -Math.sin(t), p = (u: number, v: number, y: number): P3 => [x + dx * u - dz * v, F + y, z + dz * u + dx * v];
    b.beam('wood', p(-1, 0, 0.6), p(1, 0, 0.6), 1, 0.4); for (const v of [-0.55, 0.55]) { const q = p(0, v, 0.36); b.drum('trim', q[0], [F, F + 0.72], q[2], 0.1, { soft: true }); b.beam('wood', p(1, v * 0.7, 0.7), p(1.8, v * 0.7, 0.85), 0.07, 0.07, { soft: true }); }
    for (const [u, k] of [[-0.66, 0], [0, 1], [0.66, 2]] as const) b.beam((i % 2 ? ['red', 'ochre', 'plant'] : ['rose', 'plant', 'blush'])[k] as Shade, p(u - 0.3, 0, 0.97 + (k % 2) * 0.08), p(u + 0.3, 0, 0.97 + (k % 2) * 0.08), 0.86, 0.34, { soft: true });
  }));
  BOOTHS.forEach(([x, z, s, c], i) => stall(b, x, F, z, s, c, 60 + i, 'stall', 3.2));
  b.mark({ kind: 'flower-bed', at: [POND.x, T, POND.z], yaw: 0, size: [4, 1.6, 4], id: 'terrace-flowers' }, () => { b.drum('slab', POND.x, [T, T + 0.5], POND.z, POND.r); b.drum('plant', POND.x, [T + 0.4, T + 0.85], POND.z, POND.r - 0.25, { soft: true }); for (const [u, v, h] of [[-0.8, 0.4, 1.3], [0.5, 0.9, 1.1], [0.9, -0.5, 1.4], [-0.2, -1, 1.2], [0, 0, 1.7]]) b.box('plant', [POND.x + u - 0.5, POND.x + u + 0.5], [T + 0.6, T + h], [POND.z + v - 0.5, POND.z + v + 0.5], { soft: true }); });
  // up the ramp: tubs of green hung outside the rail (inside it they are a step up and over), a lantern under each stretch of the turn above
  for (let i = 1; i < 17; i++) { const a = (i / 18) * ROUNDS, o = rampAt(a, RAMP.r + 4.5); if (o[1] > F + 0.7) { b.drum('trim', o[0], [o[1] - 0.1, o[1] + 0.5], o[2], 0.42, { soft: true }); b.drum('plant', o[0], [o[1] + 0.5, o[1] + 1.3], o[2], 0.62, { soft: true }); } if (a + 2 * Math.PI < ROUNDS) { const u = rampAt(a + 2 * Math.PI); b.drum(i % 2 ? 'glow' : 'gold', u[0], [u[1] - 1.5, u[1] - 0.8], u[2], 0.34, { soft: true }); } }
  // and down the Arcade, on alternate sides
  for (let d = 58, i = 0; d < ARCADE_LONG - 8; d += 11, i++) { const [x, , z] = down(d, i % 2 || BAYS.some(([p, q]) => d > p - 1.5 && d < q + 1.5) ? -3.6 : 3.6); b.pot(x, F, z, 1.5); }
}
