// Dragon Gate Square and the Covered Road in grey, by hand, from plan.ts. Read it side by side: the street, the floor,
// north, east, south, west, the temple, the four ways out. Walls of homes are text, a letter a window (Build.homes).
import { Build, type Face, type P3, type Shade, type Span } from '../build';
import { LINE } from '../line';
import type { PlaceDef } from '../types';
import { BEAM, BURNER, CLOCK, BOOTHS, CARTS, COOKS, GATES, GROVES, HEART, LIFE, LION, perches, RAILS, RIM, ROAD, roadY, ROOFS, SEATS, spots, SQUARE, STEPS, STUB, TABLES, TEA_STAIR, TEMPLE, THROAT } from './plan';

const X = (at: number, out: 1 | -1): Face => ({ along: 'x', at, out }), Z = (at: number, out: 1 | -1): Face => ({ along: 'z', at, out });
const { x: [X0, X1], z: [Z0, Z1], y: F } = SQUARE;

/** `people`: grey figures on the places of plan.ts LIFE; the game has real ones */
export function buildSquare(people = false): Build {
  const b = new Build();
  holds(b); road(b); floor(b); north(b); rim(b); kiteHouse(b); east(b); south(b); west(b); temple(b); trainStreet(b); arcade(b); southRoad(b); stalls(b); fill(b);
  if (people) for (const s of LIFE.spots) b.folk(s.at[0], s.at[1], s.at[2], s.doing === 'sit');
  return b;
}
export { spots };
const line = (a: P3, b: P3): P3[] => [a, b], { 'train-street': TRAIN, 'lantern-arcade': ARCADE, 'south-road': SOUTH } = GATES;
/** a point `d` metres down a way out, on its own straight line */
const down = (g: { at: P3; to: P3 }, d: number): P3 => { const x = g.to[0] - g.at[0], z = g.to[2] - g.at[2], l = Math.hypot(x, z); return [g.at[0] + (x / l) * d, g.at[1], g.at[2] + (z / l) * d]; };
const southEnd = (): P3 => { const p = down(SOUTH, STUB); return [p[0], 257.4, p[2]]; };
export const place: PlaceDef = {
  id: 'dragon-gate-square', name: 'Dragon Gate Square', zh: '龍門廣場',
  box: { min: [-44, 248, -50], max: [252, 300, 100] }, build: () => buildSquare(),
  spawn: { at: [244, roadY(244), 0], yaw: 270 }, spots, perches, stages: { 'dont-go-up-there': { foot: [41, F, -48], up: 90 }, 'lift-sticks': { foot: [58, 266, -50.3], up: 180 } },
  roads: [
    { id: 'covered-road', name: 'The Covered Road', path: line([246, roadY(246), 0], [105, F, 0]), wide: 16 },
    { id: 'lantern-arcade', name: 'Lantern Arcade', path: line(ARCADE.at, down(ARCADE, STUB)), wide: 8 },
    { id: 'south-road', name: 'South Road', path: [SOUTH.at, [30, 259.6, 57.5], southEnd()], wide: 8 },
    { id: 'rim', name: 'The Rim', path: [[41, F, -48], [RIM.x[0], RIM.y, -48], [RIM.x[1] - 1, RIM.y, -48]], wide: 4 },
  ],
  courts: [{ id: 'square', name: 'Dragon Gate Square', y: F, poly: [[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]] }],
};

// ---------------------------------------------------------------- small things
/** a wall for the body only: the edge of what is built */
const fence = (b: Build, p: P3, q: P3, high = 16): void => b.beam('mass', [p[0], p[1] + high / 2, p[2]], [q[0], q[1] + high / 2, q[2]], 0.3, high, { ghost: true });
function tree(b: Build, x: number, z: number, s = 1, y: number = F): void {
  b.box('slab', [x - 0.9, x + 0.9], [y, y + 0.45], [z - 0.9, z + 0.9]); b.drum('wood', x, [y + 0.4, y + 2.6 * s], z, 0.16);
  b.box('plant', [x - 1.5 * s, x + 1.4 * s], [y + 2.2 * s, y + 3.6 * s], [z - 1.4 * s, z + 1.5 * s], { soft: true }); b.box('plant', [x - 0.9 * s, x + 1 * s], [y + 3.5 * s, y + 4.5 * s], [z - 1 * s, z + 0.8 * s], { soft: true });
}
function lampPost(b: Build, x: number, z: number): void { b.mark({ kind: 'lamp-post', at: [x, F, z], yaw: 0, id: `lamp ${x} ${z}` }, () => { b.box('trim', [x - 0.07, x + 0.07], [F, F + 4.2], [z - 0.07, z + 0.07]); for (const s of [-0.45, 0.45]) b.drum('lamp', x + s, [F + 3.7, F + 4.15], z, 0.15, { soft: true }); b.box('trim', [x - 0.5, x + 0.5], [F + 4.15, F + 4.22], [z - 0.04, z + 0.04], { soft: true }); }); }
/** a counter under a cloth. `s`: which way its front looks along z */
function stall(b: Build, x: number, y: number, z: number, s: 1 | -1, cloth: Shade, k: number, long = 3): void {
  b.mark({ kind: 'stall', at: [x, y, z], yaw: s > 0 ? 0 : Math.PI, size: [long, 2.6, 2], id: `stall ${k}` }, () => {
    b.box('wood', [x - long / 2, x + long / 2], [y - 0.4, y + 0.95], [z - 0.4, z + 0.4]);
    for (let i = 0; i < 4; i++) b.box((['red', 'plant', 'cloth', 'metal'] as const)[(i + k) % 4], [x - long / 2 + 0.1 + i * (long / 4), x - long / 2 - 0.05 + (i + 1) * (long / 4)], [y + 0.95, y + 1.15 + ((i * 7 + k) % 3) * 0.1], [z - 0.32, z + 0.32], { soft: true });
    for (const u of [-1, 1]) b.box('trim', [x + (u * long) / 2 - 0.04, x + (u * long) / 2 + 0.04], [y, y + 2.7], [z + s * 0.5 - 0.04, z + s * 0.5 + 0.04], { soft: true });
    b.beam(cloth, [x, y + 3, z - s * 1.4], [x, y + 2.6, z + s * 1.1], long + 0.5, 0.06, { soft: true });
  });
}
/** where a way is not built yet: trestles and a lamp, and nothing beyond to fall off */
function closed(b: Build, at: P3, to: P3, wide: number): void {
  const x = to[0] - at[0], z = to[2] - at[2], l = Math.hypot(x, z), nx = -z / l, nz = x / l, p = (u: number, v: number): P3 => [at[0] + nx * u, at[1] + v, at[2] + nz * u];
  fence(b, p(-wide, 0), p(wide, 0)); for (const v of [0.5, 1]) b.beam(v > 0.7 ? 'red' : 'cloth', p(-wide / 2, v), p(wide / 2, v), 0.1, 0.25, { soft: true });
  for (const u of [-wide / 2, -wide / 6, wide / 6, wide / 2]) { b.beam('wood', p(u, 0), p(u, 1.15), 0.1, 0.1, { soft: true }); const q = p(u, 1.3); b.drum('ember', q[0], [q[1] - 0.15, q[1] + 0.1], q[2], 0.1, { soft: true }); }
}
/** roofs to hook up to, and three canopies to come down by: b's roof runs on to c's, and d's to e's */
function holds(b: Build): void {
  b.lip('kite-roof', [STEPS[0][0], STEPS[0][2], -47.2], [1, 0], 2.2);
  for (const [id, x] of [['a', 12], ['b', 46], ['c', 58], ['d', 84], ['e', 96]] as const) { b.lip(`south-roof-${id}`, [x, ROOFS.y, Z1], [0, 1], 1.8); if ('abe'.includes(id)) b.hop([x, ROOFS.y, Z1], [0, 1], F + 3.6); } }

