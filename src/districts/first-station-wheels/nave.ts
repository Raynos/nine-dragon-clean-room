// The nave of the First Station, where Captain Yip stands in the way: two rows of stone piers as thick as a room hold up the river, three iron wheels 30 m
// tall turn in black water beside a walkway, every bulb is lit, and a wooden wall with double doors shuts it off from the supper hall. Its measures are where.ts's.
//
// Metres, y up, the walkway's iron at 0. He comes from +z.
import * as THREE from 'three/webgpu';
import { color, float, mix, mx_noise_float, positionLocal, smoothstep, step, uniform, uv, vec3 } from 'three/tsl';
import { dice } from '../../look/stand/street';
import { Shape } from '../../look/parts/shape';
import { givesWay } from '../../town/clearing';
import { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import { RUNS } from './runs';
import { AT, DRAIN, END, GANTRY, NAVE, PLACE, PUMPS, WALK } from './where';

const GOLD = [1, 0.66, 0.3] as const, BLOCK: Paint = { scan: 'concrete-cast', tint: [0.86, 0.74, 0.58], wet: 0.2, grime: 0.75 }, FOOT: Paint = { ...BLOCK, tint: [0.4, 0.36, 0.3], wet: 0.5, grime: 1 }, ROCK: Paint = { scan: 'concrete-dark', tint: [0.5, 0.45, 0.38], wet: 0.45, grime: 0.9 };
const PLATE: Paint = { scan: 'metal-sheet', tint: [0.42, 0.4, 0.38], wet: 0.6, grime: 0.6 }, GRATE: Paint = { scan: 'metal-flaking', tint: [0.2, 0.19, 0.18], wet: 0.7, grime: 0.9 }, EDGE: Paint = { scan: 'plain', tint: [0.72, 0.42, 0.06], wet: 0.3 }, BULB: Paint = { scan: 'plain', tint: [1, 0.72, 0.38], glow: 0.8 };

const IRON: Paint = { scan: 'metal-flaking', tint: [0.52, 0.42, 0.34], wet: 0.6, grime: 0.8 }, DARK: Paint = { scan: 'metal-sheet', tint: [0.3, 0.27, 0.25], wet: 0.7, grime: 0.7 };
/** One great wheel round its own middle, its axle along z: two rims with the buckets between them, and the hub */
export function wheel(): Shape {
  const s = new Shape(), { r, arms } = WALK.gaps[0], n = 60;
  const ring = (radius: number, z: number, thick: number): void => { s.tube(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * radius, Math.sin(a) * radius, z] as const; }), thick, IRON, 6); };
  // (its inner ring stays clear of the walkway's edge: only the arms come through)
  for (const z of [-0.5, 0.5]) { ring(r + 0.75, z, 0.17); ring(r - 0.2, z, 0.12); }
  for (let k = 0; k < arms * 4; k++) { const a = ((k + 0.5) / (arms * 4)) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), i = r - 0.2, q = r + 0.7, x = c * q - d * 0.42, y = d * q + c * 0.42; s.quad([c * i, d * i, -0.5], [c * i, d * i, 0.5], [x, y, 0.5], [x, y, -0.5], DARK); s.quad([x, y, -0.5], [x, y, 0.5], [c * i, d * i, 0.5], [c * i, d * i, -0.5], DARK); }
  s.tube([[0, 0, -1.5], [0, 0, 1.5]], 0.62, IRON, 20, true); s.tube([[0, 0, -0.62], [0, 0, 0.62]], 1.1, DARK, 24, true); return s;
}
/** Its arms, two rods and a lattice each, so that the light comes through. They go out in a fine grain where they would stand between the lens and her
 *  (clearWay, captain.ts), so they have an iron of their own */
