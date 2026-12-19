// Taiping Ward in grey, by hand, from plan.ts. Read it zone by zone. Nothing here is grown: the homes are
// written as text, a letter a window (Build.homes), and every floor, stair and stall has its numbers.
import type { Vec } from '../../core/hook';
import { turn } from '../../core/physics';
import { Rng } from '../../core/rng';
import { Build, type Face, type P3, type Span } from '../build';
import { AIR, CLIMB, HEART, HOOKS, HULL, JOINS, LANE, LIFE, ROOMS as R, SLOT, WALK } from './plan';

export const SPAWN: Vec = { x: -41, y: 211.1, z: 101 };
const X = (at: number, out: 1 | -1): Face => ({ along: 'x', at, out }), Z = (at: number, out: 1 | -1): Face => ({ along: 'z', at, out });

export function buildTaiping(): Build {
  const b = new Build();
  for (const [id, at, way, far] of HOOKS) b.lip(id, at, way, far);
  court(b); flats(b); row(b); deck(b); gateStreet(b); gate(b); upperWalk(b); shaft(b); gallery(b); canyon(b);
  roofs(b);
  for (const [, x, y, z, sits] of LIFE) b.folk(x, y, z, sits === 'sits');
  b.fill(HULL, AIR);
  // the edge of this piece of city: felt, not seen
  for (const [a, k] of [[0, 2], [2, 0]]) for (const side of HULL[a]) { const g: [Span, Span, Span] = [[HULL[0][0], HULL[0][1]], [210, 290], [HULL[2][0], HULL[2][1]]]; g[a] = [side - 0.5, side + 0.5]; void k; b.box('mass', g[0], g[1], g[2], { ghost: true }); }
  return b;
}

// -------------------------------------------------------------------- the Noodle Court, 194 to 232
function court(b: Build): void {
  const { x: [x0, x1], z: [z0, z1], y: [y] } = R.court, T = R.terrace, rowY = R.row.y[0];
  // the floor, with two holes along its west edge: the stair down to the Cut Flats, and light on their lane
  b.plate('floor', [x0, x1], y, [z0, z1], 0.8, [[SLOT.x, SLOT.stair], [SLOT.x, SLOT.light]]);
  b.box('mass', [x0 + 4.2, x1 + 2], [y - 1, y], [z0 - 4, z0]);
  const e = SLOT.x[1], [s0, s1] = SLOT.stair, [l0, l1] = SLOT.light;
  for (const [p, q] of [[[e, y, s0], [e, y, s1]], [[x0, y, s0], [e, y, s0]], [[e, y, l0], [e, y, l1]], [[x0, y, l0], [e, y, l0]], [[x0, y, l1], [e, y, l1]]] as [P3, P3][]) b.rail(p, q);
  for (const [p, q] of [SLOT.stair, SLOT.light]) b.box('trim', [e, e + 0.3], [y, y + 0.18], [p, q]);

  // east: built out and caged up to the roof, as far as the corner where the Gate looks in
  b.homes(Z(x1, -1), [z0, T.z[0]], y, ['CwWGXw', 'GXCwwC', 'wCGXWG', 'GwXCGw', 'Ww#tW#', 'tW#T#t', 'WLwwAW', 'T#sTDw'], { back: 4, seed: 11 });
  // north, over the stair: balconies; and beside it, behind the shrine
  b.homes(X(z0, 1), [x0, x1], 204.5, ['StWBwBtAP', 'wPPt#BwB#', 'CwAPw#wBt', 'wSCtWPw#S', 'At#PwBw#C'], { back: 4, seed: 12, tint: 'amber' });
  b.homes(X(z0, 1), [-70, x1], y, ['WPt', 'WCt', '###'], { back: 4, seed: 13 });
  // a band where the two meet
  b.box('slab', [x0, x1], [204.1, 204.8], [z0 - 0.4, z0 + 0.5]);
  counter(b, y);
  // the red shrine against the north wall
  const [sx, , sz] = HEART.shrine;
  b.box('slab', [sx - 1.6, sx + 1.6], [y, y + 0.35], [sz - 0.6, sz + 1.5]);
  b.box('red', [sx - 1.2, sx + 1.2], [y + 0.35, y + 1.2], [sz - 0.5, sz + 0.5]);
  for (const s of [-1.1, 1.1]) b.drum('red', sx + s, [y + 1.2, y + 2.9], sz + 0.35, 0.1);
  b.box('glow', [sx - 1, sx + 1], [y + 1.2, y + 2.7], [sz - 0.5, sz - 0.35]);
  b.box('folk', [sx - 0.25, sx + 0.25], [y + 1.2, y + 2], [sz - 0.3, sz + 0.1], { soft: true });
  b.box('red', [sx - 1.7, sx + 1.7], [y + 2.9, y + 3.1], [sz - 0.7, sz + 0.9]); b.box('red', [sx - 1.2, sx + 1.2], [y + 3.1, y + 3.4], [sz - 0.5, sz + 0.6]);
  for (const s of [-0.7, 0, 0.7]) b.drum('ember', sx + s, [y + 1.2, y + 1.45], sz + 0.3, 0.05, { soft: true });
  b.pot(sx - 2.4, y, 61, 1.2); b.pot(sx + 2.5, y, 61, 1.1); b.pot(sx + 3.6, y, 61.3);

  // Dentist Row comes down at the north end, against the wall
  b.stair('x', -84, -71, rowY, y, [57, 60], { rails: 'high' });
  b.box('wall', [x0, -80], [y, 204.5], [56.6, 57]); b.box('wall', [-80, -70], [200.9, 204.5], [56.6, 57]); b.homes(X(57, 1), [-80, -70], y, ['tWw', 'wsD'], { back: 0.4, h: 3.45, seed: 113.5, tint: 'amber', pipes: false }); b.box('wall', [-84, -80], [y, 197], [57, 60]); b.box('wall', [x0, -84], [193, rowY], [57, s0]);
  for (const [x, h] of [[-83, 203.4], [-72.5, 198.6]]) { b.on(X(57, 1), 'trim', [x - 0.12, x + 0.12], [h - 0.3, h], [0, 0.3], { soft: true }); b.bulb(x, h - 0.35, 57.35, h - 0.1); }
  b.homes(X(57, 1), [-82, -71], 200.9, ['#L#L#'], { back: 0.4, h: 3.5 });

  // tables to the west and the south, floor to fight on between
  for (const [x, z] of [[-80.5, 67.5], [-80.2, 71.8], [-80.6, 76.2], [-75.5, 66.3], [-70, 66.6]]) { b.table(x, y, z); b.folk(x + 0.85, y, z, true); b.folk(x, y, z - 0.85, true); }
  for (const [x, z] of [[-81.2, 62], [-60.2, 61.5], [-60.1, 88.8], [-60.2, 75], [-70.5, 89.2]]) b.pot(x, y, z, 1.3);
  for (const [x, z, h] of [[-60.2, 69, 0.8], [-60.2, 70, 0.5], [-60, 83.5, 0.9], [-61, 83.7, 0.5]]) b.crate(x, y, z, 0.8, h, 0.8);
  b.tank(-60.1, y, 80.2, 0.75, 1.7);
  // paving in slabs, drains round the counter; things stacked along the walls; two carts on the open side
  for (let x = x0 + 3; x < x1; x += 3) b.box('slab', [x - 0.04, x + 0.04], [y, y + 0.012], [z0, z1], { soft: true }); for (let z = z0 + 3; z < z1; z += 3) b.box('slab', [-83.4, x1], [y, y + 0.014], [z - 0.04, z + 0.04], { soft: true });
  b.drain('x', [-80.6, -67.4], 78.6, y); b.drain('z', [63, 88], -66.6, y);
  b.clutter(Z(x1, -1), [62.6, 67.8], y, 1.4, 61, 1.8); b.clutter(Z(x1, -1), [84.4, 87.8], y, 1.6, 62, 1.9); b.clutter(X(z1, -1), [-69.6, -66.2], y, 1.2, 63); b.clutter(X(z1, -1), [-63.8, -61.4], y, 1.1, 64); b.clutter(Z(-83.3, 1), [81, 82.8], y, 0.8, 65, 0.9);
  for (const [cx, cz, c] of [[-77.4, 85.6, 'ochre'], [-62.8, 77.6, 'pale']] as const) { b.box('wood', [cx - 1.1, cx + 1.1], [y + 0.35, y + 1], [cz - 0.6, cz + 0.6]); for (const k of [-0.75, 0.75]) b.drum('trim', cx + k, [y, y + 0.6], cz + 0.64, 0.1, { soft: true }); for (const k of [-0.6, 0, 0.6]) b.box(k ? 'red' : 'plant', [cx + k - 0.25, cx + k + 0.25], [y + 1, y + 1.25], [cz - 0.4, cz + 0.4], { soft: true }); for (const k of [-1.05, 1.05]) b.box('trim', [cx + k - 0.03, cx + k + 0.03], [y + 1, y + 2.4], [cz - 0.03, cz + 0.03], { soft: true }); b.beam(c, [cx - 1.5, y + 2.3, cz], [cx + 1.5, y + 2.5, cz], 2, 0.05, { soft: true }); b.folk(cx + 0.3, y, cz - 1.1); }
  // people, and two strings of lamps: pools of light, dark between them
  for (const [x, z] of [[-64, 64], [-61, 78], [-80, 88.6], [-65.5, 62.8]]) b.folk(x, y, z);
  for (const z of [65.5, 81.5]) { b.beam('rail', [x0, 200.6, z], [x1, 200.6, z], 0.03, 0.03, { soft: true }); for (let x = -82; x < -60; x += 7) b.bulb(x, 199.4, z, 200.6); }
  b.washing([x0, 206.5, 63], [-76, 207, 60.6], 7, 3); b.washing([-66, 214, 89.7], [-60, 214.5, 78.5], 6, 5);

  // three bridges over it. 201: from the Row to the Gate terrace
  const foot = (a: P3, c: P3, w: number): void => { b.beam('floor', [a[0], a[1] - 0.15, a[2]], [c[0], c[1] - 0.15, c[2]], w, 0.3); const l = Math.hypot(c[0] - a[0], c[2] - a[2]), nx = ((c[2] - a[2]) / l) * (w / 2 - 0.05), nz = (-(c[0] - a[0]) / l) * (w / 2 - 0.05); for (const k of [1, -1]) b.rail([a[0] + nx * k, a[1], a[2] + nz * k], [c[0] + nx * k, c[1], c[2] + nz * k], { gap: 3.5 }); };
  foot([x0, rowY, 87.7], [x1, rowY, 87.7], 2.2); for (const x of [-80, -67]) b.beam('trim', [x, rowY - 0.3, 87.7], [x, rowY - 1.6, 90], 0.14, 0.14, { soft: true });
  // 205: from the homes hung over the court, aslant, to the steps on the east wall, which lead back to the terrace
  foot([x0 - 0.7, HUNG, 76.8], [-61.4, HUNG, 66.2], 1.8);
  b.box('floor', [-61.6, x1], [HUNG - 0.35, HUNG], [64.4, 70.5]); b.stair('z', T.z[0], 70.5, rowY, HUNG, [-61.6, x1 - 0.1], { rails: 'low' }); b.box('floor', [-61.6, x1], [rowY - 0.4, rowY], [T.z[0], 80.6]);
  for (const [p, q] of [[[-61.55, HUNG, 67.6], [-61.55, HUNG, 70.5]], [[-61.6, HUNG, 64.45], [x1, HUNG, 64.45]], [[-61.55, rowY, T.z[0]], [-61.55, rowY, 80.6]], [[-61.6, rowY, 80.55], [x1, rowY, 80.55]]] as [P3, P3][]) b.rail(p, q);
  b.pot(-59.7, HUNG, 69.6, 0.9); b.folk(-60, HUNG, 65.2);
  // 218: from the Deck over the pot, to a gallery on the east wall with a bench
  const d = R.deck.y[0];
  b.plate('floor', [x0, x1], d, [75.7, 78.3], 0.5);
  for (const z of [75.8, 78.2]) b.rail([x0, d, z], [-62, d, z]);
  for (const z of [75.9, 78.1]) b.box('trim', [x0, x1], [d - 1, d - 0.5], [z - 0.15, z + 0.15]);
  b.plate('floor', [-62, x1], d, [66, 75.7], 0.4);
  for (const [p, q] of [[[-62, d, 66], [-62, d, 75.7]], [[-62, d, 66], [x1, d, 66]], [[-62, d, 78.25], [x1, d, 78.25]], [[x1, d, 78], [x1, d, 78.3]]] as [P3, P3][]) b.rail(p, q);
  b.crate(-59.6, d, 72, 0.5, 0.45, 2.4); b.pot(-61.3, d, 66.8); b.folk(-60.8, d, 70); b.bulb(-60.2, d + 2.4, 70, d + 3.2);

  // the open corner: a terrace halfway up, cards and caged birds, under the Gate and over the court
  const [a0, a1] = T.x, [c0, c1] = T.z, ty = T.y[0];
  b.plate('floor', [a0, a1], ty, [c0, c1], 0.6); b.box('mass', [a0 + 0.8, a1 + 3], [y - 1, ty - 0.6], [c0, 96]); b.homes(Z(a0, -1), [c0, c1], y, ['CwXw', 'wTsW'], { back: 0.8, h: (ty - 0.6 - y) / 2, seed: 14, tint: 'amber' });
  b.homes(X(c0, 1), [a0, a1], ty, ['XwCw', 'wGwX', 'CXwC', 'GwCw', 'wWtw', 'TDwT'], { back: 3, seed: 15 }); b.homes(Z(a1, -1), [c0, 91], ty, ['BwPt', 'PtwB', 'wPtw', 'BwPw', 'wtWw', 'DTwT'], { back: 3, seed: 16 });
  b.rail([a0, ty, 88.85], [a0, ty, c1]); b.rail([a0, ty, 80.6], [a0, ty, 86.55]);
  b.box('mass', [a0, a1 + 1], [ty - 0.6, 205.4], [c1, 96]); b.homes(X(c1, -1), [a0, a1], ty, ['TwWT'], { back: 0.6, h: 4.4, seed: 17 }); b.plate('slab', [a0, a1 + 1], 205.6, [c1 - 0.3, 96.2], 0.25);
  b.table(-55.5, ty, 81.5); b.folk(-54.6, ty, 81.5, true); b.folk(-55.5, ty, 82.4, true); b.folk(-56.4, ty, 81.5, true); b.table(-50.5, ty, 84.5); b.folk(-50.5, ty, 83.6, true); b.folk(-51.4, ty, 84.5, true); b.folk(-57.8, ty, 84);
  for (const [x, z] of [[-53.5, 79.4], [-52, 79.4], [-50.5, 79.4]]) b.drum('wood', x, [ty + 1.9, ty + 2.6], z, 0.27, { soft: true }); b.beam('rail', [-54.5, ty + 2.7, 79.4], [-49.5, ty + 2.7, 79.4], 0.03, 0.03, { soft: true });
  b.bulb(-55.5, ty + 2.7, 81.5, ty + 4); b.bulb(-50.5, ty + 2.7, 84.8, ty + 4); for (const [x, z] of [[-48, 79], [-48.2, 89], [-58.2, 79.2]]) b.pot(x, ty, z, 1.2); b.crate(-48, ty, 87, 0.9, 0.9, 1.2);

  
  
}
/** the height of the homes hung over the court, and of the slanting bridge */
const HUNG = 205;
/** the roof of the block between the Shaft and the canyon */
const NR = 232.05;

