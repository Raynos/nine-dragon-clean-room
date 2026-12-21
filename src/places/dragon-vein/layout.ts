// Dragon Vein by hand, in grey: one red pipe from the canyon to the sky, a street under it and a stair round its end.
// plan.ts has the numbers and says why.
import { Build, type Face, type P3, type Shade, type Span } from '../build';
import type { PlaceDef } from '../types';
import { BATH, BOX, BRIDGE, CANYON, CORNERS, DIAL, F, FOOT_AT, INNER, LIFE, MARKET, OUT, perches, PIPE_JOIN, RISE, SCAFFOLD, SOUPS, spots, STAGE, STEAM, STREET, TUNNEL, UNDER, VEIN, VENTS, WARM, WELL, WIDE, YARD } from './plan';

const X = (at: number, out: 1 | -1): Face => ({ along: 'x', at, out }), Z = (at: number, out: 1 | -1): Face => ({ along: 'z', at, out }), soft = { soft: true } as const;
const [X0, X1] = YARD.x, [Z0, Z1] = YARD.z, [S0] = STREET.x, [N, M] = STREET.z, [W0, W1] = WELL.x, [WN, WS] = WELL.z, TOP = VEIN.top;

/** `people`: grey figures on the places of plan.ts LIFE, for a picture. The game has real ones */
export function buildVein(o: { people?: boolean } = {}): Build {
  const b = new Build();
  holds(b); floors(b); canyon(b); yard(b); street(b); well(b); stair(b); tunnel(b); vein(b); stage(b); bath(b); warm(b); lights(b); days(b);
  if (o.people) for (const s of LIFE.spots) b.folk(s.at[0], s.at[1], s.at[2], s.doing === 'sit');
  return b;
}
export { spots, UNDER };
export const place: PlaceDef = {
  id: 'dragon-vein', name: 'Dragon Vein', zh: '龍脈',
  box: { min: [BOX.x[0], 182, BOX.z[0]], max: [BOX.x[1], 245, BOX.z[1]] }, build: () => buildVein(),
  spawn: { at: [PIPE_JOIN.at[0], F, 14], yaw: 0 }, spots, perches, under: UNDER, stages: { 'plumb-line': { foot: [-121, F, -19.6], up: 0 } },
  roads: [
    { id: 'pipe-bridge', name: 'The Pipe Bridge', path: [[-113, F, 16], [-113, F, 1]], wide: 6 },
    { id: 'trunk-street', name: 'Trunk Street', path: [[-113, F, 1], [-125, F, STREET.mid], [-160, F, STREET.mid], [-170, F, STREET.mid]], wide: 12 },
    { id: 'well-stair', name: 'The Well Stair', path: [[-170, F, STREET.mid], [-168, F, -4], [-180, F, 7.6], FOOT_AT, ...CORNERS, [OUT[0], MARKET, OUT[2]]], wide: WIDE },
    { id: 'gas-main', name: 'The Gas Main', path: [CORNERS[0], [CORNERS[0][0], TOP, -26], [-125, TOP, -26]], wide: 6 },
  ],
  courts: [{ id: 'gauge-yard', name: 'The Gauge Yard', y: F, poly: [[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]] }, { id: 'vein-foot', name: 'The foot of the Well', y: F, poly: [[W0, WELL.north], [W1, WELL.north], [W1, WS], [W0, WS]] }],
};

