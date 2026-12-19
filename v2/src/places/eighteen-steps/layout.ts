// Eighteen Steps by hand, in grey: one stair from the train to the Water Gate. plan.ts has the numbers and says why.
import { Build, type Face, type P3, type Shade, type Span } from '../build';
import { LINE } from '../line';
import type { PlaceDef } from '../types';
import { BARBER, BED, bedY, BOX, BRIDGE, COBBLER, FLIGHTS, FOOT, GATE_JOIN, HEAD, LEVELS, LIFE, LONG, perches, PLAT, SOUTH_ROAD, spots, stairY, TRACK, WIDE } from './plan';

const X = (at: number, out: 1 | -1): Face => ({ along: 'x', at, out }), Z = (at: number, out: 1 | -1): Face => ({ along: 'z', at, out });
const [X0, X1] = BOX.x, [S0, S1] = WIDE.x, MID = WIDE.mid, BASE = 205;

/** `people`: grey figures on the places of plan.ts LIFE, for a picture. The game has real ones */
export function buildSteps(o: { people?: boolean } = {}): Build {
  const b = new Build();
  stair(b); station(b); head(b); houses(b); bays(b); foot(b); funicular(b); hooks(b); lanterns(b);
  if (o.people) for (const s of LIFE.spots) b.folk(s.at[0], s.at[1], s.at[2], s.doing === 'sit');
  return b;
}
export { spots };
export const place: PlaceDef = {
  id: 'eighteen-steps', name: 'Eighteen Steps', zh: '十八梯',
  box: { min: [X0, BASE, BOX.z[0]], max: [X1, 290, BOX.z[1]] }, build: () => buildSteps(),
  spawn: { at: [MID, PLAT, 240.6], yaw: 0 }, spots, perches,
  roads: [{ id: 'great-stair', name: 'The Great Stair', path: [[MID, PLAT, 241], ...FLIGHTS.flatMap(({ z, y }): P3[] => [[MID, y[0], z[0]], [MID, y[1], z[1]]]), [MID, FOOT, 113.5]], wide: 14 }],
  courts: [{ id: 'long-landing', name: 'The Long Landing', y: LONG, poly: [[S0, LEVELS.long[0]], [X1, LEVELS.long[0]], [X1, LEVELS.long[1]], [S0, LEVELS.long[1]]] }],
};

// ---------------------------------------------------------------- small things
/** a wall for the body only: the edge of what is built */
const fence = (b: Build, p: P3, q: P3, high = 16): void => b.beam('mass', [p[0], p[1] + high / 2, p[2]], [q[0], q[1] + high / 2, q[2]], 0.3, high, { ghost: true });
function lantern(b: Build, x: number, y: number, z: number, s = 1): void { b.drum('red', x, [y - 0.42 * s, y + 0.42 * s], z, 0.4 * s, { soft: true }); b.drum('glow', x, [y - 0.3 * s, y + 0.3 * s], z, 0.42 * s, { soft: true }); b.drum('gold', x, [y + 0.42 * s, y + 0.5 * s], z, 0.22 * s, { soft: true }); }
function tree(b: Build, x: number, y: number, z: number, s = 1): void { b.drum('slab', x, [y, y + 0.46], z, 1.46); b.drum('trim', x, [y + 0.46, y + 1.04], z, 1.2); b.drum('wood', x, [y + 0.4, y + 3.4 * s], z, 0.2); b.box('plant', [x - 1.9 * s, x + 1.8 * s], [y + 3 * s, y + 4.6 * s], [z - 1.8 * s, z + 1.9 * s], { soft: true }); b.box('plant', [x - 1.1 * s, x + 1.2 * s], [y + 4.6 * s, y + 5.6 * s], [z - 1.2 * s, z + 1 * s], { soft: true }); }
/** a shop at the back of a bay: its counter along z, its cloth over it, its board above */
function shop(b: Build, kind: string, y: number, z: Span, cloth: Shade, board: Shade = 'red'): void {
  const x = X1 - 1.6, m = (z[0] + z[1]) / 2; b.mark({ kind, at: [x, y, m], yaw: -Math.PI / 2, size: [z[1] - z[0], 4.6, 2.4], id: kind }, () => {
    b.box('wood', [x - 0.9, x - 0.1], [y, y + 0.95], z); for (let i = 0, n = Math.round((z[1] - z[0]) / 0.8); i < n; i++) b.box((['plant', 'red', 'cloth', 'metal', 'rose'] as const)[(i * 3) % 5], [x - 0.8, x - 0.2], [y + 0.95, y + 1.15 + ((i * 7) % 3) * 0.12], [z[0] + 0.1 + i * 0.8, z[0] + 0.75 + i * 0.8], { soft: true });
    b.awning(Z(X1 - 0.4, -1), [z[0] - 0.3, z[1] + 0.3], y + 3.5, 3, cloth, 0.7); b.sign(Z(X1 - 0.4, -1), [z[0], z[1]], [y + 3.8, y + 5.2], [0.02, 0.3], board); b.bulb(x - 0.6, y + 2.5, m, y + 3.2);
  });
}