function counter(b: Build, y: number): void {
  const { x, z } = HEART.counter, [x0, x1] = x, [z0, z1] = z, m = (x0 + x1) / 2;
  for (const [a, c] of [[x, [z0, z0 + 0.7]], [x, [z1 - 0.7, z1]], [[x0, x0 + 0.7], z], [[x1 - 0.7, x1], z]] as [Span, Span][]) { b.box('slab', a, [y, y + 0.98], c); b.box('wood', [a[0] - 0.08, a[1] + 0.08], [y + 0.98, y + 1.08], [c[0] - 0.08, c[1] + 0.08]); }
  b.box('trim', [x0 + 1.8, x1 - 1.8], [y, y + 0.9], [z0 + 1.7, z1 - 1.7]);
  for (const [a, r, h] of [[m - 1.5, 0.5, 1.1], [m - 0.3, 0.42, 0.7], [m + 0.8, 0.5, 0.9], [m + 1.8, 0.35, 0.6]]) b.drum('metal', a, [y + 0.9, y + 0.9 + h], (z0 + z1) / 2, r);
  b.box('glow', [m - 2.1, m + 2.1], [y + 0.55, y + 0.8], [z0 + 1.66, z0 + 1.7], { soft: true }); b.box('glow', [m - 2.1, m + 2.1], [y + 0.55, y + 0.8], [z1 - 1.7, z1 - 1.66], { soft: true });
  // posts, the red cloth in four slopes, tanks on top
  const a: Span = [x0 - 1.6, x1 + 1.6], c: Span = [z0 - 1.8, z1 + 1.8];
  for (const px of [a[0] + 0.3, m, a[1] - 0.3]) for (const pz of [c[0] + 0.3, c[1] - 0.3]) b.box('trim', [px - 0.06, px + 0.06], [y, y + 3.05], [pz - 0.06, pz + 0.06]);
  b.plate('metal', [x0 + 0.8, x1 - 0.8], y + 4.1, [z0 + 0.6, z1 - 0.6], 0.15);
  b.beam('red', [m, y + 3, c[0]], [m, y + 4.1, z0 + 0.8], a[1] - a[0], 0.08); b.beam('red', [m, y + 3, c[1]], [m, y + 4.1, z1 - 0.8], a[1] - a[0], 0.08);
  b.beam('red', [a[0] - 0.4, y + 3, (z0 + z1) / 2], [x0 + 1, y + 4.1, (z0 + z1) / 2], c[1] - c[0], 0.08); b.beam('red', [a[1] + 0.4, y + 3, (z0 + z1) / 2], [x1 - 1, y + 4.1, (z0 + z1) / 2], c[1] - c[0], 0.08);
  b.tank(m - 1.6, y + 4.1, (z0 + z1) / 2, 0.8, 1.1); b.tank(m + 1.3, y + 4.1, (z0 + z1) / 2, 0.65, 0.9);
  for (const pz of [z0 - 0.3, z1 + 0.3]) for (let px = x0; px <= x1; px += 2) b.bulb(px, y + 2.35, pz, y + 3.3);
  b.sign(X(c[1] + 0.05, 1), [m - 1.6, m + 1.6], [y + 2.45, y + 3.35], [0, 0.16]); b.sign(Z(a[0] - 0.45, -1), [z0 + 1, z1 - 1], [y + 2.5, y + 3.3], [0, 0.16]);
  // stools and eaters all round it, the cook inside
  for (let px = x0 + 0.5; px < x1; px += 1.15) { b.stool(px, y, z0 - 0.5); b.stool(px, y, z1 + 0.5); }
  for (let pz = z0 + 0.8; pz < z1; pz += 1.2) { b.stool(x0 - 0.5, y, pz); b.stool(x1 + 0.5, y, pz); }
  for (const px of [x0 + 0.5, x0 + 2.8, x0 + 5.1, x0 + 6.2]) b.folk(px, y, z1 + 0.5, true);
  for (const px of [x0 + 1.65, x0 + 3.9]) b.folk(px, y, z0 - 0.5, true);
  b.folk(x0 - 0.5, y, z0 + 2, true); 
}

/** a bridge with a roof and lit windows, people inside */
function coveredBridge(b: Build, along: 'x' | 'z', run: Span, side: Span, y: number): void {
  const at = (u: Span, v: Span, w: Span, shade: Parameters<Build['box']>[0], soft = false): void => (along === 'x' ? b.box(shade, u, v, w, { soft }) : b.box(shade, w, v, u, { soft }));
  at(run, [y - 0.6, y], side, 'slab');
  at([run[0], run[1]], [y + 2.9, y + 3.1], [side[0] - 0.35, side[1] + 0.35], 'metal');
  for (const s of [[side[0], side[0] + 0.14], [side[1] - 0.14, side[1]]] as Span[]) {
    at(run, [y, y + 0.95], s, 'wall'); at(run, [y + 2.45, y + 2.9], s, 'wall');
    for (let t = run[0]; t <= run[1]; t += 2.1) at([t, t + 0.22], [y + 0.95, y + 2.45], s, 'trim');
  }
  for (let t = run[0] + 2; t < run[1]; t += 4.2) { at([t - 0.5, t + 0.5], [y + 2.78, y + 2.88], [(side[0] + side[1]) / 2 - 0.1, (side[0] + side[1]) / 2 + 0.1], 'lamp', true); const m = (side[0] + side[1]) / 2; if (Math.round(t * 3) % 2) b.folk(along === 'x' ? t + 1 : m, y, along === 'x' ? m : t + 1); }
}

// -------------------------------------------------------------------- the Cut Flats, 187 to 193, under Dentist Row
function flats(b: Build): void {
  const { x: [x0, x1], z: [z0, z1], y: [y, top] } = R.flats, N = LANE.north, S = LANE.south, up = y + 3.4, cy = R.court.y[0], [t1, t0] = LANE.stair;
  b.plate('floor', [-101.5, -77], y, [z0, z1 + 1], 0.8);
  // ---- the stair from the court: it comes down on the east side of the north lane, under the first hole
  const sx: Span = [S.x[0] + 0.2, S.x[1]];
  b.stair('z', t1, t0, cy, y, sx, { rails: 'both' });
  b.homes(Z(S.x[1], -1), [60, t1], y, ['#sWt'], { back: 3, h: cy - 0.8 - y, seed: 22, tint: 'green' }); b.box('wall', [S.x[0], S.x[1]], [y, cy - 0.8], [z0 + 0.6, 60.4]);
  for (let z = t0 + 1; z < 71.5; z += 1) b.box('wall', [sx[0] - 0.05, sx[1]], [y, y + (z - t0) * 0.56 - 0.5], [z, z + 1]);
  // a kitchen under the top of the stair
  b.box('wall', [sx[0], S.x[1]], [y, y + 3.2], [71.3, 71.55]); b.box('wall', [S.x[0], S.x[1]], [y, cy - 0.8], [76.8, 77.1]); room(b, 0, [sx[0] + 0.2, S.x[1]], [71.6, 76.8], y + 0.15, -1); b.box('slab', sx, [y, y + 0.15], [71.5, 76.8]);
  // ---- rooms with their fronts gone, two floors each: the floor over has fallen in, more in some than in others
  const open = (front: number, out: 1 | -1, deep: number, bays: readonly Span[], k0: number, broken: readonly number[]): void => bays.forEach(([p, q], i) => {
    const back = front - out * deep, o = (d: number): number => front - out * d, sp = (u: number, v: number): Span => [Math.min(u, v), Math.max(u, v)];
    b.box('slab', sp(o(0.8), o(-0.06)), [y, top + 0.2], [q - 0.35, q + 0.35]); b.box('red', sp(o(0.85), o(-0.1)), [y, y + 1.5], [q - 0.4, q + 0.4]); b.box('room', sp(back, o(0.4)), [y, top + 0.2], [q - 0.1, q + 0.1]);
    b.box('slab', sp(back, front), [y, y + 0.15], [p, q]); b.box('slab', sp(back, o(broken[i])), [up - 0.3, up], [p, q]); b.rail([o(broken[i] + 0.08), up, p + 0.4], [o(broken[i] + 0.08), up, q - 0.4], { gap: 2 });
    room(b, k0 + i, sp(back, o(0.3)), [p + 0.1, q - 0.1], y + 0.15, out); room(b, k0 + i + 2, sp(back, o(broken[i] + 0.5)), [p + 0.1, q - 0.1], up, out);
    if (i % 2) b.washing([o(broken[i]), up + 2.2, p + 0.5], [o(broken[i]), up + 2.2, q - 0.5], 4, 140 + k0 + i);
    b.box('mass', sp(back, back - out * 1.5), [y, top + 1], [p, q]);
  });
  b.box('wall', [-101.5, N.x[0]], [y, top + 0.6], [z0, 59]);
  open(N.x[0], 1, 6.2, [[59.2, 65.2], [65.2, 71.2], [71.2, 77]], 1, [1.6, 0.3, 2.4]);
  open(S.x[0], 1, 6.4, [[81, 86.2], [86.2, 91.4], [91.4, 96.6]], 0, [0.3, 1.9, 0.6]);
  open(S.x[1], -1, 6, [[80.4, 85.8], [85.8, 91.2], [91.2, 96.6]], 2, [2, 0.3, 1.4]);
  b.box('slab', [S.x[0] - 0.8, S.x[0] + 0.06], [y, top + 0.2], [80.6, 81.3]);
  // the bend: a lit shop window ahead whichever way you come
  b.homes(Z(N.x[0], 1), [77.3, 81], y, ['t', 'W'], { back: 3, h: (top + 0.6 - y) / 2, seed: 23, tint: 'green' }); b.box('wall', [-101.5, S.x[0] - 0.8], [y, top + 0.6], [80.9, 81.1]); b.homes(Z(S.x[1], -1), [77, 80.2], y, ['C', 'T'], { back: 2, h: (top - y) / 2, seed: 24, tint: 'amber' });
  // the far end: a warm window, and crates to sit on
  b.homes(X(z1, -1), [-95, -77], y, ['#WWW#', '#WtT#'], { back: 1, h: (top + 0.6 - y) / 2, seed: 25 }); b.box('wall', [-95, S.x[0]], [y, top + 0.2], [96.6, 97]); b.box('wall', [S.x[1], -77], [y, top + 0.2], [96.6, 97]); b.homes(Z(S.x[0], 1), [97, z1], y, ['tW', 'wD'], { back: 1, h: 3.2, seed: 26 }); b.homes(Z(S.x[1], -1), [97, z1], y, ['wt', 'Tw'], { back: 1, h: 3.2, seed: 27 });
  b.table(-85.8, y, 99.6, 0.5); b.folk(-84.9, y, 99.6, true); b.folk(-86.7, y, 99.6, true);
  // concrete close overhead, but for the holes
  b.plate('slab', [-101.5, x0 + 4.6], top + 0.8, [z0, z1 + 1], 0.6); b.plate('slab', [S.x[0], -70], cy, [R.court.z[1], z1 + 1], 0.8);
  b.beams('z', [58, 78], N.x, top + 0.2, 6.6, 0.55, 0.5); b.beams('z', [88, z1], S.x, top + 0.2, 4.4, 0.5, 0.45);
  for (const z of [64.4, 75, 88]) b.box('slab', [-88.5, -87.8], [top, 200.4], [z - 0.4, z + 0.4]);
  for (const [x, z] of [[-90.3, 61], [-90.3, 73.5], [-85.8, 91], [-85.8, 98.6]]) b.bulb(x, y + 4.5, z, top + 0.1);
  // between its roof and the Row: homes that look at the court over the holes
  b.homes(Z(R.court.x[0], 1), R.court.z, top + 0.4, ['WPtCW#WtLt', 'tttPt#WWWt'], { back: 3, seed: 21, tint: 'mixed' });
  b.washing([S.x[0] + 0.1, up + 2.1, 84], [S.x[1] - 0.1, up + 2.2, 83.4], 4, 8); b.washing([N.x[0], up + 1.9, 69], [N.x[1], up + 2, 69.6], 4, 9);
  for (const [x, z, s] of [[-92, 65.2, 1], [-87.4, 86.3, 0.9], [-84.2, 91.2, 1], [-92, 77.8, 1.1]]) b.pot(x, y, z, s);
  b.crate(-84.3, y, 85.8, 0.7, 0.5, 0.7, 'red'); b.crate(-87.5, y, 91.6, 0.7, 0.8, 0.8);
  for (const [x, z] of [[-91.6, 67.5], [-84.6, 95.6]]) b.folk(x, y, z);
  b.sign(X(SLOT.light[0] + 0.02, 1), [-87.3, -84.3], [cy - 2.1, cy - 0.95], [0, 0.18], 'red'); b.beam('trim', [-88, cy - 0.85, SLOT.light[0] + 0.1], [-83.6, cy - 0.85, SLOT.light[0] + 0.1], 0.12, 0.12, { soft: true });
  // the door to the Light Shaft
  b.box('wall', [-101.5, N.x[0]], [y - 1, top + 1], [z0, z0 + 0.6]); b.box('slab', [N.x[0], N.x[1]], [top - 0.8, top + 0.4], [z0, z0 + 0.7]);
  void x1;
}

