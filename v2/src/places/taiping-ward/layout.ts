// Taiping Ward in grey, by hand, from plan.ts. Read it zone by zone. Nothing here is grown: the homes are
// written as text, a letter a window (Build.homes), and every floor, stair and stall has its numbers.
import type { Vec } from '../../core/hook';
import { turn } from '../../core/physics';
import { Build, type Face, type P3, type Span } from '../build';
import { HEART, ROOMS as R, SLIT } from './plan';

export const SPAWN: Vec = { x: -41, y: 211.1, z: 101 };
const X = (at: number, out: 1 | -1): Face => ({ along: 'x', at, out }), Z = (at: number, out: 1 | -1): Face => ({ along: 'z', at, out });

export function buildTaiping(): Build {
  const b = new Build();
  court(b); flats(b); row(b); deck(b); gateStreet(b); gate(b); upperWalk(b); shaft(b); gallery(b); canyon(b);
  return b;
}

// -------------------------------------------------------------------- the Noodle Court, 194 to 232
function court(b: Build): void {
  const y = 194, top = 232.5;
  // the floor, with the slot along its west edge that lets the court's light down into the Cut Flats
  b.plate('floor', [-88, -59], y, [60, 90], 0.8, [[[-88, -83], [64, 88]]]);
  b.rail([-83, y, 64], [-83, y, 88]); b.rail([-88, y, 64], [-83, y, 64]);
  b.box('trim', [-83, -82.7], [y, y + 0.18], [64, 88]);

  // east: homes to the roof, one dentist who could not get a window on the Row
  b.homes(Z(-59, -1), [60, 90], y, [
    'wdC.aBw#kw'.replace('.', 'd'), 'CwdBw#aCwd', 'wBwkd#CwBw', 'aCdwBwkwdC', 'wdBwCa#Bwk', '#CwdwBcCwd', 'BwkCwd#wBa', 'wC#Bwdkw#C', 'dBwaCwBwdw', 'TwBwT#wBwT', 'D#sTwDT#sD',
  ], { back: 4, seed: 11 });
  // north, over the stair; and beside it, behind the shrine
  b.homes(X(60, 1), [-88, -59], 204.5, ['kwCdBw#wC', 'wBwaCwdBw', 'dCwBw#kwB', 'BwdCwBwaC', 'wkBw#CwBd', 'CwaBwdwCw', 'wBCwdBw#B', 'aw#CwBwdC'], { back: 4, seed: 12 });
  b.homes(X(60, 1), [-70, -59], y, ['wBw', 'wCw', '###'], { back: 4, seed: 13 });
  // a band where the two meet
  b.box('slab', [-88, -59], [204.1, 204.8], [59.6, 60.5]);
  // the roof, with the one slit for rain
  b.plate('slab', [-88, -59], top + 1, [60, 90], 1, [[SLIT.x, SLIT.z]]);
  b.beams('z', [60, 90], [-88, -59], top, 6, 1.1, 0.8);
  for (const [x, z] of [[[SLIT.x[0] - 1, SLIT.x[0]], [69, 81]], [[SLIT.x[1], SLIT.x[1] + 1], [69, 81]], [SLIT.x, [69, 70]], [SLIT.x, [80, 81]]] as [Span, Span][]) b.box('wall', x, [top, 246], z);
  b.box('cold', SLIT.x, [246, 246.3], SLIT.z);

  counter(b, y);
  // the red shrine against the north wall
  const [sx, , sz] = HEART.shrine;
  b.box('slab', [sx - 1.6, sx + 1.6], [y, y + 0.35], [sz - 0.6, sz + 1.5]);
  b.box('red', [sx - 1.2, sx + 1.2], [y + 0.35, y + 1.2], [sz - 0.5, sz + 0.5]);
  for (const s of [-1.1, 1.1]) b.drum('red', sx + s, [y + 1.2, y + 2.9], sz + 0.35, 0.1);
  b.box('glow', [sx - 1, sx + 1], [y + 1.2, y + 2.7], [sz - 0.5, sz - 0.35]);
  b.box('folk', [sx - 0.25, sx + 0.25], [y + 1.2, y + 2], [sz - 0.3, sz + 0.1], { soft: true });
  b.box('red', [sx - 1.7, sx + 1.7], [y + 2.9, y + 3.1], [sz - 0.7, sz + 0.9]); b.box('red', [sx - 1.2, sx + 1.2], [y + 3.1, y + 3.4], [sz - 0.5, sz + 0.6]);
  for (const s of [-0.7, 0, 0.7]) b.drum('lamp', sx + s, [y + 1.2, y + 1.45], sz + 0.3, 0.05, { soft: true });
  b.pot(sx - 2.4, y, 61, 1.2); b.pot(sx + 2.5, y, 61, 1.1); b.pot(sx + 3.6, y, 61.3);

  // Dentist Row comes down at the north end, against the wall
  b.stair('x', -84, -71, 201, y, [57, 60], { rails: 'high' });
  b.box('wall', [-88, -70], [y, 204.5], [56.6, 57], {}); b.box('wall', [-84, -80], [y, 197], [57, 60]); b.box('wall', [-88, -84], [193, 201], [57, 64]);
  for (const [x, h] of [[-83, 203.4], [-77.5, 201.2], [-72.5, 198.6]]) { b.on(X(57, 1), 'trim', [x - 0.12, x + 0.12], [h - 0.3, h], [0, 0.3], { soft: true }); b.bulb(x, h - 0.35, 57.35, h - 0.1); }
  b.homes(X(57, 1), [-82, -71], 200.9, ['wdw'], { back: 0.4, h: 3.5 });

  // tables to the west and the south, floor to fight on between
  for (const [x, z] of [[-80.5, 67.5], [-80.2, 71.8], [-80.6, 76.2], [-75.5, 66.3], [-70, 66.6]]) { b.table(x, y, z); b.folk(x + 0.85, y, z, true); b.folk(x, y, z - 0.85, true); }
  for (const [x, z] of [[-81.2, 62], [-60.2, 61.5], [-60.1, 88.8], [-60.2, 75], [-70.5, 89.2]]) b.pot(x, y, z, 1.3);
  for (const [x, z, h] of [[-60.2, 69, 0.8], [-60.2, 70, 0.5], [-60, 83.5, 0.9], [-61, 83.7, 0.5]]) b.crate(x, y, z, 0.8, h, 0.8);
  b.tank(-60.4, y, 86.4, 0.75, 1.7);
  // people, and lamps on strings over it all
  for (const [x, z] of [[-64, 64], [-61, 78], [-80, 88.6], [-65.5, 62.8]]) b.folk(x, y, z);
  for (const z of [66, 79.5]) { b.beam('rail', [-88, 200.6, z], [-59, 200.6, z], 0.03, 0.03, { soft: true }); for (let x = -85; x < -60; x += 4) b.bulb(x, 199.9, z, 200.6); }
  b.washing([-88, 206.5, 63], [-76, 207, 60.6], 7, 3); b.washing([-59.5, 204.5, 63], [-59.5, 204.5, 74], 7, 4); b.washing([-66, 215, 89.7], [-59, 215.5, 78], 6, 5);

  // the dentist's bridge (covered) at the height of the Gate, and the deck's bridge over the pot
  coveredBridge(b, 'z', [60, 90.6], [-66, -63.5], 211);
  b.plate('floor', [-88, -59], 218, [75.7, 78.3], 0.5);
  for (const z of [75.8, 78.2]) b.rail([-88, 218, z], [-62, 218, z], { shade: 'rail' });
  for (const z of [75.9, 78.1]) b.box('trim', [-88, -59], [217, 217.5], [z - 0.15, z + 0.15]);
  // and where it comes out, a gallery on the east wall with a bench
  b.plate('floor', [-62, -59], 218, [70, 84], 0.4, [[[-62, -59], [75.7, 78.3]]]);
  for (const [p, q] of [[[-62, 218, 70], [-62, 218, 75.7]], [[-62, 218, 78.3], [-62, 218, 84]], [[-62, 218, 70], [-59, 218, 70]], [[-62, 218, 84], [-59, 218, 84]]] as [P3, P3][]) b.rail(p, q);
  b.crate(-59.6, 218, 72, 0.5, 0.45, 2.4); b.pot(-61.3, 218, 83.2); b.folk(-60.8, 218, 79.5);
}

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
  b.folk(x0 - 0.5, y, z0 + 2, true); b.folk(m + 0.3, y, z1 - 1.15); b.folk(m - 1.8, y, z0 + 1.2);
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
  const y = 187, up = 190.3, top = 193.2;
  b.plate('floor', [-101.5, -78], y, [56, 97], 0.8);
  // down from the court, in the slot
  b.stair('z', 88, 75, 194, y, [-87.6, -83.2], { rails: 'both' });
  b.box('wall', [-88, -83], [y, 194], [88, 89]);
  // the street's own columns, broken floors between: the west side lives in two heights, the east in one
  const west: [number, number][] = [[59.5, 66], [66, 73], [73, 80], [80, 87], [87, 94]];
  b.box('mass', [-104, -101.5], [y - 1, 201], [56, 104]);
  b.box('wall', [-101.5, -96], [y, 200.4], [94, 97]); b.box('wall', [-101.5, -96], [y, 200.4], [56.6, 59.5]);
  west.forEach(([z0, z1], i) => {
    b.box('slab', [-96.6, -95.9], [y, top], [z1 - 0.45, z1 + 0.45]);
    b.box('room', [-101.5, -96.4], [y, top], [z1 - 0.12, z1 + 0.12]);
    // the raised floor of the room, and what is left of the floor over it
    b.box('slab', [-101.5, -96.1], [y, y + 0.3], [z0, z1]);
    const broken = [1.2, 0.2, 2.1, 0.4, 1.4][i];
    b.box('slab', [-101.5, -96.1 - broken], [up - 0.3, up], [z0, z1]);
    b.rail([-96.2 - broken, up, z0 + 0.5], [-96.2 - broken, up, z1 - 0.5], { gap: 1.1 });
    room(b, i, [-101.5, -96.4], [z0 + 0.1, z1 - 0.1], y + 0.3, 1);
    room(b, i + 3, [-101.5, -97.4 - broken], [z0 + 0.1, z1 - 0.1], up, 1);
  });
  // east rooms, under the court's floor
  const east: [number, number][] = [[64.6, 70], [70, 75.4], [75.4, 80.8], [80.8, 86]];
  b.box('mass', [-78, -76], [y, 193.2], [60, 92]); b.box('wall', [-88, -78], [y, 193.2], [60, 64.4]); b.box('wall', [-83, -78], [y, 193.2], [86, 92]);
  east.forEach(([z0, z1], i) => {
    b.box('slab', [-83.4, -82.8], [y, 193.2], [z1 - 0.3, z1 + 0.3]); b.box('room', [-83, -78], [y, 193.2], [z1 - 0.1, z1 + 0.1]);
    b.box('slab', [-83, -78], [y, y + 0.3], [z0, z1]);
    b.box('slab', [-83.1, -78], [190.6, 193.2], [z0, z1]);
    room(b, i + 5, [-83, -78], [z0 + 0.1, z1 - 0.1], y + 0.3, -1);
  });
  // concrete close overhead
  b.plate('slab', [-101.5, -88], 193.8, [56, 97], 0.5);
  b.beams('z', [58, 97], [-96, -88], 193.3, 6.8, 0.65, 0.5);
  for (const z of [64.4, 75, 88]) b.box('slab', [-88.5, -87.7], [y, 200.4], [z - 0.4, z + 0.4]);
  for (const z of [62, 72, 82, 92]) b.bulb(-92, 191.6, z, 192.7);
  // between its roof and the Row: homes that look at the court over the slot
  b.homes(Z(-88, 1), [60, 90], 193.4, ['wBwCwdBwLw', 'CwdBw#wkBw'], { back: 3, seed: 21 });
  b.box('wall', [-88, -83], [y, 193.4], [92, 97]); b.box('wall', [-96, -83], [y, 194], [97, 98]);
  // the far wall of the lane, where you turn out of the stair
  b.box('warm', [-94.5, -90], [y + 0.5, y + 2.6], [96.9, 97], { soft: true });
  b.washing([-96, 190.2, 61], [-88, 190.4, 61.4], 5, 8); b.washing([-95.9, 190, 78], [-88.2, 190.2, 77], 5, 9);
  for (const [z, s] of [[60.6, 1], [67.2, 0.8], [81.4, 1]]) b.pot(-95.2, y, z, s);
  for (const [x, z] of [[-93.4, 66], [-90, 70.5], [-92, 84]]) b.folk(x, y, z);
  b.sign(X(57.2, 1), [-94.4, -89.6], [191.3, 192.5], [0, 0.2], 'red'); b.box('slab', [-96, -88], [192.6, 193.4], [56.4, 57.2]);
}