// ---------------------------------------------------------------- the one stair
function stair(b: Build): void {
  FLIGHTS.forEach(({ z: [a, c], y: [p, q] }, k) => b.mark({ kind: 'great-stair', at: [MID, q, c], yaw: Math.PI, size: [14, p - q, a - c], id: `flight-${k}` }, () => {
    b.stair('z', a, c, p, q, WIDE.x, { rails: k ? 'low' : 'both', railShade: 'red', solid: k ? BASE : HEAD - 1 });
    // one broad tread of worn stone every two metres down, edged red: eighteen flights, if you count them as Old Yeung does
    const n = Math.round((p - q) / 2); for (let i = 1; i < n; i++) { const z = a + ((c - a) * i) / n, y = stairY(z); b.box('red', WIDE.x, [y + 0.05, y + 0.13], [z - 0.1, z + 0.1], { soft: true }); }
  }));
  const flat = (y: number, z: Span, x: Span = [S0, X1]): void => { b.plate('floor', x, y, [z[0] - 0.02, z[1] + 0.02], 1.2); b.box('mass', x, [BASE, y - 1.2], z, { soft: true }); };
  flat(BARBER, LEVELS.barber); flat(LONG, LEVELS.long); flat(COBBLER, LEVELS.cobbler); flat(FOOT, LEVELS.foot, [X0, X1]); flat(HEAD, LEVELS.head, [X0, X1]);
  for (const [y, z] of [[BARBER, LEVELS.barber], [LONG, LEVELS.long], [COBBLER, LEVELS.cobbler]] as const) { b.rail([S0 + 0.06, y, z[0]], [S0 + 0.06, y, z[1]], { shade: 'red' }); for (let x = S0 + 3.5; x < S1; x += 3.5) b.box('slab', [x - 0.05, x + 0.05], [y, y + 0.03], z, { soft: true }); }
}