/** a home with its front wall gone; `out` is the side the street is on */
function room(b: Build, kind: number, x: Span, z: Span, y: number, out: 1 | -1): void {
  const back = out === 1 ? x[0] : x[1], deep = (d: number): Span => (out === 1 ? [back, back + d] : [back - d, back]), m = (z[0] + z[1]) / 2, off = (d: number): number => back + out * d, h = 2.6;
  b.box('warm', deep(0.06), [y + 0.1, y + h], z, { soft: true });
  b.bulb((x[0] + x[1]) / 2, y + 2, m, y + h + 0.1);
  // on the two side walls: a shelf, a calendar, a coat, so that no angle finds them bare
  for (const [q, s] of [[z[0], 1], [z[1], -1]] as const) { const at = (u: Span, v: Span, w: number, c: Parameters<Build['box']>[0]): void => b.box(c, u, v, [Math.min(q, q + s * w), Math.max(q, q + s * w)], { soft: true }), c = (x[0] + x[1]) / 2; at([c - 1.6, c - 0.2], [y + 1.5, y + 1.56], 0.28, 'wood'); for (const k of [-1.4, -1, -0.6]) at([c + k, c + k + 0.22], [y + 1.56, y + 1.85], 0.2, k < -1.2 ? 'red' : 'cloth'); at([c + 0.4, c + 0.95], [y + 1.2, y + 1.95], 0.05, kind % 2 ? 'red' : 'cloth'); at([c + 1.3, c + 1.7], [y + 0.8, y + 1.8], 0.16, 'trim'); at([x[0], x[1]], [y, y + 0.95], 0.03, kind % 2 ? 'plant' : 'wall'); }
  switch (kind % 4) {
    case 0: // a kitchen
      b.box('wood', deep(0.75), [y, y + 0.9], [z[0] + 0.3, z[1] - 1.6]); b.drum('metal', off(0.4), [y + 0.9, y + 1.4], m - 1.2, 0.3); b.drum('metal', off(0.4), [y + 0.9, y + 1.2], m, 0.25);
      b.box('trim', deep(0.3), [y + 1.75, y + 1.85], [z[0] + 0.3, z[1] - 1], { soft: true }); for (let k = 0; k < 4; k++) b.drum('metal', off(0.2), [y + 1.85, y + 2.1], z[0] + 0.7 + k * 0.6, 0.14, { soft: true });
      b.folk(off(1.3), y, m - 1.1); b.crate(off(2.6), y, z[1] - 0.8, 0.8, 0.7, 0.8); break;
    case 1: // a television and a chair
      b.box('wood', deep(0.6), [y, y + 0.8], [m - 1.3, m + 1.3]); b.box('cold', deep(0.5), [y + 0.85, y + 1.45], [m - 0.45, m + 0.45], { soft: true }); b.box('wood', deep(0.35), [y, y + 2.1], [z[1] - 1.5, z[1] - 0.2]);
      b.box('wood', [off(2.6) - 0.4, off(2.6) + 0.4], [y, y + 0.45], [m - 0.4, m + 0.4]); b.folk(off(2.6), y, m, true); b.drum('lamp', off(0.5), [y + 1.1, y + 1.4], z[0] + 0.5, 0.16, { soft: true }); break;
    case 2: // mahjong
      b.box('wood', [off(2.4) - 0.55, off(2.4) + 0.55], [y + 0.68, y + 0.76], [m - 0.55, m + 0.55]); b.box('trim', [off(2.4) - 0.08, off(2.4) + 0.08], [y, y + 0.68], [m - 0.08, m + 0.08]);
      for (const [p, q] of [[0.95, 0], [-0.95, 0], [0, 0.95], [0, -0.95]]) { b.stool(off(2.4) + p, y, m + q); b.folk(off(2.4) + p, y, m + q, true); }
      b.box('red', deep(0.1), [y + 1.1, y + 2], [z[1] - 1.2, z[1] - 0.5], { soft: true }); break;
    default: // beds
      b.box('cloth', deep(2), [y + 0.35, y + 0.6], [z[0] + 0.2, z[0] + 1.3]); b.box('wood', deep(2.05), [y, y + 0.35], [z[0] + 0.15, z[0] + 1.35]); b.box('cloth', deep(2), [y + 1.6, y + 1.75], [z[0] + 0.2, z[0] + 1.3]); b.box('wood', deep(0.6), [y, y + 1.9], [z[1] - 1.4, z[1] - 0.2]); b.folk(off(2.4), y, z[1] - 1.6);
  }
}

// -------------------------------------------------------------------- Dentist Row, 201: a street hung over the court
function row(b: Build): void {
  const y = 201, belly = 213;
  b.plate('floor', [-101.5, -87.6], y, [56, 104], 0.6); b.box('floor', [-88, -80.5], [y - 0.6, y], [95.6, 104]); b.box('floor', [-88, -87], [y - 0.6, y], [90, 95.6]); b.box('floor', [-88, -84], [y - 0.6, y], [57, 60]);
  // six surgeries on the west, each two windows high
  for (let i = 0; i < 6; i++) surgery(b, 59 + i * 7.5, 66.5 + i * 7.5, y, i);
  b.box('wall', [-101.5, -96], [y, belly], [56, 59]); b.box('mass', [-104, -101.4], [y, belly], [56, 104]);
  b.homes(Z(-96, 1), [56, 104], 209.5, ['wWCPtSTwSt#PwPtA'], { back: 5.5, seed: 31, tint: 'white' });
  b.plate('slab', [-104, -88], belly + 0.6, [56, 104], 0.6); b.beams('z', [56, 96], [-96, -88], belly, 7.5, 0.9, 0.7);
  // columns on the court side, red to the height of a man, a rail between them
  const posts = [56.6, 60.4, 67.5, 75, 82.5, 90.2];
  for (const z of posts) { b.box('slab', [-88.7, -87.9], [y, belly], [z - 0.4, z + 0.4]); b.box('red', [-88.76, -87.84], [y, y + 1.9], [z - 0.46, z + 0.46]); b.beam('slab', [-88.3, 211.4, z], [-90.4, belly, z], 0.5, 0.5); }
  for (const [p, q] of [[60.8, 67.1], [67.9, 74.6], [75.4, 82.1], [82.9, 86.5], [88.9, 89.8]]) b.rail([-88, y, p], [-88, y, q], {});
  b.box('trim', [-88, -87.6], [y, y + 0.14], [60.8, 89.8]);
  // homes hung out over the court at the south end, a walkway before their doors; their roof is the step up to the Deck
  b.box('slab', [-88, -84.6], [HUNG - 0.5, HUNG], [78.5, 89.5]);
  b.homes(Z(-84.6, 1), [78.5, 89.5], HUNG, ['tWwL'], { back: 3.2, h: 3.3, seed: 32, tint: 'white' }); b.homes(Z(-88, -1), [78.5, 89.5], HUNG, ['DWDt'], { back: 0.7, h: 3.3, seed: 33, tint: 'white' });
  b.box('wall', [-87.3, -84.6], [HUNG, 208.3], [78.5, 78.9]); b.box('wall', [-87.3, -84.6], [HUNG, 208.3], [89.1, 89.5]); b.box('metal', [-88.2, -84.2], [208.3, 208.5], [78.2, 89.8]);
  b.plate('slab', [-90.1, -88], HUNG, [75.6, 89.8], 0.3); b.rail([-90.05, HUNG, 75.6], [-90.05, HUNG, 81.4]); b.rail([-90.05, HUNG, 83], [-90.05, HUNG, 89.8]); b.rail([-90.05, HUNG, 75.6], [-88.9, HUNG, 75.6]);
  b.awning(Z(-88, -1), [78.5, 89.5], 208.1, 2.1, 'metal', 0.4); b.ladder(Z(-89.9, -1), 82.2, [y, HUNG], 0.2); b.folk(-89.2, HUNG, 84);
  for (const z of [80.5, 86]) b.bulb(-89, 207.4, z, 208.2);
    // the tooth: the sign the whole ward is found by
  const tz = 72.2, f = X(tz, 1);
  b.beam('trim', [-96, 208.6, tz], [-89.4, 208.6, tz], 0.16); b.beam('trim', [-96, 204.6, tz], [-92.4, 204.6, tz], 0.12);
  b.box('sign', [-95.4, -93.6], [204.6, 208.4], [tz - 0.2, tz + 0.2]); b.on(f, 'trim', [-95.5, -93.5], [204.5, 208.5], [-0.16, 0.16]);
  b.drum('sign', -91.6, [206.2, 208.5], tz, 1.35); b.box('sign', [-92.8, -91.95], [203.9, 206.4], [tz - 0.45, tz + 0.45]); b.box('sign', [-91.25, -90.4], [203.9, 206.4], [tz - 0.45, tz + 0.45]);
  // things along the kerb, people, pipes
  for (const z of [59.6, 70, 88.4]) b.pot(-95.3, y, z); b.crate(-89.6, y, 73.4, 0.7, 0.9, 0.7); b.crate(-89.5, y, 80, 0.8, 0.5, 1); b.tank(-89.5, y, 85.8, 0.6, 1.8); b.tank(-89.5, y, 87.4, 0.5, 1.5);
  for (const [x, z] of [[-93, 63], [-90, 69], [-94.6, 79], [-94.8, 98]]) b.folk(x, y, z);
  for (const v of [204.35, 204.6]) b.beam('metal', [-95.9, v, 58], [-95.9, v, 104], 0.12, 0.12, { drum: true, soft: true });
  for (let z = 63; z < 96; z += 10) b.bulb(-92, 210.2, z, belly - 0.8, 'tube');
  // its north end looks down the Light Shaft
  b.rail([-96, y, 56.1], [-88, y, 56.1], {}); b.box('slab', [-96, -88], [212, 213.2], [56, 57]);
  b.crate(-95, y, 57.6, 0.8, 0.45, 1.6); b.pot(-88.9, y, 57.6, 1.1);
}

/** a surgery behind glass: a white room, a chair, a lamp on an arm, and the same again upstairs */
function surgery(b: Build, z0: number, z1: number, y: number, n: number): void {
  const f = Z(-96, 1), m = (z0 + z1) / 2;
  for (const v of [y, y + 4.35]) {
    const low = v === y, s0 = low ? 0.55 : 0.25, s1 = 3.55, deep = 4.6;
    b.on(f, 'room', [z0, z1], [v - 0.05, v + 0.12], [-deep, -0.2]); b.on(f, 'cold', [z0, z1], [v + 0.12, v + s1 + 0.1], [-deep - 0.1, -deep]);
    b.on(f, 'room', [z0 - 0.1, z0 + 0.1], [v, v + 3.8], [-deep, 0]); b.on(f, 'slab', [z0, z1], [v + 3.7, v + 4.35], [-deep, 0.05]);
    b.on(f, low ? 'red' : 'wall', [z0, z1], [v, v + s0], [-0.25, 0]);
    // piers, mullions, glass
    b.on(f, 'red', [z0 - 0.3, z0 + 0.3], [v, v + 3.75], [-0.3, 0.12]);
    for (const k of [0.26, 0.5, 0.74]) b.on(f, 'trim', [z0 + 7.5 * k - 0.05, z0 + 7.5 * k + 0.05], [v + s0, v + s1], [-0.12, 0.02], { soft: true });
    b.on(f, 'trim', [z0, z1], [v + 2.65, v + 2.75], [-0.12, 0.02], { soft: true }); b.on(f, 'trim', [z0, z1], [v + s1, v + 3.7], [-0.25, 0.1]);
    b.on(f, 'cold', [z0, z1], [v + s0, v + s1], [-0.1, 0], { ghost: true });
    // tubes on the ceiling
    for (const d of [-1.6, -3.2]) b.on(f, 'tube', [m - 2.4, m + 2.4], [v + 3.5, v + 3.6], [d - 0.07, d + 0.07], { soft: true });
    // the chair: foot, seat, back; the arm and its lamp; a cabinet of jars
    const c = low ? m - 1 : m + 0.8, w = -2.1;
    b.on(f, 'trim', [c - 0.15, c + 0.15], [v, v + 0.5], [w - 0.15, w + 0.15], { soft: true }); b.on(f, 'red', [c - 0.6, c + 0.9], [v + 0.5, v + 0.66], [w - 0.32, w + 0.32], { soft: true });
    b.parts.push({ shade: 'red', x: -96 + w, y: v + 0.98, z: c - 0.85, hx: 0.3, hy: 0.42, hz: 0.08, rot: turn('x', -0.6), soft: true });
    b.on(f, 'metal', [c - 1.5, c - 1.42], [v, v + 2.3], [w - 0.75, w - 0.67], { soft: true }); b.on(f, 'metal', [c - 1.5, c - 0.2], [v + 2.25, v + 2.32], [w - 0.74, w - 0.68], { soft: true }); b.drum('tube', -96 + w - 0.5, [v + 2, v + 2.2], c - 0.25, 0.28, { soft: true });
    b.on(f, 'cloth', [z1 - 2.2, z1 - 0.5], [v, v + 0.95], [-deep, -deep + 0.6], { soft: true }); for (let k = 0; k < 3; k++) b.on(f, 'trim', [z1 - 2.2, z1 - 0.5], [v + 1.5 + k * 0.5, v + 1.55 + k * 0.5], [-deep, -deep + 0.35], { soft: true });
    if ((n + (low ? 0 : 1)) % 2 === 0) { b.folk(-96 + w, v + 0.1, c, true); b.folk(-96 + w - 0.75, v, c - 0.4); } else b.folk(-97.2, v, z1 - 1.4);
    b.on(f, 'sign', [m + 0.6, m + 2.4], [v + 1.4, v + 2.2], [-deep, -deep + 0.05], { soft: true });
  }
}