// ---------------------------------------------------------------- the Covered Road: one straight street, 16 m, shops both sides
function road(b: Build): void {
  const [x0, x1] = ROAD.x, w = ROAD.shops, slope = (p: number, q: number, z: Span, v: number, t: number, shade: Shade, how = {}): void => b.beam(shade, [p, roadY(p) + v - t / 2, (z[0] + z[1]) / 2], [q, roadY(q) + v - t / 2, (z[0] + z[1]) / 2], z[1] - z[0], t, how);
  b.ramp('x', x0 + 2, x1, ROAD.y[0] - 0.14, ROAD.y[1], [-w, w], 1); b.box('floor', [x0 - 8, x0 + 3], [250, roadY(x0 - 8) - 0.6], [-w, w]);
  // nobody goes between or behind the shops: one smooth block each side
  for (const s of [-1, 1]) { b.beam('wall', [x0, roadY(x0) + 2, s * (w / 2 + ROAD.z[1] / 2 + 0.2)], [x1 + 0.1, roadY(x1) + 2, s * (w / 2 + ROAD.z[1] / 2 + 0.2)], w - ROAD.z[1] - 0.4, 4, { ghost: true }); fence(b, [x0, roadY(x0), s * (ROAD.z[1] + 0.6)], [x1 + 0.2, F, s * (ROAD.z[1] + 0.6)], 30); slope(x0, x1, [s * 8.1 - 0.12, s * 8.1 + 0.12], 0.16, 0.2, 'slab', { soft: true }); }
  for (const z of [-2.6, 2.6]) for (let x = x0 - 2; x > x1 + 6; x -= 6) b.beam('slab', [x, roadY(x) + 0.012, z], [x - 5.8, roadY(x - 5.8) + 0.012, z], 0.12, 0.02, { soft: true });
  // homes: north climbs in steps away from the sun, south stays low so that the sun gets in
  const north = ['wBwPwt', 'PwCwBw', 'wXwBwS', 'CwBwPw', 'BwPwXw', 'wSwCwB', 'PwBwtP', 'XwCwBw', 'wBwPwC', 'SwPwXw', 'BwCwPw', 'wPwBwS', 'CwXwBw', 'wBwPwt'], tall = [14, 13, 11, 9, 8, 7];
  for (let i = 0; i < 6; i++) {
    const p = x0 - ((x0 - x1) * (i + 1)) / 6, q = x0 - ((x0 - x1) * i) / 6, y = roadY(q) - 0.3, rows = [...Array.from({ length: tall[i] }, (_, k) => north[(k + i * 5) % north.length]), 'TDsTDT'];
    b.homes(X(-w + 0.05, 1), [p, q], y, rows, { back: 1.2, h: 3.9, seed: 300 + i, tint: i % 2 ? 'amber' : 'mixed' });
    b.homes(X(w - 0.05, -1), [p, q], y, i % 2 ? ['wPwBwS', 'DTsTDT'] : ['BwSwPw', 'TDTsDT'], { back: 5, h: 4.1, seed: 320 + i, tint: 'amber' }); b.box('metal', [p, q], [y + 8.2, y + 8.4], [w - 0.4, w + 5.3]);
    if (i > 1) tree(b, (p + q) / 2, w + 3, 0.8, y + 8.4);
  }
  // shops: a counter and a cloth every 9 m, sellers behind
  const dyes: Shade[] = ['red', 'ochre', 'mint', 'red', 'pale', 'ochre'];
  for (let x = 241, k = 0; x > 110; x -= 9, k++) for (const s of [1, -1] as const) { stall(b, x, roadY(x), s * 8.9, s > 0 ? -1 : 1, dyes[(k + (s > 0 ? 2 : 0)) % 6], 100 + k * 2 + (s > 0 ? 1 : 0), 3.4); b.clutter(X(s * 11.6, s > 0 ? -1 : 1), [x - 4.2, x - 2.2], roadY(x - 3.2), 1.6, 500 + k * 2 + s, 1.6); }
  // cinnabar frames, and cloth between them in stripes with the sky between
  for (let i = 0; i <= 5; i++) { const x = x0 - 6 - i * 22, y = roadY(x); for (const z of [-8.3, 8.3]) b.box('red', [x - 0.25, x + 0.25], [y - 0.5, y + 10.8], [z - 0.25, z + 0.25], { soft: true }); for (const v of [9.6, 10.6]) b.box('red', [x - 0.2, x + 0.2], [y + v, y + v + 0.35], [-9.4, 9.4], { soft: true }); b.box('gold', [x + 0.21, x + 0.26], [y + 9.95, y + 10.6], [-1.6, 1.6], { soft: true }); for (const z of [-6, -3.6, 3.6, 6]) b.drum('glow', x, [y + 8.4, y + 9.3], z, 0.38, { soft: true }); }
  (['red', 'ochre', 'pale', 'red', 'mint', 'ochre', 'red', 'pale', 'ochre', 'red'] as Shade[]).forEach((c, i) => { const x = 238 - i * 11; b.mark({ kind: 'canopy', at: [x, roadY(x) + 9.8, 0], yaw: 0, size: [7.4, 0.1, 20], id: `cloth ${i}` }, () => { for (const s of [-1, 1]) b.beam(c, [x, roadY(x) + 10.5, s * 10.4], [x, roadY(x) + 9.5, 0], 7.4, 0.05, { soft: true }); }); });
  // the East gate behind you: red, shut, bright
  b.box('mass', [x0, x0 + 2], [250, 274], [-w - 1, w + 1]); b.box('sign', [x0 - 0.15, x0], [252, 266], [-6, 6]); for (const z of [-6.6, 0, 6.6]) b.box('red', [x0 - 0.5, x0], [251.5, 267.5], [z - 0.5, z + 0.5]); b.box('red', [x0 - 0.8, x0], [266.4, 268], [-8, 8]); b.box('gold', [x0 - 0.9, x0 - 0.8], [266.7, 267.7], [-3, 3], { soft: true });
  // the Dragon Gate at the top of it
  b.mark({ kind: 'gate', at: [x1, F, 0], yaw: Math.PI / 2, size: [2.4, 17, 22], id: 'dragon-gate' }, () => {
    for (const z of [-9.1, 9.1]) { b.box('red', [x1 - 0.7, x1 + 0.7], [F - 1, F + 13.2], [z - 0.7, z + 0.7]); b.box('slab', [x1 - 1, x1 + 1], [F - 1, F + 1.1], [z - 1, z + 1]); }
    b.box('red', [x1 - 0.4, x1 + 0.4], [F + 11.8, F + 12.8], [-10.4, 10.4]); b.box('gold', [x1 - 0.5, x1 + 0.5], [F + 12.8, F + 14.2], [-3, 3], { soft: true });
    for (const s of [-1, 1]) b.beam('jade', [x1 + s * 1.7, F + 14.4, 0], [x1, F + 15.4, 0], 22, 0.3, { soft: true });
    for (const z of [-10.9, 10.9]) b.box('gold', [x1 - 0.3, x1 + 0.3], [F + 14.4, F + 16.2], [z - 0.3, z + 0.3], { soft: true });
  });
}