function arms(): THREE.BufferGeometry {
  const s = new Shape(), { r, arms: n } = WALK.gaps[0];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), at = (u: number, z: number) => [c * u, d * u, z] as const;
    for (const z of [-1, 1]) s.tube([at(0.9, z * 0.2), at(r - 0.2, z * 0.3)], 0.1, IRON, 8); for (let u = 2.4; u < r - 1.8; u += 1.1) s.tube([at(u, -0.24), at(u + 0.55, 0.26), at(u + 1.1, -0.26)], 0.035, DARK, 5);
  }
  const g = s.build(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g;
}
const armIron = (): THREE.Material => {
  const m = givesWay(new THREE.MeshStandardNodeMaterial({ roughness: 0.62, metalness: 0.35 })), rust = smoothstep(-0.15, 0.35, mx_noise_float(positionLocal.mul(5)).add(mx_noise_float(positionLocal.mul(17)).mul(0.5)));
  m.colorNode = mix(color(0x2b2826), color(0x6a3a1e), rust); return m;
};

const { hx, near, far, piers, pier, gaps } = WALK, { water, roof, door, doorHigh, back } = NAVE, h = pier / 2, WEST = hx + pier + 13, EAST = -hx - pier - 24;
/** the lamps over the slots, one each: the first three of all */
export const WARNS = gaps.length;
/** All that stands still, in its own metres: for a worker */
export function still(s: Set4): void {
  const { shape } = s, r = dice(1212);
  for (const g of gaps) shape.lamp({ at: [0, 1.4, g.at.z], colour: [1, 0.2, 0.05], power: 9, reach: 6, kind: 'lamp' });
  // the walkway: iron plates on two girders, a grating with yellow edges where the arms come through, and a rail that stops nobody's eye
  const cuts = [...gaps.map((g) => g.at.z)].sort((a, b) => b - a); let from: number = near + 1.2; const slot = 0.62;
  for (const z of [...cuts, null]) {
    const to = z === null ? END : z + slot; s.floor(-hx, hx, 0, to, from, PLATE, 0.12, { wet: true }); for (let y = to + 0.4; y < from - 0.4; y += 1.9) shape.box([-hx, 0.001, y], [hx, 0.012, y + 0.04], P.black);
    if (z === null) break; s.floor(-hx, hx, 0, z - slot, z + slot, GRATE, 0.05, { unseen: true }); for (let x = -hx + 0.06; x < hx; x += 0.16) shape.box([x, -0.05, z - slot], [x + 0.03, -0.004, z + slot], GRATE); for (const e of [-1, 1]) shape.box([-hx, -0.1, z + e * slot - 0.05], [hx, 0.014, z + e * slot + 0.05], EDGE); from = z - slot;
  }
  for (const x of [-hx + 0.25, hx - 0.25]) shape.box([x - 0.12, -0.75, END], [x + 0.12, -0.12, near + 1], P.iron);
  // (the rail is open where an arm comes through; over it stands a wall nobody sees, so that no blow of hers throws him into the race)
  for (const side of [-1, 1]) {
    const x = side * (hx - 0.05), ends = [near + 1, ...cuts.flatMap((c) => [c + slot, c - slot]), END]; for (let i = 0; i < ends.length; i += 2) { for (const y of [0.55, 1.05]) shape.tube([[x, y, ends[i]], [x, y, ends[i + 1]]], 0.028, P.iron, 6, true); for (let z = ends[i]; z > ends[i + 1] - 0.01; z -= (ends[i] - ends[i + 1]) / Math.max(1, Math.round((ends[i] - ends[i + 1]) / 1.4))) shape.tube([[x, 0, z], [x, 1.05, z]], 0.024, P.iron, 5); }
    s.box(Math.min(x, x + side * 0.4), Math.max(x, x + side * 0.4), 0, roof, END, near + 1, P.iron, { unseen: true, clear: true });
  }
  // the piers: two rows beside the walkway, and one further out on each side. They are solid already, the city's own; those that stand in the wooden wall it draws itself
  const rows = piers.slice(0, 3); for (const x of [hx + h + 0.4, -hx - h - 0.4, WEST - h, EAST + h]) for (const z of rows) { s.box(x - h, x + h, water - 2, roof, z - h, z + h, BLOCK, { bevel: 0.12, ghost: true }); shape.box([x - h - 0.18, water - 2, z - h - 0.18], [x + h + 0.18, 0.35, z + h + 0.18], FOOT, { bevel: 0.08 }); for (const y of [7.5, 16, 25]) shape.box([x - h - 0.1, y, z - h - 0.1], [x + h + 0.1, y + 0.5, z + h + 0.1], FOOT, { bevel: 0.05 }); }
  // the roof under the river: beams from row to row
  shape.box([EAST - 1, roof, END], [WEST + 1, roof + 1, near + 3], ROCK); for (const z of rows) shape.box([EAST, roof - 1.6, z - 1.1], [WEST, roof, z + 1.1], BLOCK);
  // rock at both sides and behind him, and in it the warm wall's door, one person wide
  for (const [a, b] of [[EAST - 2, EAST], [WEST, WEST + 2]]) shape.box([a, water - 2, END], [b, roof, near + 3], ROCK);
  const { half, high } = back; for (const [a, b, y0, y1] of [[EAST, -half, water - 2, roof], [half, WEST, water - 2, roof], [-half, half, high, roof], [-half, half, -1, 0]] as const) s.box(a, b, y0, y1, near + 1, near + 3, ROCK);
  // the end of the drains, outside it
  const { to: end, half: dh, high: dt } = DRAIN, WET: Paint = { ...ROCK, wet: 0.9 }; s.floor(-dh, dh, 0, near + 1, end, WET, 0.4, { wet: true }); for (const e of [-1, 1]) s.box(Math.min(e * dh, e * (dh + 0.3)), Math.max(e * dh, e * (dh + 0.3)), 0, dt, near + 3, end, WET); s.box(-dh - 0.3, dh + 0.3, dt, dt + 0.3, near + 3, end, WET); s.box(-dh - 0.3, dh + 0.3, 0, dt + 0.3, end, end + 0.3, WET);
  for (const [px, py, pr] of [[-dh + 0.16, 2.1, 0.12], [dh - 0.13, 1.85, 0.09], [dh - 0.12, 0.25, 0.08]] as const) shape.tube([[px, py, near + 3], [px, py, end]], pr, IRON, 9); s.lamp([0, dt - 0.25, near + 4.6], GOLD, 5, 5);
  for (const [a, b, y0, y1] of [[-half - 0.14, -half, 0, high + 0.14], [half, half + 0.14, 0, high + 0.14], [-half - 0.14, half + 0.14, high, high + 0.14]]) shape.box([a, y0, near + 0.9], [b, y1, near + 1.1], P.stone);
  // the wooden wall across the nave, planks as they came, and the double doors in it
  const PLANK: Paint = { ...P.planks, tint: [0.62, 0.44, 0.28] }; for (let x = EAST; x < WEST - 0.1; x += 0.62) { const b = Math.min(WEST, x + 0.6), y0 = Math.abs(x + 0.3) < door ? doorHigh : water - 0.4; const deep = r(), top = r(); if (![-1, 1].some((e) => x > Math.min(e * hx, e * (hx + pier)) && b < Math.max(e * hx, e * (hx + pier)))) shape.box([x, y0, END + 0.02 + 0.04 * deep], [b, 21 + 0.7 * top, END + 0.16 + 0.06 * r()], PLANK); }
  for (const y of [3.5, 9, 15, 20]) for (const [a, b] of [[EAST, -hx - pier], [-hx, hx], [hx + pier, WEST]] as const) shape.box([a, y, END + 0.2], [b, y + 0.32, END + 0.45], P.wood, { bevel: 0.03 }); for (const x of [-door - 0.24, door]) shape.box([x, 0, END + 0.02], [x + 0.24, 3.5, END + 0.3], P.wood, { bevel: 0.03 });
  // light under the doors: there is something behind them
  shape.box([-door, 0.012, far - 0.06], [door, 0.06, far - 0.04], { scan: 'plain', tint: [1, 0.72, 0.36], glow: 0.75 });
  // every bulb is lit: strings of them from pier to pier, and lamps on the piers at a hand's reach
  for (const side of [-1, 1]) for (const y of [3.7, 8.6, 14.5]) for (let i = 0; i < piers.length - 1; i++) { const x = side * (hx + 0.45), a = piers[i] - h, b = piers[i + 1] + h, line: [number, number, number][] = []; for (let k = 0; k <= 6; k++) line.push([x, y - 2.2 * (k / 6) * (1 - k / 6), a + ((b - a) * k) / 6]); shape.tube(line, 0.012, P.black, 4); for (const [bx, by, bz] of line.slice(1, 6)) shape.box([bx - 0.05, by - 0.16, bz - 0.05], [bx + 0.05, by - 0.03, bz + 0.05], BULB, { bevel: 0.03 }); }
  for (const z of piers) for (const side of [-1, 1]) { s.lamp([side * (z === piers[3] ? hx - 0.12 : hx + 0.25), 2.75, z], GOLD, 17, 10); if (z > -10) shape.lamp({ at: [side * (hx + 1.2), 9, z - 4.2], colour: GOLD, power: 60, reach: 18, kind: 'lamp' }); }
  for (const [x, y, z] of [[-15, 7, 2], [-15, 7, -10], [-22, 19, -4]] as const) shape.lamp({ at: [x, y, z], colour: GOLD, power: 130, reach: 26, kind: 'lamp' });
  // the grating over the wheels' tops, with a rail, and the two handwheels of the water gate at its ends
  const { x: gx, half: gh, y: gy, near: gn, far: gf } = GANTRY; s.floor(gx - gh, gx + gh, gy, gf, gn, GRATE, 0.12); for (const x of [gx - gh, gx + gh]) { for (const y of [0.55, 1.05]) shape.tube([[x, gy + y, gf], [x, gy + y, gn]], 0.026, P.iron, 6, true); for (let z = gf; z <= gn + 0.01; z += (gn - gf) / 20) shape.tube([[x, gy, z], [x, gy + 1.05, z]], 0.022, P.iron, 5); s.box(Math.min(x, x + Math.sign(x - gx) * 0.3), Math.max(x, x + Math.sign(x - gx) * 0.3), gy, gy + 4, gf, gn, P.iron, { unseen: true, clear: true }); }
  for (const z of [gf - 0.3, gn]) s.box(gx - gh, gx + gh, gy, gy + 4, z, z + 0.3, P.iron, { unseen: true, clear: true }); for (let z = gf + 1; z < gn; z += 5.4) shape.box([gx - gh, gy - 0.45, z - 0.1], [gx + gh, gy - 0.1, z + 0.1], P.iron);
  for (const z of [GANTRY.mine, GANTRY.hers]) { s.box(gx - 0.28, gx + 0.1, gy, gy + 0.95, z - 0.2, z + 0.2, P.iron, { bevel: 0.03 }); shape.lamp({ at: [gx + 0.9, gy + 2.6, z], colour: GOLD, power: 26, reach: 10, kind: 'lamp' }); }
  // the row of pumps, each a motor on its foot with a pipe down into the race; and the dust and paper that they blow away
  shape.box([PUMPS.x - PUMPS.half, water - 1, PUMPS.to - 2.2], [PUMPS.x + PUMPS.half, PUMPS.y, PUMPS.from + 2.2], BLOCK, { bevel: 0.06 }); shape.lamp({ at: [PUMPS.x - 1.6, 3.4, (PUMPS.from + PUMPS.to) / 2 + 3], colour: GOLD, power: 60, reach: 13, kind: 'lamp' });
}
/** What moves, in its own metres; look.ts lays it into the city */
export function moving(): { movers: { shape: Shape; at: (t: number, m: THREE.Matrix4) => void }[]; group: THREE.Group; draw(dt: number): void } {
  const r = dice(77), { x: gx, y: gy } = GANTRY;
  const ring = new THREE.TorusGeometry(0.42, 0.032, 10, 36).rotateY(Math.PI / 2), spoke = new THREE.CylinderGeometry(0.02, 0.02, 0.84, 8), rusty = new THREE.MeshStandardNodeMaterial({ color: 0x6d3a20, roughness: 0.75, metalness: 0.4 });
  const hand = [GANTRY.mine, GANTRY.hers].map((z) => { const g = new THREE.Group(); g.add(new THREE.Mesh(ring, rusty), ...[0, 1, 2].map((i) => { const m = new THREE.Mesh(spoke, rusty); m.rotation.x = (i * Math.PI) / 3; return m; })); for (const m of g.children) m.castShadow = true; g.position.set(gx + 0.3, gy + 1.05, z); g.name = 'a handwheel'; return g; });
  const GREEN: Paint = { scan: 'metal-flaking', tint: [0.2, 0.42, 0.3], wet: 0.5, grime: 0.7 }, pump = (): Shape => { const l = new Shape(); l.box([-0.45, 0, -0.55], [0.45, 0.16, 0.55], P.iron, { bevel: 0.03 }); l.tube([[0, 0.16, 0.1], [0, 1.02, 0.1]], 0.36, GREEN, 20, true); l.tube([[0, 1.02, 0.1], [0, 1.5, 0.1]], 0.25, GREEN, 18, true); l.tube([[0, 1.5, 0.1], [0, 1.58, 0.1]], 0.29, P.iron, 18, true); for (const y of [0.34, 0.86]) l.tube([[0, y - 0.03, 0.1], [0, y + 0.03, 0.1]], 0.42, GREEN, 20, true); l.tube([[0, 0.5, 0.1], [-0.62, 0.5, 0.1], [-0.86, 0.3, 0.1], [-0.86, -1.6, 0.1]], 0.13, GREEN, 10); l.box([0.3, 0.55, -0.42], [0.42, 0.9, -0.14], P.brass, { bevel: 0.02 }); return l; };
  const pumps = Array.from({ length: PUMPS.n }, (_, i) => ({ shape: pump(), at: (t: number, m: THREE.Matrix4): void => { const k = RUNS.pumps * (0.6 + 0.4 * Math.sin(t * 7 + i * 2)); m.makeRotationZ(0.012 * k * Math.sin(t * 61 + i)); m.setPosition(PUMPS.x + 0.1 + 0.012 * k * Math.sin(t * 53 + i * 1.7), PUMPS.y + 0.01 * k * Math.abs(Math.sin(t * 47 + i)), PUMPS.from + ((PUMPS.to - PUMPS.from) * i) / (PUMPS.n - 1)); } }));
  const sheets = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.24, 0.33), new THREE.MeshStandardNodeMaterial({ color: 0xb9ad92, roughness: 0.95, side: THREE.DoubleSide }), 26), lot = Array.from({ length: 26 }, () => [r(), r(), r(), r()] as const), sm = new THREE.Matrix4(), sq = new THREE.Quaternion(), se = new THREE.Euler(), sp = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1); let blown = 0; sheets.name = 'the paper'; sheets.frustumCulled = false;
  // (both it and the river are drawn from the first picture on, where nobody sees them: what is asked for only when it is needed has no shader yet and is left out)
  lot.forEach((_, i) => { sheets.setMatrixAt(i, sm.makeTranslation(PUMPS.x, -60, 0)); });
  const blows = (dt: number): void => { blown = RUNS.pumps > 0 ? blown + dt * RUNS.pumps : 0; if (blown) lot.forEach(([a, b, c, d], i) => { const far = blown * (2.5 + 4 * a), up = Math.sin(Math.min(1, blown * 0.5) * Math.PI * 0.6) * (0.3 + 1.7 * b); sheets.setMatrixAt(i, sm.compose(sp.set(PUMPS.x - 0.9 + 1.4 * c, PUMPS.y + 0.02 + up, PUMPS.from + 1.6 - 10 * d - far), sq.setFromEuler(se.set(-Math.PI / 2 + up * 3 * a + blown * 5 * b, blown * 4 * c, d * 6)), one)); }); if (blown) sheets.instanceMatrix.needsUpdate = true; };
  // the river, when the gate is open: a black curtain with white in it, down on to the first wheel
  const time = uniform(0), fallen = uniform(0), torrent = new THREE.MeshStandardNodeMaterial({ roughness: 0.12, transparent: true, side: THREE.DoubleSide, depthWrite: false }), run = mx_noise_float(vec3(positionLocal.x.mul(2.4), positionLocal.y.mul(0.16).add(time.mul(2.6)), 1)).add(mx_noise_float(vec3(positionLocal.x.mul(10), positionLocal.y.mul(0.5).add(time.mul(8)), 6)).mul(0.6)), white = smoothstep(-0.45, 0.6, run);
  torrent.colorNode = mix(color(0x18231f), color(0xd6ddd2), white); torrent.opacityNode = mix(0.72, 0.95, white).mul(step(float(1).sub(uv().y), fallen)); const river = new THREE.Mesh(new THREE.PlaneGeometry(5.2, roof - water - 6, 1, 1), torrent); river.position.set(gx, (roof - 6 + water) / 2, GANTRY.falls); river.name = 'the river'; river.frustumCulled = false;
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(WEST - EAST, near - far + 1).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x030404, roughness: 0.22, metalness: 0, envMapIntensity: 0.25 })); /* (a hand over the city's own water, which lies in here too) */ pool.position.set((WEST + EAST) / 2, water + 0.12, (near + far) / 2); pool.name = 'the black water';
  const turnOf = (i: number, t: number): number => RUNS.turns?.[i]?.turn ?? (gaps[i].from + t / gaps[i].every) * ((Math.PI * 2) / gaps[i].arms), wheels = gaps.map((g, i) => ({ shape: wheel(), at: (_: number, m: THREE.Matrix4): void => { m.makeRotationZ(turnOf(i, seconds)); m.setPosition(g.at.x + g.aside, g.at.y + g.up, g.at.z); } }));
  const geo = arms(), iron = armIron(), spokes = gaps.map((g) => { const m = new THREE.Mesh(geo, iron); m.position.set(g.at.x + g.aside, g.at.y + g.up, g.at.z); m.castShadow = m.receiveShadow = true; m.name = 'the arms of a wheel'; return m; }); let seconds = 0;
  /* the back door: planks on two bars, and it opens into the drain */ const gate = new Shape(); gate.box([0, 0.03, -0.04], [back.half * 2 - 0.02, back.high - 0.02, 0.04], P.planks, { bevel: 0.015 }); for (const y of [0.4, 1.75]) gate.box([0.05, y, 0.04], [back.half * 2 - 0.07, y + 0.16, 0.08], P.iron, { bevel: 0.01 });
  const door_ = { shape: gate, at: (_: number, m: THREE.Matrix4): void => { m.makeRotationY(-RUNS.back * 1.75); m.setPosition(-back.half + 0.01, 0, near + 2.4); } };
  const group = new THREE.Group(); group.position.set(AT.x, AT.y, AT.z); group.rotation.y = Math.PI; group.add(pool, ...spokes, ...hand, river, sheets);
  return {
    group, movers: [...wheels, door_, ...pumps].map(({ shape, at }) => ({ shape, at: (t: number, m: THREE.Matrix4): void => { at(t, m); m.premultiply(PLACE); } })),
    draw(dt) { seconds += dt; blows(dt); time.value += dt; fallen.value = RUNS.water; for (const h of hand) h.rotation.x = RUNS.hands * 5; spokes.forEach((m, i) => { m.rotation.z = turnOf(i, seconds); }); },
  };
}