// -------------------------------------------------------------------- the Laundry Deck, 218: the roof of it all, under another block
function deck(b: Build): void {
  const y = 218, belly = 227;
  b.homes(Z(-88, 1), [56, 90], 213.6, ['wC#Pt#WwSt#'], { back: 4, h: 3.8, seed: 41, tint: 'white' });
  b.plate('floor', [-110, -87.7], y, [56, 88], 0.6);
  // a strip along the west lies under one more floor, on thick columns; the rest is open sky
  const half = -104.5; b.plate('slab', [-110, half], belly + 1, [56, 89.6], 1); b.beams('z', [56, 88], [-110, half + 0.2], belly, 8, 1.1, 0.9); b.beams('x', [-110, half], [56, 88], belly, 11, 0.7, 0.8);
  for (const x of [-107.2]) for (const z of [60, 72, 84]) { b.drum('slab', x, [y, belly - 0.5], z, 0.72); b.drum('red', x, [y, y + 2], z, 0.75); }
  // low walls with a pipe rail: one over the court, one over the Light Shaft
  for (const [p, q] of [[56.2, 75.6], [78.4, 80.2], [81.8, 88]]) { b.box('wall', [-88.1, -87.75], [y, y + 0.75], [p, q]); b.beam('rail', [-87.92, y + 1.05, p], [-87.92, y + 1.05, q], 0.1, 0.1, { drum: true, soft: true }); for (let z = p + 0.4; z < q; z += 2) b.box('rail', [-87.97, -87.87], [y + 0.75, y + 1.05], [z - 0.05, z + 0.05], { soft: true }); }
  for (const [p, q] of [[-110, -97.1], [-94.5, -88]]) { b.box('wall', [p, q], [y, y + 0.75], [56, 56.35]); b.beam('rail', [p, y + 1.05, 56.18], [q, y + 1.05, 56.18], 0.1, 0.1, { drum: true, soft: true }); }
  // west and south: doors and windows of the roof people, and the way to the walk
  b.homes(Z(-110, 1), [56, 88], y, ['WwwwASWCwX', 'DwTwDTwDWT'], { back: 3, h: 4.5, seed: 42, tint: 'green' });
  b.homes(X(88, -1), [-110, -99], y, ['Www', 'TDT'], { back: 1.6, h: 4.5, seed: 43, tint: 'green' }); 
  // huts of tin and board on the roof: a lane of 5 m along the court's edge, a yard of washing behind them
  const huts: [Span, string, Span][] = [[[60.6, 66.4], 'wDL', [-101.4, -95.4]], [[69, 75.2], 'DtS', [-102, -95]], [[78, 83.6], 'TWD', [-101, -95.6]]];
  huts.forEach(([z, text, x], i) => {
    b.homes(Z(x[1], 1), z, y, [text.replace('S', 'W')], { back: 0.8, h: 2.8, seed: 46 + i, tint: 'green', lit: 0.95, pipes: false }); b.homes(Z(x[0], -1), z, y, ['wDw'], { back: 0.8, h: 2.8, seed: 246 + i, tint: 'green', lit: 0.8, pipes: false });
    for (const q of z) b.box(i % 2 ? 'metal' : 'wood', x, [y, y + 2.8], [Math.min(q, q + (q === z[0] ? 0.3 : -0.3)), Math.max(q, q + (q === z[0] ? 0.3 : -0.3))]); b.box('metal', [x[0] - 0.3, x[1] + 0.6], [y + 2.8, y + 2.95], [z[0] - 0.2, z[1] + 0.2]);
    b.tank(x[0] + 1.6, y + 2.95, z[0] + 1.4, 0.7, 1.2); for (const k of [0.45, 0.75]) b.box('wood', [x[0] + 3, x[0] + 4.6], [y + 2.95, y + 3.7], [z[0] + (z[1] - z[0]) * k - 0.5, z[0] + (z[1] - z[0]) * k + 0.5], { soft: true }); // pigeon lofts
    b.bulb(x[1] + 0.8, y + 2.3, (z[0] + z[1]) / 2, y + 2.8, i === 1 ? 'tube' : 'lamp');
  });
  b.clutter(Z(-95.4, 1), [61, 63.4], y, 0.9, 21); b.clutter(Z(-95, 1), [71.8, 75], y, 1, 22); b.clutter(Z(-95.6, 1), [78.2, 80.4], y, 0.8, 23); b.clutter(Z(-88.1, -1), [57.4, 62.4], y, 0.8, 24, 1); b.clutter(Z(-88.1, -1), [65.6, 69.6], y, 0.75, 25, 0.9); b.clutter(Z(-88.1, -1), [82.6, 86.6], y, 0.9, 26, 1.1); b.clutter(X(88, -1), [-92.8, -89], y, 1.1, 27);
  b.clutter(X(56.35, 1), [-109.5, -102], y, 1, 28); b.clutter(Z(-110, 1), [60, 63], y, 1.2, 29); b.clutter(Z(-110, 1), [69, 73], y, 1.1, 30);
  // washing across the lane and in the yard; birdcages; children with a paper boat
  const lines: [P3, P3, number][] = [[[-95, 221.6, 67.7], [-88.6, 221.4, 67.2], 6], [[-95, 221.8, 76.8], [-88.4, 221.6, 76.9], 6], [[-95.2, 221.7, 84.8], [-88.6, 221.5, 85.2], 6], [[-109, 220.9, 62], [-101.8, 220.9, 60.8], 6], [[-109, 221, 67.4], [-102, 220.9, 67.8], 6], [[-109, 220.9, 71.5], [-102.2, 220.9, 72], 5], [[-109, 220.8, 76], [-102, 220.9, 77], 6], [[-108, 221, 81.5], [-101.4, 221, 80.5], 5]];
  lines.forEach(([p, q, n], i) => b.washing(p, q, n, 20 + i));
  for (const [x, z] of [[-94, 64.8], [-94.1, 70.4], [-94.3, 81.6], [-106, 73]]) { b.box('rail', [x - 0.01, x + 0.01], [221, x > half ? 221.6 : belly], [z - 0.01, z + 0.01], { soft: true }); b.drum('wood', x, [220.3, 221], z, 0.27, { soft: true }); }
  for (const [x, z, s] of [[-89.2, 64.2, 1.1], [-94.4, 68.3, 1.2], [-89.2, 71.4, 1.2], [-94.6, 76.9, 1]]) b.pot(x, y, z, s);
  for (const [x, z] of [[-93.8, 66.8], [-91.4, 74], [-104, 78.5], [-94.4, 77.8]]) b.folk(x, y, z); for (const [x, z] of [[-90.6, 79.6], [-89.8, 79]]) b.folk(x, y - 0.35, z, true);
  for (const [x, z] of [[-106, 66], [-106, 80]]) b.bulb(x, 223, z, belly - 0.6, 'tube'); for (const z of [67.2, 76.9, 85.2]) { b.box('trim', [-88.5, -88.4], [y, 221.7], [z - 0.05, z + 0.05], { soft: true }); } for (const [p, q, c] of [[61, 65.4, 'red'], [70, 74.6, 'ochre'], [79, 83, 'pale']] as const) b.beam(c, [-95, y + 2.75, (p + q) / 2], [-92.6, y + 2.45, (p + q) / 2], q - p, 0.05); b.drain('z', [57, 87.5], -91, y);
  // ducts under the belly
  b.beam('metal', [-106, 226.1, 56], [-106, 226.1, 88], 0.9, 0.7, { soft: true }); b.beam('metal', [-109, 225.6, 69.8], [half, 225.6, 69.8], 0.7, 0.6, { soft: true });
  for (const x of [-109, -107.6]) b.beam('red', [x, 226, 56], [x, 226, 88], 0.4, 0.4, { drum: true, soft: true });
  // the floor over the western half
  b.homes(Z(half, 1), [56, 89.6], 228, ['wBwBWPwtSwwBwP'], { back: 4, h: 3.4, seed: 45, tint: 'green' }); b.box('mass', [-104, -87], [213.6, 217.4], [88, 93.3]); b.box('mass', [-104, -87], [213.6, 216], [93.3, 105]);
}

// -------------------------------------------------------------------- the way down from the Gate: steps, amber shops, steps
function gateStreet(b: Build): void {
  const [z0, z1] = R.gateStreet.z, n = X(z0, 1), s = X(z1, -1), g = R.gate.y[0], ry = R.row.y[0], gx = R.gate.x[0];
  b.stair('x', gx, -52, g, 208.5, [z0, z1], { rails: 'low' });
  b.ramp('x', -52, -71, 208.5, 206, [z0, z1], 0.6); b.stair('x', -71, -80.5, 206, ry, [z0, z1], { rails: 'both' });
  b.box('mass', [-80.5, gx], [196, 200.4], [z0, z1]); for (const [p, v] of [[-52.2, 208], [-50, 208.9], [-48, 209.8]]) b.box('mass', [p, gx], [200.4, v], [z0 + 0.4, z1]);
  // its north side is open as far as the first shop: that is where one sees down to the pot
  b.rail([-52, 208.5, z0 + 0.06], [-58.4, 207.66, z0 + 0.06]); b.box('wall', [-59, gx], [200.4, 206.9], [z0, z0 + 0.4]); b.box('wall', [-59, -51.4], [206.4, 207.3], [z0 + 0.02, z0 + 0.4]); b.box('wall', [-52.2, gx], [206, 208.1], [z0 + 0.02, z0 + 0.4]);
  // shops, each with its room
  for (const [x0, x1, y, k] of [[-58, -52.6, 207.75, 0], [-64, -58.4, 207, 1], [-70.6, -64.4, 206.1, 2]] as const) { shop(b, s, [x0, x1], y, 3.4, k); if (k) shop(b, n, [x0, x1], y, 1.1, k + 1); }
  // over the shops, and beside the flights, homes
  b.homes(n, [-71, -58.4], 210.8, ['BwP'], { back: 1.1, h: 3.7, seed: 51 }); b.homes(s, [-71, -52], 210.8, ['WXwCwwC'], { back: 3, h: 3.7, seed: 55, tint: 'amber' });
  b.homes(n, [-87, -71], ry, ['wPSwB', 'PwtPw', 'w#BwT', '#D#sT'], { back: 0.9, seed: 52 }); b.homes(s, [-87, -71], ry, ['wCXwC', 'CwwXw', 'w#XwT', '#D#sT'], { back: 3, seed: 56 });
  b.homes(s, [-52.6, gx], 208.5, ['wC', 'Xw'], { back: 3, seed: 57 });
  b.homes(n, [-87, -58.4], 214.5, ['BwtPwAwB'], { back: 2.2, h: 4, seed: 54 }); b.homes(s, [-87, gx], 214.5, ['w#CXCwGwCw#wXw', 'CwXw#wBwXwwCwG'], { back: 3, seed: 58 });
  b.homes(s, [-96, -87], ry, ['wCB', 'Bwk'.replace('k', 'X'), 'wBw', 'TD#'], { back: 3, seed: 59 });
  // homes built across, four floors up; over the first flight it stays open
  b.plate('slab', [-96, -62], 216.2, [z0 - 1, z1 + 1], 0.7); b.beams('x', [-86, -62], [z0, z1], 215.5, 6, 0.7, 0.6); b.homes(Z(-62, 1), [z0, z1], 215.5, ['wXw'], { back: 3, h: 3, seed: 60 });
  for (const [x, v] of [[-84, 212], [-74, 211.6], [-62, 211.6]]) b.bulb(x, v, 100, 215);
  b.washing([-66, 212.6, 96.2], [-65, 212.6, 103.8], 6, 31); b.washing([-76, 209.5, 96.2], [-76.5, 209.5, 103.8], 6, 32);
  for (const [x, z, y] of [[-60, 98, 207.45], [-66.5, 102.4, 206.6], [-84, 99, ry]]) b.folk(x, y, z);
  // the old concrete tank on legs, used as a gate: it spans the steps and the walk beside them
  const y0 = 208.5, t0 = g + 3.7, t1 = t0 + 3, w0 = WALK.z[0] - 0.4;
  b.box('slab', [-53, -47.4], [t0, t1], [w0, 104.8]); b.box('slab', [-53.3, -47.1], [t0 - 0.35, t0], [w0, 104.8]); b.box('trim', [-53.2, -47.2], [t1 - 0.1, t1 + 0.12], [w0, 104.8]);
  for (const [z, q, v, wide] of [[103.6, 103, y0, 1.3], [95.2, 95.2, g, 0.9], [89.5, 89.7, 205, 0.8]]) { b.beam('slab', [-51.9, v - 0.4, z], [-51.4, t0 - 0.3, q], wide, 1.7); b.box('red', [-52.95, -50.95], [v - 0.1, v + 1.5], [z - wide / 2 - 0.08, z + wide / 2 + 0.08]); }
  b.box('slab', [-53, -50.9], [205.4, g], [94.75, 95.65]);
  for (let x = -57.4; x < -47; x += 2.6) b.bulb(x, x > -52 ? g + 1.2 : 210.4, z0 + 0.06, x > -52 ? g + 2.6 : 211.6, 'ember');
  b.sign(Z(-47.4, 1), [98, 102], [t0 + 0.7, t1 - 0.5], [0, 0.16], 'glow'); b.ladder(Z(-47.4, 1), 103.4, [t0, t1 + 0.8], 0.22);
  b.beam('metal', [-47.1, t1 + 0.35, w0], [-47.1, t1 + 0.35, 105.4], 0.4, 0.4, { drum: true }); b.bulb(-50, t0 - 0.9, 102, t0 - 0.35, 'ember'); b.bulb(-50, t0 - 0.9, 92, t0 - 0.35);
  b.rail([gx, g, z1 - 0.2], [-50.6, 209.05, z1 - 0.2]);
}