// ---------------------------------------------------------------- small things
/** a wall for the body only: the edge of what is built */
const fence = (b: Build, p: P3, q: P3, high = 16): void => b.beam('mass', [p[0], p[1] + high / 2, p[2]], [q[0], q[1] + high / 2, q[2]], 0.3, high, { ghost: true });
/** a wall of homes by the metre: nothing that sticks out of it under `flat`, where a way runs along it */
const FLAT = ['sLscs', 'LscsL', 'csLss', 'sLLsc'], LIVED = ['wBwPw', 'PwLwB', 'BwCwP', 'wLwBw', 'XwPwS'];
function wall(b: Build, f: Face, u: Span, y: Span, seed: number, o: { flat?: number; shade?: Shade; foot?: string } = {}): void {
  const long = u[1] - u[0], high = y[1] - y[0], n = Math.max(1, Math.round(high / 3.6)), bays = Math.max(1, Math.round(long / 3.4)), h = high / n;
  const rows = Array.from({ length: n }, (_, k) => { const y0 = y[0] + (n - 1 - k) * h, set = y0 < (o.flat ?? y[0]) ? FLAT : LIVED, p = k === n - 1 && o.foot ? o.foot : set[(k + seed) % set.length]; return Array.from({ length: bays }, (_, i) => p[(i + k * 2) % p.length]).join(''); });
  b.homes(f, u, y[0], rows, { back: 0.7, to: y[1], seed, shade: o.shade, tint: 'amber', pipes: long > 8 });
}
/** a big red pipe between two points, with a collar every `gap` metres. `bare`: an end that goes into another pipe has none: it would stick out of that one's side */
function pipe(b: Build, p: P3, q: P3, r: number, gap = 8, { bare = [], ...how }: { soft?: boolean; bare?: readonly (0 | 1)[] } = {}): void {
  b.beam('red', p, q, 2 * r, 2 * r, { drum: true, ...how }); const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), n = Math.max(1, Math.round(l / gap)), at = (t: number): P3 => [0, 1, 2].map((k) => p[k] + ((q[k] - p[k]) * t) / l) as unknown as P3;
  for (let i = bare.includes(0) ? 1 : 0; i <= n - (bare.includes(1) ? 1 : 0); i++) { const t = Math.min(l - 0.35, Math.max(0.35, (i / n) * l)); b.beam('trim', at(t - 0.35), at(t + 0.35), 2 * r + 0.5, 2 * r + 0.5, { drum: true, soft: true }); }
}
/** a lamp on a red post, beside the way on */
function post(b: Build, x: number, z: number, y = F): void { b.box('red', [x - 0.12, x + 0.12], [y, y + 3.2], [z - 0.12, z + 0.12]); b.box('glow', [x - 0.28, x + 0.28], [y + 3.2, y + 3.9], [z - 0.28, z + 0.28], { soft: true, veil: true }); b.box('red', [x - 0.42, x + 0.42], [y + 3.9, y + 4.05], [z - 0.42, z + 0.42], soft); }
/** a red hand wheel on its stem: the middle of it, which way it looks */
function wheel(b: Build, at: P3, out: readonly [number, number], r: number, id: string): void {
  const [x, y, z] = at, p = (u: number, v: number, w: number): P3 => [x + out[0] * w - out[1] * u, y + v, z + out[1] * w + out[0] * u];
  b.mark({ kind: 'valve-wheel', at, yaw: Math.atan2(out[0], out[1]), size: [2 * r, 2 * r, 0.8], id }, () => {
    b.beam('gold', p(0, 0, -0.9), p(0, 0, 0.16), 0.5, 0.5, { drum: true, soft: true }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI, c = ((i + 1) / 12) * 2 * Math.PI; b.beam('red', p(Math.cos(a) * r, Math.sin(a) * r, 0), p(Math.cos(c) * r, Math.sin(c) * r, 0), 0.2 * r, 0.2 * r, soft); if (i % 2 === 0) b.beam('red', p(0, 0, 0), p(Math.cos(a) * r, Math.sin(a) * r, 0), 0.12 * r, 0.12 * r, soft); }
    b.beam('wall', p(-r, 0, -0.1), p(r, 0, -0.1), 0.3, 2 * r, { ghost: true });
  });
}
/** a counter along a wall's face, under a cloth */
function counter(b: Build, f: Face, u: Span, y: number, kind: string, cloth: Shade, out = 2.2): void {
  b.mark({ kind, at: f.along === 'x' ? [(u[0] + u[1]) / 2, y, f.at] : [f.at, y, (u[0] + u[1]) / 2], yaw: f.along === 'x' ? (f.out > 0 ? 0 : Math.PI) : (f.out * Math.PI) / 2, size: [u[1] - u[0], 4, 2.4], id: kind }, () => {
    b.on(f, 'wood', u, [y, y + 0.95], [out - 0.8, out]); for (let i = 0, n = Math.round((u[1] - u[0]) / 0.9); i < n; i++) b.on(f, (['metal', 'red', 'cloth', 'plant'] as const)[(i * 3) % 4], [u[0] + 0.1 + i * 0.9, u[0] + 0.7 + i * 0.9], [y + 0.95, y + 1.2 + (i % 3) * 0.1], [out - 0.7, out - 0.15], soft);
    b.awning(f, [u[0] - 0.3, u[1] + 0.3], y + 3.4, out + 0.8, cloth, 0.6); b.on(f, 'sign', [u[0] + 0.3, u[1] - 0.3], [y + 3.5, y + 4.5], [0.02, 0.25], soft);
    for (const t of [0.25, 0.75]) { const m = u[0] + (u[1] - u[0]) * t, w = f.at + f.out * (out - 0.2); b.bulb(f.along === 'x' ? m : w, y + 2.3, f.along === 'x' ? w : m, y + 2.9); }
  });
}
/** a rail along x with one place knee high in it, for a hold */
function low(b: Build, x: Span, at: number, y: number, z: number, shade: Shade): void { b.rail([x[0], y, z], [at - 0.8, y, z], { shade }); b.rail([at - 0.8, y, z], [at + 0.8, y, z], { shade: 'ochre', high: 0.62 }); b.rail([at + 0.8, y, z], [x[1], y, z], { shade }); }
function holds(b: Build): void {
  // up on to the houses' roof; from the foot of the climb to the pipe's own top; and back up to the stage from the yard
  b.lip('vein-roof', [-147.4, STREET.roof, N + 0.2], [0, -1], 1);
  // (up there the rail is only lower at a hold, knee high, so that nobody runs out through it; the hook carries you over)
  for (const [id, x, z] of [['vein-top', -157, VEIN.side[1]], ['vein-stage', -129.6, STAGE.z[1]]] as const) b.hook(id, [x, TOP + 0.8, z + 0.6], [x, TOP + 0.35, z - 1.8]);
}

// ---------------------------------------------------------------- the one level
function floors(b: Build): void {
  b.plate('floor', [X0 - 0.2, X1], F, [Z0, Z1], 1.2); b.plate('floor', [S0 - 0.2, X0], F, [N, M], 1.2); b.plate('floor', [W0, W1], F, [WELL.north, WS], 1.2);
  b.box('mass', [W0, X1], [182, F - 1.2], [Z0, Z1], soft);
  // the way on, in pale stone: from the gate to the Dial, and down the street into the light
  b.box('pale', [-115.4, -110.6], [F, F + 0.03], [-11.6, Z1], soft); b.box('pale', [W1 - 4, -110.6], [F, F + 0.03], [-16.4, -11.6], soft); b.box('gold', [-127.4, -122.6], [F, F + 0.034], [-21.4, -21.2], soft);
  for (let x = W1; x < X0; x += 5) b.box('slab', [x - 0.05, x + 0.05], [F + 0.03, F + 0.04], [-16.4, -11.6], soft);
}