/** a home with its front wall gone; `out` is the side the street is on */
function room(b: Build, kind: number, x: Span, z: Span, y: number, out: 1 | -1): void {
  const back = out === 1 ? x[0] : x[1], deep = (d: number): Span => (out === 1 ? [back, back + d] : [back - d, back]), m = (z[0] + z[1]) / 2, off = (d: number): number => back + out * d, h = 2.6;
  b.box('warm', deep(0.06), [y + 0.1, y + h], z, { soft: true });
  b.bulb((x[0] + x[1]) / 2, y + 2, m, y + h + 0.1);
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
  b.homes(Z(-96, 1), [56, 104], 209.5, ['wdCBwkTwBwdCwBwa'], { back: 5.5, seed: 31 });
  b.plate('slab', [-104, -88], belly + 0.6, [56, 104], 0.6); b.beams('z', [56, 96], [-96, -88], belly, 7.5, 0.9, 0.7);
  // columns on the court side, red to the height of a man, a rail between them
  const posts = [56.6, 60.4, 67.5, 75, 82.5, 90.2];
  for (const z of posts) { b.box('slab', [-88.7, -87.9], [y, belly], [z - 0.4, z + 0.4]); b.box('red', [-88.76, -87.84], [y, y + 1.9], [z - 0.46, z + 0.46]); b.beam('slab', [-88.3, 211.4, z], [-90.4, belly, z], 0.5, 0.5); }
  for (const [p, q] of [[60.8, 67.1], [67.9, 74.6], [75.4, 82.1], [82.9, 89.8]]) b.rail([-88, y, p], [-88, y, q], {});
  b.box('trim', [-88, -87.6], [y, y + 0.14], [60.8, 89.8]);
  // homes hung out over the court at the south end, a walkway before their doors; their roof is the step up to the Deck
  b.box('slab', [-88, -84.6], [204.7, 205.2], [78.5, 89.5]);
  b.homes(Z(-84.6, 1), [78.5, 89.5], 205.2, ['wBwL'], { back: 3.2, h: 3.6, seed: 32 }); b.homes(Z(-88, -1), [78.5, 89.5], 205.2, ['DwDw'], { back: 0.7, h: 3.6, seed: 33 });
  b.box('wall', [-87.3, -84.6], [205.2, 208.8], [78.5, 78.9]); b.box('wall', [-87.3, -84.6], [205.2, 208.8], [89.1, 89.5]); b.box('metal', [-88.2, -84.2], [208.8, 209], [78.2, 89.8]);
  b.plate('slab', [-90.1, -88], 205.2, [75.6, 89.8], 0.3); b.rail([-90.05, 205.2, 75.6], [-90.05, 205.2, 89.8]); b.rail([-90.05, 205.2, 75.6], [-88.6, 205.2, 75.6]);
  b.awning(Z(-88, -1), [78.5, 89.5], 208.6, 2.1, 'metal', 0.4); b.ladder(Z(-89.9, -1), 77, [y, 206.2], 0.2); b.folk(-89.2, 205.2, 84);
  for (const z of [80.5, 86]) b.bulb(-89, 207.4, z, 208.2);
  b.washing([-90.2, 207.6, 76], [-90.2, 207.6, 82], 5, 12);
  // the tooth: the sign the whole ward is found by
  const tz = 72.2, f = X(tz, 1);
  b.beam('trim', [-96, 208.6, tz], [-89.4, 208.6, tz], 0.16); b.beam('trim', [-96, 204.6, tz], [-92.4, 204.6, tz], 0.12);
  b.box('sign', [-95.4, -93.6], [204.6, 208.4], [tz - 0.2, tz + 0.2]); b.on(f, 'trim', [-95.5, -93.5], [204.5, 208.5], [-0.16, 0.16]);
  b.drum('sign', -91.6, [206.2, 208.5], tz, 1.35); b.box('sign', [-92.8, -91.95], [203.9, 206.4], [tz - 0.45, tz + 0.45]); b.box('sign', [-91.25, -90.4], [203.9, 206.4], [tz - 0.45, tz + 0.45]);
  // things along the kerb, people, pipes
  for (const z of [59.6, 70, 88.4]) b.pot(-95.3, y, z); b.crate(-89.6, y, 73.4, 0.7, 0.9, 0.7); b.crate(-89.5, y, 80, 0.8, 0.5, 1); b.tank(-89.5, y, 85.8, 0.6, 1.8); b.tank(-89.5, y, 87.4, 0.5, 1.5);
  for (const [x, z] of [[-93, 63], [-90, 69], [-94.6, 79], [-94.8, 98]]) b.folk(x, y, z);
  for (const v of [204.35, 204.6]) b.beam('metal', [-95.9, v, 58], [-95.9, v, 104], 0.12, 0.12, { drum: true, soft: true });
  for (let z = 63; z < 96; z += 7.5) b.bulb(-92, 210.2, z, belly - 0.8);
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
    for (const d of [-1.6, -3.2]) b.on(f, 'lamp', [m - 2.4, m + 2.4], [v + 3.5, v + 3.6], [d - 0.07, d + 0.07], { soft: true });
    // the chair: foot, seat, back; the arm and its lamp; a cabinet of jars
    const c = low ? m - 1 : m + 0.8, w = -2.1;
    b.on(f, 'trim', [c - 0.15, c + 0.15], [v, v + 0.5], [w - 0.15, w + 0.15], { soft: true }); b.on(f, 'red', [c - 0.6, c + 0.9], [v + 0.5, v + 0.66], [w - 0.32, w + 0.32], { soft: true });
    b.parts.push({ shade: 'red', x: -96 + w, y: v + 0.98, z: c - 0.85, hx: 0.3, hy: 0.42, hz: 0.08, rot: turn('x', -0.6), soft: true });
    b.on(f, 'metal', [c - 1.5, c - 1.42], [v, v + 2.3], [w - 0.75, w - 0.67], { soft: true }); b.on(f, 'metal', [c - 1.5, c - 0.2], [v + 2.25, v + 2.32], [w - 0.74, w - 0.68], { soft: true }); b.drum('lamp', -96 + w - 0.5, [v + 2, v + 2.2], c - 0.25, 0.28, { soft: true });
    b.on(f, 'cloth', [z1 - 2.2, z1 - 0.5], [v, v + 0.95], [-deep, -deep + 0.6], { soft: true }); for (let k = 0; k < 3; k++) b.on(f, 'trim', [z1 - 2.2, z1 - 0.5], [v + 1.5 + k * 0.5, v + 1.55 + k * 0.5], [-deep, -deep + 0.35], { soft: true });
    if ((n + (low ? 0 : 1)) % 2 === 0) { b.folk(-96 + w, v + 0.1, c, true); b.folk(-96 + w - 0.75, v, c - 0.4); } else b.folk(-97.2, v, z1 - 1.4);
    b.on(f, 'sign', [m + 0.6, m + 2.4], [v + 1.4, v + 2.2], [-deep, -deep + 0.05], { soft: true });
  }
}