// ---------------------------------------------------------------- the floor: level, whole, 100 by 100
function floor(b: Build): void {
  b.plate('floor', [X0 - 2, X1 + 0.4], F, [Z0 - 0.6, Z1 + 0.4], 1.6);
  for (let x = X0 + 10; x < X1; x += 10) b.box('slab', [x - 0.06, x + 0.06], [F, F + 0.032], [Z0, Z1], { soft: true }); for (let z = Z0 + 10; z < Z1; z += 10) b.box('slab', [X0, X1], [F, F + 0.034], [z - 0.06, z + 0.06], { soft: true });
  // paving in two greys, and the dragon's ring in the middle where the ways meet
  for (let i = 0; i < 10; i++) for (let k = 0; k < 10; k++) if ((i + k) % 2) b.box('wall', [X0 + i * 10, X0 + i * 10 + 10], [F, F + 0.02], [Z0 + k * 10, Z0 + k * 10 + 10], { soft: true });
  [['trim', 8], ['slab', 7.6], ['ochre', 5], ['slab', 4.7], ['trim', 1.2]].forEach(([s, r], i) => b.drum(s as Shade, HEART[0], [F, F + 0.04 + i * 0.008], HEART[2], r as number, { soft: true }));
  // the hero's line from the gate to the temple
  for (const z of [-3, 3]) b.box('trim', [37, X1], [F, F + 0.036], [z - 0.14, z + 0.14], { soft: true });
  for (const [x, z] of [[57.6, -31], [101, -13], [101, 11.4], [72, 45.6], [9, 17.5]]) lampPost(b, x, z);
  for (const [x, z, s] of [[9, -30, 1.2], [8.4, 46, 1.1], [101, 14, 0.9], [100.6, -46, 1], [68.4, 47.6, 1.1]]) tree(b, x, z, s);
}

// ---------------------------------------------------------------- north: the sunny wall, climbing; the Throat in the middle of it
function north(b: Build): void {
  const f = X(Z0, 1);
  b.homes(f, [X0, 25], F, ['wBwPw', 'PwCwB', 'BwSwP', 'wtwtw', 'TDTsT'], { back: 8, h: 3.6, seed: 401, tint: 'amber', shade: 'ochre' });
  b.homes(f, [74, X1], F, ['wBwPwtwB', 'PwCwBwSw', 'BwPwXwBw', 'wSwBwPwC', 'CwBwPwBw', 'wwtwwwtw', 'TDTsTDsT'], { back: 3, h: 3.7, seed: 402, tint: 'amber', shade: 'blush' });
  for (const [x, z] of RAILS) if (z < -45) b.balcony(f, [x - 2.2, x + 2.2], F + 3.6, 1.35);
  // the Kite Scaffold: bamboo up the wall, shut for now
  for (const x of [91.4, 93.4, 95.4]) for (const z of [-49.3, -47.6]) b.drum('wood', x, [F, 288], z, 0.06, { soft: true }); for (let y = F + 2.6; y < 288; y += 2.6) { b.beam('wood', [91.4, y, -47.6], [95.4, y, -47.6], 0.07, 0.07, { soft: true }); b.beam('wood', [91.4, y, -48.5], [95.4, y + 2.4, -48.5], 0.9, 0.06, { soft: true }); } b.box('wood', [91.3, 95.5], [F, F + 2.4], [-49.4, -47.5]);
  // the Spire's legs, and the walls of the Throat going down
  for (const x of [[42, 46], [68, 72]] as Span[]) for (const z of [[-55.4, -51.4], [-76, -72]] as Span[]) b.box('slab', x, [200, 300], z);
  const [t0, t1] = THROAT.x, [n0] = THROAT.z; b.homes(X(n0, 1), [t0, t1], 200, ['wBwPwB', 'PwXwSw', 'BwCwPw', 'wPwBwX', 'SwBwCw', 'wBwPwB', 'PwCwBw', 'BwPwXw', 'wSwBwP', 'CwPwBw', 'BwXwPw', 'wPwSwB', 'PwBwCw', 'wCwBwP', 'BwPwXw', 'wBwSwP'], { back: 1, h: 3.9, seed: 403, tint: 'red' }); for (const [x, out] of [[t0, 1], [t1, -1]] as const) b.homes(Z(x, out), [n0, Z0], 200, ['wBwPwB', 'PwXwSw', 'BwCwPw', 'wPwBwX', 'SwBwCw', 'wBwPwB', 'PwCwBw', 'BwPwXw', 'wSwBwP', 'CwPwBw', 'BwXwPw', 'wPwSwB', 'PwBwCw', 'wCwBwP', 'BwPwXw', 'wBwSwP'], { back: 1, h: 3.85, seed: 404 + out, tint: 'amber' });
  b.box('mass', [t0, t1], [200, F - 1.6], [Z0, Z0 + 1]);
}
/** the one rise: a stair, and a balcony along the Throat. Here the story begins */
function rim(b: Build): void {
  const { y, x: [x0, x1], z: [z0, z1], foot } = RIM, side: Span = [-50, -46.2];
  b.rail([THROAT.x[0], F, Z0 + 0.1], [THROAT.x[1], F, Z0 + 0.1]); fence(b, [38, F, Z0 - 1.2], [75, F, Z0 - 1.2], 40);
  b.box('floor', [x0, x1], [y - 0.4, y], [z0, z1]); b.box('red', [x0, x1], [y - 0.9, y - 0.4], [z1 - 0.3, z1]);
  for (const x of [x0 + 0.3, 56.5, x1 - 0.3]) { b.box('red', [x - 0.2, x + 0.2], [F, y - 0.4], [z1 - 0.5, z1 - 0.1]); b.drum('glow', x, [y - 1.9, y - 1.1], z1 + 0.15, 0.32, { soft: true }); }
  b.rail([x0, y, z0 + 0.06], [x1 + 0.02, y, z0 + 0.06], { shade: 'red' }); b.rail([x0, y, z1 - 0.06], [TEA_STAIR.x[0], y, z1 - 0.06], { shade: 'red' }); b.rail([x1 - 0.05, y, z0], [x1 - 0.05, y, z1], { shade: 'red' }); b.rail([x0, y, z0], [x0, y, side[0]], { shade: 'red' });
  b.stair('x', foot, x0, F, y, side, { rails: 'both', railShade: 'red', solid: F });
  // three red banners up it, each higher than the last, and its side painted: from the middle of the Square it is the red stair
  const n = 16, run = (x0 - foot) / n; for (let i = 0; i < n; i++) b.box('red', [foot + run * i, foot + run * (i + 1)], [F, F + ((y - F) * (i + 1)) / n - 0.02], [side[1], side[1] + 0.07], { soft: true });
  for (const [i, x] of [foot + 2.4, foot + 4.9, x0 + 0.3].entries()) { const low = F + 4 + i * 1.7, z = side[1] + 0.3; b.box('trim', [x - 0.06, x + 0.06], [F, low + 8], [z - 0.06, z + 0.06], { soft: true }); b.box('red', [x + 0.1, x + 2.5], [low, low + 7.8], [z - 0.03, z + 0.03], { soft: true }); b.box('gold', [x - 0.1, x + 2.6], [low + 7.8, low + 7.95], [z - 0.07, z + 0.07], { soft: true }); b.box('gold', [x + 0.9, x + 1.7], [low + 4.4, low + 5.2], [z + 0.03, z + 0.06], { soft: true }); }
  // and its name, on the balcony's rail (nothing stands at the stair's foot: the first scene is played there)
  b.mark({ kind: 'name-board', at: [53, y - 0.8, z1 + 0.1], yaw: 0, size: [3.6, 1.8, 0.2], id: 'the-rim' }, () => b.box('sign', [51.2, 54.8], [y - 0.8, y + 1], [z1 + 0.04, z1 + 0.16], { soft: true }));
  // a flower seller's pots under it, against the stair's wall
  b.box('wood', [x0 + 0.02, x0 + 0.5], [F, F + 0.5], [-50.2, -47]); for (const [x, z, k] of [[x0 + 1, -47.3, 1.2], [x0 + 1.1, -48.6, 1.5], [x0 + 1, -49.9, 1.1], [55.4, -50.3, 1.3], [61, -50.2, 1.4]] as const) b.pot(x, F, z, k);
  // the way down to the tea, from its middle, under a frame that says so; to the Square the same frame says what is up here
  const [t0, t1] = TEA_STAIR.x; b.stair('z', TEA_STAIR.foot, z1, F, y, TEA_STAIR.x, { rails: 'both', railShade: 'mint', solid: F }); b.rail([t1, y, z1 - 0.06], [x1, y, z1 - 0.06], { shade: 'red' });
  // (in the middle of the Rim, not at its end: from where Siu Ling stands it is plainly one way, and nothing of it stands before the tea stall)
  for (const x of [t0 - 0.1, t1 + 0.1]) b.box('red', [x - 0.09, x + 0.09], [y, y + 3.9], [z1 - 0.24, z1 - 0.06]); b.box('red', [t0 - 0.4, t1 + 0.4], [y + 3.75, y + 3.95], [z1 - 0.28, z1 - 0.02], { soft: true });
  b.mark({ kind: 'name-board', at: [(t0 + t1) / 2, y + 2.6, z1 - 0.2], yaw: Math.PI, size: [2.6, 1.1, 0.1], id: 'auntie-seven@stair' }, () => b.box('sign', [t0 + 0.1, t1 - 0.1], [y + 2.6, y + 3.7], [z1 - 0.24, z1 - 0.16], { soft: true }));
  b.mark({ kind: 'name-board', at: [(t0 + t1) / 2, y + 2.6, z1 - 0.1], yaw: 0, size: [2.6, 1.1, 0.1], id: 'the-rim@stair' }, () => b.box('sign', [t0 + 0.1, t1 - 0.1], [y + 2.6, y + 3.7], [z1 - 0.14, z1 - 0.06], { soft: true }));
  // and on the shop's blank end wall beside the red stair's foot, where one stands and wonders: this way up
  b.mark({ kind: 'name-board', at: [39.3, F + 1.7, -49.98], yaw: 0, size: [2.4, 1.3, 0.1], id: 'the-rim@wall' }, () => b.box('sign', [38.1, 40.5], [F + 1.7, F + 3], [-50.04, -49.94], { soft: true }));
  b.box('red', [40.5, 41.5], [F + 1.7, F + 3], [-50.04, -49.94], { soft: true }); for (const [a, c] of [[[40.65, 2.35], [41.35, 2.35]], [[41.05, 2.7], [41.35, 2.35]], [[41.05, 2], [41.35, 2.35]]] as const) b.beam('gold', [a[0], F + a[1], -49.92], [c[0], F + c[1], -49.92], 0.04, 0.12, { soft: true });
  // the lift's cage below it, shut
  b.mark({ kind: 'lift', at: [58, F, -49.2], yaw: 0, size: [3, 3, 1.4], id: 'throat-lift' }, () => { b.box('metal', [56.5, 59.5], [F, F + 3.2], [-49.8, -48.6]); b.box('glow', [57.6, 58.4], [F + 2.6, F + 2.9], [-48.6, -48.55], { soft: true }); });
}

