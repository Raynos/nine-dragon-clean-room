// Taiping Ward by hand, in grey: one court round Mr. Ho's pot, one stair down to it, one street out of it. plan.ts has
// the numbers and says why.
import { Build, type Face, type P3, type Shade, type Span } from '../build';
import type { PlaceDef } from '../types';
import { ARCADE, CARTS, CHALK, CHALKED, COT, COURT, F, GATE, GROVES, HO, LAUNDRY, LIFE, LOFT, LOW, perches, PLANK, ROOF, SHAFT, SHOPS, SOUTH_TOP, spots, STAIR, STEPS_JOIN, SURGERY, TABLES, TEA, TERRACE, TOOTH, TOP, VEIN_JOIN } from './plan';

const X = (at: number, out: 1 | -1): Face => ({ along: 'x', at, out }), Z = (at: number, out: 1 | -1): Face => ({ along: 'z', at, out });
const [X0, X1] = COURT.x, [Z0, Z1] = COURT.z, EAST = STAIR.x[1];

/** `people`: grey figures on the places of plan.ts LIFE, for a picture. The game has real ones */
export function buildTaiping(o: { people?: boolean } = {}): Build {
  const b = new Build();
  holds(b); floors(b); gate(b); stair(b); west(b); south(b); north(b); east(b); chalk(b); shaft(b); vein(b); ho(b); fill(b); lids(b);
  if (o.people) for (const s of LIFE.spots) b.folk(s.at[0], s.at[1], s.at[2], s.doing === 'sit');
  return b;
}
export { spots };
export const place: PlaceDef = {
  id: 'taiping-ward', name: 'Taiping Ward', zh: '太平坊',
  box: { min: [-120, 166, 4], max: [-34, TOP, 112] }, build: () => buildTaiping(),
  spawn: { at: [-40, GATE, 109], yaw: 0 }, spots, perches,
  roads: [
    { id: 'water-gate', name: 'The Water Gate', path: [[-40, GATE, 110], [-41, GATE, 95]], wide: 10 },
    { id: 'gate-stair', name: 'The Gate Stair', path: [[-41, GATE, 95], [-41, STAIR.mid, 77], [-41, STAIR.mid, 73], [-41, F, 56], [-42, F, 53]], wide: 10 },
    { id: 'noodle-court', name: 'The Noodle Court', path: [[-42, F, 53], [-57, F, 75], [-74, F, 79], [-100, F, 79], [-113, F, 62]], wide: 10 },
    { id: 'kitchen-row', name: 'Kitchen Row', path: [[-113, F, 97], [-64, F, 97]], wide: 5 },
    { id: 'chalk-street', name: 'Chalk Street', path: [[-113, F, 62], [-113, F, 57], [-113, LOW, 41], [-113, LOW, 20]], wide: 10 },
  ],
  courts: [{ id: 'noodle-court', name: 'The Noodle Court', y: F, poly: [[X0, Z0], [LAUNDRY.x[0], Z0], [LAUNDRY.x[0], LAUNDRY.z[0]], [EAST, LAUNDRY.z[0]], [EAST, 55.6], [X1, 55.6], [X1, Z1], [X0, Z1]] }],
};

// ---------------------------------------------------------------- small things
/** a wall for the body only: the edge of what is built */
const fence = (b: Build, p: P3, q: P3, high = 16): void => b.beam('mass', [p[0], p[1] + high / 2, p[2]], [q[0], q[1] + high / 2, q[2]], 0.3, high, { ghost: true });
/** a counter under a cloth. `s`: which way its front looks along z */
function stall(b: Build, x: number, y: number, z: number, s: 1 | -1, cloth: Shade, k: number, kind = 'stall', long = 4): void {
  b.mark({ kind, at: [x, y, z], yaw: s > 0 ? 0 : Math.PI, size: [long, 2.8, 2], id: `taiping ${kind} ${k}` }, () => {
    b.box('wood', [x - long / 2, x + long / 2], [y, y + 0.95], [z - 0.4, z + 0.4]);
    for (let i = 0; i < 4; i++) b.box((['red', 'plant', 'cloth', 'metal'] as const)[(i + k) % 4], [x - long / 2 + 0.1 + i * (long / 4), x - long / 2 - 0.05 + (i + 1) * (long / 4)], [y + 0.95, y + 1.15 + ((i * 7 + k) % 3) * 0.1], [z - 0.32, z + 0.32], { soft: true });
    for (const u of [-1, 1]) b.box('trim', [x + (u * long) / 2 - 0.04, x + (u * long) / 2 + 0.04], [y, y + 2.7], [z + s * 0.5 - 0.04, z + s * 0.5 + 0.04], { soft: true });
    b.beam(cloth, [x, y + 3.1, z - s * 1.4], [x, y + 2.7, z + s * 1.2], long + 0.5, 0.06, { soft: true }); b.drum('glow', x, [y + 2.1, y + 2.5], z + s * 0.7, 0.2, { soft: true });
  });
}
function tree(b: Build, x: number, z: number, s = 1, y: number = F): void { b.drum('slab', x, [y, y + 0.46], z, 1.46); b.drum('trim', x, [y + 0.46, y + 1.04], z, 1.2); b.drum('plant', x, [y + 1.04, y + 1.16], z, 1.05, { soft: true }); b.drum('wood', x, [y + 0.4, y + 3 * s], z, 0.18); b.box('plant', [x - 1.7 * s, x + 1.6 * s], [y + 2.6 * s, y + 4.1 * s], [z - 1.6 * s, z + 1.7 * s], { soft: true }); b.box('plant', [x - 1 * s, x + 1.1 * s], [y + 4.1 * s, y + 5 * s], [z - 1.1 * s, z + 0.9 * s], { soft: true }); }
/** roofs to hook up to, and a canopy under each to come down by */
function holds(b: Build): void {
  for (const [id, x] of [['a', -107.7], ['b', -80.7]] as const) { b.lip(`taiping-arcade-${id}`, [x, ROOF, ARCADE.z[0]], [0, 1], 1.8); b.hop([x, ROOF, ARCADE.z[0]], [0, 1], F + 3.6); }
  b.lip('taiping-loft', [-68, ROOF, LOFT.z[1]], [0, -1], 1.8); b.hop([-68, ROOF, LOFT.z[1]], [0, -1], F + 3.6);
}