/** a shop open to the street under an awning: counter, shelves, a keeper */
function shop(b: Build, f: Face, u: Span, y: number, deep: number, k: number): void {
  const m = (u[0] + u[1]) / 2, a: Span = [u[0] + 0.45, u[1] - 0.45], at = (p: number, d: number): [number, number] => [p, f.at + f.out * d];
  b.on(f, 'slab', [u[0], u[0] + 0.45], [y - 1, y + 3.8], [-deep, 0]); b.on(f, 'slab', [u[1] - 0.45, u[1] + 0.4], [y - 1, y + 3.8], [-deep, 0]); b.on(f, 'wall', u, [y + 2.9, y + 4.8], [-deep, 0]); b.on(f, 'mass', u, [y - 1, y + 4.8], [-deep - 0.6, -deep]);
  b.on(f, 'floor', a, [y - 1, y + 0.1], [-deep, 0]); b.on(f, 'warm', a, [y + 0.1, y + 2.9], [-deep, -deep + 0.06], { soft: true });
  if (deep > 2) { b.on(f, 'wood', [a[0] + 0.8, a[1]], [y, y + 1], [-1.7, -1.1]); const [p, d] = at(m, -2.2); b.folk(p, y + 0.1, d); for (const v of [1.3, 1.9, 2.4]) b.on(f, 'trim', a, [y + v, y + v + 0.05], [-deep, -deep + 0.4], { soft: true }); }
  else { b.on(f, 'wood', a, [y, y + 0.9], [-deep, -0.35]); for (let i = 0; i < 4; i++) { const p = a[0] + 0.5 + i * ((a[1] - a[0] - 1) / 3); b.on(f, i % 2 ? 'red' : 'cloth', [p - 0.3, p + 0.3], [y + 0.9, y + 1.25], [-0.95, -0.4], { soft: true }); } }
  b.awning(f, [u[0] + 0.1, u[1] - 0.1], y + 2.95, 1.5, k % 2 ? 'red' : 'metal', 0.45);
  const [bx, bz] = at(m, 0.5); b.bulb(bx, y + 2.2, bz, y + 2.8);
  const [cx, cz] = at(u[0] + 1, 0.55); b.crate(cx, y - 0.3, cz, 0.8, 0.8, 0.7); const [dx, dz] = at(u[1] - 1, 0.5); b.crate(dx, y - 0.1, dz, 0.9, 0.5, 0.6, 'red');
  if (k === 1) b.sign(f, [m - 0.35, m + 0.35], [y + 3.1, y + 4.7], [0.1, 0.7]);
}

// -------------------------------------------------------------------- the Water Gate, 211, and Eighteen Steps behind it
function gate(b: Build): void {
  const { x: [x0, x1], z: [z0, z1], y: [y] } = R.gate, E = JOINS['eighteen-steps'];
  b.plate('floor', [x0, x1], y, [z0 - 1, z1], 0.8); b.box('mass', [x0, x1], [200, y - 0.8], [z0 - 1, z1]);
  b.homes(Z(x1, -1), [z0 - 1, z1], y, ['wXwBwtw', 'CwXwXwC', 'wXwGwXw', 'CwBw#Xw', 'wBTwwGw', 'D#TwsDT'], { back: 3, seed: 61, tint: 'red' });
  b.homes(X(z0 - 1, 1), [x0, x1], y, ['tPW#', 'CwtW', 'PwCt', 'W#Pw', 'tCWP', 'TDwT'], { back: 3, seed: 62, tint: 'amber' });
  // the corner house over the first steps: a balcony on the left as you go down
  b.homes(Z(x0, 1), [104, z1], y, ['wPw', 'BwS', 'wBw', 'CwB', 'wPw', 'TwD'], { back: 3, seed: 63, tint: 'red' });
  for (const [x, z, s] of [[-45, 111, 1.5], [-44, 111.2, 1.2], [-45.2, 109.6, 1.1], [-35, 91.2, 1.3]]) b.pot(x, y, z, s);
  b.rail([x0 + 0.06, y, WALK.z[1] - 0.06], [x0 + 0.06, y, 95.9]);
  b.folk(-36, y, 103.5); b.folk(-38.6, y, 91.4);
  b.clutter(Z(x1, -1), [92.2, 96.2], y, 1.5, 11); b.clutter(Z(x1, -1), [99, 102], y, 1.2, 12); b.clutter(Z(x0, 1), [105.4, 109], y, 1, 13); b.clutter(X(z0 - 1, 1), [-44.6, -40.4], y, 0.9, 14); b.clutter(Z(x1, -1), [105.4, 111.4], y, 1.6, 15);
  // a fruit seller under a cloth, at the head of the steps; iron drains and a kerb
  b.box('wood', [-44.6, -42.6], [y, y + 0.85], [103.3, 106]); for (const [x, z, s] of [[-44.1, 103.9, 'red'], [-43.1, 103.9, 'plant'], [-44.1, 104.9, 'gold'], [-43.1, 104.9, 'red']] as const) b.box(s === 'gold' ? 'cloth' : s, [x - 0.42, x + 0.42], [y + 0.85, y + 1.1], [z - 0.4, z + 0.4], { soft: true }); for (const [x, z] of [[-44.6, 103.3], [-42.6, 103.3], [-44.6, 106], [-42.6, 106]]) b.box('trim', [x - 0.04, x + 0.04], [y, y + 2.5], [z - 0.04, z + 0.04], { soft: true }); b.beam('red', [-43.6, y + 2.6, 102.9], [-43.6, y + 2.35, 106.4], 2.6, 0.06, { soft: true }); b.folk(-42, y, 104.8); b.bulb(-43.6, y + 1.9, 104.6, y + 2.5);
  b.drain('z', [96.5, 103], -45.4, y, 0.5); b.drain('z', [91, 111.5], -41.2, y); for (const z of [95, 98.5, 102, 105.5, 109]) b.box('slab', [x0, x1], [y, y + 0.02], [z - 0.06, z + 0.06], { soft: true });
  b.bulb(-45.4, y + 2.6, 107.8, y + 3.2, 'ember'); b.bulb(-39, y + 3.5, 91, y + 4.2); 
  // ---- the neighbour: Eighteen Steps' one straight stair going up and away to the south under red lanterns, its first six flights
  const [ex, ey, jz] = E.at, w: Span = [ex - E.wide / 2, ex + E.wide / 2], run = (E.head[2] - E.foot[2]) / E.flights, rise = (E.head[1] - E.foot[1]) / E.flights, flights = 6, end = E.foot[2] + run * flights, high = ey + rise * flights;
  b.plate('floor', [x0, x1], ey, [jz, E.foot[2]], 0.8);
  for (let i = 0; i < flights; i++) { const a = E.foot[2] + run * i, v = ey + rise * i; b.stair('z', a, a + run - 1.6, v, v + rise, w, { rails: 'none', solid: v - 2 }); b.box('floor', w, [v + rise - 2, v + rise], [a + run - 1.6, a + run]); }
  for (const [f, seed] of [[Z(w[0], 1), 65], [Z(w[1], -1), 66]] as const) b.homes(f, [jz, end], ey - 1, ['wXwCwXwBwwGwBw', 'CwBwtwBwCwXwPw', 'XwTwCwBwtwCwTw', 'wGwBwTwCwwPwCw', 'DwTDTwTwDTwTwD'], { back: 2, h: 5.2, seed });
  b.box('mass', [x0, x1], [high - 2, 240], [end, end + 2]); b.homes(X(end, -1), w, high, ['wBw', 'BwC'], { back: 1, seed: 67, tint: 'red' });
  for (let i = 0; i < 10; i++) { const z = E.foot[2] - 5 + i * 3.6, v = ey + 4.6 + Math.max(0, z - E.foot[2]) * (rise / run); for (const x of [w[0] + 1.6, w[1] - 1.6]) { b.drum('glow', x, [v, v + 0.75], z, 0.32, { soft: true }); b.box('rail', [x - 0.01, x + 0.01], [v + 0.75, v + 2.2], [z - 0.01, z + 0.01], { soft: true }); } b.beam('rail', [w[0], v + 2.2, z], [w[1], v + 2.2, z], 0.03, 0.03, { soft: true }); }
}

// -------------------------------------------------------------------- the upper walk: from the Gate over the court to the Deck; and the stair under it
function upperWalk(b: Build): void {
  const [z0, z1] = WALK.z, g = R.gate.y[0], d = R.deck.y[0], [l0, l1] = WALK.level, [s0, s1] = WALK.stair, cy = R.court.y[0], ry = R.row.y[0], x1 = R.court.x[1], f = X(R.court.z[1], -1), wall = X(z1, -1);
  b.box('floor', [l1, l0], [g - 0.6, g], [z0, z1]); b.stair('x', s0, s1, g, d, [z0, z1], { rails: 'none', solid: g - 0.6 }); b.box('floor', [-101.2, s1], [d - 0.6, d], [R.deck.z[1], z1]);
  // homes along it, and their washing; from the corner house on it is open on both sides
  b.homes(wall, [-87, -59], g, ['wtTwTWt', 'TWTDsTw'], { back: 1, h: 3.85, seed: 71, tint: 'amber' }); b.homes(wall, [-100, -87], d, ['WwT'], { back: 1.4, h: 4.4, seed: 171, tint: 'amber' }); b.box('wall', [-100.6, -100], [d, 222.4], [R.deck.z[1], CLIMB.north[0]]); b.box('wall', [-100.6, -100], [d, 222.4], [z1, z1 + 1.4]);
  b.rail([l0, g, z0 + 0.06], [l1, g, z0 + 0.06]); b.rail([s0, g, z0 + 0.06], [s1, d, z0 + 0.06]); b.rail([s1, d, z0 + 0.06], [R.court.x[0], d, z0 + 0.06]);
  b.rail([l0, g, z1 - 0.06], [-59, g, z1 - 0.06]);
  b.box('mass', [-87.8, -71], [206.4, g - 0.7], [91, 96]);
  for (const x of [-59.3, -71.5]) { b.box('slab', [x - 0.3, x + 0.3], [205, g - 0.6], [z0 - 0.3, z0 + 0.3]); }
  // the court's south wall: the corner house, the arch of the stair, a band of windows under the walk, homes over it
  b.homes(f, [-71, x1], cy, ['wXPW', 'SwtC', 'wTBw', 'TwDs'], { back: 3, seed: 72 }); b.box('wall', [-71, x1], [208, g - 0.6], [z0, 93]); b.box('wall', [x1 - 0.6, x1], [205.4, g - 0.6], [z0, 96]); b.box('wall', [-71, x1], [205, g - 0.6], [93, 94]);
  b.homes(f, [-88, -71], 206.2, ['wBwPwL'], { back: 1, h: g - 0.6 - 206.2, seed: 73 });
  // the main stair, Row to court, behind three arches
  b.stair('x', -87, -74, ry, cy, [90.8, 95.4], { rails: 'none' }); b.box('floor', [-74, -70.6], [cy - 0.8, cy], [90, 95.6]); b.box('wall', [-71, -70.4], [cy, 207], [90, 96]);
  b.homes(X(95.5, -1), [-83.5, -71], cy, ['wtWt', 'tWwt', 'WtsD'], { back: 0.5, h: 4.05, seed: 174, tint: 'amber', pipes: false }); b.plate('slab', [-88, -70.6], 206.4, [90, 96], 0.5); b.box('wall', [-88, -84], [cy - 0.8, 200.4], [90, 90.8]);
  for (const x of [-83, -78.4]) { b.box('slab', [x - 0.35, x + 0.35], [cy, 206], [90, 90.8]); b.box('red', [x - 0.4, x + 0.4], [x < -80 ? 198.6 : 196.4, x < -80 ? 200.4 : 198.2], [89.95, 90.85]); }
  b.box('wall', [-88, -83.9], [cy, 198.9], [90.8, 95.5]); b.homes(Z(-83.5, 1), [90.8, 95.5], cy, ['sD'], { back: 0.4, h: 4.6, seed: 173, tint: 'amber' });
  b.rail([-88, ry, 90.1], [-87, ry, 90.1]); b.rail([-87, ry, 90.4], [-74.4, cy + 0.2, 90.4], {});
  for (const [x, v] of [[-83.5, 203], [-75, 198.4]]) b.bulb(x, v, 95, v + 0.8);
  b.box('warm', [-82, -80.6], [200.4, 202.4], [95.44, 95.52], { soft: true });
  for (const [x, w, c] of [[-70.6, 4, 'red']] as const) b.beam(c, [x, g + 3.3, z1], [x, g + 2.9, z1 - 1.6], w, 0.05, { soft: true });
  for (const x of [-92, -81, -69.5, -61]) b.bulb(x, (x < s1 ? d : x < s0 ? 214.5 : g) + 2.9, 93.2, (x < s1 ? d : x < s0 ? 214.5 : g) + 4);
  b.folk(-76.4, 211.8, 92.9);
  for (const [p, q, k] of [[-74.6, -70.2, 1], [-67.4, -63.6, 2]]) b.clutter(wall, [p, q], g, 0.75, k); b.clutter(X(z1, -1), [-97.5, -93.5], d, 1.1, 3); b.clutter(Z(-100, 1), [R.deck.z[1] + 0.2, CLIMB.north[0] - 0.2], d, 0.9, 4); b.drain('x', [-74, l0], z0 + 0.55, g); for (const x of [-62, -66, -70]) b.box('slab', [x - 0.06, x + 0.06], [g, g + 0.02], [z0, z1], { soft: true });
}