/** the kite-seller's house: what you hook up to first. Its roofs go down like a stair to the tea stall, a hop of 2 m each */
function kiteHouse(b: Build): void {
  const z0 = Z0, z1 = -45.2, dyes: Shade[] = ['ochre', 'mint', 'blush', 'pale'];
  STEPS.forEach(([x0, x1, y], i) => {
    const n = Math.round((y - F) / 4) || 1; b.box('mass', [x0, x1], [F, y - 0.24], [z0, z1 - 0.7]);
    b.homes(X(z1, 1), [x0, x1], F, n > 1 ? ['wwW', 'TDT'] : i === 2 ? ['TD'] : ['T'], { back: 0.7, to: y - 0.24, seed: 480 + i, tint: 'amber', shade: dyes[i] });
    b.box('metal', [x0 - (i ? 0 : 0.2), x1], [y - 0.24, y], [z0, z1 + 0.3]);
    // (a kerb, not a rail: each edge is meant to be stepped off)
    b.box('red', [x0, x1], [y, y + 0.16], [z1 + 0.14, z1 + 0.3], { soft: true });
  });
  // kites on poles over it, red against the wall: the mark to throw at
  for (const [x, h, c] of [[65, 7.2, 'red'], [68.4, 8.6, 'ochre'], [71, 6.4, 'red']] as const) { b.drum('wood', x, [270, 270 + h], z0 + 0.8, 0.06, { soft: true }); b.beam(c, [x, 270 + h - 1.6, z0 + 1], [x + 0.2, 270 + h + 0.9, z0 + 1.2], 2.2, 0.06, { soft: true }); b.beam('gold', [x, 270 + h - 3.2, z0 + 1], [x, 270 + h - 1.6, z0 + 1], 0.2, 0.05, { soft: true }); }
  // whose house it is, on the wall at the Rim's end, and two of them hung there to dry
  b.mark({ kind: 'name-board', at: [63.85, 268.5, -47.2], yaw: -Math.PI / 2, size: [2.8, 1.3, 0.2], id: 'kite-house' }, () => b.box('sign', [63.78, 63.92], [268.5, 269.8], [-48.6, -45.8], { soft: true }));
  for (const [z, y, r, c] of [[-49.9, 268.6, 1.3, 'ochre'], [-48.9, 267, 0.95, 'red']] as const) { const d = r * Math.SQRT1_2 / 2; b.beam(c, [63.9, y - d, z - d], [63.9, y + d, z + d], 0.05, r, { soft: true }); b.beam('gold', [63.88, y - r * 0.7, z], [63.88, y - r * 1.5, z + 0.12], 0.04, 0.14, { soft: true }); }
}

// ---------------------------------------------------------------- east: homes above, the bounty wall and the station's lift
function east(b: Build): void {
  const f = Z(X1, -1);
  b.homes(f, [Z0, -10], F, ['BwPwtwBwCw', 'wBwXwPwBwS', 'PwSwBwCwPw', 'wBwPwXwBwP', 'CwPwBwSwBw', 'wXwwwwwwwB', 'TsTDTsTTDT'], { back: 3, h: 3.7, seed: 411, tint: 'amber', shade: 'mint' });
  b.homes(f, [10, Z1], F, ['BwPwtwBwCw', 'wBwPwSwBwP', 'TDTsTTDTsT'], { back: 6, h: 3.6, seed: 412, tint: 'amber', shade: 'wall' }); b.box('metal', [X1 - 0.3, X1 + 6.2], [F + 10.8, F + 11], [10, Z1 + 0.2]);
  for (const [x, z] of RAILS) if (x > 104) b.balcony(f, [z - 2.4, z + 2.4], F + 3.6, 1.35);
  b.mark({ kind: 'bounty-wall', at: [X1 - 0.2, F, 19.6], yaw: -Math.PI / 2, size: [0.4, 3.4, 7], id: 'bounty-wall' }, () => { b.box('wood', [X1 - 0.4, X1], [F + 0.4, F + 3.2], [16.2, 23]); b.box('red', [X1 - 1.3, X1], [F + 3.3, F + 3.5], [15.9, 23.3]); for (let i = 0; i < 12; i++) b.box(i % 4 ? 'cloth' : 'red', [X1 - 0.44, X1 - 0.4], [F + 0.8 + (i % 2) * 1.1, F + 1.6 + (i % 2) * 1.1], [16.5 + i * 0.54, 16.95 + i * 0.54], { soft: true }); });
}