// ---------------------------------------------------------------- the head: the train, the arch, South Road
function station(b: Build): void {
  const z0 = FLIGHTS[0].z[0], e = TRACK.edge;
  b.plate('floor', [X0, X1], PLAT, [z0, e], 0.8); b.box('mass', [X0, X1], [HEAD, PLAT - 0.8], [z0 + 0.7, BOX.z[1]]); b.box('gold', [X0, X1], [PLAT, PLAT + 0.03], [e - 0.9, e - 0.6], { soft: true });
  b.homes(X(z0, -1), [X0, S0], HEAD + 3, ['wBwP', 'PwLw', 'wBwB'], { back: 0.7, to: PLAT - 0.8, seed: 801, shade: 'mint' }); b.homes(X(z0, -1), [S1, X1], HEAD, ['wBw', 'PwL', 'wCw', 'BwB'], { back: 0.7, to: PLAT - 0.8, seed: 802, shade: 'ochre' });
  b.rail([X0, PLAT, z0 + 0.1], [S0, PLAT, z0 + 0.1], { shade: 'red' }); b.rail([S1, PLAT, z0 + 0.1], [X1, PLAT, z0 + 0.1], { shade: 'red' }); b.rail([X0 + 0.1, PLAT, z0], [X0 + 0.1, PLAT, e], { shade: 'red' }); fence(b, [X0, PLAT, z0], [X0, PLAT, e], 12);
  // the line: its beam comes in over the Bay (West Market draws the same beam, so this one goes when the Market is built)
  const low = 1.2, east = LINE[LINE.length - 1][0], pit = PLAT - 0.45, far = TRACK.z + 2.3;
  b.mark({ kind: 'closed', at: [MID, PLAT, TRACK.z], yaw: Math.PI / 2, size: [60, 2, 3], id: 'west-market' }, () => { for (let i = LINE.findIndex((p) => p[0] === -100); i + 1 < LINE.length; i++) { const p = LINE[i], q = LINE[i + 1]; b.beam('metal', [p[0], p[1] - low / 2, p[2]], [q[0], q[1] - low / 2, q[2]], 1.2, low, { soft: true }); } });
  for (const [x, y, z] of [[-100, 270.6, 136], [-90, 268.4, 182], [-80, 266.1, 228], [-60, PLAT, TRACK.z]] as const) b.box('slab', [x - 0.6, x + 0.6], [200, y - low], [z - 0.6, z + 0.6], { soft: true });
  // (who steps off the edge stands on the deck beside the beam, one step down)
  b.box('slab', [X0, X1], [pit - 0.4, pit], [e - 0.1, far]); b.box('red', [X0, X0 + 0.2], [pit, PLAT - 0.02], [e - 0.1, far]); b.box('wall', [X0, X1], [pit, PLAT + 1.1], [far, far + 0.3]); fence(b, [X0, PLAT, far + 0.15], [X1, PLAT, far + 0.15], 12);
  b.mark({ kind: 'buffer', at: [east + 0.2, PLAT, TRACK.z], yaw: -Math.PI / 2, size: [2.4, 1.6, 0.8], id: 'steps-buffer' }, () => { b.box('red', [X1 - 0.5, X1], [pit, PLAT + 1.2], [TRACK.z - 1.2, TRACK.z + 1.2]); b.box('sign', [X1 - 0.54, X1 - 0.5], [PLAT + 0.2, PLAT + 0.9], [TRACK.z - 0.9, TRACK.z + 0.9], { soft: true }); });
  b.mark({ kind: 'station-canopy', at: [MID, PLAT, 240], yaw: Math.PI, size: [30, 6, 7], id: 'steps-station' }, () => {
    for (const x of [-53, -48, -32, -27]) b.box('red', [x - 0.14, x + 0.14], [PLAT, PLAT + 4.8], [241.8, 242.08]); b.beam('mint', [MID, PLAT + 5.2, z0 + 1.6], [MID, PLAT + 4.6, e], 30, 0.16, { soft: true }); b.box('sign', [MID - 4.4, MID + 4.4], [PLAT + 5.2, PLAT + 7], [z0 + 1.7, z0 + 1.95], { soft: true }); b.box('red', [MID - 4.7, MID + 4.7], [PLAT + 5, PLAT + 7.2], [z0 + 1.95, z0 + 2.15], { soft: true });
  });
  // the mast with the train's green ring on it: over the arch, and the one thing up there that is not red. The way home, from the Foot
  b.mark({ kind: 'station-mast', at: [-50.4, PLAT, 242.4], yaw: Math.PI, size: [10, 24, 1], id: 'station-mast' }, () => { const [x, y, z] = [-50.4, PLAT + 19, 242.4]; b.box('trim', [x - 0.3, x + 0.3], [PLAT, y - 4.6], [z - 0.3, z + 0.3]); b.beam('plant', [x, y, z - 0.3], [x, y, z + 0.3], 10, 10, { drum: true, soft: true }); for (const s of [-1, 1]) b.beam('sign', [x, y, z + s * 0.3], [x, y, z + s * 0.45], 5, 5, { drum: true, soft: true }); for (const s of [-1, 1]) b.box('plant', [x - 6, x + 6], [y - 0.9, y + 0.9], [z + s * 0.6 - 0.1, z + s * 0.6 + 0.1], { soft: true }); });
  // tea eggs at the Bay end, and a shrine no higher than a child at the other
  b.mark({ kind: 'cart', at: [-53.4, PLAT, 240], yaw: Math.PI / 2, size: [1.8, 1.4, 0.8], id: 'tea-eggs' }, () => { b.box('wood', [-53.8, -53], [PLAT, PLAT + 0.95], [239.1, 240.9]); for (const z of [239.5, 240.4]) b.drum('metal', -53.4, [PLAT + 0.95, PLAT + 1.25], z, 0.26, { soft: true }); });
  b.mark({ kind: 'shrine', at: [-25.5, PLAT, 240.8], yaw: -Math.PI / 2, size: [0.8, 1.4, 0.7], id: 'line-shrine' }, () => { b.box('slab', [-25.8, -25.2], [PLAT, PLAT + 0.6], [240.45, 241.15]); b.box('red', [-25.7, -25.2], [PLAT + 0.6, PLAT + 1.2], [240.5, 241.1], { soft: true }); b.box('gold', [-25.85, -25.15], [PLAT + 1.2, PLAT + 1.3], [240.4, 241.2], { soft: true }); b.box('glow', [-25.74, -25.7], [PLAT + 0.75, PLAT + 1], [240.68, 240.92], { soft: true }); });
  b.box('wood', [-53.6, -51.6], [PLAT, PLAT + 0.46], [237.4, 238]); b.pot(-48.6, PLAT, 237, 1.5); b.pot(-31.4, PLAT, 237, 1.5);
  b.box('wall', [X1, X1 + 0.6], [pit, PLAT + 6.6], [242, BOX.z[1]]); b.homes(Z(X1, -1), [z0, 242], PLAT, ['wLw', 'DTs'], { back: 0.6, h: 3.3, seed: 803, tint: 'amber', shade: 'blush' });
}
function head(b: Build): void {
  const [z0, z1] = LEVELS.head, [a, c] = SOUTH_ROAD.z;
  for (let z = z0 + 4; z < z1; z += 4.4) b.box('slab', [X0, X1], [HEAD, HEAD + 0.03], [z - 0.05, z + 0.05], { soft: true });
  // the arch you go down under, with the stair's name on it
  b.mark({ kind: 'stair-arch', at: [MID, HEAD, z0 + 0.6], yaw: 0, size: [17, 9, 1.4], id: 'stair-arch' }, () => {
    for (const x of [S0 - 0.6, S1 + 0.6]) { b.box('red', [x - 0.5, x + 0.5], [HEAD, HEAD + 7.2], [z0 + 0.1, z0 + 1.1]); b.box('slab', [x - 0.7, x + 0.7], [HEAD, HEAD + 0.9], [z0 - 0.1, z0 + 1.3]); }
    b.box('red', [S0 - 1.8, S1 + 1.8], [HEAD + 6.2, HEAD + 6.9], [z0 + 0.2, z0 + 1], { soft: true }); b.box('sign', [MID - 3.6, MID + 3.6], [HEAD + 6.9, HEAD + 8.9], [z0 + 0.3, z0 + 0.9], { soft: true }); for (const s of [-1, 1]) b.beam('plant', [MID + s * 3.7, HEAD + 8.3, z0 + 0.6], [MID + s * 9.6, HEAD + 7.4, z0 + 0.6], 1.6, 0.24, { soft: true });
  });
  // what the Head, the garden and the platform stand on, seen from the Bay
  b.box('mass', [X0, X1], [BASE, HEAD - 1.2], [z1, BOX.z[1]], { soft: true });
  // the rail over the Bay
  b.rail([X0 + 0.1, HEAD, z0], [X0 + 0.1, HEAD, z1], { shade: 'red' }); fence(b, [X0, HEAD, z0], [X0, HEAD, z1], 14);
  // a garden over the Head, beside the top flight
  const g0 = z1, g1 = FLIGHTS[0].z[0], top = HEAD + 3; b.box('slab', [X0, S0 - 0.3], [HEAD - 1, top], [g0, g1 + 0.7]); b.homes(X(g0, -1), [X0, S0 - 0.3], HEAD, ['TsT'], { back: 0, to: top, seed: 811, tint: 'amber', shade: 'ochre', pipes: false }); b.rail([X0, top, g0 + 0.1], [S0 - 0.3, top, g0 + 0.1]); b.rail([X0 + 0.1, top, g0], [X0 + 0.1, top, g1]); fence(b, [X0, top, g0], [X0, top, g1], 14);
  for (const z of [214.4, 220.4, 226.4, 232.4]) { b.box('wood', [-53.8, -51.4], [top, top + 0.5], [z - 2, z + 2]); b.box('plant', [-53.7, -51.5], [top + 0.5, top + 1.5 + (z % 3) * 0.3], [z - 1.9, z + 1.9], { soft: true }); }
  // South Road: a street of wet cloth, shut until it is built
  b.box('wall', [X1, X1 + 0.7], [HEAD, HEAD + 14], [z0, a]); b.box('wall', [X1, X1 + 0.7], [HEAD, HEAD + 14], [c, z1]); b.homes(Z(X1, -1), [a, c], HEAD + 6.6, ['wBwP', 'PwLw'], { back: 0.7, to: HEAD + 14, seed: 812, shade: 'blush' }); b.box('red', [X1 - 0.15, X1 + 0.7], [HEAD + 6, HEAD + 6.7], [a - 0.5, c + 0.5], { soft: true });
  b.mark({ kind: 'closed', at: [X1, HEAD, (a + c) / 2], yaw: -Math.PI / 2, size: [c - a, 3, 0.4], id: 'south-road' }, () => {
    fence(b, [X1 + 0.2, HEAD, a], [X1 + 0.2, HEAD, c], 7); for (const y of [0.5, 1.1]) b.beam(y > 1 ? 'red' : 'cloth', [X1 + 0.2, HEAD + y, a], [X1 + 0.2, HEAD + y, c], 0.1, 0.25, { soft: true }); b.box('sign', [X1 - 0.02, X1 + 0.1], [HEAD + 1.5, HEAD + 2.5], [(a + c) / 2 - 1.2, (a + c) / 2 + 1.2], { soft: true });
    b.box('slab', [X1, X1 + 18], [HEAD - 0.4, HEAD], [a, c], { soft: true }); for (const z of [a - 0.2, c]) b.box(z < 203 ? 'ochre' : 'mint', [X1 + 0.7, X1 + 18], [HEAD, HEAD + 8], [z, z + 0.2], { soft: true }); b.box('blush', [X1 + 18, X1 + 18.2], [HEAD, HEAD + 8], [a, c], { soft: true });
    (['rose', 'cold', 'gold', 'jade'] as Shade[]).forEach((s, i) => b.box(s === 'gold' ? 'ochre' : s === 'cold' ? 'cloth' : s === 'jade' ? 'mint' : 'red', [X1 + 3 + i * 3.6, X1 + 3.1 + i * 3.6], [HEAD + 2.8, HEAD + 6.4], [a + 0.8 + (i % 2) * 2.6, a + 4.4 + (i % 2) * 2.6], { soft: true }));
  });
  // the dye vats, and what came out of them
  b.mark({ kind: 'dye-vats', at: [-29, HEAD, 208.9], yaw: Math.PI, size: [7.6, 4, 2], id: 'dye-vats' }, () => { (['red', 'plant', 'cloth'] as const).forEach((s, i) => { const x = -31.6 + i * 2.5; b.drum('wood', x, [HEAD, HEAD + 1.05], 208.9, 1); b.drum(s, x, [HEAD + 1.05, HEAD + 1.09], 208.9, 0.88, { soft: true }); }); });
  for (const [i, z] of [198.6, 208.6].entries()) b.washing([S1 - 1, HEAD + 6.2 + i, z], [X1 - 0.2, HEAD + 6.8 + i, z], 5, 813 + i);
  // (what the funicular brought up)
  b.mark({ kind: 'cart', at: [-50.4, HEAD, 199], yaw: 0, size: [2.6, 1.4, 1.2], id: 'melons' }, () => { b.box('wood', [-51.7, -49.1], [HEAD, HEAD + 0.9], [198.4, 199.6]); for (let i = 0; i < 4; i++) b.drum('plant', -51.2 + i * 0.6, [HEAD + 0.9, HEAD + 1.35], 199 + (i % 2) * 0.3 - 0.15, 0.27, { soft: true }); });
}