// ---------------------------------------------------------------- the ground
function floors(b: Build): void {
  const under = 1.6;
  b.plate('floor', [X0 - 1, X1], F, [Z0 - 2, ARCADE.z[1] + 1], under, [[[SHAFT.x[0] - 1, SHAFT.x[1]], [Z0 - 2, Z0 - 1]]]);
  b.plate('floor', [X1, EAST + 0.5], F, [LAUNDRY.z[0] - 1, STAIR.z[0]], under); b.plate('floor', [LAUNDRY.x[0] - 1, X1], F, [LAUNDRY.z[0] - 1, Z0 - 2], under);
  // paving seams, so the eye has something to measure by
  for (let x = X0 + 8; x < X1; x += 8) b.box('slab', [x - 0.05, x + 0.05], [F, F + 0.03], [Z0, Z1], { soft: true });
  for (let z = Z0 + 9; z < Z1; z += 9) b.box('slab', [X0, X1], [F, F + 0.03], [z - 0.05, z + 0.05], { soft: true });
  b.drain('x', [X0 + 2, X1 - 2], 81.4, F + 0.03);
}

// ---------------------------------------------------------------- the way in: the Water Gate and the one stair
function gate(b: Build): void {
  const [x0, x1] = TERRACE.x, [z0, z1] = TERRACE.z, [jx, , jz] = STEPS_JOIN.at, half = STEPS_JOIN.wide / 2;
  b.plate('floor', [x0, x1 + 0.5], GATE, [z0, z1], 1.2); b.box('mass', [x0 + 0.7, x1], [F, GATE - 1.2], [z0 + 0.7, z1]);
  for (let z = z0 + 4; z < z1; z += 4.5) b.box('slab', [x0, x1], [GATE, GATE + 0.03], [z - 0.05, z + 0.05], { soft: true });
  // its face over the court, and its side over the arcade's roof
  b.homes(X(z0, -1), [x0, X1], F, ['wBwP', 'PwCw', 'wBwB', 'CwPw', 'TDsT'], { back: 0.7, to: GATE - 1.2, seed: 701, tint: 'amber', shade: 'ochre' });
  b.homes(Z(x0, -1), [z0, SOUTH_TOP > GATE ? ARCADE.z[1] : z1], ROOF, ['wBw', 'PwC', 'wDw'], { back: 0.7, to: GATE - 1.2, seed: 702, shade: 'blush' });
  // the rail you look over, open at the plank
  const a = PLANK.x - PLANK.wide / 2, c = PLANK.x + PLANK.wide / 2;
  b.rail([x0, GATE, z0 + 0.1], [a - 0.2, GATE, z0 + 0.1], { shade: 'red' }); b.rail([c + 0.2, GATE, z0 + 0.1], [STAIR.x[0], GATE, z0 + 0.1], { shade: 'red' }); b.rail([x0 + 0.1, GATE, z0], [x0 + 0.1, GATE, ARCADE.z[1]], { shade: 'red' });
  b.mark({ kind: 'plank', at: [PLANK.x, GATE, z0], yaw: Math.PI, size: [PLANK.wide, 0.3, 2.8], id: 'glide-plank' }, () => {
    b.box('wood', [a, c], [GATE - 0.02, GATE + 0.2], [PLANK.z[1], PLANK.z[0] + 0.5]); for (const x of [a - 0.2, c + 0.2]) { b.box('red', [x - 0.08, x + 0.08], [GATE, GATE + 3.4], [z0, z0 + 0.16]); b.box('cloth', [x - 0.02, x + 0.02], [GATE + 2, GATE + 3.3], [z0 - 1, z0], { soft: true }); }
  });
  // the Gate: two posts, a leaking water main for a lintel, a curtain of drips to walk in by
  b.mark({ kind: 'water-gate', at: [jx, GATE, jz - 1], yaw: Math.PI, size: [14, 9, 2], id: 'water-gate' }, () => {
    for (const s of [-1, 1]) { const x = jx + s * (half + 0.9); b.box('slab', [x - 0.9, x + 0.9], [GATE, GATE + 8.4], [jz - 2, jz]); b.box('red', [x - 0.94, x + 0.94], [GATE, GATE + 1.8], [jz - 2.04, jz], { soft: true }); }
    b.beam('rail', [x0, GATE + 9, jz - 1], [x1, GATE + 9, jz - 1], 1.7, 1.7, { drum: true, soft: true }); for (const x of [-56, -47.6, -36.6]) b.drum('trim', x, [GATE + 7.9, GATE + 10.1], jz - 1, 0.24, { soft: true });
    b.box('slab', [jx - half - 1.8, jx + half + 1.8], [GATE + 6.6, GATE + 8.2], [jz - 1.8, jz - 0.2]); b.box('sign', [jx - 3, jx + 3], [GATE + 6.8, GATE + 8], [jz - 1.95, jz - 1.8], { soft: true });
    for (let i = 0; i < 16; i++) { const x = jx - half + 0.4 + i * 0.62, l = 1.2 + ((i * 7) % 5) * 0.9; b.box('cold', [x - 0.012, x + 0.012], [GATE + 6.6 - l, GATE + 6.6], [jz - 0.9, jz - 0.876], { soft: true }); }
  });
  // the houses the Gate is let into: the street's south side, and up to the lid
  const y1 = TOP; b.homes(X(jz - 0.2, -1), [x0, jx - half - 1.8], GATE, ['wBwP', 'PwCw', 'wLwB', 'BwPw', 'wCwB', 'PwBw', 'wBwC', 'TDTs'], { back: 0.2, to: y1, seed: 703, shade: 'mint' });
  b.homes(X(jz - 0.2, -1), [jx - half - 1.8, x1], GATE + 10.6, ['wBwPw', 'PwBwB', 'wCwLw', 'BwPwB', 'wLwCw'], { back: 0.2, to: y1, seed: 704, shade: 'wall' }); b.box('wall', [jx + half + 1.8, x1], [GATE, GATE + 10.6], [jz - 0.4, jz]);
  // shut until the Steps are built
  b.mark({ kind: 'closed', at: [jx, GATE, jz - 0.4], yaw: Math.PI, size: [STEPS_JOIN.wide, 1.2, 0.3], id: 'eighteen-steps' }, () => { fence(b, [jx - half, GATE, jz - 0.2], [jx + half, GATE, jz - 0.2], 12); for (const y of [0.5, 1]) b.beam(y > 0.7 ? 'red' : 'cloth', [jx - half, GATE + y, jz - 0.3], [jx + half, GATE + y, jz - 0.3], 0.1, 0.25, { soft: true }); b.box('slab', [jx - half - 2, jx + half + 2], [GATE - 0.2, GATE + 11], [jz + 5, jz + 5.4], { soft: true }); });
  // cards and caged birds in the corner
  b.table(-56, GATE, 107); for (const [x, z] of [[-58.6, 104.6], [-58.6, 109.4], [-50.4, 109.6]] as const) b.pot(x, GATE, z, 1.5); tree(b, -51, 102.6, 0.9, GATE); stall(b, -36.4, GATE, 101, 1, 'mint', 10, 'stall', 3);
  for (const x of [-57, -54.6, -52.2]) { b.box('bars', [x - 0.28, x + 0.28], [GATE + 2.6, GATE + 3.3], [109.6, 110.16], { soft: true }); b.box('rail', [x - 0.01, x + 0.01], [GATE + 3.3, GATE + 5], [109.87, 109.89], { soft: true }); }
  b.box('wood', [-53.4, -50.6], [GATE, GATE + 0.46], [110.9, 111.5]);
}
function stair(b: Build): void {
  const { x, z: [z0, z1, z2, z3], mid } = STAIR;
  b.mark({ kind: 'great-stair', at: [(x[0] + x[1]) / 2, F, z3], yaw: Math.PI, size: [10, 17, 38], id: 'gate-stair' }, () => {
    b.stair('z', z0, z1, GATE, mid, x, { rails: 'low', railShade: 'red' }); b.plate('floor', x, mid, [z2, z1], 0.5); b.stair('z', z2, z3, mid, F, x, { rails: 'low', railShade: 'red' }); b.rail([x[0] + 0.06, mid, z2], [x[0] + 0.06, mid, z1], { shade: 'red' });
  });
  // solid under it: nobody looks for a way in beneath
  for (const [p, q, y0, y1] of [[z1, z0, mid, GATE], [z3, z2, F, mid]] as const) { const n = 9, l = (q - p) / n; for (let i = 0; i < n; i++) { const y = y0 + ((y1 - y0) * i) / n - 0.45; if (y > F + 0.1) b.box('wall', [x[0], EAST], [F, y], [p + i * l, p + (i + 1) * l + 0.01]); } }
  b.box('wall', [x[0], EAST], [F, mid - 0.5], [z2, z1]);
  // (its side, over the court: windows while there is room for them)
  b.homes(Z(x[0] - 0.02, -1), [77.4, Z1], F, ['wLwBw', 'TsDsT'], { back: 0.02, to: 202, seed: 705, shade: 'blush', pipes: false });
  b.homes(Z(x[0] - 0.02, -1), [66.6, 77.4], F, ['TsT'], { back: 0.02, h: 3.6, seed: 706, shade: 'mint', pipes: false }); b.box('red', [x[0] - 0.06, x[0] - 0.02], [F, F + 1.1], [60, 66.6], { soft: true });
  for (const [z, y] of [[70, 198.2], [74.6, 199.4], [79, 203]] as const) b.sign(Z(x[0] - 0.02, -1), [z - 1.3, z + 1.3], [y, y + 1.2], [0.05, 0.25], z === 74.6 ? 'red' : 'sign');
  // lanterns down the middle, so that it is read as the way; soup on the landing
  for (const [z, y] of [[92, 210], [86, 207], [80, 204], [75, 202.5], [69, 200.5], [63, 197.5], [57, 194.5]] as const) for (const s of [0.5, 9.5]) { b.box('red', [x[0] + s - 0.06, x[0] + s + 0.06], [y - 0.6, y + 3.1], [z - 0.06, z + 0.06], { soft: true }); b.drum('glow', x[0] + s, [y + 3, y + 3.7], z, 0.26, { soft: true }); }
  stall(b, -38.6, mid, 74.2, 1, 'ochre', 9, 'stall', 2.4);
}