// ---------------------------------------------------------------- south and west: low, with sky between
function south(b: Build): void {
  const f = X(Z1, -1), r = ROOFS.y;
  const row = (u: Span, rows: readonly string[], seed: number, shade: Shade): void => { b.homes(f, u, F, rows, { back: 6, h: (r - 0.2 - F) / 2, seed, tint: 'amber', shade }); b.box('metal', [u[0] - 0.2, u[1] + 0.2], [r - 0.2, r], [Z1 - 0.35, Z1 + 6]); b.rail([u[0], r, Z1 - 0.28], [u[1], r, Z1 - 0.28]); for (const x of u) b.rail([x, r, Z1], [x, r, Z1 + 6]); fence(b, [u[0] - 0.3, r, Z1 + 5.9], [u[1] + 0.3, r, Z1 + 5.9]); for (const x of u) fence(b, [x, r, Z1], [x, r, Z1 + 6], 12); };
  row([X0, 24.6], ['BwPwB', 'TsTDT'], 421, 'blush'); row([36, 64], ['wBwPwBw', 'TTDTsTT'], 422, 'pale'); row([72, X1], ['BwPwtwBw', 'TDTsTDTs'], 423, 'ochre');
  // the gap: a low wall and the sky
  b.box('wall', [64, 72], [F, F + 1.3], [Z1 - 0.2, Z1 + 0.3]); fence(b, [63, F, Z1], [73, F, Z1], 30);
  for (const [x, z] of [[42, 54], [60, 53.4], [78, 54], [101, 53.6]]) b.tank(x, r, z, 0.8, 1.5); b.washing([48, r + 2.1, 53.4], [56, r + 2.1, 53.4], 7, 451); b.washing([88, r + 2.1, 54], [95, r + 2.1, 54], 6, 452);
}
function west(b: Build): void {
  const f = Z(X0, 1), low = (u: Span, rows: readonly string[], seed: number, shade: Shade): void => { b.homes(f, u, F, rows, { back: 6, h: 3.5, seed, tint: 'amber', shade }); b.box('metal', [X0 - 6, X0 + 0.3], [F + rows.length * 3.5, F + rows.length * 3.5 + 0.2], [u[0] - 0.2, u[1] + 0.2]); };
  low([Z0, -44.5], ['wB', 'Pw', 'TD'], 431, 'mint'); b.box('wall', [X0 - 0.4, X0], [F, F + 2.4], [-44.5, -35.5]); low([-35.5, -24], ['BwP', 'TsT'], 432, 'wall'); low([14.5, 18.6], ['w', 'D'], 433, 'pale'); low([29.4, Z1], ['BwPwB', 'TDTsT'], 434, 'ochre');
  b.box('wall', [X0 - 0.4, X0], [F, F + 2.4], [-24, 14.5]); for (const z of [-21, 13]) tree(b, X0 + 2, z, 1.2); fence(b, [X0 - 0.2, F, Z0], [X0 - 0.2, F, -43], 40); fence(b, [X0 - 0.2, F, -43], [X0 - 0.2, F, -37], 5); b.mark({ kind: 'closed', at: [X0, 267, -40], yaw: 0, id: 'west-market' }, () => fence(b, [X0 - 0.2, 267, -43], [X0 - 0.2, 267, -37], 35)); fence(b, [X0 - 0.2, F, -37], [X0 - 0.2, F, 19.6], 40); fence(b, [X0 - 0.2, F, 28.4], [X0 - 0.2, F, Z1], 40);
}

// ---------------------------------------------------------------- the temple, on the street's own line
function temple(b: Build): void {
  const { x, z } = TEMPLE, p = F + 1.2, front = x + 10;
  b.mark({ kind: 'temple', at: [x, F, z], yaw: Math.PI / 2, size: [16, 22, 28], id: 'fook-tak' }, () => {
    b.box('slab', [x - 11, front + 2], [F, p], [z - 15, z + 15]); b.stair('x', front + 5, front + 2, F, p, [z - 6, z + 6], { rails: 'none', solid: F });
    for (const s of [-1, 1]) b.rail([front + 1.9, p, z + s * 6.2], [front + 1.9, p, z + s * 14.9], { shade: 'slab', high: 0.9 });
    b.box('red', [x - 8, x + 5], [p, F + 9.5], [z - 12.4, z + 12.4]); b.box('gold', [x + 5, x + 5.1], [p + 0.6, p + 4.6], [z - 2.6, z + 2.6], { soft: true }); b.box('folk', [x + 5.1, x + 5.8], [p + 0.8, p + 3], [z - 0.9, z + 0.9], { soft: true });
    for (const d of [-11.6, -7.4, -3.4, 3.4, 7.4, 11.6]) { b.drum('red', x + 9, [p, F + 9.2], z + d, 0.45); b.drum('glow', x + 9.9, [F + 7, F + 8], z + d + 1.9, 0.4, { soft: true }); }
    b.box('red', [x + 8.6, x + 9.4], [F + 8.4, F + 9.4], [z - 13, z + 13]); b.box('gold', [x + 9.4, x + 9.6], [F + 7.6, F + 9.6], [z - 3, z + 3], { soft: true });
    // two roofs, one over the other, their corners turned up
    const roof = (y: number, e: readonly [number, number], t: readonly [number, number], up: number): void => {
      for (const s of [-1, 1]) { b.beam('red', [x + s * e[0], y, z], [x + s * t[0], y + up, z], 2 * e[1], 0.5); b.beam('red', [x, y, z + s * e[1]], [x, y + up, z + s * t[1]], 2 * t[0] + 2, 0.5); b.box('gold', [x + s * e[0] - 0.2, x + s * e[0] + 0.2], [y - 0.1, y + 0.35], [z - e[1], z + e[1]], { soft: true }); for (const d of [-1, 1]) b.beam('gold', [x + s * (e[0] - 1.5), y + 0.3, z + d * (e[1] - 1.5)], [x + s * (e[0] + 0.9), y + 1.9, z + d * (e[1] + 0.9)], 0.45, 0.45, { soft: true }); }
    };
    roof(F + 9.6, [13, 16], [6.6, 10.6], 4.4); b.box('gold', [x - 6, x + 6], [F + 13.6, F + 16.2], [z - 10, z + 10]); for (let d = -9; d <= 9; d += 3) b.box('red', [x - 6.1, x + 6.1], [F + 13.6, F + 16.2], [z + d - 0.3, z + d + 0.3]);
    roof(F + 16.2, [9.6, 13.4], [0.4, 11], 5.4); b.box('gold', [x - 0.4, x + 0.4], [F + 21.4, F + 22.4], [z - 11.4, z + 11.4], { soft: true }); for (const s of [-1, 1]) b.beam('gold', [x, F + 22, z + s * 10.6], [x, F + 24, z + s * 12.4], 0.6, 0.6, { soft: true });
  });
  // the great incense burner: a bronze bowl of embers on four legs under its own little roof, as high as two people; its smoke goes up before the temple
  const { x: ux, z: uz } = BURNER;
  b.mark({ kind: 'incense-burner', at: [ux, F, uz], yaw: Math.PI / 2, size: [2.6, 4.3, 2.6], id: 'incense-burner' }, () => {
    b.box('slab', [ux - 1.3, ux + 1.3], [F, F + 0.35], [uz - 1.3, uz + 1.3]); for (const s of [-1, 1]) for (const t of [-1, 1]) { b.box('gold', [ux + s * 0.65 - 0.12, ux + s * 0.65 + 0.12], [F + 0.35, F + 0.9], [uz + t * 0.65 - 0.12, uz + t * 0.65 + 0.12], { soft: true }); b.box('red', [ux + s * 0.8 - 0.07, ux + s * 0.8 + 0.07], [F + 1.6, F + 3.2], [uz + t * 0.8 - 0.07, uz + t * 0.8 + 0.07], { soft: true }); }
    b.drum('gold', ux, [F + 0.8, F + 1.6], uz, 1.05); b.drum('trim', ux, [F + 1.1, F + 1.25], uz, 1.09, { soft: true }); b.drum('ember', ux, [F + 1.6, F + 1.68], uz, 0.9, { soft: true });
    b.drum('red', ux, [F + 3.2, F + 3.42], uz, 1.35, { soft: true }); b.drum('gold', ux, [F + 3.42, F + 3.75], uz, 0.8, { soft: true }); b.drum('red', ux, [F + 3.75, F + 3.9], uz, 0.95, { soft: true }); b.drum('gold', ux, [F + 3.9, F + 4.3], uz, 0.22, { soft: true });
  });
  b.marks.push({ kind: 'steam', at: [ux, F + 1.7, uz], yaw: 0, size: [1.8, 6, 1.8], id: 'incense-burner@smoke' });
  for (const s of SEATS.z) b.box('slab', [SEATS.x - 0.35, SEATS.x + 0.35], [F, F + 0.46], [s - 1.8, s + 1.8]);
  // two stone lions
  for (const s of [-1, 1]) { b.box('slab', [front + 3.6, front + 5], [F, F + 1.1], [z + s * 8 - 0.7, z + s * 8 + 0.7]); b.box('slab', [front + 3.8, front + 4.8], [F + 1.1, F + 2.6], [z + s * 8 - 0.5, z + s * 8 + 0.5]); }
}