// ---------------------------------------------------------------- the canyon and the bridge, in the daylight
function canyon(b: Build): void {
  const { x: [c0, c1], floor, top, pipes } = CANYON, [b0, b1] = BRIDGE.x, [z0, z1] = BRIDGE.z, [g0, gy] = YARD.open;
  b.box('slab', [c0, c1], [floor - 0.5, floor], [z0, z1], soft);
  b.plate('floor', [b0, b1], F, [z0 - 0.1, z1 + 0.1], 0.9); for (const z of [7.5, 14]) b.box('slab', [b0 + 0.6, b1 - 0.6], [floor, F - 0.9], [z - 0.5, z + 0.5], soft); for (const x of [b0 + 0.06, b1 - 0.06]) { b.rail([x, F, z0], [x, F, z1], { shade: 'red' }); b.box('red', [x - 0.25, x + 0.25], [F - 0.9, F - 0.3], [z0, z1], soft); fence(b, [x, F, z0], [x, F, z1]); }
  // the three that go on down to the Furnace, beside it
  for (const [x, r] of pipes) pipe(b, [x, floor, 10], [x, top + 21, 10], r, 12, soft);
  // the far wall, with the yard open in it, and the two ends
  wall(b, X(z0, 1), [X1, c1], [floor, top], 901, { shade: 'ochre' }); wall(b, X(z0, 1), [c0, X1], [gy, top], 902, { shade: 'blush' }); wall(b, X(z0, 1), [c0, X1], [floor, F - 1.2], 903, { shade: 'wall' });
  wall(b, Z(c0, 1), [z0, z1], [floor, top], 904, { shade: 'mint' }); wall(b, Z(c1, -1), [z0, z1], [floor, top], 905, { shade: 'wall' });
  // the Pipe Gate: high enough that the Dial stands in it, seen from the bridge; the name of the place over its beam
  b.mark({ kind: 'pipe-gate', at: [-113, F, z0 - 0.4], yaw: 0, size: [9, 12, 1.2], id: 'pipe-gate' }, () => {
    for (const x of [b0 - 0.7, b1 + 0.7]) { b.box('red', [x - 0.45, x + 0.45], [F, F + 9.6], [z0 - 1, z0 - 0.1]); b.box('slab', [x - 0.6, x + 0.6], [F, F + 0.8], [z0 - 1.1, z0]); b.box('glow', [x - 0.35, x + 0.35], [F + 4.4, F + 5.2], [z0 - 0.05, z0 + 0.5], soft); }
    b.box('red', [b0 - 1.6, b1 + 1.6], [F + 9.6, F + 10.2], [z0 - 0.9, z0 - 0.2], soft); b.box('sign', [-115.6, -110.4], [F + 10.2, F + 12], [z0 - 0.5, z0 - 0.2], soft);
  });
  b.rail([g0, F, z0 - 0.06], [b0 - 0.3, F, z0 - 0.06], { shade: 'red' }); fence(b, [g0, F, z0], [b0 - 0.3, F, z0], 19); b.rail([b1 + 0.3, F, z0 - 0.06], [X1, F, z0 - 0.06], { shade: 'red' }); fence(b, [b1 + 0.3, F, z0], [X1, F, z0], 19);
}

// ---------------------------------------------------------------- the gauge yard
function yard(b: Build): void {
  const { lid, open: [g0, gy] } = YARD;
  wall(b, X(Z0, 1), [X0, X1], [F, lid], 911, { shade: 'wall', foot: 'wsw' }); b.box('slab', [X0 - 0.5, X1 + 0.5], [lid, lid + 0.8], [Z0 - 0.5, Z1 + 0.5]);
  // east: homes, and the bath under them
  wall(b, Z(X1, -1), [Z0, BATH.z[0]], [F, lid], 912, { shade: 'ochre', flat: F + 4 }); wall(b, Z(X1, -1), [BATH.z[1], Z1], [F, lid], 913, { shade: 'ochre', foot: 'wTw' }); wall(b, Z(X1, -1), BATH.z, [F + 4.6, lid], 914, { shade: 'ochre' });
  // west: the street comes out of it, and the Vein over the street's houses
  wall(b, Z(X0, 1), [Z0, M], [STREET.lid, lid], 915, { shade: 'mint' }); wall(b, Z(X0, 1), [M, Z1], [F, lid], 916, { shade: 'mint', flat: F + 5, foot: 'wTsw' });
  // south: the wall beside the opening, and the inside of the wall over it
  wall(b, X(Z1, -1), [X0, g0], [F, lid], 917, { shade: 'pale', flat: F + 4 }); wall(b, X(Z1 - 0.8, -1), [g0, X1], [gy, lid], 918, { shade: 'pale' }); b.box('red', [g0, X1], [gy - 0.7, gy], [Z1 - 1.5, Z1], soft);
  // upright trunks at its corners, up into the dark
  for (const [x, z, r] of [[-108, -20.4, 1.4], [-108, -5.4, 1.4]] as const) pipe(b, [x, F, z], [x, lid, z], r, 7);
  for (const [y, z] of [[214, -3], [217.5, -13]] as const) pipe(b, [X0, y, z], [X1, y, z], 1.1, 9, soft);
  // tea on a boiler, where the gasmen mend things
  counter(b, Z(X0, 1), [-12.6 + 5.2, -2.6], F, 'gasmen', 'red', 2.4); b.drum('red', -131, [F, F + 0.8], -2.6, 0.9); b.drum('trim', -131, [F + 0.8, F + 0.86], -2.6, 1, soft); for (const [u, v] of [[1.5, 0], [0, 1.5], [0, -1.5]]) b.stool(-131 + u, F, -2.6 + v);
  b.mark({ kind: 'cart', at: [-121, F, 0.8], yaw: 0, size: [1.6, 2, 1], id: 'chestnuts' }, () => { b.box('red', [-121.1, -120.3], [F, F + 0.9], [0.2, 1.8]); b.drum('ember', -120.7, [F + 0.9, F + 1], 1, 0.36, soft); b.box('ochre', [-121.5, -119.8], [F + 2.3, F + 2.4], [0, 2], soft); for (const z of [0.3, 1.7]) b.box('trim', [-120.74, -120.66], [F + 0.9, F + 2.3], [z - 0.04, z + 0.04], soft); });
  // the split pipe in the corner, and its wheel
  pipe(b, [-134.4, F, 2], [-134.4, 200, 2], 1.1, 6); b.beam('dark', [-133.4, F + 2.6, 1.2], [-133.2, F + 4.8, 1.4], 0.14, 0.3, soft); wheel(b, [-133, F + 1.4, 1], [0.5, -0.87], 0.75, 'bath-wheel');
  // the fresh crack: from the foot of the trunk across the floor
  const crack: P3[] = [[-124.2, F, -27.6], [-123.4, F, -25.2], [-124.4, F, -23], [-123, F, -20.8], [-123.6, F, -18.9]]; for (let i = 0; i + 1 < crack.length; i++) b.beam('dark', [crack[i][0], F + 0.02, crack[i][2]], [crack[i + 1][0], F + 0.02, crack[i + 1][2]], 0.3 - i * 0.05, 0.03, soft);
  b.mark({ kind: 'plumb-line', at: [-122, F, -19.4], yaw: 0, size: [2, 3.4, 2], id: 'plumb-line' }, () => { for (const [u, v] of [[-0.9, -0.6], [0.9, -0.6], [0, 1]]) b.beam('wood', [-121 + u, F, -19.6 + v], [-121, F + 3.2, -19.6], 0.12, 0.12, soft); b.box('rail', [-121.02, -120.98], [F + 0.7, F + 3.2], [-19.62, -19.58], soft); b.drum('gold', -121, [F + 0.35, F + 0.75], -19.6, 0.16, soft); });
}