// -------------------------------------------------------------------- the Laundry Deck, 218: the roof of it all, under another block
function deck(b: Build): void {
  const y = 218, belly = 227;
  b.homes(Z(-88, 1), [56, 90], 213.6, ['wC#Bw#dwBw#'], { back: 4, h: 3.8, seed: 41 });
  b.plate('floor', [-110, -87.7], y, [56, 88], 0.6);
  // the concrete belly, its beams and thick columns
  b.plate('slab', [-110, -87.2], belly + 1, [56, 96], 1); b.beams('z', [56, 88], [-110, -87.4], belly, 8, 1.1, 0.9); b.beams('x', [-110, -88], [56, 88], belly, 11, 0.7, 0.8);
  for (const x of [-92.5, -103.5]) for (const z of [60, 72, 84]) { b.drum('slab', x, [y, belly - 0.5], z, 0.72); b.drum('red', x, [y, y + 2], z, 0.75); }
  // low walls with a pipe rail: one over the court, one over the Light Shaft
  for (const [p, q] of [[56.2, 75.6], [78.4, 88]]) { b.box('wall', [-88.1, -87.75], [y, y + 0.75], [p, q]); b.beam('rail', [-87.92, y + 1.05, p], [-87.92, y + 1.05, q], 0.1, 0.1, { drum: true, soft: true }); for (let z = p + 0.4; z < q; z += 2) b.box('rail', [-87.97, -87.87], [y + 0.75, y + 1.05], [z - 0.05, z + 0.05], { soft: true }); }
  b.box('wall', [-110, -88], [y, y + 0.75], [56, 56.35]); b.beam('rail', [-110, y + 1.05, 56.18], [-88, y + 1.05, 56.18], 0.1, 0.1, { drum: true, soft: true });
  // west and south: doors and windows of the roof people; five steps up to the way out
  b.homes(Z(-110, 1), [56, 88], y, ['wdCwaBwkwC', 'DwTwDTwDwT'], { back: 3, h: 4.5, seed: 42 });
  b.homes(X(88, -1), [-110, -99], y, ['wCw', 'TDT'], { back: 3, h: 4.5, seed: 43 }); b.homes(X(88, -1), [-93, -88], y, ['w', '#'], { back: 0.9, h: 4.5, seed: 44 });
  b.box('wall', [-99, -93], [222.8, belly], [88, 89]); b.sign(X(88, -1), [-98, -94], [223, 224.3], [0.02, 0.22], 'red');
  for (let i = 0; i < 5; i++) b.box('floor', [-99, -93], [y, y + 0.25 * (i + 1)], [86.4 + i * 0.35, 88.2], {});
  for (const x of [-99.1, -92.9]) b.rail([x, y + 0.4, 86.2], [x, y + 1.25, 88], {});
  // washing on every line, tubs of plants, birdcages, children with a paper boat
  const lines: [P3, P3, number][] = [[[-109, 220.9, 62], [-96, 220.9, 60], 9], [[-109, 221, 66], [-99, 220.9, 66.5], 7], [[-109, 220.9, 70.5], [-98, 220.9, 71], 8], [[-102.8, 221.1, 72], [-93.2, 221.1, 72], 7], [[-109, 220.8, 76], [-97, 220.9, 77.5], 8], [[-108, 221, 81.5], [-99, 221, 80.5], 6]];
  lines.forEach(([p, q, n], i) => b.washing(p, q, n, 20 + i));
  for (const [x, z] of [[-107.5, 58.4], [-101, 79], [-95.5, 85.4]]) { b.box('cloth', [x - 0.9, x + 0.9], [y + 0.15, y + 0.65], [z - 0.42, z + 0.42]); b.box('plant', [x - 0.8, x + 0.8], [y + 0.6, y + 1.25], [z - 0.35, z + 0.35], { soft: true }); }
  for (const [x, z] of [[-96, 64], [-98.2, 74], [-101, 69], [-106, 73]]) { b.box('rail', [x - 0.01, x + 0.01], [221.3, belly], [z - 0.01, z + 0.01], { soft: true }); b.drum('wood', x, [220.6, 221.3], z, 0.27, { soft: true }); }
  for (const [x, z] of [[-90, 58.6], [-89.4, 69], [-89.3, 82]]) b.pot(x, y, z, 1.2);
  b.crate(-94.2, y, 81.6, 1.4, 0.45, 0.5); b.crate(-106, y, 82.6, 0.9, 0.8, 0.9); b.crate(-104.8, y, 83, 0.6, 0.5, 0.6); b.tank(-108.6, y, 86.6, 0.8, 1.9);
  for (const [x, z] of [[-99, 70], [-95.6, 80.8], [-104, 78.5], [-91.2, 73.5]]) b.folk(x, y, z); for (const [x, z] of [[-94, 77.2], [-93.2, 76.5]]) b.folk(x, y - 0.35, z, true);
  for (const [x, z] of [[-96, 68], [-96, 80], [-106, 64], [-106, 76]]) b.bulb(x, 223.6, z, belly - 0.6);
  for (const x of [-99.5, -97.2]) b.beam('red', [x, 226, 56], [x, 226, 88], 0.4, 0.4, { drum: true, soft: true });
  // over the belly, the court's wall goes on up
  b.homes(Z(-88, 1), [56, 96], 228, ['wBwkCwdBwCwaBw'], { back: 4, h: 4.6, seed: 45 });
}