// ---------------------------------------------------------------- the houses down the right side, and a bay at each landing
function houses(b: Build): void {
  // [z of the house, its foot, its roof]: each house one flight down is one step lower, so the sun comes over all of them
  // (no balcony in the lower half: the lanterns and the hook poles stand there)
  const rows = [['wBwPw', 'PwLwB', 'wCwBw', 'LwWwL', 'wLwcw', 'wWwLw', 'wwwww', 'wwwww'], ['BwPwB', 'wLwCw', 'LwWwc', 'wwLwW', 'wLwwL', 'wwwww', 'wwwww'], ['wPwBw', 'LwBwC', 'wWwLw', 'cwLwW', 'wLwww', 'wwwww', 'wwwww']];
  ([[[210, 236], HEAD, 270, 'blush'], [[183.5, 197], BARBER, 264, 'ochre'], [[163, 178], LONG, 256, 'mint'], [[138.5, 152], COBBLER, 246, 'blush'], [[119.5, 133], FOOT, 237, 'ochre']] as [Span, number, number, Shade][]).forEach(([z, y, top, shade], i) => {
    b.box('mass', [S1 + 0.7, X1], [y, top - 0.2], [z[0] + (i ? 0.7 : 0.7), z[1] - 0.7]); b.homes(Z(S1, -1), z, y, rows[i % 3], { back: 0.7, to: top - 0.2, seed: 821 + i, shade, tint: i > 2 ? 'amber' : undefined }); b.box('metal', [S1 - 0.2, X1], [top - 0.2, top], [z[0] - 0.2, z[1] + 0.2], { soft: true });
    // its two ends, on the bays
    const low = i === 0 ? HEAD : FLIGHTS[i].y[1], high = FLIGHTS[i].y[0]; b.homes(X(z[0], -1), [S1, X1], low, ['wBw', 'PwL', 'wCw', 'BwP', i === 4 ? 'TDT' : 'sws'], { back: 0.7, to: top - 0.2, seed: 831 + i, shade }); b.homes(X(z[1], 1), [S1, X1], high, i ? ['wBw', 'PwL', 'BwC', 'sws'] : ['wBw'], { back: 0.7, to: top - 0.2, seed: 841 + i, shade });
    if (i) b.tank(X1 - 3, top, (z[0] + z[1]) / 2, 1.2, 2.2);
    // the city behind, up to its ground
    if (top < 262) b.homes(Z(X1, -1), [z[0], z[1]], top, top < 250 ? ['wBwPw', 'PwLwB', 'wCwBw', 'BwPwL'] : ['wBwPw', 'PwLwB'], { back: 0.2, to: 262, seed: 851 + i, shade: 'wall' });
  });
}
function bays(b: Build): void {
  const back = (z: Span, y: number, seed: number, shade: Shade): void => b.homes(Z(X1, -1), z, y, ['wBwP', 'PwLw', 'wCwB', 'BwPw', 'TsDT'], { back: 0.2, to: 262, seed, tint: 'amber', shade });
  back(LEVELS.barber, BARBER, 861, 'mint'); back(LEVELS.long, LONG, 862, 'blush'); back(LEVELS.cobbler, COBBLER, 863, 'ochre');
  // the barber: two red chairs and a long mirror
  b.mark({ kind: 'barber', at: [X1 - 1.4, BARBER, 180.7], yaw: -Math.PI / 2, size: [4.6, 5, 5], id: 'barber' }, () => { b.box('cold', [X1 - 0.5, X1 - 0.42], [BARBER + 1, BARBER + 2.4], [178.6, 182.8], { soft: true }); for (const z of [179.3, 180.9]) { b.box('red', [-29.8, -28.9], [BARBER + 0.42, BARBER + 0.62], [z - 0.45, z + 0.45]); b.box('red', [-28.9, -28.7], [BARBER + 0.5, BARBER + 1.5], [z - 0.4, z + 0.4]); b.drum('metal', -29.3, [BARBER, BARBER + 0.42], z, 0.24); } b.awning(Z(X1 - 0.4, -1), [178.2, 183.2], BARBER + 3.4, 4, 'red', 0.8); b.sign(Z(X1 - 0.4, -1), [178.6, 182.8], [BARBER + 3.9, BARBER + 5.3], [0.02, 0.3], 'sign'); });
  b.drum('red', S1 + 0.5, [BARBER + 1.6, BARBER + 3.4], 183, 0.24, { soft: true }); b.box('wood', [-34.4, -32.4], [BARBER, BARBER + 0.46], [182.7, 183.3]);
  // the herbalist, his tree, and the crack in the house with a strip of glass on it
  shop(b, 'herbalist', LONG, [157, 162], 'plant', 'sign'); tree(b, -28.2, LONG, 154.9, 1.05);
  b.mark({ kind: 'glass', at: [-31.4, LONG, 152], yaw: 0, size: [3, 4, 0.3], id: 'glass' }, () => { b.box('wall', [-32.8, -30], [LONG, LONG + 5], [152, 152.1]); for (const [p, q] of [[[-31.8, 0.1], [-31.1, 1.5]], [[-31.1, 1.5], [-31.9, 3]], [[-31.9, 3], [-31, 4.8]]] as const) b.beam('dark', [p[0], LONG + p[1], 152.12], [q[0], LONG + q[1], 152.12], 0.12, 0.06, { soft: true }); b.box('cold', [-31.9, -30.5], [LONG + 1.4, LONG + 1.75], [152.12, 152.18], { soft: true }); });
  // the long landing's own board, hung over the edge of the bay where the stair sees it
  b.mark({ kind: 'long-landing', at: [S1, LONG, 162.6], yaw: 0, size: [2, 6, 0.6], id: 'long-landing' }, () => { b.box('trim', [-35.6, S1], [LONG + 8.2, LONG + 8.4], [162.4, 162.6], { soft: true }); b.box('red', [-35.5, -33.3], [LONG + 3, LONG + 8.2], [162.3, 162.6], { soft: true }); b.box('sign', [-35.2, -33.6], [LONG + 3.4, LONG + 7.8], [162.25, 162.65], { soft: true }); });
  // the cobbler, and a bench for two
  shop(b, 'cobbler', COBBLER, [133.8, 137.4], 'ochre'); b.box('wood', [-36, -34], [COBBLER, COBBLER + 0.46], [133.2, 133.7]); for (let i = 0; i < 5; i++) b.box('wood', [X1 - 0.6, X1 - 0.3], [COBBLER + 1.2 + (i % 2) * 0.5, COBBLER + 1.45 + (i % 2) * 0.5], [134 + i * 0.7, 134.4 + i * 0.7], { soft: true });
}