// -------------------------------------------------------------------- the Light Shaft, 168 to 240
function shaft(b: Build): void {
  const { x: [x0, x1], z: [z0, z1], y: [y, top] } = R.shaft, s = X(z1, -1), n = X(z0, 1), fl = R.flats.y[0], d = R.deck.y[0], A = JOINS['lantern-arcade'], T = JOINS['temple-street'];
  b.plate('floor', [x0 - 8, x1], y, [z0, z1], 0.8);
  // south wall: the ends of the three stacked zones are holes in it. (flat where the stair runs along it)
  b.homes(s, [x0, -110], y, ['CWw', 'wXw', 'wBX', '#wB', 'Cww', 'PwX', 'wCw', 'wBw', 'CwP', 'wwX', 'wBw', 'wCw', 'Cwt', 'wWw', 'wWt', '#w#', '#w#', '###'], { to: 239.4, back: 3, seed: 81, tint: 'mixed' });
  b.homes(s, [-110, -96], y, ['tBCW', 'Wt#W', 'tPtP', 'WWCt', 'Wt#A', 'tCWP', 'WttP', 't#WW', 'WttW', '#WtP', 't#A#', '#W#t', '#W##', '####'], { back: 0.8, h: (d - y) / 14, seed: 82, tint: 'green' });
  b.homes(s, [-96, x1], y, ['wBw', 'Cwk'.replace('k', 'X'), '#wB', 'wC#', '###'], { back: 3, h: 3.7, seed: 83, tint: 'green' }); b.homes(s, [-96, -88], 193.4, ['Cw', 'wB'], { back: 0.8, seed: 84, tint: 'mixed' }); b.homes(s, [-96, -88], 213.4, ['##'], { back: 0.6, h: d - 0.6 - 213.4, seed: 85 });
  b.homes(s, [-88, x1], 186.5, ['w', '#', 'w', 'C', 'w', '#', 'w', 'X', 'w', 'C'], { to: 222, back: 0.6, seed: 86 }); b.homes(s, [-110, -104.5], 228, ['Bw'], { back: 3, h: 3.4, seed: 87, tint: 'mixed' });
  // north wall, over the gallery and under it
  b.homes(n, [x0, x1], 193.8, ['w#CwBwXwABwP', 'BwPwBw#XwBwC', 'wBwCw#BwPwBw', 'XwtBwPwCwBwA', 'PwBwXwBwtwBC', 'w#wtBwPwBwwX', 'BwBwCwABwPwB', 'wPwBwBwXwBwt', 'XwBwtwBwPwCw', 'wBwwwBwCwBwP', 'BwPwBwXwtwBw'], { h: 3.5, back: 2, seed: 88, tint: 'mixed' });
  b.homes(n, [x0 + 8, -98], y, ['#w##', 'wBtw', 'BwPS', 'wBwt', '#tSP'], { back: 3, h: 3.62, seed: 89, tint: 'green' }); b.homes(n, [-88, x1], y, ['#', 'w', 'C', 'G', '#'], { back: 3, h: 3.62, seed: 90, tint: 'green' }); b.homes(n, [-98, -88], y, ['wWw', 'tWw', 'wWt', '#w#', 't##'], { back: 3, h: 3.62, seed: 91, tint: 'green' });
  b.homes(n, [-112, -94.4], fl, ['wPwBwL', 'CwtPwW'], { back: 0.5, h: 3.4, seed: 189, tint: 'amber' }); b.homes(n, [-87.6, x1], fl, ['w', 't'], { back: 0.5, h: 3.4, seed: 188, tint: 'amber' });
  b.homes(n, [x0, x0 + 8], 173, ['wXw', 'CwG', 'wCw', 'GwX'], { back: 3, h: 5.2, seed: 92, tint: 'amber' });
  // east end, and the west end over Temple Street's opening
  b.homes(Z(x1, -1), [z0, z1], y, ['wBw', 'twB', 'CwP', 'wBw', 'PwC', 'wtB', 'CBw', 'wSB', 'Bwt', 'wCw', 'PwB', 'SwC', 'wBw', 'CAw', '#w#', '###'], { to: 226, back: 2, seed: 93, tint: 'mixed' });
  b.homes(Z(x0, 1), [z0, z1], 180, ['wGwC', 'CwXw', 'GwCG', 'wXw#', 'wBwC', 'wGwX', 'CwBw', 'XwwC', 'wGwB', 'CwXw', 'GwBw', 'wCwG', 'XwBw', 'wBCw', 'twtw', 'w#tw'], { back: 2, h: 3.75, seed: 94, tint: 'mixed' });
  // ---- the neighbour below: Temple Street. Gold is the brightest thing in the whole shaft, and it is all down here
  const tx = T.at[0] - 1;
  b.plate('floor', [tx - 30, x0 - 8], y, [z0, z1], 0.8); for (const [f, seed] of [[s, 95], [n, 96]] as const) b.homes(f, [tx - 30, tx], y, ['WCtPt#W', 'TtTWTtT'], { back: 2, h: 5.6, seed, lit: 0.9 }); b.plate('slab', [tx - 32, tx], 180.4, [z0 - 1, z1 + 1], 0.6); b.box('gold', [tx - 30.2, tx - 30], [y, 178], [z0, z1]);
  for (const z of [44.2, 46.8, 51.2, 53.8]) b.drum('red', tx, [y, y + 6], z, 0.28);
  b.box('wood', [tx - 1.5, tx + 1.5], [y + 5.6, y + 6.4], [43.4, 54.6]); for (const [w, v] of [[3.4, 6.4], [2.4, 7.4], [1.4, 8.3]]) { b.box('gold', [tx - w, tx + w], [y + v, y + v + 0.35], [44.6 - w * 0.5, 53.4 + w * 0.5]); b.box('red', [tx - w * 0.5, tx + w * 0.5], [y + v + 0.35, y + v + 1], [45.6 - w * 0.4, 52.4 + w * 0.4]); }
  b.box('gold', [tx + 1.5, tx + 1.62], [y + 4.2, y + 5.4], [47.2, 50.8], { soft: true });
  for (const z of [43.6, 45.4, 52.6, 54.4]) for (const v of [5, 4, 3]) b.drum('gold', tx + 2.2, [y + v, y + v + 0.7], z, 0.3, { soft: true });
  b.drum('metal', tx + 9, [y, y + 1.1], 46.5, 0.7); b.drum('gold', tx + 9, [y + 1.1, y + 1.16], 46.5, 0.55, { soft: true }); for (const [x, z] of [[6, 47], [10.6, 45.8], [3, 47.4], [-4, 47]]) b.folk(tx + x, y, z);
  for (const x of [tx + 14, tx + 22, tx - 20]) { b.box('wood', [x - 1, x + 1], [y, y + 0.9], [43.2, 44.1]); b.box('gold', [x - 0.9, x + 0.9], [y + 1.5, y + 2], [43.1, 43.2], { soft: true }); b.awning(n, [x - 1.4, x + 1.4], y + 2.6, 2, 'red', 0.4); b.folk(x, y, 42.7); }

  // ---- the bridges. 187: from the Flats to the gallery, and the stair down from it
  const bx: Span = [LANE.north.x[0], LANE.north.x[0] + 3.2], [g0, g1] = [z0, z1];
  b.plate('floor', bx, fl, [g0, g1], 0.6); for (const x of [bx[0] + 0.05, bx[1] - 0.05]) b.box('trim', [x - 0.15, x + 0.15], [fl - 1.3, fl - 0.6], [g0, g1]);
  b.rail([bx[1] - 0.06, fl, g0], [bx[1] - 0.06, fl, g1]); b.clutter(Z(bx[1] - 0.12, -1), [42.6, 45.6], fl, 0.7, 51, 0.9); b.clutter(Z(bx[1] - 0.12, -1), [51.6, 55], fl, 0.7, 52, 1); b.drain('z', [42.4, 55.6], bx[0] + 0.5, fl); for (const z of [44, 47, 50, 53]) b.box('slab', bx, [fl, fl + 0.02], [z - 0.06, z + 0.06], { soft: true }); b.bulb(bx[1] - 0.3, fl + 2.5, 49.5, fl + 4); b.beam('rail', [bx[1] - 0.3, fl + 4, 42], [bx[1] - 0.3, fl + 4, 56], 0.05, 0.05, { soft: true }); b.rail([bx[0] + 0.06, fl, g0], [bx[0] + 0.06, fl, 53.4]); b.rail([-97, fl, 53.5], [bx[0], fl, 53.5]); b.plate('floor', [-97, bx[0]], fl, [53.5, g1], 0.5);
  b.stair('x', -97, -113, fl, 177.5, [53.5, 55.95], { rails: 'low' }); b.plate('floor', [-119.9, -113], 177.5, [50.8, g1], 0.5); b.rail([-119.8, 177.5, 50.9], [-113, 177.5, 50.9]);
  b.stair('x', -113, -97, 177.5, y, [50.9, 53.3], { rails: 'both' }); b.pot(-119.2, 177.5, 55.2, 1.1); b.crate(-118, 177.5, 55.5, 0.9, 0.5, 0.6);
  for (const x of [-100, -113]) b.bulb(x, 189.6 + (x + 97) * 0.594, 55.6, 190.2 + (x + 97) * 0.594);
  // 192: covered, lit, somebody always in it. 218: the open one, from the Deck
  coveredBridge(b, 'z', [g0, g1], [-101.2, -98.8], 192);
  const top218: Span = [-97, -94.6]; b.plate('floor', top218, d, [g0, g1], 0.45); b.rail([top218[1] - 0.05, d, g0], [top218[1] - 0.05, d, g1 - 0.1]); b.rail([top218[0] + 0.05, d, g0], [top218[0] + 0.05, d, g1 - 0.1]); for (const z of [44.4, 50, 52]) b.folk(-95.2, d, z); b.bulb(-95.8, d + 2.6, 42.6, d + 3.4);
  // steps of homes down the north wall, a hook's throw apart, the top one a roof with a tank
  for (const [u, v, out, k] of [[[-109, -102.6], 182, 4.4, 0], [[-109.6, -104.2], 190, 3.2, 1], [[-98.4, -93], 200, 4, 2], [[-109, -103], 209, 3.6, 1], [[-107, -101], 229, 3.4, 2]] as [Span, number, number, number][]) terrace(b, n, u, v, out, k);
  
  b.sign(Z(-88.2, -1), [54.4, 55.3], [203, 207.4], [0.1, 0.5], 'glow');

  // ---- the neighbour above: Lantern Arcade crosses on piers, straight over the Shaft, with a bay where the ladder comes up
  const ay = A.at[1], road: Span = [A.road.z[0], A.road.z[1]], ends: Span = [A.road.x[0], A.road.x[1]], bay: [Span, Span] = [[-101, -93], [40, 46]];
  b.plate('floor', ends, ay, road, 0.6); b.plate('floor', bay[0], ay, bay[1], 0.6); for (const z of [47, 53]) b.box('trim', [-121, -85], [ay - 1.3, ay - 0.6], [z - 0.2, z + 0.2]);
  for (const [x, z, v] of [[-100.4, 40.6, NR], [-93.6, 40.6, NR], [-121.4, 47, 239.65], [-121.4, 53, 239.65], [-84.6, 47, 226], [-84.6, 53, 226], [-132, 46.6, 240], [-132, 53.4, 240], [-138, 50, 240], [-78, 46.6, 226], [-78, 53.4, 226], [-64, 50, 222]]) { b.drum('slab', x, [v - 0.4, ay - 0.6], z, 0.36); b.drum('red', x, [v, v + 1.4], z, 0.4, { soft: true }); }
  const [r0, r1] = bay[0], q0 = bay[1][0];
  for (const [p, q] of [[[r0, ay, q0], [r1, ay, q0]], [[r0, ay, q0], [r0, ay, road[0]]], [[r1, ay, q0], [r1, ay, road[0]]], [[ends[0], ay, road[0]], [r0, ay, road[0]]], [[r1, ay, road[0]], [ends[1], ay, road[0]]], [[ends[0], ay, road[1]], [ends[1], ay, road[1]]]] as [P3, P3][]) b.rail(p, q);
  // its frames, cloth overhead in strips with sky between, lanterns, stalls against the rails
  for (let x = ends[0] + 2, i = 0; x < ends[1]; x += 6, i++) { const open = x > -124 && x < -84; for (const z of [road[0] + 0.2, road[1] - 0.2]) b.box('red', [x - 0.1, x + 0.1], [ay, ay + 5.4], [z - 0.1, z + 0.1]); b.box('red', [x - 0.12, x + 0.12], [ay + 5.2, ay + 5.5], road, { soft: true }); if (i % 3 && !open) b.box((['ochre', 'red', 'pale'] as const)[i % 3], [x + 0.4, x + 4.8], [ay + 5.5, ay + 5.55], [road[0], road[1]], { soft: true }); for (const z of [48, 52]) b.drum('glow', x, [ay + 3.9, ay + 4.7], z, 0.36, { soft: true }); if (open) continue; if (i % 2) b.clutter(X(road[0] + 0.1, 1), [x + 0.6, x + 4], ay, 1.1, 300 + i); else b.clutter(X(road[1] - 0.1, -1), [x + 0.6, x + 4], ay, 1.1, 300 + i); }
  for (const [x, out] of [[ends[0], 1], [ends[1], -1]] as const) b.homes(Z(x, out), road, ay, ['wBw', 'TDT'], { back: 1, h: 3.2, seed: 136 - out });
  for (const [x, z] of [[-112, 47], [-95, 52.8], [-98, 43], [-94, 49], [-120, 49], [-82, 51.4], [-101, 53]]) b.folk(x, ay, z);
  // the Shaft Ladder: two decks of bamboo scaffold from the roofs to the ring
  const [k0, k1] = [-92.4, -87.4]; for (const x of [k0, k1]) for (const z of [36.4, 41]) b.drum('wood', x, [NR - 0.3, ay + 1], z, 0.08, { soft: true });
  for (const [v, z] of [[242, 41], [252, 41]]) { b.box('wood', [k0, k1], [v - 0.2, v], [36.4, z]); b.rail([k0, v, 36.5], [k1, v, 36.5]); b.rail([k1, v, 36.4], [k1, v, z], {}); b.beam('wood', [k0, v - 9, 41], [k1, v - 0.3, 41], 0.07, 0.07, { soft: true }); b.beam('wood', [k1, v - 9, 36.4], [k0, v - 0.3, 36.4], 0.07, 0.07, { soft: true }); }
  b.clutter(X(36.5, 1), [-88.9, -87.6], 242, 0.8, 320, 0.8);
  // its lanterns hang down the Shaft on long lines, for whoever looks up
  for (const [x, z, n0, v0] of [[-107.4, 47, 8, 259], [-105, 52.6, 10, 258], [-101.4, 48.6, 12, 259], [-98.6, 53.4, 10, 257], [-103.2, 45.6, 9, 256]]) { b.box('rail', [x - 0.015, x + 0.015], [v0 - n0 * 3.4, ay], [z - 0.015, z + 0.015], { soft: true }); for (let i = 0; i < n0; i++) b.drum('glow', x, [v0 - i * 3.4 - 1, v0 - i * 3.4], z, 0.42, { soft: true }); }
  b.washing([-120, 200.5, 47], [-112, 201, 44], 6, 61); b.washing([-100, 180, 42.6], [-91, 180, 42.6], 7, 63);
}
/** a piece of roof with a home behind it, sticking out of a wall: a step of the climb */
function terrace(b: Build, f: Face, u: Span, y: number, out: number, k: number): void {
  b.on(f, 'floor', u, [y - 0.35, y], [0, out]); b.on(f, 'wall', u, [y - 1.1, y - 0.35], [0, out - 0.5]);
  const p = (x: number, w: number): P3 => [x, y, f.at + f.out * w], m = (u[0] + u[1]) / 2;
  b.rail(p(u[0] + 0.06, out - 0.06), p(m - 0.9, out - 0.06)); b.rail(p(m + 0.9, out - 0.06), p(u[1] - 0.06, out - 0.06));
  const z = (w: number): number => f.at + f.out * w;
  if (k === 0) { b.tank(u[0] + 1, y, z(1), 0.75, 1.8); b.crate(u[1] - 0.8, y, z(0.8), 0.9, 0.7, 0.8); } else if (k === 1) { b.table(u[1] - 1.5, y, z(1.5), 0.45); b.folk(u[1] - 0.7, y, z(1.5), true); b.pot(u[0] + 0.6, y, z(0.7)); } else { b.pot(u[0] + 0.7, y, z(0.8), 1.3); b.folk(u[1] - 1.2, y, z(1.2)); b.washing([u[0], y + 2.1, z(0.7)], [u[1], y + 2.1, z(0.7)], 5, Math.round(y)); }
  b.awning(f, [u[0] + 0.4, u[1] - 0.4], y + 2.9, 1.3, 'red', 0.4); b.bulb(m, y + 2.1, z(0.5), y + 2.6);
}