// ---------------------------------------------------------------- Trunk Street
function street(b: Build): void {
  const { lid, roof } = STREET;
  b.box('slab', [S0, X0], [lid, lid + 0.8], [Z0 - 0.5, M + 0.5]); b.beams('x', [S0, X0], [Z0, M], lid, 6, 0.9, 0.6);
  // the houses that carry the Vein: one storey and a roof
  b.box('mass', [S0 + 0.2, X0 - 0.2], [F, roof - 0.2], [Z0, N - 0.7]); b.homes(X(N, 1), [S0, X0], F, ['TDwTDwT'], { back: 0.7, to: roof - 0.2, seed: 921, tint: 'amber', shade: 'ochre', pipes: false }); b.box('metal', [S0, X0], [roof - 0.2, roof], [Z0, N + 0.3]); b.homes(Z(S0, -1), [Z0, N], F, ['wDw'], { back: 0.2, to: roof - 0.2, seed: 922, shade: 'ochre' }); b.homes(Z(X0, 1), [Z0, N], F, ['wDW'], { back: 0.2, to: roof - 0.2, seed: 928, shade: 'ochre' });
  b.rail([S0 + 0.1, roof, N + 0.2], [X0, roof, N + 0.2]); b.rail([S0 + 0.06, roof, N], [S0 + 0.06, roof, N - 2.4]); b.rail([X0 - 0.06, roof, N], [X0 - 0.06, roof, N - 2.4]);
  wall(b, X(Z0, 1), [S0, X0], [roof, lid], 923, { shade: 'wall', flat: lid });
  // the south side, and Warm Row under it
  const [a, c] = WARM.x; wall(b, X(M, -1), [S0, a], [F, lid], 924, { shade: 'blush', foot: 'wTw' }); wall(b, X(M, -1), [c, X0], [F, lid], 925, { shade: 'mint', foot: 'TDw' }); wall(b, X(M, -1), WARM.x, [F + 4.8, lid], 926, { shade: 'pale' });
  for (const [i, x] of [-152, -146, -139].entries()) b.washing([x, F + 15.4 - (i % 2), N - 1], [x + 1, F + 14.8 + (i % 2), M + 0.2], 5, 927 + i); // (over the sign at the street's end)
  b.mark({ kind: 'shrine', at: [-158.6, F, M - 0.4], yaw: Math.PI, size: [1.2, 1.9, 0.7], id: 'pipe-shrine' }, () => { b.box('red', [-159.2, -158], [F, F + 0.9], [M - 0.7, M]); b.box('gold', [-159, -158.2], [F + 0.9, F + 1.6], [M - 0.3, M], soft); b.box('red', [-159.3, -157.9], [F + 1.6, F + 1.75], [M - 0.75, M], soft); b.box('ember', [-158.75, -158.45], [F + 0.9, F + 1.05], [M - 0.6, M - 0.4], soft); });
  wheel(b, [-139.4, F + 1.9, N + 1.1], [0.5, 0.866], 1.15, 'wheel-first'); pipe(b, [-139.6, F, N + 0.2], [-139.6, F + 5.4, N + 0.2], 0.5, 3); 
}
function warm(b: Build): void {
  const [x0, x1] = WARM.x, [, z1] = WARM.z; b.plate('floor', WARM.x, F, [M - 0.02, z1], 1.2); b.box('slab', WARM.x, [F + 4.8, F + 5.4], [M - 0.7, z1 + 0.5]);
  wall(b, X(z1, -1), WARM.x, [F, F + 4.8], 931, { shade: 'pale', flat: F + 9, foot: 'wWw' }); wall(b, Z(x0, 1), [M + 0.7, z1], [F, F + 4.8], 932, { shade: 'ochre', flat: F + 9 }); wall(b, Z(x1, -1), [M + 0.7, z1], [F, F + 4.8], 933, { shade: 'ochre', flat: F + 9 });
  counter(b, X(z1, -1), [-152.6, -148], F, 'warm-soup', 'red', 2.2); for (const [x, z] of SOUPS) b.table(x, F, z); b.box('wood', [x0, x0 + 1.6], [F, F + 0.5], [-2.3, 0.1]); b.box('cloth', [x0, x0 + 1.5], [F + 0.5, F + 0.62], [-2.2, 0], soft); b.pot(-143.7, F, 0.2, 1.3);
}
function bath(b: Build): void {
  const [, x1] = BATH.x, [z0, z1] = BATH.z; b.plate('floor', [X1 - 0.02, x1], F, BATH.z, 1.2); b.box('slab', [X1 + 0.7, x1 + 0.5], [F + 4.6, F + 5.2], [z0 - 0.5, z1 + 0.5]);
  wall(b, Z(x1, -1), BATH.z, [F, F + 4.6], 941, { shade: 'blush', flat: F + 9 }); wall(b, X(z0, 1), [X1 + 0.7, x1], [F, F + 4.6], 942, { shade: 'pale', flat: F + 9 }); wall(b, X(z1, -1), [X1 + 0.7, x1], [F, F + 4.6], 943, { shade: 'pale', flat: F + 9 });
  b.mark({ kind: 'bath', at: [-99.6, F, -13], yaw: -Math.PI / 2, size: [3, 1.2, 3], id: 'bath' }, () => { b.drum('wood', -99.6, [F, F + 1], -13, 1.4); b.drum('cold', -99.6, [F + 1, F + 1.04], -13, 1.25, soft); b.drum('ember', -99.6, [F + 0.02, F + 0.2], -13, 1.46, soft); pipe(b, [-98.2, F, -16.4], [-98.2, F + 4.6, -16.4], 0.35, 2); b.box('wood', [-102.6, -101.6], [F, F + 0.46], [-17.2, -15.6]); });
  b.washing([-105.4, F + 3.6, -17], [-97.6, F + 3.6, -17], 5, 944); b.bulb(-101.6, F + 3, -13, F + 4.6); b.box('glow', [X1 - 0.5, X1 - 0.1], [F + 3.6, F + 4.6], [z0 + 0.3, z0 + 1.3], soft);
}