// ---------------------------------------------------------------- the four sides of the court
function west(b: Build): void {
  // a hundred dentists, all the way up
  b.homes(Z(X0, 1), [57, Z1 + 1], F, ['wBwPwBwLwP', 'PwLwBwCwBw', 'wCwBwPwBwL', 'BwPwLwBwPw', 'wLwCwPwLwB', 'PwBwBwCwPw', 'wBwLwPwBwC', 'BwCwBwLwBw', 'wPwBwCwPwL', 'WcWcWcWcWc', 'PcWcWcWcWc', 'WcWcWcWcWc', 'D#cWDWcWcW'], { to: TOP, seed: 711, tint: 'white', shade: 'pale' });
  b.mark({ kind: 'dentist-signs', at: [X0, F, 76], yaw: Math.PI / 2, size: [34, 22, 1.4], id: 'dentist-signs' }, () => {
    // (from over the surgeries' glass up)
    for (let k = 3; k < 7; k++) for (let i = 0; i < 9; i++) { const z = 60.2 + i * 3.7 + (k % 2) * 1.5, y = F + 4.5 + k * 2.75 + ((i * 5 + k * 3) % 4) * 0.3, up = (i + k) % 3 === 0; if (Math.abs(z - TOOTH[2]) < 4.6 && y - TOOTH[1] < 4) continue; if (up) b.sign(Z(X0, 1), [z - 0.4, z + 0.4], [y - 0.3, y + 2.1], [0.25, 0.5], k % 2 ? 'cold' : 'sign'); else b.sign(Z(X0, 1), [z - 1.1, z + 1.1], [y, y + 1.1], [0.2, 0.45], (['sign', 'cold', 'red'] as Shade[])[(i + k) % 3]); }
  });
  // the surgeries: two storeys of white glass, a chair and whoever bends over it dark against the light in each
  { const f = Z(X0, 1), { z: [z0, z1], up, tall, n } = SURGERY, w = (z1 - z0) / n, soft = { soft: true } as const;
    for (const [k, v] of up.entries()) b.mark({ kind: 'lit-front', at: [X0, F + v, (z0 + z1) / 2], yaw: Math.PI / 2, size: [z1 - z0, tall, 0.5], id: `surgery ${k}` }, () => {
      const y = F + v; b.on(f, 'red', [z0 - 0.2, z1 + 0.2], [y - 0.35, y], [0, 0.5], soft); b.on(f, 'metal', [z0 - 0.2, z1 + 0.2], [y + tall, y + tall + 0.2], [0, 0.7], soft);
      for (let i = 0; i < n; i++) b.on(f, 'cold', [z0 + i * w + 0.07, z0 + (i + 1) * w - 0.07], [y, y + tall], [0.03, 0.1], soft);
      for (let i = 0; i <= n; i++) b.on(f, 'trim', [z0 + i * w - 0.07, z0 + i * w + 0.07], [y, y + tall], [0, 0.24], soft);
      for (let i = k; i < n; i += 2) {
        const c = z0 + (i + 0.5) * w, seen = (u: Span, t: Span): void => b.on(f, 'dark', [c + u[0], c + u[1]], [y + t[0], y + t[1]], [0.1, 0.12], soft);
        seen([-1, 0.5], [0.55, 0.75]); seen([-0.4, -0.1], [0, 0.55]); seen([-1.2, -0.9], [0.65, 1.3]); // the chair
        seen([0.6, 1.1], [0, 1.45]); seen([0.1, 0.7], [1.1, 1.3]); seen([0.65, 0.95], [1.5, 1.82]); // who bends over it
        seen([-0.5, 0.1], [2, 2.12]); seen([-0.24, -0.16], [2.12, tall]); // the lamp
      }
    }); }
  b.mark({ kind: 'giant-tooth', at: TOOTH, yaw: Math.PI / 2, size: [2, 6.6, 6.4], id: 'giant-tooth' }, () => { const [x, y, z] = TOOTH; b.beam('trim', [X0, y + 3.3, z], [x + 1, y + 3.3, z], 0.24, 0.24, { soft: true }); b.drum('lamp', x, [y - 0.9, y + 3.2], z, 3.1, { soft: true }); for (const s of [-1, 1]) b.box('lamp', [x - 0.9, x + 0.9], [y - 3.8, y - 0.7], [z + s * 1.8 - 0.85, z + s * 1.8 + 0.85], { soft: true }); });
  // Dr. Fong's chair, out in the air, and the bench for who is next
  b.mark({ kind: 'dentist-chair', at: [-114.8, F, 83], yaw: Math.PI / 2, size: [1.9, 1.4, 0.9], id: 'fong-chair' }, () => { b.box('red', [-115.7, -114.2], [F + 0.45, F + 0.65], [82.6, 83.4]); b.beam('red', [-115.6, F + 0.6, 83], [-116.2, F + 1.4, 83], 0.8, 0.14); b.drum('metal', -114.9, [F, F + 0.45], 83, 0.22); b.box('metal', [-115.2, -114.8], [F, F + 2.1], [84.2, 84.4]); b.drum('lamp', -114.8, [F + 2, F + 2.14], 83.8, 0.3, { soft: true }); });
  for (const z of [79, 87.5]) b.box('wood', [-116.7, -115.9], [F, F + 0.46], [z - 1.3, z + 1.3]);
  // the first chalk: a white door at the turn, its number as tall as you are
  chalked(b, 62, F, true); { const f = Z(CHALK.x[0], 1); b.awning(f, [59.6, 64.4], F + 5.2, 1.8, 'red', 0.5); for (const z of [60, 64]) b.drum('glow', CHALK.x[0] + 1, [F + 3.2, F + 4.1], z, 0.36, { soft: true }); }
}
function south(b: Build): void {
  const [x0, x1] = ARCADE.x, [z0, z1] = ARCADE.z;
  // the street under the houses: posts, a roof to stand on, shops along the back
  b.box('slab', [x0 - 0.5, x1], [ROOF - 0.5, ROOF], [z0 - 0.35, z1 + 0.5]); b.box('ochre', [x0, x1], [ROOF - 1.1, ROOF - 0.5], [z0, z0 + 0.5]);
  for (let x = x0 + 5.8; x < x1 - 2; x += 9) { b.box('slab', [x - 0.35, x + 0.35], [F, ROOF - 0.5], [z0 + 0.1, z0 + 0.8]); b.box('red', [x - 0.38, x + 0.38], [F, F + 1.2], [z0 + 0.07, z0 + 0.83], { soft: true }); b.bulb(x + 4.5, F + 4.2, z0 + 3, ROOF - 0.5); }
  b.homes(X(z1, -1), [x0, x1], F, ['sWcWsWwWsWcWs', 'TDWTDTWDTWDTD'], { back: 0.7, to: ROOF - 0.5, seed: 721, tint: 'amber', shade: 'blush' });
  b.homes(Z(x1, -1), [z0, z1], F, ['wsw', 'TDs'], { back: 0.1, to: ROOF - 0.5, seed: 725, tint: 'amber', shade: 'mint' }); b.homes(Z(x0, 1), [z0, z1], F, ['w#w', 'TDs'], { back: 0.7, to: ROOF - 0.5, seed: 726, tint: 'amber', shade: 'pale' }); b.sign(Z(x0, 1), [96, 100.6], [F + 3.4, F + 4.8], [0.05, 0.25]);
  SHOPS.forEach((x, i) => stall(b, x, F, 100.8, -1, (['red', 'ochre', 'mint', 'red'] as Shade[])[i], 20 + i, 'stall', 3.6));
  // the shared kitchen: stoves down the back wall, pots on all of them
  b.mark({ kind: 'shared-kitchen', at: [-79, F, 102.6], yaw: Math.PI, size: [8, 2.6, 1.8], id: 'shared-kitchen' }, () => { b.box('wall', [-83, -75], [F, F + 0.9], [101.9, 103.6]); for (let i = 0; i < 5; i++) { const x = -82 + i * 1.5; b.drum('ember', x, [F + 0.9, F + 0.96], 102.6, 0.34, { soft: true }); b.drum('metal', x, [F + 0.96, F + 1.5 + (i % 2) * 0.25], 102.6, 0.36, { soft: true }); } b.box('metal', [-83.2, -74.8], [F + 2.7, F + 3.3], [101.7, 103.9], { soft: true }); });
  // over it, the roof with beans on it; then the houses, only to 222 so the sun comes over them
  b.rail([x0, ROOF, z0 - 0.28], [x1, ROOF, z0 - 0.28]); b.homes(X(z1, -1), [x0, x1], ROOF, ['wBwPwBwPwBwLwB', 'PwLwBwCwBwPwBw', 'wCwPwBwLwPwBwC', 'BwBwLwPwCwBwPw', 'wPwBwPwBwBwLwB', 'DwLwDwPwLwDwBw'], { to: SOUTH_TOP, seed: 722, shade: 'mint' });
  for (const [x, l] of [[-100, 7], [-74, 8], [-92.6, 4]] as const) { b.box('wood', [x - l / 2, x + l / 2], [ROOF, ROOF + 0.45], [100.6, 102]); b.box('plant', [x - l / 2 + 0.1, x + l / 2 - 0.1], [ROOF + 0.45, ROOF + 1.5], [100.7, 101.9], { soft: true }); } b.tank(-114, ROOF, 101.4, 1, 1.8); b.washing([-112, ROOF + 2.6, 98], [-102, ROOF + 2.6, 98], 7, 726); for (const x of [-112, -102]) b.box('trim', [x - 0.04, x + 0.04], [ROOF, ROOF + 2.6], [97.96, 98.04], { soft: true });
  b.homes(Z(X0, 1), [z1, 112], SOUTH_TOP, ['wBw', 'PwL', 'wCw', 'BwP', 'wDw'], { to: TOP, seed: 727, shade: 'pale' });
  b.homes(Z(X0, 1), [Z1 + 1, z1], ROOF, ['wBw', 'PwL', 'wCw', 'BwP', 'wLw', 'PwB', 'wBw', 'CwP', 'wPw', 'BwL', 'wDw'], { to: TOP, seed: 723, shade: 'pale' });
  // the back row over 222, on the plan's own edge
  b.box('metal', [x0 - 2, x1], [SOUTH_TOP - 0.3, SOUTH_TOP], [z1 - 0.2, 112], { soft: true }); b.homes(X(111.8, -1), [x0 - 2, x1], SOUTH_TOP, ['wBwPwBwPwBwLwBw', 'PwLwBwCwBwPwBwP', 'wCwPwBwLwPwBwCw', 'BwBwLwPwCwBwPwL', 'wDwBwDwBwBwDwBw'], { back: 0.2, to: TOP, seed: 724, shade: 'ochre' });
  for (const x of [-110, -96, -80, -68]) b.tank(x, SOUTH_TOP, 108, 1.2, 2.2); fence(b, [x0, SOUTH_TOP, z1], [x1, SOUTH_TOP, z1], 18);
}
function north(b: Build): void {
  const [x0, x1] = LOFT.x, [z0, z1] = LOFT.z;
  // the low house: its roof is for the pigeons, and for you; the lift's door in its front, with the speaker over it
  b.box('mass', [x0, x1 - 0.7], [F, ROOF - 0.2], [z0, z1 - 0.7]); b.homes(X(z1, 1), [x0, x1], F, ['wBwPwLw', 'T#DTsTD'], { back: 0.7, to: ROOF - 0.2, seed: 731, tint: 'amber', shade: 'ochre' }); b.homes(Z(x1, 1), [z0, z1], F, ['wLw', 'sDT'], { back: 0.7, to: ROOF - 0.2, seed: 732, shade: 'ochre' });
  b.box('metal', [x0, x1], [ROOF - 0.2, ROOF], [z0, z1 + 0.35]); b.rail([x0, ROOF, z1 + 0.28], [x1, ROOF, z1 + 0.28]); b.rail([x1 - 0.1, ROOF, z0], [x1 - 0.1, ROOF, z1]); b.rail([x0 + 0.1, ROOF, z0], [x0 + 0.1, ROOF, z1]); fence(b, [x0, ROOF, z0], [x0, ROOF, z1], 30);
  b.mark({ kind: 'lift-door', at: [-83.4, F, z1], yaw: 0, size: [3, 4, 0.5], id: 'hall-lift' }, () => { b.box('metal', [-84.9, -81.9], [F, F + 2.9], [z1, z1 + 0.14]); b.box('trim', [-83.44, -83.36], [F, F + 2.8], [z1 + 0.14, z1 + 0.17], { soft: true }); b.box('red', [-85.1, -81.7], [F + 2.9, F + 3.15], [z1, z1 + 0.3], { soft: true }); b.box('gold', [-83.7, -83.1], [F + 3.3, F + 3.7], [z1, z1 + 0.5], { soft: true }); });
  b.mark({ kind: 'pigeon-loft', at: [-79, ROOF, 51.6], yaw: 0, size: [5, 2.2, 2], id: 'pigeon-loft' }, () => { b.box('wood', [-81.5, -76.5], [ROOF, ROOF + 1.9], [50.2, 52]); b.box('bars', [-81.3, -76.7], [ROOF + 0.8, ROOF + 1.7], [52, 52.05], { soft: true }); b.box('metal', [-81.8, -76.2], [ROOF + 1.9, ROOF + 2], [50.1, 52.5], { soft: true }); });
  for (const x of [-72, -65.4]) b.pot(x, ROOF, 51.4, 1.3);
  b.homes(X(z0, 1), [x0 - 0.5, x1], ROOF, ['wBwPwBw', 'PwLwBwC', 'wCwPwLw', 'BwBwCwP', 'wPwLwBw', 'LwBwPwB', 'wCwBwLw', 'BwPwCwB', 'wBwLwPw', 'PwBwBwL', 'wDwPwDw'], { to: TOP, seed: 733, shade: 'blush' });
  // the wash-house corner: tubs, a tap, sheets on lines across
  const [l0, l1] = LAUNDRY.x, lz = LAUNDRY.z[0];
  b.homes(X(lz, 1), [l0, l1], F, ['wBwPwBwP', 'PwLwBwCw', 'wCwPwLwB', 'BwBwCwPw', 'wPwLwBwL', 'LwBwPwBw', 'wCwBwLwP', 'BwPwCwBw', 'wBwLwPwB', 'PwBwBwLw', 'wLwPwBwC', 'BwLwBwPw', 'TDsWTsDT'], { to: TOP, seed: 734, shade: 'mint' });
  b.mark({ kind: 'wash-house', at: [-55, F, 49.2], yaw: 0, size: [10, 1, 1.4], id: 'wash-house' }, () => { for (let i = 0; i < 4; i++) { const x = -60 + i * 2.6; b.box('slab', [x - 1, x + 1], [F, F + 0.8], [lz + 0.1, lz + 1.5]); b.box('cold', [x - 0.8, x + 0.8], [F + 0.8, F + 0.83], [lz + 0.3, lz + 1.3], { soft: true }); } });
  for (const [i, z] of [51.6, 54, 56.4].entries()) b.washing([l0, F + 5.4 + i * 0.5, z], [STAIR.x[0] - 1, F + 5.2 + i * 0.6, z + 0.4], 8, 735 + i);
}
function east(b: Build): void {
  // the houses the stair runs down beside
  b.homes(Z(EAST, -1), [LAUNDRY.z[0], STAIR.z[0]], F, ['wBwPwBwPwBwLw', 'PwLwBwCwBwPwB', 'wCwPwBwLwPwBw', 'BwBwLwPwCwBwP', 'wPwBwPwBwBwLw', 'LwBwCwPwBwPwB', 'wCwBwLwBwPwCw', 'BwPwCwBwLwBwP', 'wBwLwPwBwCwPw', 'PwBwBwLwPwBwL', 'wLwPwBwPwLwBw', 'wwwwwwwwwwwww', 'wsDwwwwwwwwww'], { to: TOP, seed: 741, shade: 'wall' });
  b.homes(Z(TERRACE.x[1], -1), [TERRACE.z[0], TERRACE.z[1]], GATE, ['wBwPw', 'PwLwB', 'wCwPw', 'BwBwL', 'wPwBw', 'LwBwP', 'wBwLw', 'TDsTD'], { to: TOP, seed: 742, shade: 'ochre' }); b.box('wall', [EAST, TERRACE.x[1] + 0.5], [GATE, TOP], [TERRACE.z[0] - 0.4, TERRACE.z[0]]);
}