// -------------------------------------------------------------------- the Vein gallery, 187: tea, and the red pipes across the gap
/** where the shops of the gallery begin */
const GL = 35;
function gallery(b: Build): void {
  const y = R.gallery.y[0], top = 193.5;
  b.plate('floor', [-112, -76], y, [28, 42], 0.8); b.plate('slab', [-112, -76], top + 0.6, [28, 42], 0.6);
  b.beams('x', [-112, -76], [27.4, 42], top, 6, 0.9, 0.7); 
  for (const x of [-111.6, -97, -90.6, -84, -76.5]) { b.box('slab', [x - 0.35, x + 0.35], [y, top], [28.05, 28.75]); b.box('red', [x - 0.4, x + 0.4], [y, y + 1.3], [28, 28.8]); }
  for (const [p, q] of [[-76.9, -83.6], [-84.4, -90.2], [-91, -96.6], [-97.4, -102.2], [-106.4, -111.2]]) b.rail([p, y, 28.1], [q, y, 28.1]);
  // its back half is shops: the way through is 5 m of floor between their stalls and the rail, and one passage to the Flats
  const s = X(GL, -1), px: Span = [-94.4, -87.6];
  b.homes(s, [-112, px[0]], y, ['wWXtWC', 'TDWTDT'], { back: 6.5, h: 3.25, seed: 101, tint: 'red', lit: 0.8 }); b.homes(s, [-79.6, -76], y, ['W', 'T'], { back: 6.5, h: 3.25, seed: 104, tint: 'red', lit: 0.9 });
  b.homes(Z(px[0], 1), [GL, 42], y, ['tW', 'DT'], { back: 1, h: 3.25, seed: 105, tint: 'white', lit: 0.9 }); b.homes(Z(px[1], -1), [GL, 42], y, ['Wt', 'wD'], { back: 1, h: 3.25, seed: 106, tint: 'white', lit: 0.9 }); b.box('slab', px, [191.4, top], [41.2, 42]); b.box('slab', px, [191.6, top], [GL, GL + 0.8]); b.sign(X(GL, -1), [px[0] + 1.2, px[1] - 1.2], [191.8, 193], [0.05, 0.3], 'cold');
  b.homes(Z(-112, 1), [28, GL], y, ['WC', 'TD'], { back: 2, h: 3.25, seed: 102, tint: 'red' }); b.homes(Z(-76, -1), [28, GL], y, ['Cw', 'DT'], { back: 2, h: 3.25, seed: 103, tint: 'red' });
  tea(b, [-86.4, -79.8], [GL - 0.6, GL + 3.6], y); b.box('wall', [px[1], -79.6], [y, top], [GL + 3.9, 42]); b.box('wall', [px[1], -86.4], [y, top], [GL, GL + 4]);
  for (const [x0, x1, v] of [[-110.5, -106, 190.4], [-100.5, -96.8, 190.6], [-83.6, -78, 190.5]]) { b.box('slab', [x0, x1], [v - 0.15, v], [30.6, GL]); b.homes(X(30.6, -1), [x0, x1], v, ['Wt'], { back: 0.5, h: top - v, seed: Math.round(-x0), tint: 'red', lit: 0.9, pipes: false }); for (const x of [x0, x1 - 0.2]) b.box('wood', [x, x + 0.2], [v, top], [30.6, GL]); for (const x of [x0 + 0.3, x1 - 0.3]) b.beam('trim', [x, v - 0.15, 31], [x, v - 1.1, GL], 0.1, 0.1, { soft: true }); }
  for (const [u, k] of [[[-111.8, -107.8], 41], [[-105, -101.2], 42], [[-98.6, -95.4], 43], [[-79.4, -76.4], 44]] as [Span, number][]) b.clutter(s, u, y, 1.2, k); b.clutter(X(28.7, 1), [-90, -88.4], y, 0.8, 45, 0.9); b.clutter(X(28.7, 1), [-96.2, -92.4], y, 0.7, 46, 0.8);
  for (const [x, z] of [[-110.8, 29.8], [-84.6, 29.4], [-77.2, 29.8]]) b.pot(x, y, z, 1.2);
  b.folk(-94.6, y, 33); b.folk(-100, y, 30.4); b.folk(-87, y, 33.2); b.drain('x', [-111, -77], 30, y);
  for (const x of [-103.5, -92, -81]) b.bulb(x, 190.4, 31.6, 192.6, 'ember'); b.bulb(-91, 190.4, 38.5, 192.6, 'tube');
  b.beam('metal', [-112, 192.9, 33], [-76, 192.9, 33], 0.8, 0.6, { soft: true }); b.beam('red', [-112, 191.9, 29.4], [-76, 191.9, 29.4], 0.3, 0.3, { drum: true, soft: true });
  b.beam('metal', [-112, 192.2, 30.2], [-76, 192.2, 30.2], 0.4, 0.4, { drum: true, soft: true });
  // the footbridge to Dragon Vein's landing: the first real way between the two
  const V = JOINS['dragon-vein'], a: P3 = [-104.3, y - 0.2, 28.4], c: P3 = [V.at[0], y - 0.2, V.at[2] + 1.2], l = Math.hypot(c[0] - a[0], c[2] - a[2]), nx = ((c[2] - a[2]) / l) * (V.wide / 2 - 0.05), nz = (-(c[0] - a[0]) / l) * (V.wide / 2 - 0.05);
  b.beam('floor', a, c, V.wide, 0.4); b.beam('trim', [a[0], y - 0.7, a[2]], [c[0], y - 0.7, c[2]], 0.4, 0.6);
  b.rail([-102.2, y, 28.1], [a[0] - nx, y, a[2] - nz]);
  for (const k of [1, -1]) b.rail([a[0] + nx * k, y, a[2] + nz * k], [c[0] + nx * k, y, c[2] + nz * k]);
}
function tea(b: Build, x: Span, z: Span, y: number): void {
  b.box('warm', x, [y + 0.1, y + 2.9], [z[1] - 0.1, z[1]], { soft: true }); b.box('wall', x, [y, 193.5], [z[1], z[1] + 0.5]); b.box('wall', x, [y + 2.9, 193.5], [z[0] + 0.5, z[1]]); for (const s of x) b.box('slab', [s - 0.2, s + 0.2], [y, 193.5], [z[0], z[1]]);
  b.box('wood', [x[0] + 0.2, x[1] - 0.2], [y, y + 1], [z[0] + 0.3, z[0] + 1]); b.box('trim', [x[0] + 0.1, x[1] - 0.1], [y + 1, y + 1.08], [z[0] + 0.15, z[0] + 1.1]);
  for (const v of [1.2, 1.7, 2.2]) { b.box('trim', [x[0] + 0.3, x[1] - 0.3], [y + v, y + v + 0.05], [z[1] - 0.5, z[1] - 0.1], { soft: true }); for (let k = 0; k < 7; k++) b.drum(k % 3 ? 'cloth' : 'red', x[0] + 0.8 + k, [y + v + 0.05, y + v + 0.35], z[1] - 0.3, 0.13, { soft: true }); }
  b.sign(X(z[0], -1), [x[0] + 1.6, x[1] - 1.6], [y + 2.95, y + 4.3], [0.1, 0.35]); b.awning(X(z[0], -1), [x[0], x[1]], y + 4.9, 1.1, 'red', 0.4);
  b.folk(x[0] + 3, y, z[0] + 1.6); for (const k of [1.4, 2.8, 4.4]) b.stool(x[0] + k, y, z[0] - 0.4); for (const k of [1.4, 4.4]) b.folk(x[0] + k, y, z[0] - 0.4, true); b.bulb(x[0] + 3.4, y + 2.1, z[0] + 1.3, y + 2.9); b.drum('metal', x[0] + 4.4, [y + 1.08, y + 1.45], z[0] + 0.7, 0.18);
}

// -------------------------------------------------------------------- the canyon, and Dragon Vein on its far side
function canyon(b: Build): void {
  const y = 168, [x0, x1] = R.canyon.x, v = X(17, 1), s = X(28, -1);
  b.plate('floor', [x0, x1], y, [17, 28], 0.8); b.plate('floor', [-120, -112], y, [28, 42], 0.8); b.box('slab', [-120, -112], [172.4, 173], [28, 42]); for (const x of [-120, -112]) b.box('wall', [x - 0.4, x + 0.4], [y, 173], [28, 42]); b.bulb(-116, 171.2, 35, 172.4);
  b.homes(Z(-119.4, 1), [28.4, 41.6], y, ['TwDWt'], { back: 0.3, h: 4.3, seed: 198, tint: 'amber', pipes: false }); b.homes(Z(-112.6, -1), [28.4, 41.6], y, ['WDwTs'], { back: 0.3, h: 4.3, seed: 199, tint: 'red', pipes: false });
  // ---- the neighbour: homes between three red pipes
  const far = ['WSwwwW#wBwCwXwBW', 'wwXWXw#XWPww#PwC', 'wSWXwBWXwwBWCwXw', '#wwPw#CWPwCWSwwW', 'Bw#wXwBwWwwXWwwP', 'WXPwSwXw#BwCWBwX', 'XWXw#WPwPwCwSwCW', 'wBWwwBW#CwXwwwPw', 'PWXwSWwwBW#XwBww', 'wXwXW..PWCwPWXwS', 'wwBwX..WCwXWCw#W', 'wwPwX..wCWcwSWBw', 'WBww#..wPwWPwXWX'];
  b.homes(v, [x0, x1], 190.8, far, { back: 3, h: 3.8, seed: 111, tint: 'red' }); b.homes(v, [-111, x1], 168, ['WSwwWwBwCwB', 'XwXwXWcwPWw', 'w#XWPwSwCwB', 'BwXWXw#WPwX', 'WCwPwCwSwwW', '#w##W##w#w#'], { back: 3, h: 3.8, seed: 112, tint: 'red' }); b.homes(v, [x0, -117], 168, ['wPt', 'CwS', 'tSP', 'PwS', 'tCw', '###'], { back: 3, h: 3.8, seed: 113, tint: 'red' }); b.homes(v, [-117, -111], 168, ['WP', 'Ct', 'WW', 'Wt', '##'], { back: 3, h: 3.8, seed: 114, tint: 'red' });
  for (const x of [-94.5, -101.5, -108.5]) { b.drum('red', x, [y, 240], 19.1, 1.55); for (let h = 174; h < 240; h += 9.5) b.drum('trim', x, [h, h + 0.7], 19.1, 1.85); }
  for (const h of [180, 200, 219]) b.beam('metal', [x0, h, 17.6], [x1, h + 1.4, 17.6], 0.5, 0.5, { drum: true });
  // its landing, a passage, and the Gauge Yard with the Dial at the end of it
  const V = JOINS['dragon-vein'], [jx, jy, jz] = V.at, [gx, , gz] = V.yard, [dx, dy, dz] = V.dial, lx: Span = [jx - 3, jx + 3];
  b.box('floor', [lx[0], lx[1]], [jy - 0.6, jy], [5, jz + 2.4]); b.homes(Z(lx[0] + 0.4, 1), [5, jz], jy, ['tWwt'], { back: 0.4, h: 3.8, seed: 123, tint: 'amber', pipes: false }); b.homes(Z(lx[1] - 0.4, -1), [5, jz], jy, ['wtWs'], { back: 0.4, h: 3.8, seed: 124, tint: 'red', pipes: false }); b.box('wall', lx, [jy + 3.2, jy + 3.8], [5, jz]); b.box('ember', [jx - 1.2, jx + 1.2], [jy + 3.05, jy + 3.15], [jz - 1, jz - 0.6], { soft: true }); b.rail([lx[0], jy, jz + 2.3], [jx - 2.2, jy, jz + 2.3]); b.rail([lx[1] - 0.05, jy, jz + 0.1], [lx[1] - 0.05, jy, jz + 2.3]); b.folk(lx[0] + 0.9, jy, 14);
  const yx: Span = [gx - 11, gx + 21], yz: Span = [dz - 0.5, 5];
  b.plate('floor', yx, jy, yz, 0.8); b.plate('slab', yx, jy + 29, yz, 1); b.homes(Z(yx[0], 1), yz, jy, ['wXwCwGwB', 'CwwXwBww', 'w#CwwXwC', 'TwDTwsTw'], { back: 2, h: 7, seed: 121, tint: 'red' }); b.homes(Z(yx[1], -1), yz, jy, ['CwGwXwCw', 'wBwCwwXw', 'XwC#wBww', 'wTsDwTwT'], { back: 2, h: 7, seed: 122, tint: 'red' });
  b.box('wall', yx, [jy, jy + 28], [yz[0] - 2, yz[0]]); b.box('wall', [yx[0], lx[0]], [jy, jy + 28], [5, 5.6]); b.box('wall', [lx[1], yx[1] + 2], [jy, 190.2], [5, 5.6]); b.box('wall', [lx[1], yx[1] + 2], [206, jy + 28], [5, 5.6]);
  // beside it the pipework is open: from the gallery one looks straight through to the Dial
  const px: Span = [-109.9, -102.6]; b.box('floor', [lx[1], yx[1] + 2], [190.2, 190.8], [5, jz]); b.box('wall', [lx[1], lx[1] + 0.4], [190.8, 206], [5, jz]); b.box('wall', [px[1], px[1] + 0.4], [190.8, 206], [5, jz]); b.box('slab', [lx[1], px[1]], [205.6, 206.2], [5, jz]); b.rail([px[0], 190.8, jz - 0.1], [px[1], 190.8, jz - 0.1]); b.rail([lx[1], 190.8, 5.1], [yx[1], 190.8, 5.1]);
  for (const v of [194.2, 201.4]) b.beam('red', [lx[1], v, 12], [px[1], v, 12], 0.5, 0.5, { drum: true }); b.bulb(-105, 196.4, 13.5, 201, 'ember'); b.box('wall', lx, [jy + 3.8, jy + 28], [5, 5.6]);
  b.beam('trim', [dx, dy, dz], [dx, dy, dz + 0.9], 9, 9, { drum: true }); b.beam('sign', [dx, dy, dz + 0.8], [dx, dy, dz + 1.1], 8, 8, { drum: true, soft: true }); b.beam('glow', [dx, dy, dz + 1.2], [dx + 2.4, dy + 2.4, dz + 1.2], 0.5, 0.2, { soft: true }); b.box('glow', [dx - 6, dx + 6], [dy - 9, dy - 8.4], [dz + 0.5, dz + 0.8], { soft: true });
  for (const x of [yx[0] + 2.2, yx[1] - 2.2]) b.drum('red', x, [jy, jy + 28], dz + 2.6, 1.3); for (const z of [-24, -12]) b.bulb(gx, jy + 6, z, jy + 28, 'ember'); b.folk(gx + 3, jy, gz); b.folk(gx - 4, jy, gz + 8);
  // our side, over the gallery and under it, and the two ends
  b.homes(s, [x0, -112], 173, ['WSwC', 'wWBw', 'BwwX', 'wXwP', 'XWww', 'PWSw', 'WXw#', 'CwBw', 'wBWX', 'XwXP', 'W#Pw', 'CWSw', 'wBww', 'BwCW', 'wCWX', 'wwPW', 'wPww', 'wXwS'], { back: 3, h: 3.7, seed: 115, tint: 'mixed' });
  b.homes(s, [-112, x1], 168, ['#W###t##W#t', 'tPtCtWWWttW', 'CttPWWttttt', 'tWWWtWWtttW', 'PttttttPWWW'], { back: 3, h: 3.64, seed: 116, tint: 'red' }); b.homes(s, [-112, x1], 194.1, ['wPwBwBwAPtS', 'WwPtPwStCwB', 'BwCwSwPtBw#', 'tPw#tBwSwPw', 'CwStPwPtBwS', 'tPwBwWwSwPt', 'BwBtPwCtPwB', 'wPwSwStPwBt', 'Cw#tSwPwBwP', 'wStCwBt#wPt'], { to: 232.4, back: 2, seed: 117, tint: 'mixed' });
  b.homes(s, [-76, x1], 186.2, ['wB', 'Cw'], { back: 2, h: 3.95, seed: 118, tint: 'red' }); b.homes(Z(x1, -1), [17, 28], y, ['wBw', 'CwG', 'Gwt', 'WXw', 'WCG', 'CGG', 'GWX', 'GBX', 'CwG', 'GCw', 'GwC', 'twX', 'wGw', 'CGw', 'wCB', 'GWC', 'wGW', 'CGC', 'WXG'], { back: 2, h: 3.8, seed: 119, tint: 'red' }); b.homes(Z(x0, 1), [17, 28], y, ['WSw', 'wWB', 'Bww', 'wXw', 'wXC', 'wWP', 'Pw#', 'WSX', 'XwB', 'WCw', 'BwX', '#wX', 'wPW', 'CPw', 'WXS', 'Bww', 'WBw', 'CwX', 'www'], { back: 2, h: 3.8, seed: 120, tint: 'red' });
  coveredBridge(b, 'z', [17, 28], [-99.6, -97.2], 200.5); b.plate('floor', [-84, -81.6], 211, [17, 28], 0.4); for (const x of [-83.9, -81.7]) b.rail([x, 211, 17], [x, 211, 28]);
  // two ledges of roof up from the bottom
  terrace(b, s, [-92, -86], 178, 3, 0); terrace(b, s, [-108, -102], 177, 3, 1);
  b.washing([-100, 197, 27.8], [-90, 197.4, 27.8], 8, 71); b.washing([-92, 196, 17.6], [-80, 196, 17.6], 8, 72);
}