// ---------------------------------------------------------------- the foot: in the shade, the Water Gate
function foot(b: Build): void {
  const [, , z] = GATE_JOIN.at, half = GATE_JOIN.wide / 2, g0 = MID - half, g1 = MID + half, [z0, z1] = LEVELS.foot;
  for (let q = z0 + 3; q < z1; q += 3.6) b.box('slab', [X0, X1], [FOOT, FOOT + 0.03], [q - 0.05, q + 0.05], { soft: true });
  // the Gate, seen from the stair: two red posts and two great lanterns, under the pipe that leaks
  b.mark({ kind: 'water-gate', at: [MID, FOOT, z + 0.8], yaw: 0, size: [14, 10, 1.6], id: 'steps-foot' }, () => {
    for (const s of [-1, 1]) { const x = MID + s * (half + 0.9); b.box('slab', [x - 0.9, x + 0.9], [FOOT, FOOT + 8.4], [z, z + 1.4]); b.box('red', [x - 0.94, x + 0.94], [FOOT, FOOT + 5], [z + 0.1, z + 1.46], { soft: true }); lantern(b, MID + s * 3.9, FOOT + 5.4, z + 1.2, 2); }
    b.box('red', [g0 - 2.2, g1 + 2.2], [FOOT + 8.4, FOOT + 9.2], [z, z + 1.6], { soft: true }); b.box('sign', [MID - 2.6, MID + 2.6], [FOOT + 6.7, FOOT + 8.3], [z + 1.2, z + 1.5], { soft: true });
    for (let i = 0; i < 14; i++) { const x = g0 + 0.5 + i * 0.68, l = 1.4 + ((i * 7) % 5) * 0.8; b.box('cold', [x - 0.012, x + 0.012], [FOOT + 8.4 - l, FOOT + 8.4], [z + 0.5, z + 0.524], { soft: true }); }
  });
  b.homes(X(z, 1), [X0, g0 - 1.8], FOOT, ['wBw', 'PwL', 'wCw', '###', '###'], { back: 0.2, to: 227, seed: 871, tint: 'amber', shade: 'mint' }); b.homes(X(z, 1), [g1 + 1.8, X1], FOOT, ['wBw', 'PwL', 'wCw', 'BwP', 'TDT'], { back: 0.2, to: 227, seed: 872, tint: 'amber', shade: 'blush' }); b.homes(X(z, 1), [g0 - 1.8, g1 + 1.8], FOOT + 9.2, ['wBwPw', 'PwLwB'], { back: 0.2, to: 227, seed: 873, tint: 'amber', shade: 'ochre' });
  b.homes(X(z, 1), [X0, X1], 227, ['wBwPwBwPw', 'PwLwBwCwB', 'wCwPwLwBw', 'BwBwCwPwL', 'wLwPwBwCw', 'BwPwCwBwP', 'wBwLwPwBw', 'PwBwBwLwB', 'wCwPwBwCw'], { back: 0.2, to: 262, seed: 874, shade: 'pale' });
  b.mark({ kind: 'closed', at: [MID, FOOT, z], yaw: 0, size: [GATE_JOIN.wide, 1.2, 0.3], id: 'taiping-ward' }, () => { fence(b, [g0, FOOT, z + 0.15], [g1, FOOT, z + 0.15], 9); for (const y of [0.5, 1]) b.beam(y > 0.7 ? 'red' : 'cloth', [g0, FOOT + y, z + 0.3], [g1, FOOT + y, z + 0.3], 0.1, 0.25, { soft: true }); b.box('slab', [g0 - 2, g1 + 2], [FOOT - 0.2, FOOT + 10], [z - 6, z - 5.7], { soft: true }); b.box('slab', [g0, g1], [FOOT - 0.4, FOOT], [z - 5.7, z], { soft: true }); });
  // houses on the left, where the Bay's first terrace still stands over you
  b.homes(Z(X0, 1), [z, 140], FOOT, ['wBwPwBwL', 'PwLwBwCw', 'wCwPwBwP', 'BwBwLwPw', 'wPwBwCwB', 'LwBwPwBw', 'wwwwwwwT', 'wwwwwTsT'], { back: 0.2, to: 240, seed: 875, tint: 'amber', shade: 'pale' }); b.homes(Z(X1, -1), [z0, z1], FOOT, ['wBw', 'PwL', 'wCw', 'BwP', 'wBw', 'PwB', 'wLw', 'BwC', 'wBw', 'PwL', 'wCw', 'sDT'], { back: 0.2, to: 262, seed: 876, tint: 'amber', shade: 'mint' });
  shop(b, 'soup', FOOT, [113.8, 117.4], 'red');
  // the bridge house: people live over the lowest flight
  const [q0, q1] = BRIDGE.z, [y0, y1] = BRIDGE.y;
  b.mark({ kind: 'bridge-house', at: [(X0 + S1) / 2, y0, (q0 + q1) / 2], yaw: 0, size: [S1 - X0, y1 - y0, q1 - q0], id: 'bridge-house' }, () => { b.box('mass', [X0, S1], [y0, y1], [q0 + 0.5, q1 - 0.5]); b.box('metal', [X0, S1], [y1, y1 + 0.2], [q0 - 0.3, q1 + 0.3], { soft: true }); for (const s of [-1, 1]) b.box('wood', [X0, S1], [y0 - 0.5, y0], [(q0 + q1) / 2 + s * 2.4 - 0.3, (q0 + q1) / 2 + s * 2.4 + 0.3], { soft: true }); });
  b.homes(X(q1, 1), [X0, S1], y0, ['########', 'wBwPwBwL'], { back: 0.5, to: y1, seed: 877, tint: 'amber', shade: 'blush', pipes: false }); b.homes(X(q0, -1), [X0, S1], y0, ['wBwPwBwL', 'GwWwWwGw'], { back: 0.5, to: y1, seed: 878, tint: 'amber', shade: 'blush', pipes: false });
  canteen(b);
}