// ---------------------------------------------------------------- the ways out
/** a street in steps, along a slanting line: wall pieces either side of a clear width, boxes only */
function walls(g: { at: P3; to: P3 }, from: number, to: number, n: number, half: number, each: (i: number, z: Span, left: number, right: number) => void): void { for (let i = 0; i < n; i++) { const a = from + ((to - from) * i) / n, c = from + ((to - from) * (i + 1)) / n, p = down(g, a), q = down(g, c); each(i, [Math.min(p[2], q[2]), Math.max(p[2], q[2])], Math.min(p[0], q[0]) - half, Math.max(p[0], q[0]) + half); } }
/** the Square's side of Train Street: its gate, the last of the line and the platform */
function trainStreet(b: Build): void {
  // (the street itself is the Station's, from here on: places/through-tower-station)
  // the line: in over the middle of the mouth, a quarter turn west, along a platform, and out over the low west side
  const { top, wide, x, z, turn, platform } = BEAM, low = top - 1.2, track: P3[] = [[x, top, Z0], ...[1, 2, 3, 4, 5, 6].map((k): P3 => { const a = (k / 6) * (Math.PI / 2); return [x - turn + Math.cos(a) * turn, top, Z0 + Math.sin(a) * turn]; }), ...LINE.slice(2, 5)];
  for (let i = 1; i < track.length; i++) { const [p, q] = [track[i - 1], track[i]]; b.beam('metal', [p[0], p[1] - 0.6, p[2]], [q[0], q[1] - 0.6, q[2]], wide, 1.2, { soft: true }); }
  for (const [px, pz] of [[x - 4, -42.2], [6.4, z]]) b.drum('slab', px, [F, low], pz, 0.55);
  // (the train that runs on it is world/open-rides.ts)
  // the platform, and the red lift up to it
  b.box('slab', [platform[0], platform[1] - 3], [top - 0.4, top], [-46.6, z - 1.4]); b.box('metal', [platform[0], platform[1] - 3], [top + 4, top + 4.2], [-46.6, z + 1.4]); for (const u of [platform[0] + 0.3, platform[1] - 3.3]) b.box('trim', [u - 0.15, u + 0.15], [F, top + 4], [-46.5, -46.2]);
  b.mark({ kind: 'lift', at: [10, F, -47.2], yaw: 0, size: [3, 7, 2], id: 'station' }, () => { b.box('metal', [8.5, 11.5], [F, top], [-49.4, -46.4]); for (const [p, q] of [[8.9, 9.96], [10.04, 11.1]]) { b.box('red', [p, q], [F, F + 3], [-46.4, -46.3], { soft: true }); b.box('cold', [p + 0.25, q - 0.25], [F + 1.3, F + 2.6], [-46.31, -46.27], { soft: true }); b.box('gold', [p + 0.1, q - 0.1], [F + 0.9, F + 1], [-46.31, -46.25], { soft: true }); } b.box('gold', [8.8, 11.2], [F + 3, F + 3.12], [-46.4, -46.22], { soft: true }); }); b.mark({ kind: 'name-board', at: [10, F + 3.4, -46.3], yaw: 0, size: [3, 1.2, 0.15], id: 'trains@lift' }, () => b.box('sign', [8.5, 11.5], [F + 3.4, F + 4.6], [-46.4, -46.25], { soft: true }));
  // the gate: a portal of steel that the train goes through
  b.mark({ kind: 'gate', at: TRAIN.at, yaw: 0, size: [12, 17, 1], id: 'train-gate' }, () => { for (const u of [x - 5.7, x + 5.7]) { b.box('metal', [u - 0.5, u + 0.5], [F, F + 16.6], [Z0 - 0.3, Z0 + 0.9]); b.box('ochre', [u - 0.6, u + 0.6], [F, F + 1.4], [Z0 - 0.4, Z0 + 1]); b.drum('glow', u + (u < x ? 1 : -1), [F + 4, F + 4.9], Z0 + 0.6, 0.38, { soft: true }); } b.box('metal', [x - 6.2, x + 6.2], [F + 11.2, F + 12.2], [Z0, Z0 + 0.6]); b.box('sign', [x - 4, x + 4], [F + 12.5, F + 15.1], [Z0 + 0.1, Z0 + 0.5], { soft: true }); b.box('metal', [x - 6.2, x + 6.2], [F + 15.6, F + 16.6], [Z0, Z0 + 0.6]); });
}
function arcade(b: Build): void {
  const a = ARCADE.at, l = Math.hypot(ARCADE.to[0] - a[0], ARCADE.to[2] - a[2]), ux = (ARCADE.to[0] - a[0]) / l, uz = (ARCADE.to[2] - a[2]) / l, p = (d: number, side: number, v = 0): P3 => [a[0] + ux * d - uz * side, F + v, a[2] + uz * d + ux * side];
  b.beam('floor', [p(-1.5, 0)[0], F - 0.8, p(-1.5, 0)[2]], [p(STUB + 6, 0)[0], F - 0.8, p(STUB + 6, 0)[2]], 9, 1.6);
  for (const s of [-4.2, 4.2]) { b.rail(p(1.6, s), p(STUB + 2, s)); fence(b, p(-0.6, s), p(STUB + 4, s)); }
  // red hoops and lanterns, all the way to the West Market's sign
  b.mark({ kind: 'gate', at: a, yaw: Math.PI / 2, size: [1, 11, 10], id: 'arcade-gate' }, () => { for (const s of [-4.6, 4.6]) { b.box('red', [X0 - 0.6, X0 + 0.6], [F, F + 9.2], [a[2] + s - 0.5, a[2] + s + 0.5]); } b.box('red', [X0 - 0.5, X0 + 0.5], [F + 8.2, F + 9.4], [a[2] - 6, a[2] + 6]); b.box('gold', [X0 + 0.5, X0 + 0.6], [F + 8.3, F + 9.3], [a[2] - 2.4, a[2] + 2.4], { soft: true }); });
  for (let d = 4, i = 0; d < l - 14; d += 7.4, i++) { for (const s of [-4.1, 4.1]) { const q = p(d, s); b.box('red', [q[0] - 0.13, q[0] + 0.13], [F, F + 7.4], [q[2] - 0.13, q[2] + 0.13], { soft: true }); } b.beam('red', p(d, -4.4, 7.4), p(d, 4.4, 7.4), 0.22, 0.22, { soft: true }); for (const [s, v] of [[-3.5, 5.9], [-2, 6.7], [2, 6.7], [3.5, 5.9]]) { const q = p(d, s, v); b.drum('glow', q[0], [q[1] - 0.4, q[1] + 0.4], q[2], 0.4, { soft: true }); } }
  b.mark({ kind: 'closed', at: p(STUB, 0), yaw: -Math.PI / 2, id: 'west-market' }, () => closed(b, p(STUB, 0), ARCADE.to, 8));
}
function southRoad(b: Build): void {
  const [sx] = SOUTH.at, low = 259.6, s: Span = [sx - 4.5, sx + 4.5], end = southEnd(), from: P3 = [30, low, 57.5], g = { at: from, to: [end[0], low, end[2]] as P3 }, l = Math.hypot(end[0] - from[0], end[2] - from[2]);
  b.stair('z', Z1, 56, F, low, s, { rails: 'none', solid: 256 }); b.box('floor', [22, 38], [255, low], [56, 60.4]);
  const far = 1.08, at = (t: number): P3 => [from[0] + (end[0] - from[0]) * t, low + (end[1] - low) * t - 0.8, from[2] + (end[2] - from[2]) * t]; b.beam('floor', at(0.02), at(far), 11, 1.6); b.beam('floor', at(far), at(1.9), 11, 1.6, { soft: true });
  // the ground beside it, a low wall, cloth hung across to dry
  for (const u of [[8, s[0]], [s[1], 40]] as Span[]) b.box('mass', u, [250, F], [Z1 + 0.4, 60.4]);
  walls(g, 0, l * 1.06, 5, 4.6, (i, z, a, c) => { b.box('mass', [8, a], [250, F], z); b.box('mass', [c, 40], [250, F], z); for (const [x, k] of [[a, -1], [c, 1]] as const) b.box('wall', [Math.min(x, x + k * 0.4), Math.max(x, x + k * 0.4)], [F, F + 1], z); if (i < 3) return; for (const x of [a - 0.3, c + 0.3]) b.box('wood', [x - 0.08, x + 0.08], [F, F + 8.4], [z[0] + 1, z[0] + 1.16], { soft: true }); b.washing([a - 0.3, F + 8.2, z[0] + 1.1], [c + 0.3, F + 8.2, z[0] + 1.1], 6, 460 + i); });
  fence(b, [s[0] - 0.2, 255, Z1 + 0.4], [s[0] - 0.2, 255, 60], 24); fence(b, [s[1] + 0.2, 255, Z1 + 0.4], [s[1] + 0.2, 255, 60], 24);
  for (const k of [-1, 1]) { const dx = end[0] - from[0], dz = end[2] - from[2], ox = (k * 5 * dz) / l, oz = (-k * 5 * dx) / l; fence(b, [from[0] + ox, 255, from[2] + oz], [from[0] + dx * far + ox, 255, from[2] + dz * far + oz], 24); }
  closed(b, end, [SOUTH.to[0], end[1], SOUTH.to[2]], 8);
  // the gate: stone posts, red lanterns going down the steps; a red gate over the road further on
  b.mark({ kind: 'gate', at: SOUTH.at, yaw: Math.PI, size: [10, 9, 1], id: 'south-gate' }, () => { for (const x of s) { b.box('slab', [x - 0.5, x + 0.5], [F, F + 7], [Z1 - 0.7, Z1 + 0.3]); for (const v of [3, 4.3, 5.6]) b.drum('glow', x + (x < sx ? 0.9 : -0.9), [F + v, F + v + 0.85], Z1 - 0.4, 0.4, { soft: true }); } b.box('slab', [s[0] - 1, s[1] + 1], [F + 7, F + 7.8], [Z1 - 0.8, Z1 + 0.4]); b.box('gold', [sx - 2, sx + 2], [F + 5.9, F + 6.9], [Z1 - 0.5, Z1 - 0.4], { soft: true }); });
  for (let i = 0; i < 8; i++) { const q = down(g, i * 5); for (const k of [-3.6, 3.6]) b.drum('glow', q[0] + k, [low + 3.4 - i * 0.2, low + 4.3 - i * 0.2], q[2], 0.42, { soft: true }); }
  // (the road leaves at a slant, so nothing on it shows through the gate from the heart: this stands over the roofs instead)
  const m = down(g, 31);
  b.mark({ kind: 'gate-tower', at: [m[0], F, m[2]], yaw: Math.PI, size: [16, 24, 6], id: 'south-tower' }, () => {
    for (const k of [-5.6, 5.6]) b.box('red', [m[0] + k - 0.8, m[0] + k + 0.8], [F, F + 13], [m[2] - 0.8, m[2] + 0.8]); b.box('red', [m[0] - 7, m[0] + 7], [F + 11.4, F + 13], [m[2] - 1.4, m[2] + 1.4]);
    b.box('gold', [m[0] - 5, m[0] + 5], [F + 13, F + 19], [m[2] - 1.4, m[2] + 1.4]); for (const k of [-5, -2.5, 0, 2.5, 5]) b.box('red', [m[0] + k - 0.3, m[0] + k + 0.3], [F + 13, F + 19], [m[2] - 1.55, m[2] + 1.55]);
    for (const [y, w] of [[14, 17], [19, 14]]) for (const s of [-1, 1]) b.beam('red', [m[0], F + y, m[2] + s * 3.4], [m[0], F + y + 2.6, m[2] + s * 0.2], w, 0.4, { soft: true });
  });
}