/** a small trade: a counter, a cloth, whoever runs it */
function stall(b: Build, x: number, y: number, z: number, cloth: 'ochre' | 'red' | 'pale' | 'mint', k: number): void {
  b.box('wood', [x - 0.9, x + 0.9], [y, y + 0.85], [z - 0.4, z + 0.4]); const r = new Rng(`stall${k}`);
  for (const u of [-0.6, 0, 0.6]) b.box(r.pick(['red', 'plant', 'cloth', 'metal'] as const), [x + u - 0.22, x + u + 0.22], [y + 0.85, y + r.range(1, 1.3)], [z - 0.3, z + 0.3], { soft: true });
  for (const u of [-0.95, 0.95]) b.box('trim', [x + u - 0.03, x + u + 0.03], [y, y + 2.3], [z - 0.03, z + 0.03], { soft: true });
  b.beam(cloth, [x - 1.2, y + 2.35, z], [x + 1.2, y + 2.2, z], 1.7, 0.05, { soft: true });
}

// -------------------------------------------------------------------- the roofs: tanks, sheds, aerials, beds of greens, washing in the sun
function roofs(b: Build): void {
  const y = R.roof.y[0], [cx0, cx1] = CLIMB.x, [e0, e1] = CLIMB.ends, N = CLIMB.north, S = CLIMB.south, d = R.deck.y[0], up = CLIMB.rise;
  // ---- the Sun terrace, 240: the roofs south-west of the court. Floors, the fronts under them, a rail all round
  for (const [p, q] of [[[-156, -110], [57, N[0]]], [[-156, e0], [N[0], 97]], [[-156, e1], [97, 107.4]], [[-156, -56], [107.4, 160]]] as [Span, Span][]) b.plate('floor', p, y, q, 0.6); b.box('floor', [cx1, e1], [y - 0.6, y], [S[0], 97]);
  for (const [p, q] of [[[-110, y, 57.1], [-110, y, N[0]]], [[e0, y, N[0]], [e0, y, S[1]]], [[e0, y, 97], [cx1, y, 97]], [[cx1, y, S[0]], [e1, y, S[0]]], [[e1, y, S[0]], [e1, y, 107.4]], [[e1, y, 107.4], [-56, y, 107.4]], [[-56, y, 107.4], [-56, y, 159]], [[-120, y, 57.1], [-110, y, 57.1]], [[-112, y, N[0]], [-110, y, N[0]]]] as [P3, P3][]) b.rail(p, q);
  b.homes(Z(-110, 1), [57, N[0]], 231.4, ['wBwPwtwBwC', 'PwTwDwTDwT'], { back: 2, h: 4, seed: 191, tint: 'amber' }); b.homes(X(107.4, -1), [e1, -56], 222.2, ['wBwPwBwCwPwB', 'PwCwBwtwPwBw', 'wBwXwPwBwCwP', 'TDwTwBwTDwTw'], { back: 2, h: 4.3, seed: 192, tint: 'amber' }); b.homes(Z(e1, 1), [97, 107.4], 222.2, ['wBw', 'PwC', 'wXw', 'TDw'], { back: 2, h: 4.3, seed: 193, tint: 'amber' }); b.homes(Z(-56, 1), [107.4, 160], 222.2, ['wBwPwBwCwPwBwPwB', 'PwCwBwtwPwBwCwBw', 'wBwXwPwBwCwPwBwP', 'TwwTwBwTwwTwBwTw'], { back: 2, h: 4.3, seed: 194 });
  // the stair to it, in four flights, open to the Deck
  const well = [[N, cx1, cx0], [S, cx0, cx1], [N, cx1, cx0], [S, cx0, cx1]] as const;
  well.forEach(([z, from, to], i) => { b.stair('x', from, to, d + up * i, d + up * (i + 1), [z[0], z[1]], { rails: 'both' }); if (i < 3) { const a: Span = i % 2 ? [cx1, e1] : [e0, cx0], v = d + up * (i + 1); b.box('floor', a, [v - 0.4, v], [N[0], S[1]]); if (i % 2) { b.rail([e1 - 0.05, v, N[0]], [e1 - 0.05, v, S[1]]); b.rail([cx1, v, N[0] + 0.05], [e1, v, N[0] + 0.05]); } else b.rail([e0, v, N[0] + 0.05], [cx0, v, N[0] + 0.05]); } });
  b.homes(X(90, 1), [-110, cx1], d, ['tWt', 'wtW'], { back: 0.36, h: 4.5, seed: 197.5, tint: 'amber', pipes: false });
  b.homes(X(97, -1), [e0, e1], d, ['wWw', 'Wwt', 'wtW', 'tWw', 'wWt', 'tsw'], { back: 1, h: 3.56, seed: 195, tint: 'green' }); b.homes(Z(e0, 1), [N[0], 97], d, ['wt', 'tw', 'wt', 'Ww', 'wW', 'tw'], { back: 1, h: 3.56, seed: 196, tint: 'green' });
  for (const i of [0, 1, 2]) b.bulb(i % 2 ? -100 : -111, d + up * (i + 1) + 2.4, 93.4, d + up * (i + 1) + 3.2);
  // what people do up there, and the small trades lower down
  stall(b, -78, y, 111.4, 'red', 1); b.table(-75, y, 110.6); b.table(-72.4, y, 111.2); stall(b, -104, y, 101.2, 'ochre', 2); for (const x of [-70, -67.6]) b.box('cloth', [x - 0.35, x + 0.35], [y + 0.3, y + 0.42], [108.6, 110.2], { soft: true });
  for (const [x, z] of [[-114, 76], [-114, 80], [-117, 78], [-114, 64]]) { b.box('wood', [x - 1.2, x + 1.2], [y, y + 0.45], [z - 0.6, z + 0.6]); b.box('plant', [x - 1.1, x + 1.1], [y + 0.45, y + 1.2], [z - 0.5, z + 0.5], { soft: true }); }
  stall(b, -86, 168, 26.6, 'pale', 3); stall(b, -118, 168, 25.2, 'red', 4); stall(b, -43.4, 213.28, 125.5, 'red', 5); stall(b, -90, 201, 103.4, 'mint', 6); stall(b, -117.4, 177.5, 55, 'ochre', 7); b.box('wood', [-76.5, -73.5], [218.55, 219.1], [99, 100]); b.box('plant', [-76.4, -73.6], [219.1, 219.8], [99.1, 99.9], { soft: true });
  b.homes(Z(-120, 1), [28, 42], 231.9, ['PwBw', 'wTDw'], { back: 1, h: 3.8, seed: 197, tint: 'amber' });
  b.homes(Z(-86, 1), [28, 42], 225.9, ['wTDwBw', 'BwWwPw'], { back: 0.8, h: 3.1, seed: 190 });
  const at: [Span, number, Span, number][] = [[[-57, -48], 222.05, [59, 75], 1], [[-86, -61], 222.05, [57.2, 59.2], 2], [[-85.6, -64], 218.55, [96.8, 103], 3], [[-118, -72], NR, [30, 40], 4], [[-109, -105.4], 231.05, [58, 88], 5], [[-97, -58], y, [113, 158], 6], [[-154, -113], y, [98, 158], 10], [[-154, -123], 239.65, [20, 100], 7], [[-84, -62], 225.65, [20, 54], 8], [[-154, -72], 239.65, [-34, 14], 9]];
  for (const [x, y, z, k] of at) {
    const r = new Rng(`roof${k}`), wide = x[1] - x[0], long = z[1] - z[0], n = Math.min(26, Math.ceil((wide * long) / 34));
    b.box('floor', [x[0] - 0.6, x[1] + 0.6], [y - 0.1, y + 0.02], [z[0] - 0.6, z[1] + 0.6], { soft: true });
    for (let i = 0; i < n; i++) {
      const px = r.range(x[0] + 1.2, x[1] - 1.2), pz = r.range(z[0] + 0.9, z[1] - 0.9), kind = r.int(0, 5);
      if (k === 4 && px > -99 && px < -85) continue; // (the way to the ladder)
      if (kind === 0) b.tank(px, y, pz, r.range(0.6, 1), r.range(1.2, 2));
      else if (kind === 1 && long > 5) { const w = r.range(1.4, 2.4), h = r.range(2.1, 2.7), c = r.pick(['mint', 'blush', 'pale', 'ochre', 'metal'] as const); b.box(c, [px - w, px + w], [y, y + h], [pz - 1.2, pz + 1.2]); b.box('metal', [px - w - 0.2, px + w + 0.2], [y + h, y + h + 0.08], [pz - 1.5, pz + 1.5]); b.box('wood', [px - 0.4, px + 0.4], [y, y + 1.9], [pz + 1.2, pz + 1.24], { soft: true }); b.box('dark', [px - w + 0.3, px - 0.7], [y + 1, y + 1.7], [pz + 1.2, pz + 1.24], { soft: true }); }
      else if (kind === 2) { b.box('wood', [px - 1.2, px + 1.2], [y, y + 0.4], [pz - 0.5, pz + 0.5]); b.box('plant', [px - 1.1, px + 1.1], [y + 0.4, y + 0.9], [pz - 0.4, pz + 0.4], { soft: true }); }
      else if (kind === 3) { for (const s of [-2.2, 2.2]) b.box('trim', [px + s - 0.04, px + s + 0.04], [y, y + 2.2], [pz - 0.04, pz + 0.04], { soft: true }); b.washing([px - 2.2, y + 2.1, pz], [px + 2.2, y + 2.1, pz], 5, 400 + i + k * 30); }
      else if (kind === 4) { b.box('trim', [px - 0.03, px + 0.03], [y, y + 3.6], [pz - 0.03, pz + 0.03], { soft: true }); for (const v of [2.6, 3, 3.4]) b.box('trim', [px - 0.7, px + 0.7], [y + v, y + v + 0.03], [pz - 0.015, pz + 0.015], { soft: true }); }
      else b.box('slab', [px - 1, px + 1], [y, y + 0.9], [pz - 0.7, pz + 0.7]);
    }
  }
}