/**
 * The heart of the place: the light under the bridge house. From the Head the whole stair runs down into it: a row of great lanterns along the
 * bridge's edge, and under them, at the Foot, the tea canteen with its front all glass. The way on, the Water Gate, is beside its door.
 */
function canteen(b: Build): void {
  const [q0, q1] = BRIDGE.z, [y0] = BRIDGE.y, z = GATE_JOIN.at[2], u: Span = [X0 + 0.6, MID - GATE_JOIN.wide / 2 - 2.2], m = (u[0] + u[1]) / 2, f = X(z, 1), soft = { soft: true } as const;
  b.mark({ kind: 'bridge-lanterns', at: [(X0 + S1) / 2, y0, q1 + 0.5], yaw: 0, size: [S1 - X0, 1.6, 1], id: 'bridge-lanterns' }, () => {
    b.box('red', [X0, S1], [y0 - 0.12, y0 + 0.18], [q1 + 0.3, q1 + 0.6], soft);
    for (let i = 0; i < 9; i++) lantern(b, X0 + 1.4 + (i * (S1 - X0 - 2.8)) / 8, y0 - 0.95, q1 + 0.45, 1.25);
  });
  // its upper storey is a teahouse, all glass and lit, the one bright thing at the stair's end from the Head
  b.mark({ kind: 'lit-front', at: [(X0 + S1) / 2, BRIDGE.y[1] - 3.2, q1], yaw: 0, size: [S1 - X0, 3, 0.8], id: 'bridge-teahouse' }, () => {
    const g = X(q1, 1), v = BRIDGE.y[1] - 3.1, n = 11, w = (S1 - X0 - 0.8) / n; b.on(g, 'red', [X0, S1], [v - 0.25, v], [0, 0.5], soft); b.on(g, 'red', [X0, S1], [v + 2.3, v + 2.6], [0, 0.9], soft);
    for (let i = 0; i < n; i++) b.on(g, 'warm', [X0 + 0.4 + i * w + 0.06, X0 + 0.4 + (i + 1) * w - 0.06], [v, v + 2.3], [0.02, 0.1], soft);
    for (let i = 0; i <= n; i++) b.on(g, 'wood', [X0 + 0.4 + i * w - 0.06, X0 + 0.4 + i * w + 0.06], [v, v + 2.3], [0, 0.22], soft);
    for (let i = 0; i < 6; i++) { const x = X0 + 2.2 + i * 3.5 + (i % 2) * 0.7; b.on(g, 'dark', [x - 0.26, x + 0.26], [v, v + 0.75], [0.1, 0.12], soft); b.on(g, 'dark', [x - 0.13, x + 0.13], [v + 0.77, v + 1.05], [0.1, 0.12], soft); }
  });
  // rows of bulbs along the beams of its belly, back to the far side
  b.mark({ kind: 'bulbs', at: [(X0 + S1) / 2, y0 - 0.6, (q0 + q1) / 2], yaw: 0, size: [S1 - X0, 0.3, q1 - q0], id: 'bridge-lanterns@bulbs' }, () => {
    for (const p of [q0 + 0.2, (q0 + q1) / 2 + 2.75]) for (let x = X0 + 1; x < S1; x += 1.4) b.box('lamp', [x - 0.12, x + 0.12], [y0 - 0.62, y0 - 0.38], [p, p + 0.12], soft);
  });
  b.mark({ kind: 'canteen', at: [m, FOOT, z], yaw: 0, size: [u[1] - u[0], 6.4, 2], id: 'canteen' }, () => {
    b.on(f, 'red', u, [FOOT, FOOT + 0.8], [0, 0.22]); b.on(f, 'red', [u[0] - 0.1, u[1] + 0.1], [FOOT + 3.1, FOOT + 3.5], [0, 0.3], soft);
    const n = 5, w = (u[1] - u[0]) / n; for (let i = 0; i < n; i++) b.on(f, 'warm', [u[0] + i * w + 0.07, u[0] + (i + 1) * w - 0.07], [FOOT + 0.8, FOOT + 3.1], [0.02, 0.1], soft);
    for (let i = 0; i <= n; i++) b.on(f, 'wood', [u[0] + i * w - 0.07, u[0] + i * w + 0.07], [FOOT + 0.8, FOOT + 3.1], [0, 0.2], soft);
    // who sits in there, dark against the light
    for (const [i, h] of [1.45, 1.3, 1.5, 1.35].entries()) { const x = u[0] + 0.9 + i * 1.9; b.on(f, 'dark', [x - 0.26, x + 0.26], [FOOT + 0.8, FOOT + h], [0.1, 0.12], soft); b.on(f, 'dark', [x - 0.13, x + 0.13], [FOOT + h + 0.02, FOOT + h + 0.3], [0.1, 0.12], soft); }
    b.awning(f, [u[0] - 0.1, u[1] + 0.1], FOOT + 4, 1.7, 'red', 0.5);
  });
  b.mark({ kind: 'name-board', at: [m, FOOT + 4.3, z + 0.3], yaw: 0, size: [5.6, 1.9, 0.3], id: 'canteen@board' }, () => b.box('sign', [m - 2.8, m + 2.8], [FOOT + 4.3, FOOT + 6.2], [z + 0.2, z + 0.5], soft));
}