// ---------------------------------------------------------------- the way out: the chalk street, the shaft beside it, the pipes at its end
/** a door with a number on it in chalk. `big`: the first one, to be seen from the pot */
function chalked(b: Build, z: number, y: number, big = false): void {
  const f = Z(CHALK.x[0], 1), w = big ? 1.5 : 0.85, h = big ? 3.4 : 2.3;
  b.mark({ kind: 'chalk-door', at: [CHALK.x[0], y, z], yaw: Math.PI / 2, size: [w * 2, h, 0.3], id: `chalk ${z}` }, () => { b.on(f, 'red', [z - w, z + w], [y, y + h], [0.02, 0.12]); b.on(f, 'trim', [z - w - 0.12, z + w + 0.12], [y + h, y + h + 0.14], [0, 0.2], { soft: true }); b.on(f, 'sign', [z - w * 0.7, z + w * 0.7], [y + h * 0.45, y + h * 0.8], [0.12, 0.14], { soft: true }); if (big) b.on(f, 'sign', [z - w, z + w], [y + h + 0.3, y + h + 1.2], [0.02, 0.2], { soft: true }); });
}
function chalk(b: Build): void {
  const [x0, x1] = CHALK.x, [s0, s1] = CHALK.stair, end = CHALK.end;
  b.stair('z', s0, s1, F, LOW, CHALK.x, { rails: 'none' }); b.plate('floor', [x0 - 1, TEA.x[1] + 0.5], LOW, [end - 1, TEA.z[1]], 1.4); b.plate('floor', [x0 - 1, x1 + 0.5], LOW, [TEA.z[1], s1 + 0.3], 1.4);
  for (let z = end + 4; z < s1; z += 5) b.box('slab', [x0, x1], [LOW, LOW + 0.03], [z - 0.05, z + 0.05], { soft: true });
  // the doors, all the way down the left side
  b.homes(Z(x0, 1), [end, s1], LOW, ['wBwPwBw', 'PwLwBwC', 'wCwPwLw', 'BwBwCwP', 'wPwLwBw', 'LwBwPwB', 'wCwBwLw', 'BwPwCwB', 'wBwLwPw', 'PwBwBwL', 'wLwPwBw', 'BwLwBwP', 'wBwLwBw', 'PwBwPwB', 'A#w##w#'], { to: TOP, seed: 751, shade: 'blush' });
  b.homes(Z(x0, 1), [s1, 57], LOW, ['wBw', 'PwL', 'wCw', 'BwB', 'wPw', 'LwB', 'wCw', 'BwP', 'wBw', 'PwB', 'wLw', 'BwL', 'wBw', 'www', '###'], { to: TOP, seed: 752, shade: 'pale' });
  for (const z of CHALKED) chalked(b, z, z > s1 ? LOW + ((z - s1) / (s0 - s1)) * (F - LOW) : LOW);
  // chalk arrows on the paving between them
  for (const z of [38, 31.4]) { b.beam('wall', [-113, LOW + 0.02, z + 1], [-113, LOW + 0.02, z - 1], 0.16, 0.03, { soft: true }); for (const s of [-1, 1]) b.beam('wall', [-113 + s * 0.6, LOW + 0.02, z - 0.3], [-113, LOW + 0.02, z - 1], 0.16, 0.03, { soft: true }); }
  // the right side: the shaft's rail, then a house, then tea
  b.homes(Z(x1, -1), [TEA.z[1], SHAFT.z[0]], LOW, ['wBw', 'PwL', 'wCw', 'BwB', 'TDT'], { to: LOW + 17.5, seed: 753, tint: 'amber', shade: 'mint' }); b.homes(X(TEA.z[1], -1), [x1, TEA.x[1]], LOW, ['wBwP', 'PwLw', 'wCwB', 'BwBw', 'TDsT'], { to: LOW + 17.5, seed: 754, tint: 'amber', shade: 'mint' });
  b.box('mass', [x1 + 0.7, TEA.x[1]], [LOW, LOW + 17.3], [TEA.z[1] + 0.7, SHAFT.z[0] - 0.7]); b.box('metal', [x1 - 0.2, TEA.x[1]], [LOW + 17.3, LOW + 17.5], [TEA.z[1] - 0.2, SHAFT.z[0]]); b.tank(-100, LOW + 17.5, 36, 1.3, 2.4);
  // the child's room, open to the street: one cot, one stove, and the last number
  b.mark({ kind: 'cot', at: COT, yaw: Math.PI / 2, size: [2, 2.6, 4], id: 'cot' }, () => {
    const [, y, z] = COT; b.box('red', [x0, x0 + 1.5], [y, y + 0.5], [z - 1.1, z + 1.1]); b.box('cloth', [x0 + 0.05, x0 + 1.45], [y + 0.5, y + 0.64], [z - 1.05, z + 0.5], { soft: true }); b.box('rose', [x0 + 0.05, x0 + 1.45], [y + 0.5, y + 0.7], [z + 0.55, z + 1], { soft: true });
    b.on(Z(x0, 1), 'sign', [z - 1.3, z + 1.3], [y + 1.5, y + 2.9], [0.02, 0.2], { soft: true }); b.awning(Z(x0, 1), [z - 2.2, z + 2.2], y + 3.7, 1.8, 'red', 0.4); b.bulb(x0 + 1, y + 2.9, z + 1.7, y + 3.4);
  });
  // tea over the canyon
  stall(b, -98, LOW, 26.8, -1, 'red', 30, 'tea-stall', 4); b.table(-103, LOW, 23.6); for (const x of [-106.6, -95.4]) b.pot(x, LOW, 19.6, 1.4);
}
function shaft(b: Build): void {
  const [x0, x1] = SHAFT.x, [z0, z1] = SHAFT.z, y0 = SHAFT.foot;
  // rails to look over; nobody goes down
  b.rail([CHALK.x[1] + 0.06, F, Z0 - 1.06], [LOFT.x[0] + 0.2, F, Z0 - 1.06], { shade: 'red' }); fence(b, [CHALK.x[1], F, Z0 - 1.2], [LOFT.x[0] + 0.4, F, Z0 - 1.2], 40);
  b.rail([CHALK.x[1] - 0.06, F, CHALK.stair[0]], [CHALK.x[1] - 0.06, LOW, CHALK.stair[1]], { shade: 'red' }); b.rail([CHALK.x[1] - 0.06, F, Z0 - 1.06], [CHALK.x[1] - 0.06, F, CHALK.stair[0]], { shade: 'red' }); fence(b, [CHALK.x[1] + 0.1, LOW, CHALK.stair[1]], [CHALK.x[1] + 0.1, LOW, Z0 - 1.1], 50);
  b.box('mass', [CHALK.x[1], x0 - 0.4], [y0, LOW - 0.4], [z0, Z0 - 1]);
  const rows = ['wBwP', 'PwLw', 'wCwB', 'BwBw', 'wPwL', 'LwBw', 'wCwB'];
  b.homes(X(z0, 1), [x0 - 1, x1], LOW + 17.5, [...rows, 'PwBwB'.slice(0, 4), 'wBwL', 'BwPw'], { to: TOP, seed: 761, shade: 'pale' }); b.homes(X(z0, 1), [x0 - 1, x1], y0, [...rows, 'PwLw', 'wBwC', 'BwPw'], { back: 0.7, to: LOW + 17.5, seed: 762, tint: 'red', shade: 'wall' });
  b.homes(Z(x0 - 0.35, 1), [z0, z1 + 1], y0, [...rows.slice(2)], { back: 0.05, to: LOW - 0.4, seed: 767, tint: 'red', shade: 'mint' });
  b.homes(Z(x1, -1), [z0, z1 + 1], y0, [...rows, 'wBwP', 'PwLw'], { back: 0.7, to: ROOF - 0.2, seed: 763, tint: 'red', shade: 'blush' }); b.homes(X(z1 + 1, -1), [x0 - 1, x1], y0, [...rows], { back: 0.7, to: F - 1.6, seed: 764, tint: 'red', shade: 'ochre' });
  b.homes(Z(x1, -1), [z0, LOFT.z[0]], ROOF - 0.2, ['wB', 'Pw', 'wC', 'Bw', 'wP', 'Lw', 'wB', 'Pw', 'wL', 'Bw', 'wB'], { back: 0.7, to: TOP, seed: 765, shade: 'blush' });
  b.box('gold', [x0, x1], [y0 - 0.3, y0], [z0, z1 + 1], { soft: true }); for (let i = 0; i < 5; i++) { const y = 174 + i * 5.2; b.washing([x0, y, 45 + i * 2], [x1, y + 0.6, 44.4 + i * 2.1], 9, 766 + i); }
  for (const [x, z, y] of [[-101, 47, 181], [-92, 50, 176], [-98, 53, 171]] as const) b.drum('glow', x, [y, y + 1.2], z, 0.6, { soft: true });
}
/** Where Dragon Vein begins: its bridge is shut, its pipes and its Dial stand at the end of the street. Our stand-ins for them go when it is built. */
function vein(b: Build): void {
  const end = CHALK.end, [jx, , jz] = VEIN_JOIN.at, half = VEIN_JOIN.wide / 2 + 0.5, x0 = CHALK.x[0], x1 = TEA.x[1];
  b.rail([x0, LOW, end], [jx - half, LOW, end], { shade: 'red' }); b.rail([jx + half, LOW, end], [x1, LOW, end], { shade: 'red' }); fence(b, [x0 - 1, LOW, end - 0.3], [jx - half, LOW, end - 0.3], 50); fence(b, [jx + half, LOW, end - 0.3], [x1 + 1, LOW, end - 0.3], 50); b.homes(Z(x1, -1), [end, TEA.z[1]], LOW, ['wBw', 'PwL', 'wCw', 'BwB', 'wPw', 'LwB', 'wCw', 'BwP', 'wBw', 'PwB', 'wLw', 'BwL', 'wBw', 'PwB', 'TsD'], { to: TOP, seed: 771, shade: 'ochre' });
  for (const s of [-1, 1]) { b.box('red', [jx + s * half - 0.2, jx + s * half + 0.2], [LOW, LOW + 4.2], [end - 0.4, end]); } b.box('red', [jx - half - 0.6, jx + half + 0.6], [LOW + 4.2, LOW + 4.6], [end - 0.45, end + 0.05], { soft: true });
  b.mark({ kind: 'closed', at: [jx, LOW, end], yaw: 0, size: [half * 2, 4, 0.4], id: 'dragon-vein' }, () => {
    fence(b, [jx - half, LOW, end - 0.3], [jx + half, LOW, end - 0.3], 50);
    b.box('bars', [jx - half + 0.2, jx + half - 0.2], [LOW + 0.1, LOW + 3.4], [end - 0.2, end - 0.16], { soft: true }); for (const y of [0.15, 1.7, 3.3]) b.box('metal', [jx - half + 0.2, jx + half - 0.2], [LOW + y, LOW + y + 0.12], [end - 0.24, end - 0.1], { soft: true }); b.box('sign', [jx - 1.1, jx + 1.1], [LOW + 1.9, LOW + 2.7], [end - 0.16, end - 0.02], { soft: true });
    b.box('slab', [jx - half, jx + half], [LOW - 0.6, LOW], [4, end - 0.4], { soft: true });
    for (const [x, r] of [[-107, 1.5], [-103.4, 1.2], [-99.6, 1.5]] as const) { b.drum('red', x, [168, TOP], 10, r, { soft: true }); for (let y = 176; y < TOP; y += 12) b.drum('trim', x, [y, y + 0.8], 10, r + 0.2, { soft: true }); }
    const [dx, dy, dz] = VEIN_JOIN.dial; b.beam('gold', [dx, dy, dz], [dx + 0.4, dy, dz + 1], 10.4, 10.4, { drum: true, soft: true }); b.beam('sign', [dx + 0.4, dy, dz + 1], [dx + 0.5, dy, dz + 1.2], 9.4, 9.4, { drum: true, soft: true }); b.beam('red', [dx + 0.6, dy - 0.4, dz + 1.3], [dx + 2, dy + 2.2, dz + 0.9], 0.4, 0.2, { soft: true }); b.drum('red', dx, [168, TOP], dz - 3, 3, { soft: true });
    const soft = { soft: true }; b.box('slab', [-133, -70], [TOP, TOP + 0.5], [-36, 1], soft); b.box('slab', [-133, -70], [168, 168.5], [-34, end - 1], soft);
    b.homes(Z(-132, 1), [-34, 17], 176, ['wwBwwPwwBwwPww', 'BwwPwwBwwPwwBw', 'wwBwwPwwBwwPww', 'BwwPwwBwwPwwBw', 'wwBwwPwwBwwPww', 'BwwPwwBwwPwwBw', 'wwBwwPwwBwwPww', 'BwwPwwBwwPwwBw'], { back: 0.2, to: TOP, seed: 773, tint: 'red', shade: 'ochre', pipes: false });
    b.homes(X(-34, 1), [-132, -70], 176, ['wwBwwPwwBwwPwwBwwPww', 'BwwPwwBwwPwwBwwPwwBw', 'wwBwwPwwBwwPwwBwwPww', 'BwwPwwBwwPwwBwwPwwBw', 'wwBwwPwwBwwPwwBwwPww', 'BwwPwwBwwPwwBwwPwwBw', 'wwBwwPwwBwwPwwBwwPww', 'BwwPwwBwwPwwBwwPwwBw'], { back: 0.2, to: TOP, seed: 772, tint: 'red', shade: 'wall', pipes: false });
  });
}