// ---------------------------------------------------------------- what stands on the floor: all of it at the edges
/** out on the floor: plan.ts GROVES, CARTS, BOOTHS, and the lion's ground */
function fill(b: Build): void {
  GROVES.forEach(([x, z], i) => b.mark({ kind: 'grove', at: [x, F, z], yaw: 0, size: [3.4, 5, 3.4], id: `grove ${i}` }, () => {
    b.drum('slab', x, [F, F + 0.46], z, 1.46); b.drum('trim', x, [F + 0.46, F + 0.84], z, 1.2); b.drum('plant', x, [F + 0.84, F + 0.96], z, 1.05, { soft: true }); b.drum('wood', x, [F + 0.46, F + 3], z, 0.17);
    const s = 0.95 + (i % 3) * 0.1; b.box('plant', [x - 1.7 * s, x + 1.6 * s], [F + 2.7, F + 4.2], [z - 1.6 * s, z + 1.7 * s], { soft: true }); b.box('plant', [x - 1 * s, x + 1.1 * s], [F + 4.1, F + 5.2], [z - 1.1 * s, z + 0.9 * s], { soft: true });
    if (i % 2) for (const d of [-1.1, 1.1]) b.drum('glow', x + d, [F + 2.1, F + 2.6], z + d, 0.24, { soft: true });
  }));
  CARTS.forEach(([x, z, t], i) => b.mark({ kind: 'cart', at: [x, F, z], yaw: t, size: [2, 1.3, 1], id: `cart ${i}` }, () => {
    const dx = Math.cos(t), dz = -Math.sin(t), p = (u: number, v: number, y: number): P3 => [x + dx * u + dz * -v, F + y, z + dz * u + dx * v];
    b.beam('wood', p(-1, 0, 0.6), p(1, 0, 0.6), 1, 0.4); for (const v of [-0.55, 0.55]) { const q = p(0, v, 0.36); b.drum('trim', q[0], [F, F + 0.72], q[2], 0.1, { soft: true }); b.beam('wood', p(1, v * 0.7, 0.7), p(1.8, v * 0.7, 0.85), 0.07, 0.07, { soft: true }); }
    for (const [u, k] of [[-0.66, 0], [0, 1], [0.66, 2]] as const) b.beam((i % 2 ? ['red', 'ochre', 'plant'] : ['rose', 'plant', 'blush'])[k] as Shade, p(u - 0.3, 0, 0.97 + (k % 2) * 0.08), p(u + 0.3, 0, 0.97 + (k % 2) * 0.08), 0.86, 0.34, { soft: true });
  }));
  BOOTHS.forEach(([x, z, s, c], i) => stall(b, x, F, z, s, c, 40 + i));
  // four stone dragons round the ring where the ways meet, low enough to look over
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = HEART[0] + u * 4.6, z = HEART[2] + v * 4.6; b.mark({ kind: 'stone-dragon', at: [x, F, z], yaw: Math.atan2(u, v), size: [0.9, 1.3, 0.9], id: `dragon ${u} ${v}` }, () => { b.box('trim', [x - 0.45, x + 0.45], [F, F + 0.5], [z - 0.45, z + 0.45]); b.box('gold', [x - 0.28, x + 0.28], [F + 0.5, F + 1.3], [z - 0.28, z + 0.28]); }); }
  // the lion's stage: one step up, red with a gold edge, a tall banner at each corner; nothing hangs between them, so the temple is seen over it
  const { x, z, stage: r, high } = LION;
  b.mark({ kind: 'lion-ground', at: [x, F, z], yaw: Math.PI / 2, size: [2 * r, 5.4, 2 * r], id: 'lion-ground' }, () => {
    b.box('red', [x - r, x + r], [F, F + high], [z - r, z + r]); b.box('gold', [x - r - 0.03, x + r + 0.03], [F + high - 0.1, F + high - 0.03], [z - r - 0.03, z + r + 0.03], { soft: true });
    for (const u of [-1, 1]) for (const v of [-1, 1]) { const px = x + u * (r - 0.2), pz = z + v * (r - 0.2); b.box('gold', [px - 0.07, px + 0.07], [F + high, F + 5.4], [pz - 0.07, pz + 0.07]); b.box(v * u > 0 ? 'red' : 'ochre', [px - 0.02, px + 0.02], [F + 1.9, F + 5.2], [Math.min(pz, pz + v * 1), Math.max(pz, pz + v * 1)], { soft: true }); }
  });
}
function stalls(b: Build): void {
  COOKS.forEach(([x, z, c], i) => { stall(b, x, F, z, -1, c, i); b.drum('metal', x + 0.5, [F + 0.95, F + 1.2], z, 0.36); b.drum('ember', x + 0.5, [F + 1.2, F + 1.24], z, 0.3, { soft: true }); b.clutter(X(z + 3, -1), [x - 1.4, x + 1.4], F, 0.8, 470 + i, 1.2); });
  for (const [x, z] of TABLES) b.table(x, F, z);
  // Auntie Seven's teahouse stall, in the corner by the sunny wall
  b.mark({ kind: 'tea-stall', at: [94, F, -34.4], yaw: -Math.PI / 2, size: [5, 3.6, 10], id: 'auntie-seven' }, () => { b.box('wood', [92.3, 93], [F, F + 1], [-39, -30]); b.box('wood', [96.6, 97], [F, F + 3], [-39, -30]); b.box('wood', [93, 97], [F, F + 3], [-39.3, -39]); for (const z of [-39, -34.5, -30]) b.box('red', [92, 92.2], [F, F + 3.2], [z - 0.1, z + 0.1]); b.beam('red', [97.2, F + 4, -34.5], [90.6, F + 3.1, -34.5], 10, 0.1); b.sign(Z(90.6, -1), [-37, -32], [F + 3.2, F + 4.3], [0, 0.2]); for (let z = -38; z < -30; z += 1.6) b.drum('metal', 92.7, [F + 1, F + 1.35], z, 0.16, { soft: true }); for (const z of [-37, -34.4, -31.8]) b.drum('glow', 91, [F + 2, F + 2.8], z, 0.3, { soft: true }); });
  b.marks.push({ kind: 'steam', at: [94.4, F + 1.2, -36], yaw: 0, id: 'seven-steam' });
  // the broken clock at the mouth of Train Street: from the tea stall the eye goes to its face, and past it up the street to the tower
  const [cx, cz] = CLOCK;
  b.mark({ kind: 'clock', at: [cx, F, cz], yaw: Math.PI / 2, size: [3.4, 16, 3.4], id: 'broken-clock' }, () => {
    b.box('slab', [cx - 2, cx + 2], [F, F + 0.5], [cz - 2, cz + 2]); b.box('ochre', [cx - 1.2, cx + 1.2], [F + 0.4, F + 11], [cz - 1.2, cz + 1.2]); b.box('slab', [cx - 1.7, cx + 1.7], [F + 11, F + 14.6], [cz - 1.7, cz + 1.7]); b.box('red', [cx - 2, cx + 2], [F + 14.6, F + 15.2], [cz - 2, cz + 2]);
    // a face to the stall and the road (east) and one to the floor (south), stopped at five past seven
    b.box('sign', [cx + 1.7, cx + 1.8], [F + 11.6, F + 14], [cz - 1.2, cz + 1.2], { soft: true }); b.box('dark', [cx + 1.8, cx + 1.86], [F + 12.8, F + 13.8], [cz - 0.05, cz + 0.05], { soft: true }); b.beam('dark', [cx + 1.83, F + 12.8, cz], [cx + 1.83, F + 12.2, cz + 0.5], 0.1, 0.06, { soft: true });
    b.box('sign', [cx - 1.2, cx + 1.2], [F + 11.6, F + 14], [cz + 1.7, cz + 1.8], { soft: true }); b.box('dark', [cx - 0.05, cx + 0.05], [F + 12.8, F + 13.8], [cz + 1.8, cz + 1.86], { soft: true }); b.beam('dark', [cx, F + 12.8, cz + 1.83], [cx - 0.5, F + 12.2, cz + 1.83], 0.06, 0.1, { soft: true });
    b.box('wood', [cx + 1.2, cx + 1.3], [F + 1, F + 2.2], [cz - 0.5, cz + 0.5], { soft: true });
  });
  b.box('wood', [9.9, 10.5], [F, F + 0.46], [30.6, 33.2]);
  b.drum('red', LION.x - 4.75, [F, F + 0.9], LION.z + 1, 0.5); // the lion's drum
  for (const [x, z] of [[102.6, 47.6], [103.4, 46.4], [96.6, 48.4]]) b.crate(x, F, z, 1, 0.9, 1);
}