// ---------------------------------------------------------------- beside the stair: the funicular, and the hooks that take you up
function funicular(b: Build): void {
  const [x0, x1] = BED.x, [z0, z1] = BED.z, m = (x0 + x1) / 2, n = 24, l = (z1 - z0) / n, at = (z: number, up: number, x = m): P3 => [x, bedY(z) + up, z];
  b.mark({ kind: 'goods-line', at: [m, FOOT, z0], yaw: 0, size: [x1 - x0, 35, z1 - z0], id: 'goods-line' }, () => {
    b.beam('slab', at(z0, -0.25), at(z1, -0.25), x1 - x0, 0.5); for (const x of [m - 0.9, m + 0.9]) b.beam('metal', at(z0, 0.1, x), at(z1, 0.1, x), 0.12, 0.2, { soft: true }); for (let z = z0 + 1; z < z1; z += 1.6) b.beam('wood', [m - 1.5, bedY(z) + 0.03, z], [m + 1.5, bedY(z) + 0.03, z], 0.3, 0.1, { soft: true });
    for (let i = 0; i < n; i++) b.box('mass', [X0, S0], [BASE, Math.min(bedY(z0 + i * l), stairY(z0 + i * l)) - 0.5], [z0 + i * l, z0 + (i + 1) * l + 0.01], { soft: true });
  });
  // low walls along both sides, shut at both ends: it is for goods
  b.beam('wall', [x1 + 0.2, bedY(z0) - 0.2, z0], [x1 + 0.2, bedY(z1) - 0.2, z1], 0.4, 1.2); b.beam('wall', [X0 + 0.3, bedY(z0) + 0.1, z0], [X0 + 0.3, bedY(z1) + 0.1, z1], 0.4, 1.2); fence(b, [X0, bedY(z0), z0], [X0, bedY(z1), z1], 14);
  b.beam('slab', [S0 - 0.95, bedY(z0) - 0.3, z0], [S0 - 0.95, bedY(z1) - 0.3, z1], 1.9, 0.3);
  b.box('red', [X0, S0], [FOOT, FOOT + 1.2], [z0 - 0.5, z0]); for (const x of [m - 1, m + 1]) b.box('trim', [x - 0.2, x + 0.2], [FOOT + 0.5, FOOT + 1], [z0 - 0.5, z0 + 0.5], { soft: true });
  b.rail([X0, HEAD, z1 + 0.1], [S0 - 1, HEAD, z1 + 0.1], { shade: 'red' }); b.box('slab', [X0, S0], [bedY(z1) - 1, HEAD], [z1, z1 + 0.4]);
  // the wheel at the top, and the car half way, with melons on it
  b.beam('gold', [m - 0.2, HEAD + 1.9, z1 + 0.5], [m + 0.2, HEAD + 1.9, z1 + 0.5], 2.6, 2.6, { drum: true, soft: true }); b.beam('rail', [m, HEAD + 0.8, z1], at(168, 0.9), 0.06, 0.06, { soft: true });
  b.mark({ kind: 'goods-car', at: [m, bedY(165), 165], yaw: 0, size: [2.8, 2.4, 5], id: 'goods-car' }, () => { b.box('red', [m - 1.4, m + 1.4], [bedY(165) + 0.9, bedY(165) + 1.2], [162.6, 167.4]); b.box('trim', [m - 1.1, m + 1.1], [bedY(163) + 0.2, bedY(165) + 0.9], [162.8, 167.2]); for (const z of [162.7, 167.3]) b.box('red', [m - 1.4, m + 1.4], [bedY(165) + 1.2, bedY(165) + 2.1], [z - 0.06, z + 0.06], { soft: true }); for (let i = 0; i < 6; i++) b.box(i % 2 ? 'plant' : 'wood', [m - 1.2 + (i % 3) * 0.8, m - 0.5 + (i % 3) * 0.8], [bedY(165) + 1.2, bedY(165) + 1.9], [163.2 + (i > 2 ? 1.9 : 0), 164.8 + (i > 2 ? 1.9 : 0)], { soft: true }); });
}
/** from each landing a red pole with a ring at the top of the next flight, and more on the way: up the whole stair without a step */
function hooks(b: Build): void {
  FLIGHTS.forEach(({ z: [a, c], y: [p] }, k) => {
    for (const [i, z] of (k ? [a, (a + c) / 2] : [a, a - 8.7, a - 17.3]).entries()) {
      const y = i ? stairY(z) : p, ring: P3 = [S1 - 0.9, y + 2.4, z - 2.6], land: P3 = [S1 - 1.8, y, z + (i ? 0 : 1.4)];
      b.mark({ kind: 'hook-pole', at: [S1 - 0.35, y, z - 0.4], yaw: 0, size: [1, 4, 3], id: `pole-${k}${i}` }, () => { b.box('red', [S1 - 0.45, S1 - 0.25], [stairY(z - 0.4) - 0.2, y + 3], [z - 0.5, z - 0.3]); b.beam('red', [S1 - 0.35, y + 2.9, z - 0.4], [ring[0], ring[1] + 0.35, ring[2]], 0.14, 0.14, { soft: true }); b.drum('gold', ring[0], [ring[1] - 0.1, ring[1] + 0.3], ring[2], 0.34, { soft: true }); });
      b.hook(`steps-up-${k}${i}`, ring, land);
    }
  });
}
/** red lanterns down the whole stair: one at each side every few steps, and strings of them across */
function lanterns(b: Build): void {
  for (const { z: [a, c] } of FLIGHTS) for (let z = a - 2.2; z > c; z -= 4.6) for (const x of [S0 + 0.2, S1 - 0.2]) { const y = stairY(z); b.box('red', [x - 0.06, x + 0.06], [y - 0.4, y + 3.1], [z - 0.06, z + 0.06], { soft: true }); lantern(b, x, y + 3.5, z); }
  // (none where they would hang across the station's ring, seen from the Foot)
  for (const z of [224, 190]) { const y = stairY(z) + 8, x = (t: number): number => S0 - 0.4 + (S1 - S0 + 0.4) * t, sag = (t: number): number => y - 5 * t * (1 - t); for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8; b.beam('rail', [x(i / 8), sag(i / 8), z], [x((i + 1) / 8), sag((i + 1) / 8), z], 0.04, 0.04, { soft: true }); lantern(b, x(t), sag(t) - 0.6, z, 0.8); } b.box('red', [S0 - 0.5, S0 - 0.34], [stairY(z) - 1, y + 0.2], [z - 0.08, z + 0.08], { soft: true }); }
}