// ---------------------------------------------------------------- the Vein itself
function vein(b: Build): void {
  const { r, y, z, x: [x0, x1], up: [ux, uz], side: [p, q] } = VEIN;
  b.mark({ kind: 'dragon-vein', at: [(x0 + x1) / 2, y - r, z], yaw: 0, size: [x1 - x0, 2 * r, 2 * r], id: 'the-vein' }, () => {
    pipe(b, [x0 - r * 0.7, y, z], [x1, y, z], r, 9.6, { bare: [0] }); pipe(b, [ux, y, z - r * 0.7], [ux, y, uz], r, 9, { bare: [0, 1] }); b.beam('trim', [ux, y, uz - r - 0.7], [ux, y, uz - r], 2 * r + 0.5, 2 * r + 0.5, { drum: true, soft: true }); pipe(b, [ux, F, uz], [ux, MARKET - 4, uz], r - 0.4, 12); b.drum('trim', ux, [MARKET - 4, MARKET - 3.4], uz, r, soft);
    // it comes down out of the trunk the Dial is on
    pipe(b, [DIAL.at[0], F, -32], [DIAL.at[0], YARD.lid, -32], 3.4, 9); pipe(b, [x1 - 2.4, y - 2.6, z], [x1 - 2.4, F, z], 1.5, 4);
  });
  // the flat on its top: red planks from the Well to the stage, with rails
  b.plate('red', [W0, STAGE.x[0] + 0.02], TOP, [p, q], 0.5); for (let x = W1; x < STAGE.x[0]; x += 4) b.box('trim', [x - 0.06, x + 0.06], [TOP, TOP + 0.03], [p, q], soft);
  low(b, [CORNERS[0][0] + WIDE / 2, STAGE.x[0]], -157, TOP, q, 'trim'); b.rail([W0, TOP, p], [STAGE.x[0], TOP, p], { shade: 'trim' });
  // (and from the first corner of the Well stair a ramp on to it)
  b.ramp('z', WN, q - 0.1, F + RISE, TOP, [W0, INNER.x[0]], 0.5); b.rail([INNER.x[0], F + RISE, WN], [INNER.x[0], TOP, q], { shade: 'trim' });
  b.beam('gold', [ux + r - 0.5, F + 2.3, uz], [ux + r + 0.05, F + 2.3, uz], 3.9, 3.9, { drum: true, soft: true }); wheel(b, [ux + r + 0.5, F + 2.3, uz], [1, 0], 1.7, 'wheel-second');
}
function stage(b: Build): void {
  const { x: [x0, x1], z: [z0, z1] } = STAGE, [dx, dy, dz] = DIAL.at, r = DIAL.r;
  b.plate('metal', [x0, x1], TOP, [z0, z1], 0.5); for (const x of [x0 + 0.5, x1 - 0.5]) b.beam('red', [x, F + 6, VEIN.z + VEIN.r], [x, TOP - 0.5, z1 - 0.4], 0.3, 0.3, soft);
  low(b, [x0, x1], -129.6, TOP, z1 - 0.06, 'red'); b.rail([x0 + 0.06, TOP, VEIN.side[1]], [x0 + 0.06, TOP, z1], { shade: 'red' }); b.rail([x1 - 0.06, TOP, SCAFFOLD.z[1]], [x1 - 0.06, TOP, z1], { shade: 'red' }); b.rail([x1 - 0.06, TOP, z0], [x1 - 0.06, TOP, SCAFFOLD.z[0]], { shade: 'red' });
  b.mark({ kind: 'dial', at: [dx, dy, dz], yaw: 0, size: [2 * r, 2 * r, 1], id: 'the-dial' }, () => {
    const k = r / 4; b.beam('gold', [dx, dy, dz - 0.5], [dx, dy, dz], 2 * r, 2 * r, { drum: true }); b.beam('sign', [dx, dy, dz], [dx, dy, dz + 0.1], 2 * r - 1, 2 * r - 1, { drum: true, soft: true }); b.beam('red', [dx - 0.5 * k, dy - 0.5 * k, dz + 0.2], [dx + 2.1 * k, dy + 2 * k, dz + 0.2], 0.34 * k, 0.1, soft); b.beam('trim', [dx, dy, dz + 0.1], [dx, dy, dz + 0.35], 0.9 * k, 0.9 * k, { drum: true, soft: true });
    for (let i = 0; i <= 10; i++) { const a = -Math.PI / 4 + (i / 10) * 1.5 * Math.PI, c = Math.cos(a), s = Math.sin(a); b.beam(i > 7 ? 'red' : 'dark', [dx - c * 2.7 * k, dy + s * 2.7 * k, dz + 0.14], [dx - c * 3.3 * k, dy + s * 3.3 * k, dz + 0.14], 0.18 * k, 0.06, soft); }
  });
  b.mark({ kind: 'bulbs', at: [dx, dy, dz + 0.1], yaw: 0, size: [2 * r, 2 * r, 0.3], id: 'the-dial@bulbs' }, () => {
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * Math.PI, x = dx + Math.cos(a) * (r - 0.25), y = dy + Math.sin(a) * (r - 0.25); b.box('lamp', [x - 0.17, x + 0.17], [y - 0.17, y + 0.17], [dz, dz + 0.3], soft); }
  });
  for (const [i, [x, z]] of VENTS.entries()) b.mark({ kind: 'steam', at: [x, F, z], yaw: 0, size: [2.8, 8, 2.8], id: `yard-steam ${i}` }, () => { b.drum('trim', x, [F, F + 0.1], z, 1.4, soft); b.drum('cold', x, [F + 0.1, F + 0.13], z, 1.1, soft); });
  // (where it goes down: a lit edge between two lamps)
  for (const s of SCAFFOLD.z) post(b, x1 - 0.5, s + (s < -25 ? -0.3 : 0.3), TOP); b.box('gold', [x1 - 0.5, x1 - 0.1], [TOP, TOP + 0.03], SCAFFOLD.z, soft);
  // Ma's scaffold: from the stage down to the yard, a jump at a time, and as easily up
  const { x, z, step } = SCAFFOLD; for (let i = 0; i < 3; i++) { const y = TOP - step * (i + 1); b.plate('wood', [x[i], x[i + 1]], y, z, 0.2); for (const u of [x[i] + 0.1, x[i + 1] - 0.1]) for (const v of z) b.box('red', [u - 0.07, u + 0.07], [F, y - 0.2], [v - 0.07, v + 0.07], soft); b.box('ochre', [x[i], x[i + 1]], [y, y + 0.03], [z[1] - 0.2, z[1]], soft); b.bulb((x[i] + x[i + 1]) / 2, y - 0.6, z[1], y - 0.2); }
}