// -------------------------------------------------------------------- the way down from the Gate: steps, amber shops, steps
function gateStreet(b: Build): void {
  const n = X(96, 1), s = X(104, -1);
  b.stair('x', -46, -52, 211, 208.5, [96, 104], { rails: 'none' });
  b.ramp('x', -52, -71, 208.5, 206, [96, 104], 0.6); b.stair('x', -71, -80.5, 206, 201, [96, 104], { rails: 'both' });
  b.box('mass', [-80.5, -46], [196, 200.4], [96, 104]);
  // shops both sides, three to a side, each with its room
  for (const [x0, x1, y, k] of [[-58, -52.6, 207.75, 0], [-64, -58.4, 207, 1], [-70.6, -64.4, 206.1, 2]] as const) { shop(b, s, [x0, x1], y, 3.4, k); shop(b, n, [x0, x1], y, 1.1, k + 1); }
  // over the shops, and beside the two flights, homes
  for (const [f, seed] of [[n, 51], [s, 55]] as const) {
    b.homes(f, [-71, -52], 210.8, ['wBwCdwB'], { back: f === n ? 1.1 : 3, h: 3.7, seed }); b.homes(f, [-87, -71], 201, ['wkBwC', 'CwdBw', 'w#CwT', '#D#sT'], { back: f === n ? 0.9 : 3, seed: seed + 1 });
    b.homes(f, [-52.6, -46], 208.5, ['wB', 'Bw'], { back: f === n ? 1.1 : 3, seed: seed + 2 });
    b.homes(f, [-87, -46], f === n ? 219.4 : 214.5, f === n ? ['wdCwBwkwBwCwdw'] : ['wdCwBwkwBwCwdw', 'CwBw#kwBwdwCwB'], { back: 3, seed: seed + 3 });
  }
  b.homes(s, [-96, -87], 201, ['wCB', 'Bwk', 'wBw', 'TD#'], { back: 3, seed: 59 });
  // homes built across, four floors up; over the first flight it stays open
  b.plate('slab', [-96, -62], 216.2, [95, 105], 0.7); b.beams('x', [-86, -62], [96, 104], 215.5, 6, 0.7, 0.6); b.homes(Z(-62, 1), [96, 104], 215.5, ['BwC', 'wBw'], { back: 3, seed: 60 });
  b.plate('slab', [-62, -34], 233, [88, 113], 0.8);
  for (const [x, v] of [[-84, 214.6], [-76, 214.2], [-67, 214]]) b.bulb(x, v - 2.5, 100, 215);
  b.beam('rail', [-57, 213.6, 96], [-58, 213.4, 104], 0.04, 0.04, { soft: true }); b.washing([-66, 212.6, 96.2], [-65, 212.6, 103.8], 6, 31); b.washing([-76, 209.5, 96.2], [-76.5, 209.5, 103.8], 6, 32);
  for (const [x, z, y] of [[-60, 98, 207.45], [-66.5, 102.4, 206.6], [-84, 99, 201]]) b.folk(x, y, z);
  // the old concrete tank on legs, used as a gate
  const y0 = 208.5, t0 = 215.2, t1 = 218.6;
  b.box('slab', [-53, -47.4], [t0, t1], [95.2, 104.8]); b.box('slab', [-53.3, -47.1], [t0 - 0.35, t0], [95.2, 104.8]); b.box('trim', [-53.2, -47.2], [t1 - 0.1, t1 + 0.12], [95.2, 104.8]);
  for (const [z, q] of [[96.4, 97], [103.6, 103]]) { b.beam('slab', [-51.9, y0 - 0.4, z], [-51.4, t0 - 0.3, q], 1.3, 1.7); b.box('red', [-52.95, -50.95], [y0 - 0.1, y0 + 1.5], [z - 0.8, z + 0.8]); b.beam('slab', [-51.5, t0 - 1.6, q], [-51.5, t0, q + (z < 100 ? 1.3 : -1.3)], 1.2, 0.6); }
  b.sign(Z(-47.4, 1), [98, 102], [216, 217.6], [0, 0.16], 'red'); b.ladder(Z(-47.4, 1), 103.4, [t0, t1 + 0.8], 0.22);
  b.beam('metal', [-47.1, t1 + 0.35, 94.6], [-47.1, t1 + 0.35, 105.4], 0.4, 0.4, { drum: true }); b.beam('metal', [-46.7, 209, 96.3], [-46.7, 217.9, 96.3], 0.36, 0.36, { drum: true });
  for (const [p, q] of [[96.2, 0], [103.8, 0]] as const) b.rail([-46, 211, p], [-50.6, 209.05 + q, p]);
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
  const y = 211;
  b.plate('floor', [-46, -34], y, [91, 112], 0.8); b.box('mass', [-46, -34], [200, 210.2], [91, 112]);
  b.homes(Z(-34, -1), [91, 112], y, ['wCwBwdw', 'BwkwCwB', 'wBwdwCw', 'CwBw#Bw', 'wBTwdBw', 'D#TwsDT'], { back: 3, seed: 61 });
  b.homes(X(91, 1), [-46, -34], y, ['wBw#', 'CwdB', 'BwCw', 'wdBw', 'wCwB', 'TDwT'], { back: 3, seed: 62 });
  // the corner house over the first steps: a balcony on the left as you go down
  b.homes(Z(-46, 1), [104, 112], y, ['wCw', 'BwB', 'wkw', 'CwB', 'wBw', 'TwD'], { back: 3, seed: 63 });
  b.homes(Z(-46, 1), [94.6, 96], y, ['#', '#', '#', '#', '#', '#'], { back: 1, seed: 64 }); b.box('wall', [-47, -46], [215, 232], [91, 94.6]);
  for (const [x, z, s] of [[-45, 111, 1.5], [-44, 111.2, 1.2], [-45.2, 109.6, 1.1], [-35, 92.2, 1.3]]) b.pot(x, y, z, s);
  b.crate(-35.2, y, 97, 1, 0.9, 1); b.crate(-35.3, y, 98.2, 0.8, 0.5, 0.8); b.folk(-36, y, 103.5); b.folk(-44.6, y, 93);
  b.bulb(-45.4, 213.6, 107.8, 214.2); b.bulb(-40, 214.5, 92, 215.2); b.drum('metal', -45.5, [y, 226], 96.6, 0.22);
  // ---- the neighbour: the foot of the great stair, going up and away to the south under red lanterns
  b.plate('floor', [-46, -34], y, [112, 115], 0.8); b.stair('z', 115, 127, y, 217, [-45, -35], { rails: 'none', solid: 205 }); b.box('floor', [-45, -35], [210, 217], [127, 131]); b.stair('z', 131, 143, 217, 223, [-45, -35], { rails: 'none', solid: 210 });
  for (const [f, seed] of [[Z(-45, 1), 65], [Z(-35, -1), 66]] as const) b.homes(f, [112, 146], 210, ['wBwCwdBwkwB', 'CwBwdwBwCwa', 'BwTwCwBwdwC', 'wTwBwTwCwBw', 'TwDTwTwDTwT', '###########'], { back: 2, seed });
  b.box('mass', [-46, -34], [216, 234], [146, 148]); b.homes(X(146, -1), [-45, -35], 223, ['wBw', 'BwC'], { back: 1, seed: 67 }); b.plate('slab', [-47, -33], 233, [112, 148], 0.8);
  for (let i = 0; i < 9; i++) { const z = 114 + i * 3.4, v = 215.2 + Math.max(0, z - 115) * 0.43; for (const x of [-43.6, -36.4]) { b.drum('glow', x, [v, v + 0.75], z, 0.32, { soft: true }); b.box('rail', [x - 0.01, x + 0.01], [v + 0.75, v + 2.4], [z - 0.01, z + 0.01], { soft: true }); } b.beam('rail', [-45, v + 2.4, z], [-35, v + 2.4, z], 0.03, 0.03, { soft: true }); }
}