// ---------------------------------------------------------------- what is sold, and what stands out on the floor
function ho(b: Build): void {
  const { x, z, counter: [c0, c1], awning: { x: [a0, a1], z: [z0, z1], y } } = HO, m = (z0 + z1) / 2;
  b.mark({ kind: 'noodle-stall', at: [x, F, z], yaw: 0, size: [a1 - a0, 5.6, z1 - z0], id: 'mr-ho' }, () => {
    b.box('wood', [c0, c1], [F, F + 0.95], [z + 0.2, z + 1]); b.box('wood', [c0, c0 + 0.8], [F, F + 0.95], [62, z + 0.2]); b.box('wood', [c1 - 0.8, c1], [F, F + 0.95], [62, z + 0.2]); b.box('wall', [c0, c1], [F, F + 2.2], [61.4, 62]);
    // the pot
    b.drum('metal', x, [F, F + 1.5], 63.8, 1.1); b.drum('ember', x, [F + 0.1, F + 0.5], 63.8, 1.16, { soft: true }); b.drum('warm', x, [F + 1.5, F + 1.54], 63.8, 0.95, { soft: true });
    for (let i = 0; i < 6; i++) b.drum(i % 2 ? 'cloth' : 'metal', c0 + 1.4 + i * 1.45, [F + 0.95, F + 1.25 + (i % 3) * 0.12], z + 0.6, 0.24, { soft: true });
    for (let i = 0; i < 5; i++) if (i !== 2) b.stool(c0 + 1 + i * 2, F, z + 1.9);
    // the awning: two slopes of red cloth on four posts
    for (const px of [a0 + 0.3, a1 - 0.3]) for (const pz of [z0 + 0.3, z1 - 0.3]) b.box('trim', [px - 0.09, px + 0.09], [F, y], [pz - 0.09, pz + 0.09]);
    b.beam('red', [x, y - 0.2, z0 - 0.5], [x, y + 1.5, m], a1 - a0 + 1, 0.08, { soft: true }); b.beam('red', [x, y + 1.5, m], [x, y - 0.2, z1 + 0.5], a1 - a0 + 1, 0.08, { soft: true });
    b.box('sign', [x - 2.6, x + 2.6], [y - 0.1, y + 1.2], [z1 + 0.5, z1 + 0.65], { soft: true }); for (let i = 0; i < 6; i++) b.bulb(a0 + 2 + i * 2.8, F + 2.9, z1 - 0.6, y);
    // its great red bowl, hung on wires across the court: high enough to be seen from the Gate, over the edge of the terrace
    b.drum('red', x, [F + 15.4, F + 18], m, 2.7, { soft: true }); b.drum('gold', x, [F + 18, F + 18.4], m, 2.9, { soft: true }); b.drum('red', x, [F + 14.6, F + 15.4], m, 1.5, { soft: true }); for (const [u, v] of [[LOFT.x[0] + 4, LOFT.z[0]], [LOFT.x[1], LOFT.z[0]], [X1 + 0.2, Z1], [-92, ARCADE.z[1]]] as const) b.beam('rail', [x, F + 18.2, m], [u, F + 22, v], 0.05, 0.05, { soft: true });
    for (let i = 0; i < 5; i++) b.drum('pale', x + (i % 2 ? 0.3 : -0.2), [y + 2 + i * 1.5, y + 2.7 + i * 1.5], m, 0.35 + i * 0.12, { soft: true });
  });
  for (const [tx, tz] of TABLES) b.table(tx, F, tz);
}
function fill(b: Build): void {
  GROVES.forEach(([x, z], i) => b.mark({ kind: 'grove', at: [x, F, z], yaw: 0, size: [3, 5, 3], id: `taiping grove ${i}` }, () => tree(b, x, z, 0.92 + (i % 3) * 0.1)));
  CARTS.forEach(([x, z, t], i) => b.mark({ kind: 'cart', at: [x, F, z], yaw: t, size: [2, 1.3, 1], id: `taiping cart ${i}` }, () => {
    const dx = Math.cos(t), dz = -Math.sin(t), p = (u: number, y: number): P3 => [x + dx * u, F + y, z + dz * u];
    b.beam('wood', p(-1, 0.6), p(1, 0.6), 1, 0.4); b.beam('wood', p(-1, 0.2), p(1, 0.2), 0.7, 0.4);
    for (const [u, k] of [[-0.66, 0], [0, 1], [0.66, 2]] as const) b.beam((i % 2 ? ['red', 'ochre', 'plant'] : ['rose', 'plant', 'blush'])[k] as Shade, p(u - 0.3, 0.97), p(u + 0.3, 0.97), 0.86, 0.34, { soft: true });
  }));
  // the fortune teller, against the stair
  b.mark({ kind: 'fortune-teller', at: [-47.6, F, 82], yaw: -Math.PI / 2, size: [2.6, 3, 2], id: 'fortune-teller' }, () => { b.box('red', [-48.3, -47.5], [F, F + 0.8], [81.1, 82.9]); b.box('gold', [-48.1, -47.7], [F + 0.8, F + 1.1], [81.3, 81.6], { soft: true }); b.beam('rose', [-46.1, F + 3, 82], [-48.8, F + 2.6, 82], 2.8, 0.07, { soft: true }); b.box('sign', [-48.7, -48.5], [F + 1.7, F + 2.5], [80.7, 81.1], { soft: true }); b.box('wood', [-47.1, -46.6], [F, F + 0.46], [81.6, 82.4]); });
  // the shrine under the terrace, and the water that gives the corner its name
  b.mark({ kind: 'shrine', at: [-57, F, 93], yaw: Math.PI, size: [2.4, 2.8, 1], id: 'court-shrine' }, () => { b.box('red', [-58.2, -55.8], [F, F + 0.9], [92.8, 93.9]); b.box('ember', [-57.7, -56.3], [F + 0.9, F + 2], [93.5, 93.8], { soft: true }); b.box('red', [-58.5, -55.5], [F + 2.3, F + 2.6], [92.6, 93.9], { soft: true }); b.drum('gold', -57, [F + 0.9, F + 1.2], 93.1, 0.2, { soft: true }); });
  for (let i = 0; i < 9; i++) b.box('cold', [-53.6 + i * 0.7, -53.57 + i * 0.7], [F + 0.1, F + 7 + (i % 3)], [91.5 + (i % 2) * 0.5, 91.53 + (i % 2) * 0.5], { soft: true }); b.box('cold', [-54, -47.6], [F, F + 0.035], [90.6, 93], { soft: true });
  // lines over the court, high enough to see under
  for (const [i, z] of [72, 83, 91].entries()) b.washing([X0 + 0.5, F + 13 + i * 2, z], [X1, F + 12 + i * 2.6, z - 4 + i], 20, 780 + i);
}
/** roofs and the underside of the city over the Gate: what is seen from above and from below, and never stood on */
function lids(b: Build): void {
  const soft = { soft: true };
  b.box('slab', [-55, TERRACE.x[1] + 0.5], [TOP, TOP + 1], [LAUNDRY.z[0] - 2, 112], soft); for (let z = 52; z < 112; z += 8) b.box('slab', [-55, EAST + 2], [TOP - 1, TOP], [z - 0.4, z + 0.4], soft);
  b.box('slab', [LOFT.x[0] - 0.5, -55], [TOP, TOP + 0.4], [17, LOFT.z[0]], soft); b.box('slab', [-120, X0], [TOP, TOP + 0.4], [17, 112], soft); b.box('slab', [SHAFT.x[0] - 1, LOFT.x[0]], [TOP, TOP + 0.4], [TEA.z[1], SHAFT.z[0]], soft); b.box('slab', [TEA.x[1], LOFT.x[0]], [TOP, TOP + 0.4], [17, TEA.z[1]], soft);
}