// ---------------------------------------------------------------- the Well, open to the sky
function well(b: Build): void {
  const [, n, e, s] = CORNERS, hall = WELL.hall, far = INNER, top = 246, sky = MARKET - 1.6;
  // west: the first flight goes up along it. North: over the hall the Vein comes in by
  wall(b, Z(W0, 1), [WELL.north, WN], [F, hall], 951, { shade: 'wall', flat: hall }); wall(b, Z(W0, 1), [WN, WS], [F, top], 952, { shade: 'wall', flat: F + RISE + 5 });
  wall(b, X(WELL.north, 1), [W0, W1], [F, hall], 953, { shade: 'ochre', flat: hall }); b.box('slab', [W0, W1], [hall, STREET.lid + 0.8], [WELL.north - 0.5, WN]); wall(b, X(WN, 1), [W0, W1], [hall, sky], 954, { shade: 'blush', flat: n[1] + 5 });
  // east: over the street's mouth, with a room cut in it at two corners
  wall(b, Z(W1, -1), [M, WS], [F, STREET.lid], 955, { shade: 'mint', foot: 'wws' }); wall(b, Z(W1, -1), [WN, far.z[0]], [STREET.lid, n[1]], 956, { shade: 'ochre', flat: 300 }); wall(b, Z(W1, -1), [WN, far.z[0]], [n[1] + 4, sky], 957, { shade: 'ochre' });
  wall(b, Z(W1, -1), [far.z[0], far.z[1]], [STREET.lid, sky], 958, { shade: 'ochre', flat: e[1] + 5 }); wall(b, Z(W1, -1), [far.z[1], WS], [STREET.lid, e[1]], 959, { shade: 'ochre', flat: 300 }); wall(b, Z(W1, -1), [far.z[1], WS], [e[1] + 4, sky], 960, { shade: 'ochre' });
  for (const [y, z, seed] of [[n[1], [WN, far.z[0]], 961], [e[1], [far.z[1], WS], 963]] as [number, Span, number][]) {
    b.plate('floor', [W1 - 0.02, W1 + 3.4], y, z, 0.6); b.box('slab', [W1 + 0.7, W1 + 3.6], [y + 4, y + 4.5], z); b.homes(Z(W1 + 3.4, -1), z, y, ['wWw'], { back: 0.3, to: y + 4, seed, shade: 'pale', pipes: false }); for (const q of z) b.box('wall', [W1, W1 + 3.4], [y, y + 4], [q - (q === z[0] ? 0.4 : 0), q + (q === z[0] ? 0 : 0.4)]);
    b.box('wood', [W1 + 1, W1 + 1.6], [y, y + 0.95], [z[0] + 0.5, z[1] - 0.5]); b.bulb(W1 + 0.8, y + 2.7, (z[0] + z[1]) / 2, y + 4); b.box('sign', [W1 - 0.1, W1 + 0.05], [y + 4.1, y + 5], [z[0] + 0.6, z[1] - 0.6], soft);
  }
  for (let i = 0; i < 4; i++) { b.box('gold', [W1 - 0.5, W1 - 0.1], [n[1] + 3.1 - (i % 2) * 0.6, n[1] + 3.6 - (i % 2) * 0.6], [WN + 0.6 + i * 1.1, WN + 1.1 + i * 1.1], soft); }
  // south: the fourth flight goes up along it, to the door of the tunnel
  wall(b, X(WS, -1), [far.x[0], W1], [F, top], 964, { shade: 'pale', flat: 300, foot: 'wsws' }); wall(b, X(WS, -1), [W0, far.x[0]], [F, s[1]], 965, { shade: 'pale', flat: 300 });
  // the vent, and the steam that lifts a glide
  const [vx, vz] = STEAM.at; b.mark({ kind: 'steam', at: [vx, F, vz], yaw: 0, size: [8, 70, 8], id: 'vein-steam' }, () => { b.drum('trim', vx, [F, F + 0.12], vz, 4.2, soft); b.drum('cold', vx, [F + 0.12, F + 0.15], vz, 3.4, soft); for (const u of [-2, -0.7, 0.7, 2]) b.box('trim', [vx - 3.6, vx + 3.6], [F + 0.15, F + 0.2], [vz + u - 0.1, vz + u + 0.1], soft); });
  b.updrafts.push({ x: vx, z: vz, r: STEAM.r, y0: STEAM.y[0], y1: STEAM.y[1], lift: 9, keeps: STEAM.keeps });
  // dominoes under the bend, and up on the pipe the man who oils it
  b.table(-184, F, -27); b.bulb(-184, F + 3, -27, F + 5); counter(b, Z(W0, 1), [-28.6, -24.8], TOP, 'oiler', 'ochre', 2);
  // the condensers, along the east and the south side
  for (const z of [-4.6, 4.6]) { b.box('metal', [W1 - 2.6, W1], [F, F + 2.6], [z - 1.8, z + 1.8]); b.drum('ember', W1 - 2.62, [F + 0.4, F + 1], z, 0.5, soft); b.drum('trim', W1 - 1.3, [F + 2.6, F + 4], z, 0.8, soft); }
  for (const x of [-178, -172.4, -166.8]) { b.box('metal', [x - 1.9, x + 1.9], [F, F + 2.2], [WS - 1.7, WS]); b.drum('red', x, [F + 2.2, F + 3.1], WS - 0.9, 0.7, soft); }
}
/** One of the signs of the way up to daylight: where it goes (the trains) and which way, in a frame of white light. They hang at every turn
 *  from the yard to the Market and nowhere else. `face`: the way it looks; the arrow is as its reader sees it, on its own side of the words */