// -------------------------------------------------------------------- the upper walk: from the Gate over the court to the Deck; and the stair under it
function upperWalk(b: Build): void {
  const z: Span = [91, 94.5];
  b.box('floor', [-66, -46], [210.4, 211], [90, 94.6]); b.ramp('x', -66, -84, 211, 219.25, [90, 94.6], 0.6); b.box('floor', [-100, -84], [218.65, 219.25], [88, 95]);
  b.box('wall', [-59, -46], [211, 215], [90, 91]); b.box('slab', [-59, -46], [215, 215.5], [90, 96]); b.box('warm', [-56, -49], [211.9, 213.6], [90.96, 91.05], { soft: true });
  b.homes(X(94.6, -1), [-96, -46], 211, ['wdwCw#TwdwsT', 'DwTwwsDw#TwD', 'TwDTsTDwTwDs'].slice(1), { back: 1, h: 4.2, seed: 71 }); b.box('wall', [-100, -46], [219.4, 227], [94.6, 96]);
  // its rail over the court
  b.rail([-59.1, 211, 90.1], [-63.4, 211, 90.1]); b.rail([-66.1, 211, 90.1], [-84, 219.25, 90.1]); b.rail([-84, 219.25, 90.1], [-88, 219.25, 90.1]);
  for (const [x, v] of [[-59.4, 211], [-72, 213.8], [-80, 217.5]]) b.box('slab', [x - 0.4, x + 0.4], [v - 1, 222.6], [90, 90.8]);
  b.box('slab', [-66.6, -59], [215, 215.6], [90, 94.6]);
  // the court's south wall: the corner house, the arch of the stair, a band of windows under the walk, homes over it
  const f = X(90, -1);
  b.homes(f, [-71, -59], 194, ['wCBw', 'BwdC', 'wTBw', 'TwDs'], { back: 3, seed: 72 }); b.box('wall', [-71, -59], [208, 210.6], [90, 93]);
  b.homes(f, [-88, -71], 206.2, ['wCwBwL'], { back: 1, h: 4.3, seed: 73 }); b.box('wall', [-84, -74.6], [210.5, 214.4], [90, 91]); b.box('wall', [-88, -79], [214, 217.6], [90, 91]);
  b.homes(f, [-66, -59], 215.5, ['wB', 'Cw'], { back: 3, seed: 74 }); b.homes(f, [-88, -59], 222.5, ['wBwCwdBwk', 'CwaBw#wBw', 'wdBwCwBwd'], { back: 3, h: 3.4, seed: 75 });
  // the main stair, Row to court, behind three arches
  b.stair('x', -87, -74, 201, 194, [90.8, 95.4], { rails: 'none' }); b.box('floor', [-74, -70.6], [193.2, 194], [90, 95.6]); b.box('wall', [-71, -70.4], [194, 207], [90, 96]);
  b.box('wall', [-88, -71], [194, 206.2], [95.5, 96]); b.plate('slab', [-88, -70.6], 206.4, [90, 96], 0.5); b.box('wall', [-88, -84], [193.2, 200.4], [90, 90.8]);
  for (const x of [-83, -78.4]) { b.box('slab', [x - 0.35, x + 0.35], [194, 206], [90, 90.8]); b.box('red', [x - 0.4, x + 0.4], [x < -80 ? 198.6 : 196.4, x < -80 ? 200.4 : 198.2], [89.95, 90.85]); }
  b.rail([-87, 201, 90.3], [-74.4, 194.2, 90.3], {});
  for (const [x, v] of [[-84, 203], [-79, 200.6], [-74.2, 198.2]]) b.bulb(x, v, 95, v + 0.8);
  b.box('warm', [-82, -80.6], [200.4, 202.4], [95.44, 95.52], { soft: true }); b.box('red', [-77.4, -76.4], [197, 199.4], [95.44, 95.52], { soft: true });
  for (let x = -97; x < -48; x += 6) b.bulb(x, x < -84 ? 222 : x < -66 ? 214.6 + (-66 - x) * 0.458 : 214, 93.4, x < -84 ? 223 : x < -66 ? 215.4 + (-66 - x) * 0.458 : 215);
  b.box('wall', [-100.6, -100], [219, 227], [88, 95]); b.folk(-76, 215.6, 92.6); b.folk(-92, 219.25, 92);
  void z;
}

// -------------------------------------------------------------------- the Light Shaft, 168 to 240
function shaft(b: Build): void {
  const y = 168, [x0, x1] = R.shaft.x, s = X(56, -1), n = X(42, 1);
  b.plate('floor', [x0 - 8, x1], y, [42, 56], 0.8);
  // south wall: the ends of the three stacked zones are holes in it
  b.homes(s, [x0, -110], y, ['wBw', 'kwC', 'Bwd', 'wCw', 'wBk', 'dwB', 'Cwa', 'BwC', 'wkw', 'wBd', 'CwB', 'dwC', 'wBw', 'kCw', 'Bwd', 'wBC', 'CwB', '#d#', '#w#', '###'], { back: 3, h: 3.6, seed: 81 });
  b.homes(s, [-110, -96], y, ['wBCw', 'Cwdk', 'dBwB', 'wkCw', 'Bw#a', 'wCBw', 'kwdB', 'BwCw', 'wdBw', '#CwB', 'wBa#', '#w#w', '#k#d', '####'], { back: 0.8, h: 3.5, seed: 82 });
  b.homes(s, [-96, -86], y, ['wBw', 'Cwk', '#wB', 'dC#', '###'], { back: 3, h: 3.7, seed: 83 }); b.homes(s, [-96, -88], 193.4, ['wB', 'Cw'], { back: 0.8, seed: 84 }); b.homes(s, [-96, -88], 213.4, ['wC'], { back: 0.6, h: 4, seed: 85 });
  b.homes(s, [-88, -86], 186.5, ['w', 'k', 'w', '#', 'w', 'C', 'w', '#', 'w', 'k', 'w', 'C'], { back: 0.6, seed: 86 }); b.homes(s, [-110, -88], 228, ['wCwBwkwB', 'BwdwCwBw', 'wBwkwBwd'], { back: 3, h: 4, seed: 87 });
  // north wall, over the gallery and under it
  b.homes(n, [x0, x1], 193.8, ['wBwCwdBwkwBw', 'CwBwkwBwCwdB', 'wdCwBwCwaBwk', 'BwkwBwdCwBwC', 'wBwCw#BwkwBw', 'CwdBwkwCwBwa', 'kwBwCwBwdwBC', 'wCwdBwkwBwCw', 'BwBwCwaBwkwB', 'wkwBwBwCwBwd', 'CwBwdwBwkwCw', 'wBwCwBwCwBwk', 'BwkwBwCwdwBw'], { back: 2, h: 3.55, seed: 88 });
  b.homes(n, [x0 + 8, -98], y, ['#w##', 'wCBw', 'BwkC', 'wBwd', '#CwB'], { back: 3, h: 3.8, seed: 89 }); b.homes(n, [-88, x1], y, ['#', 'w', 'k', 'B', '#'], { back: 3, h: 3.8, seed: 90 }); b.homes(n, [-98, -88], y, ['wBw', 'Ckw', 'wBd', '#w#', 'd##'], { back: 3, h: 3.72, seed: 91 });
  b.homes(n, [x0, x0 + 8], 173, ['wBw', 'CwB', 'wkw', 'BwC'], { back: 3, h: 5.2, seed: 92 });
  // east end, and the west end over Temple Street's opening
  b.homes(Z(x1, -1), [42, 56], y, ['wBw', 'CwB', 'kwd', 'BwC', 'wBw', 'dwB', 'Cwk', 'wBw', 'BwC', 'wdB', 'CBw', 'wkB', 'Bwd', 'wCw', 'BwB', 'kwC', 'wBw', 'C#w', '#w#', '###'], { back: 2, h: 3.6, seed: 93 });
  b.homes(Z(x0, 1), [42, 56], 178, ['wBwC', 'CwBw', 'BwkB', 'wCwd', 'dBwC', 'wBwk', 'CwBw', 'BwdC', 'wBwB', 'kwCw', 'BwBd', 'wCwB', 'CwBw', 'wBkw', 'BwCw', 'wdBw', 'CwBw'], { back: 2, h: 3.65, seed: 94 });
  // ---- the neighbour below: Temple Street's gold roof, incense, the street going off west
  b.plate('floor', [x0 - 30, x0 - 8], y, [42, 56], 0.8); for (const [f, seed] of [[s, 95], [n, 96]] as const) b.homes(f, [x0 - 30, x0], y, ['wCwBwdw', 'rTwrTwr'], { back: 2, h: 5, seed }); b.plate('slab', [x0 - 32, x0], 178.6, [41, 57], 0.6); b.box('glow', [x0 - 30.2, x0 - 30], [y, 178], [42, 56]);
  for (const z of [44.2, 46.8, 51.2, 53.8]) b.drum('red', x0 - 1, [y, y + 6], z, 0.28);
  b.box('wood', [x0 - 2.4, x0 + 0.6], [y + 5.6, y + 6.4], [43.4, 54.6]); for (const [w, v] of [[2.6, 6.4], [1.8, 7.1], [1, 7.7]]) b.box('sign', [x0 - 0.9 - w, x0 - 0.9 + w], [y + v, y + v + 0.5], [44 - w * 0.6, 54 + w * 0.6]); b.box('glow', [x0 - 1.4, x0 - 1.1], [y + 4.2, y + 5.4], [47.2, 50.8]);
  for (const z of [43.6, 45.4, 52.6, 54.4]) for (const v of [5, 4, 3]) b.drum('glow', x0 + 1, [y + v, y + v + 0.7], z, 0.3, { soft: true });
  b.drum('metal', x0 + 8, [y, y + 1.1], 46.5, 0.7); b.drum('glow', x0 + 8, [y + 1.1, y + 1.16], 46.5, 0.55, { soft: true }); for (const [x, z] of [[x0 + 5, 48], [x0 + 9.6, 46], [x0 + 2, 50.5], [x0 - 5, 47]]) b.folk(x, y, z);

  // the bridge from the Flats to the gallery, and the stair down from it
  b.plate('floor', [-94, -90], 187, [42, 56], 0.6); for (const x of [-93.95, -90.05]) b.box('trim', [x - 0.15, x + 0.15], [185.7, 186.4], [42, 56]);
  b.rail([-90.1, 187, 42], [-90.1, 187, 56]); b.rail([-93.9, 187, 42], [-93.9, 187, 53.4]); b.rail([-97, 187, 53.5], [-94, 187, 53.5]); b.plate('floor', [-97, -94], 187, [53.5, 56], 0.5);
  b.stair('x', -97, -113, 187, 177.5, [53.5, 55.9], { rails: 'low' }); b.plate('floor', [-116.5, -113], 177.5, [50.8, 56], 0.5); b.rail([-116.4, 177.5, 50.9], [-113, 177.5, 50.9]); b.rail([-116.4, 177.5, 50.9], [-116.4, 177.5, 56]);
  b.stair('x', -113, -97, 177.5, y, [50.9, 53.3], { rails: 'both' });
  for (const x of [-101, -107, -113]) b.bulb(x, 189.6 + (x + 97) * 0.594, 55.6, 190.2 + (x + 97) * 0.594);
  // steps of homes down the north wall, a jump or a hook apart, the top one a roof with a tank
  for (const [u, v, out, k] of [[[-108, -101], 183, 4.4, 0], [[-117, -111], 190, 4, 1], [[-107, -100.5], 196, 4.2, 2], [[-118, -112], 203, 4, 0], [[-100, -94.5], 209, 3.6, 1]] as [Span, number, number, number][]) terrace(b, n, u, v, out, k);
  coveredBridge(b, 'z', [42, 56], [-105.5, -103], 206); b.plate('floor', [-113.6, -111.4], 198.4, [46, 56], 0.4); for (const x of [-113.5, -111.5]) b.rail([x, 198.4, 46], [x, 198.4, 56]);
  coveredBridge(b, 'z', [42, 56], [-99, -96.6], 222);
  b.sign(Z(-88.2, -1), [53.2, 54.1], [203, 207.4], [0.1, 0.5], 'glow');
  // up out of sight: the lit underside of Lantern Arcade
  b.plate('slab', [x0, x1], 241, [42, 56], 1); b.beams('x', [x0, x1], [42, 56], 240, 5, 0.8, 0.5); for (let i = 0; i < 14; i++) b.drum('glow', x0 + 2 + i * 2.35, [236.6 - (i % 3), 237.6 - (i % 3)], 45 + ((i * 5) % 9), 0.45, { soft: true }); for (const x of [-115, -104, -93]) b.box('lamp', [x - 2, x + 2], [239.8, 240], [48.6, 49.4], { soft: true });
  b.washing([-120, 200.5, 47], [-112, 201, 44], 6, 61); b.washing([-104, 192.6, 42.8], [-97, 192.6, 42.8], 6, 62); b.washing([-100, 180, 42.6], [-91, 180, 42.6], 7, 63);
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
function gallery(b: Build): void {
  const y = 187, top = 193.5;
  b.plate('floor', [-112, -76], y, [28, 42], 0.8); b.plate('slab', [-112, -76], top + 0.6, [28, 42], 0.6);
  b.beams('x', [-112, -76], [27.4, 42], top, 6, 0.9, 0.7); b.beams('z', [34.5, 35.5], [-112, -76], top, 1, 0.6, 0.6);
  for (const x of [-111.6, -97, -90.6, -84, -76.5]) { b.box('slab', [x - 0.35, x + 0.35], [y, top], [28.05, 28.75]); b.box('red', [x - 0.4, x + 0.4], [y, y + 1.3], [28, 28.8]); }
  for (const [p, q] of [[-76.9, -83.6], [-84.4, -90.2], [-91, -96.6], [-97.4, -102.2], [-106.4, -111.2]]) b.rail([p, y, 28.1], [q, y, 28.1]);
  // south wall: homes, the wide opening to the bridge, the tea stall
  const s = X(42, -1);
  b.homes(s, [-112, -98], y, ['TwDTw'], { back: 0.6, h: 6.6, seed: 101 }); b.homes(s, [-88, -86.4], y, ['#'], { back: 0.8, h: 6.6 }); b.box('slab', [-98, -88], [192, top], [41.2, 42]);
  b.homes(Z(-112, 1), [28, 42], y, ['wTDw'], { back: 2, h: 6.6, seed: 102 }); b.homes(Z(-76, -1), [28, 42], y, ['DTwT'], { back: 2, h: 6.6, seed: 103 });
  tea(b, [-86.4, -79], [37.6, 42], y); b.box('wall', [-79, -76], [y, top], [38.2, 42]);
  for (const [x, z] of [[-110.8, 40.8], [-99.2, 40.8], [-87.6, 29.6], [-77.2, 29.8]]) b.pot(x, y, z, 1.3);
  b.table(-106.6, y, 37.6); b.folk(-105.75, y, 37.6, true); b.folk(-106.6, y, 38.45, true); b.folk(-94, y, 33); b.folk(-100, y, 30.4);
  for (const x of [-108, -99, -93, -87, -79]) b.bulb(x, 190.6, 33, 192.6);
  b.beam('metal', [-112, 192.2, 30.2], [-76, 192.2, 30.2], 0.4, 0.4, { drum: true, soft: true });
  // the footbridge to Dragon Vein's landing: the first real way between the two
  b.beam('floor', [-104.3, y - 0.2, 28.4], [-114, y - 0.2, 18.2], 3, 0.4); b.beam('trim', [-104.3, y - 0.7, 28.4], [-114, y - 0.7, 18.2], 0.4, 0.6);
  for (const k of [-1.45, 1.45]) { const a = Math.atan2(-9.7, -10.2), cx = Math.cos(a) * k, cz = -Math.sin(a) * k; b.rail([-104.3 + cx, y, 28.4 + cz], [-114 + cx, y, 18.2 + cz], { shade: 'rail' }); }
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
  // ---- the neighbour: homes between three red pipes
  const far = ['wBwdCw#wBwkwCwBw', 'CwkwBwdCwBwwdBwC', 'wBwCwBwkwdBwCwBw', 'dCwBw#CwBwkwBwCw', 'BwdwCwBwwCwBwdwB', 'wkBwBwCwdBwCwBwk', 'CwBwdwBwBwkwBwCw', 'wBwCwBw#CwBwdwBw', 'BwkwBwCwBwdCwBwC', 'wCwBwdwBwCwBwkwB', 'dwBwCwBwkwBwCwdw', 'CwBwkwBwCwcwBwBw', 'wBCwdwBwBwwBwCwk'];
  b.homes(v, [x0, x1], 190.8, far, { back: 3, h: 3.8, seed: 111 }); b.homes(v, [-111, x1], 168, ['wBwCwdBwkwB', 'CwBwkwcwBwC', 'wdCwBwBwCwB', 'BwBwCwdwBwk', 'wCwBwkwBwCw', '#w##w##d#w#'], { back: 3, h: 3.8, seed: 112 }); b.homes(v, [x0, -117], 168, ['wBw', 'CwB', 'wkC', 'BwB', 'wCw', '###'], { back: 3, h: 3.8, seed: 113 }); b.homes(v, [-117, -111], 168, ['wB', 'Cw', 'Bk', 'wC', '##'], { back: 3, h: 3.8, seed: 114 });
  for (const x of [-94.5, -101.5, -108.5]) { b.drum('red', x, [y, 240], 19.1, 1.55); for (let h = 174; h < 240; h += 9.5) b.drum('trim', x, [h, h + 0.7], 19.1, 1.85); }
  for (const h of [180, 200, 219]) b.beam('metal', [x0, h, 17.6], [x1, h + 1.4, 17.6], 0.5, 0.5, { drum: true });
  // its landing, a lit room behind the door
  b.box('floor', [-117, -111], [186.4, 187], [13, 19.4]); b.box('wall', [-117, -116.6], [187, 190.8], [13, 17]); b.box('wall', [-111.4, -111], [187, 190.8], [13, 17]); b.box('wall', [-117, -111], [190, 190.8], [13, 17]); b.box('glow', [-116.6, -111.4], [187, 190], [13, 13.2]); b.box('lamp', [-115.4, -112.6], [189.8, 189.95], [16.4, 16.8], { soft: true }); b.rail([-117, 187, 19.3], [-115.6, 187, 19.3]); b.rail([-112, 187, 19.3], [-111, 187, 19.3]); b.folk(-112.4, 187, 15);
  // our side, over the gallery and under it, and the two ends
  b.homes(s, [x0, -112], 173, ['wBwk', 'CwBw', 'BwdC', 'wBwB', 'kwCw', 'BwBw', 'wCwd', 'CwBw', 'wBwC', 'BwkB', 'wdBw', 'CwBw', 'wBwC', 'BwCw', 'wkwB', 'CwBw', 'wBdw', 'wCwB'], { back: 3, h: 3.7, seed: 115 });
  b.homes(s, [-112, x1], 168, ['#w#d#w##w#w', 'wBwCwkwBwCw', 'CwdBwBwCwBw', 'wBwkwCwdwBw', 'BwCwBwwBwkB'], { back: 3, h: 3.64, seed: 116 }); b.homes(s, [-112, x1], 194.1, ['wBwCwBwdCwB', 'CwkwBwCwBwd', 'BwBwdwBwCwk', 'wCwBwCwaBwB', 'dwBwkwBwCwC', 'BwCwBwCwBwd', 'wBwdwBwkwBw', 'CwBwCwBwCwB', 'wkwBwdwBwCw', 'BwCwBwCwkwB', 'wBwBwkwBwCw', 'CwdwBwCwBwk', 'wBwCwBwdwBw'], { back: 2, h: 3.6, seed: 117 });
  b.homes(s, [-76, x1], 186.2, ['wB', 'Cw'], { back: 2, h: 3.95, seed: 118 }); b.homes(Z(x1, -1), [17, 28], y, ['wBw', 'CwB', 'Bwd', 'wCw', 'wBk', 'CwB', 'Bwd', 'wBC', 'kwB', 'wCw', 'BwB', 'dwC', 'wBw', 'CBw', 'wkB', 'BwC', 'wBw', 'CwB', 'wdw'], { back: 2, h: 3.8, seed: 119 }); b.homes(Z(x0, 1), [17, 28], y, ['wBw', 'CwB', 'Bwd', 'wCw', 'wBk', 'CwB', 'Bwd', 'wBC', 'kwB', 'wCw', 'BwB', 'dwC', 'wBw', 'CBw', 'wkB', 'BwC', 'wBw', 'CwB', 'wdw'], { back: 2, h: 3.8, seed: 120 });
  b.plate('slab', [x0, x1], 241, [17, 28], 1);
  coveredBridge(b, 'z', [17, 28], [-99.6, -97.2], 200.5); b.plate('floor', [-84, -81.6], 211, [17, 28], 0.4); for (const x of [-83.9, -81.7]) b.rail([x, 211, 17], [x, 211, 28]);
  b.washing([-100, 197, 27.8], [-90, 197.4, 27.8], 8, 71); b.washing([-92, 196, 17.6], [-80, 196, 17.6], 8, 72);
}