function day(b: Build, id: string, [x, y, z]: P3, [nx, nz]: readonly [number, number], w: number, arrow: 'on' | 'left' | 'right'): void {
  const h = w / 2.45, side = arrow === 'left' ? -1 : 1, rx = nz, rz = -nx, at = (r: number, u: number, out: number): P3 => [x + rx * r + nx * out, y + u, z + rz * r + nz * out], s = h * 0.3, t = h * 0.12;
  const a = side * (w / 2 - h / 2), m = -side * (h / 2), half = (w - h) / 2, e = h * 0.06;
  b.mark({ kind: 'day-sign', at: [x, y - h / 2, z], yaw: Math.atan2(nx, nz), size: [w, h, 0.4], id }, () => {
    b.beam('trim', at(-w / 2, 0, -0.12), at(w / 2, 0, -0.12), 0.14, h, soft); b.beam('red', at(a - h / 2, 0, 0), at(a + h / 2, 0, 0), 0.12, h, soft);
    for (const v of [-1, 1]) { b.beam('tube', at(-w / 2 - e, v * (h / 2 + e / 2), 0), at(w / 2 + e, v * (h / 2 + e / 2), 0), 0.16, e, soft); b.beam('tube', at(v * (w / 2 + e / 2), -h / 2, 0), at(v * (w / 2 + e / 2), h / 2, 0), e, 0.16, soft); }
    const [tip, tail, p, q]: [number, number][] = arrow === 'on' ? [[a, s], [a, -s], [a - s * 0.8, s * 0.1], [a + s * 0.8, s * 0.1]] : [[a + side * s, 0], [a - side * s, 0], [a + side * s * 0.1, s * 0.8], [a + side * s * 0.1, -s * 0.8]];
    for (const from of [tail, p, q]) b.beam('tube', at(from[0], from[1], 0.09), at(tip[0], tip[1], 0.09), t, t, soft);
  });
  b.mark({ kind: 'name-board', at: at(m, -h / 2, 0), yaw: Math.atan2(nx, nz), size: [2 * half, h, 0.2], id: `trains@${id}` }, () => b.beam('sign', at(m - half, 0, 0), at(m + half, 0, 0), 0.12, h, soft));
}
/** where they hang: beside the street's mouth in the yard, over the tea, at the street's end, at the foot of the stair and at each of its corners */
function days(b: Build): void {
  const [c0, c1, c2, c3] = CORNERS, x0 = W0, up = 3.5;
  day(b, 'day-yard', [X0 + 1.5, F + 6.4, M + 3.6], [1, 0], 6, 'right'); day(b, 'day-street', [S0 + 0.4, F + 11, (N + M) / 2], [1, 0], 7, 'on');
  day(b, 'day-foot', [FOOT_AT[0], F + 5.2, INNER.z[1] + 0.5], [0, 1], 3.8, 'on'); day(b, 'day-foot', [W0 + 0.4, F + 3.4, WS - 2.3], [1, 0], 3.2, 'right');
  // (a gate out on the Well's floor, clear of the pipe: from the street's end and from the second wheel)
  day(b, 'day-foot', [-181.4, F + 4.6, 6.9], [1, 0], 3.8, 'on'); for (const z of [4.9, 8.9]) b.box('red', [-181.7, -181.4], [F, F + 5.8], [z - 0.15, z + 0.15]);
  day(b, 'day-1', [c0[0], c0[1] + up + 1, WN + 0.2], [0, 1], 3.8, 'right'); day(b, 'day-1', [c0[0], c0[1] + up + 1, WN - 0.2], [0, -1], 3.8, 'left');
  day(b, 'day-2', [W1 - 0.4, c1[1] + up + 1.6, c1[2]], [-1, 0], 3.8, 'right'); day(b, 'day-3', [c2[0], c2[1] + up, WS - 0.4], [0, -1], 3.8, 'right'); day(b, 'day-4', [x0 + 0.4, c3[1] + up, c3[2]], [1, 0], 3.8, 'left');
}
/** Four flights round the Well at one slope, the sky over all of them; the last corner's door is the tunnel. */
function stair(b: Build): void {
  const { x: [ix0, ix1], z: [iz0, iz1] } = INNER, y = (k: number): number => F + k * RISE, red = { railShade: 'red' } as const;
  b.mark({ kind: 'well-stair', at: FOOT_AT, yaw: Math.PI, size: [WIDE, RISE, iz1 - iz0], id: 'well-stair' }, () => { b.stair('z', iz1, iz0, y(0), y(1), [W0, ix0], { rails: 'high', solid: F - 0.5, ...red }); });
  b.stair('x', ix0, ix1, y(1), y(2), [WN, iz0], { rails: 'both', ...red }); b.stair('z', iz0, iz1, y(2), y(3), [ix1, W1], { rails: 'low', ...red }); b.stair('x', ix1, ix0, y(3), y(4), [iz1, WS], { rails: 'low', ...red });
  // its stringer, red all the way up, so that the whole of it is read from the floor
  for (const [p, q] of [[[ix0, y(1), iz0], [ix1, y(2), iz0]], [[ix1, y(2), iz0], [ix1, y(3), iz1]], [[ix1, y(3), iz1], [ix0, y(4), iz1]]] as [P3, P3][]) b.beam('red', [p[0], p[1] - 0.45, p[2]], [q[0], q[1] - 0.45, q[2]], 0.24, 0.8, soft);
  b.beam('red', [ix0, y(0), iz1], [ix0, y(1) - 0.3, iz0], 0.14, 0.5, soft);
  for (const [cx, cy, cz] of CORNERS) { b.plate('floor', [cx - WIDE / 2, cx + WIDE / 2], cy, [cz - WIDE / 2, cz + WIDE / 2], 0.6); b.box('red', [cx - WIDE / 2, cx + WIDE / 2], [cy - 1, cy - 0.6], [cz - WIDE / 2, cz + WIDE / 2], soft); }
  // two posts and a board at its foot: the way up
  b.mark({ kind: 'stair-gate', at: [FOOT_AT[0], F, iz1 + 0.2], yaw: 0, size: [5, 5, 0.5], id: 'way-up' }, () => { for (const x of [W0 + 0.25, ix0 - 0.05]) b.box('red', [x - 0.2, x + 0.2], [F, F + 4.4], [iz1, iz1 + 0.4]); });
}
/** From the last corner up under the Market's floor, to the middle of its ramp. */
function tunnel(b: Build): void {
  const { x, z: [z0, z1], y: [y0, y1], hole } = TUNNEL, slope = (y1 - y0) / (z1 - z0), m = (x[0] + x[1]) / 2, low = MARKET - 1.6;
  b.stair('z', z0, z1, y0, y1, x, { rails: 'none' }); for (const [s, w] of [[x[0] - 0.5, x[0]], [x[1], x[1] + 0.5]] as Span[]) { b.box('wall', [s, w], [y0 - 1, low], [z0 + 1, z1]); b.box('wall', [s, w], [low, MARKET], [hole, z1]); b.box('wall', [s, w], [y0 - 1, y0 + 4], [z0, z0 + 1]); }
  b.box('wall', x, [y0 + 4, 246], [z0, z0 + 0.6], soft); b.beam('slab', [m, y0 + 4.6, z0 + 0.9], [m, y0 + 4.6 + slope * (hole - z0 - 0.9), hole], WIDE, 0.5); b.box('slab', x, [low - 0.2, MARKET], [hole - 0.3, hole]);
  for (let z = z0 + 3; z < z1 - 6; z += 4.5) for (const s of [x[0] + 0.12, x[1] - 0.12]) b.box('gold', [s - 0.1, s + 0.1], [y0 + (z - z0) * slope + 2.2, y0 + (z - z0) * slope + 2.8], [z - 0.2, z + 0.2], soft);
  const r = { shade: 'red' } as const; b.rail([x[0], MARKET, hole], [x[0], MARKET, z1], r); b.rail([x[1], MARKET, hole], [x[1], MARKET, z1], r); b.rail([x[0], MARKET, hole], [x[1], MARKET, hole], r);
  b.mark({ kind: 'stair-gate', at: [m, MARKET, z1], yaw: 0, size: [6, 5, 0.6], id: 'vein-mouth' }, () => { for (const s of [x[0] - 0.3, x[1] + 0.3]) b.box('red', [s - 0.2, s + 0.2], [MARKET, MARKET + 3.7], [z1 - 0.3, z1 + 0.1]); b.box('red', [x[0] - 0.8, x[1] + 0.8], [MARKET + 3.7, MARKET + 4], [z1 - 0.4, z1 + 0.2], soft); for (const q of [z1 - 0.2, z1 + 0.05]) b.box('sign', [m - 1.6, m + 1.6], [MARKET + 2.7, MARKET + 3.6], [q - 0.04, q + 0.04], soft); });
}

// ---------------------------------------------------------------- the light of the way on
function lights(b: Build): void {
  // a pair of posts every few metres, from the gate to the Dial and down the street
  for (const z of [-1, -8]) for (const x of [-116.4, -109.6]) if (!(x > -110 && z < -5)) post(b, x, z);
  for (const x of [-122, -131, -140.6, -147.6, -154.6]) { post(b, x, M - 1.6 + (x > X0 ? 0 : 0.6)); if (x < -135) post(b, x - 2.4, N + 1.4); }
  for (const [x, z] of [[-164, N - 1.4], [-181, N - 1.4], [-183.4, 8.6]] as const) post(b, x, z);
  for (const x of [-146, -156, -168, -180]) b.box('glow', [x - 0.3, x + 0.3], [TOP + 1.1, TOP + 1.7], [VEIN.side[0] + 0.1, VEIN.side[0] + 0.5], soft);
}
