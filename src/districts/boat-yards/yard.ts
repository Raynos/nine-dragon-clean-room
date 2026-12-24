// The large things of the boat builders' bank, drawn and solid out of the same numbers: the boat in frame on its slip, a hull turned over, the steps to the third bridge and its parapets, and the
// crane under the dam, round which one climbs to 13 m.
import * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import { WARM, lantern, rail } from '../../look/parts/parts';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { P } from '../../look/hall/paints';
import { BOAT, BRIDGE, CRANE, SLIP, TOP, Y } from './where';

const NEW: Paint = { scan: 'wood-planks', tint: [1.25, .86, .52], grime: .3, wet: .2 }, OLD: Paint = { scan: 'wood-dark', tint: [1, .74, .5], grime: .6, wet: .4 }, TAR: Paint = { scan: 'wood-dark', tint: [.2, .17, .15], grime: .5, wet: .9 }, STONE: Paint = { scan: 'concrete-stained', tint: [.7, .66, .58], grime: .9, wet: .6 };
const IRON: Paint = { scan: 'metal-flaking', tint: [.42, .4, .38], grime: .8, wet: .5 }, ORANGE: Paint = { scan: 'metal-flaking', tint: [1.5, .5, .16], grime: .7, wet: .4 }, ROPE: Paint = { scan: 'plain', tint: [.42, .32, .2] }, FIRE: Paint = { scan: 'plain', tint: [1, .32, .06], glow: 2.2 };
const wall = (x: number, y0: number, y1: number, z: number, hx: number, hz: number, tone: Solid['tone'] = 'wall', turn = 0): Solid => ({ tone, x, y: (y0 + y1) / 2, z, hx, hy: (y1 - y0) / 2, hz, ...(turn ? { rot: { x: 0, y: Math.sin(turn / 2), z: 0, w: Math.cos(turn / 2) } } : {}) });

interface Hull { long: number; half: number; deep: number; /** how far its planks reach up on either side, 0 to 1 */ planks: readonly [number, number]; paint: Paint; ribs: boolean }
/** a hull along x, its keel at y 0: `t` -1 to 1 from stern to bow, `v` 0 at the keel to 1 at the rail */
function hull(s: Shape, { long, half, deep, planks, paint, ribs }: Hull): void {
  const skin = (t: number, v: number, side: number): V3 => { const full = (1 - Math.abs(t) ** 2.4) ** .75, a = v * Math.PI / 2; return [t * long / 2 * (1 + v * .1), deep * (1 - Math.cos(a)) * (1 + .32 * t * t) + (Math.abs(t) ** 6) * .25, side * (.07 + half * full * Math.sin(a) ** .8)]; };
  s.box([-long / 2, -.16, -.09], [long / 2, .08, .09], NEW, { bevel: .02 });
  for (const e of [-1, 1]) s.tube([[e * long / 2 * .96, 0, 0], [e * long / 2 * 1.04, deep * .6, 0], [e * long / 2 * 1.12, deep * 1.42, 0]], .09, NEW, 6);
  if (ribs) for (let i = -7; i <= 7; i++) for (const side of [-1, 1]) s.tube(Array.from({ length: 7 }, (_, k) => skin(i / 7.6, k / 6, side)), .055, NEW, 5);
  const N = 12, M = 7; for (const [j, side] of ([-1, 1] as const).entries()) for (let k = 0; k < Math.round(planks[j]! * M); k++) for (let i = 0; i < N; i++) {
    const t0 = i / N * 2 - 1, t1 = (i + 1) / N * 2 - 1, a = skin(t0, k / M, side), b = skin(t1, k / M, side), c = skin(t1, (k + .94) / M, side), d = skin(t0, (k + .94) / M, side), n: V3 = [0, -.35 + .3 * k / M, side], uv = [[t0 * 5, k * .3], [t1 * 5, k * .3], [t1 * 5, k * .3 + .28], [t0 * 5, k * .3 + .28]] as const;
    const [p, q, r, u] = side > 0 ? [a, b, c, d] : [b, a, d, c]; s.quad(p!, q!, r!, u!, paint, { normal: n, uv: [...uv] }); s.quad(q!, p!, u!, r!, paint, { normal: [0, .35, -side], uv: [...uv] });
  }
  for (const side of [-1, 1]) s.tube(Array.from({ length: 11 }, (_, i) => skin(i / 5 - 1, 1, side)), .05, OLD, 5);
}
/** the boat being built, the blocks and shores that hold it, the ways of the slip, timber, and the fire under the tar */
function yard(s: Shape): void {
  s.at([BOAT.x, Y + .72, BOAT.z], 0, () => { hull(s, { long: BOAT.long, half: BOAT.half, deep: 1.75, planks: [1, .45], paint: NEW, ribs: true }); for (const t of [-.6, -.2, .2, .6]) for (const k of [-1, 1]) s.tube([[t * BOAT.long / 2, 1.35, k * 1.75], [t * BOAT.long / 2 + .1, -.7, k * 2.35]], .05, OLD, 5); });
  for (const t of [-.8, -.4, 0, .4, .8]) s.box([BOAT.x + t * BOAT.long / 2 - .16, Y, BOAT.z - .5], [BOAT.x + t * BOAT.long / 2 + .16, Y + .56, BOAT.z + .5], OLD, { bevel: .02 });
  // the slip: a bed of planks, and two greased timbers that go on under the water
  const { x, to, z, half, low } = SLIP; s.quad([x, Y, z + half], [to, low, z + half], [to, low, z - half], [x, Y, z - half], P.planks, { normal: [Math.abs(Y - low) / (to - x), 1, 0], uv: [[0, 0], [9, 0], [9, half * 2], [0, half * 2]] }); for (const k of [-1, 1]) { s.tube([[x - 1.2, Y + .06, z + k * .8], [x, Y + .08, z + k * .8], [to, low + .08, z + k * .8]], .11, TAR, 6); s.tube([[x, Y - .1, z + k * half], [to, low - .1, z + k * half]], .14, OLD, 6); }
  // timber for the next one, and two saw horses with a plank across
  for (const [i, [tx, tz]] of TIMBER.entries()) for (let k = 0; k < 9; k++) s.box([tx - 2.2 + (k % 2) * .16, Y + Math.floor(k / 3) * .16, tz - .5 + (k % 3) * .34], [tx + 2.2 - ((k + i) % 3) * .2, Y + .13 + Math.floor(k / 3) * .16, tz - .22 + (k % 3) * .34], k % 4 ? NEW : OLD, { bevel: .01 });
  s.at([SAW[0], Y, SAW[1]], 20, () => { for (const k of [-1, 1]) { for (const m of [-1, 1]) s.tube([[k * .9, .78, 0], [k * .9 + .05, 0, m * .34]], .035, OLD, 5); s.box([k * .9 - .05, .72, -.3], [k * .9 + .05, .8, .3], OLD); } s.box([-1.7, .8, -.13], [1.7, .85, .15], NEW); });
  // the tar: an iron pot on stones, coals under it
  s.at([TARS[0], Y, TARS[1]], 0, () => { for (let k = 0; k < 5; k++) { const a = k * 1.257; s.box([Math.cos(a) * .38 - .12, 0, Math.sin(a) * .38 - .12], [Math.cos(a) * .38 + .12, .26, Math.sin(a) * .38 + .12], STONE, { bevel: .03 }); } s.box([-.22, .02, -.22], [.22, .1, .22], FIRE); s.tube([[0, .24, 0], [0, .72, 0]], .36, IRON, 10, true); s.tube([[0, .7, 0], [0, .735, 0]], .3, TAR, 10, true); s.lamp({ at: [.1, .5, .75], colour: [1, .42, .12], power: 20, reach: 7, kind: 'lamp' }); });
  // one that is done but for its paint, keel up on trestles at the fish square's edge
  s.at([OVER[0], Y + 1.62, OVER[1]], 84, () => hull(s, { long: 5.6, half: 1.05, deep: 1, planks: [1, 1], paint: TAR, ribs: false }), new THREE.Quaternion(1, 0, 0, 0)); for (const k of [-1.5, 1.5]) s.box([OVER[0] - 1.2, Y, OVER[1] + k - .1], [OVER[0] + 1.2, Y + .62, OVER[1] + k + .1], OLD, { bevel: .02 });
}
/** stacks of timber, the saw horses, the pot of tar, and where the finished hull lies */
const TIMBER = [[-63.5, -156.7], [-77.6, -166.4]] as const, SAW = [-58.9, -156.6] as const, TARS = [-68.6, -152.6] as const, OVER = [-78.7, -199.6] as const;

/** the third bridge: cut stone over the city's plain one, parapets, steps down at both ends */
function bridge(s: Shape): void {
  const { z, west, east, deck, half, steps, run, wide } = BRIDGE, rise = (deck - Y) / steps;
  s.box([west - .02, deck - .62, z - half - .03], [east + .02, deck + .03, z + half + .03], STONE, { bevel: .03, top: P.paving }); for (const k of [-1, 1]) { s.box([west, deck, z + k * (half - .14) - .13], [east, deck + .84, z + k * (half - .14) + .13], STONE, { bevel: .03, skip: 'y' }); for (let i = 0; i <= 4; i++) { const x = west + .2 + (east - west - .4) * i / 4; s.box([x - .2, deck, z + k * (half - .14) - .2], [x + .2, deck + 1.05, z + k * (half - .14) + .2], STONE, { bevel: .05, skip: 'y' }); if (i % 2 === 0) s.at([x, deck + 1.3, z + k * (half - .14)], 0, () => lantern(s, { size: .2, colour: WARM })); } }
  for (const [x, d] of [[west, -1], [east, 1]] as const) {
    for (const k of [-1, 1]) s.box([Math.min(x, x + d * .16), deck, z + (k < 0 ? -half : wide)], [Math.max(x, x + d * .16), deck + .84, z + (k < 0 ? -wide : half)], STONE, { bevel: .02, skip: 'y' });
    for (let i = 0; i < steps - 1; i++) { const a = x + d * i * run, b = x + d * ((i + 1) * run + .03); s.box([Math.min(a, b), Y - .05, z - wide], [Math.max(a, b), deck - (i + 1) * rise, z + wide], STONE, { bevel: .02, skip: 'y' }); }
    for (const k of [-1, 1]) rail(s, [[x, deck, z + k * (wide - .07)], [x + d * (steps - 1) * run, Y + .1, z + k * (wide - .07)]], { high: .95, paint: IRON }); s.lamp({ at: [x + d * .9, deck + 2.1, z], colour: WARM, power: 20, reach: 9, kind: 'lamp' });
  }
}
/** Its corners in turn, from the river's side round. Flight `i` runs along side i % 4 from one corner to the next, 2.2 m up */
const SIDES = [[1, 1, 0, -1], [1, -1, -1, 0], [-1, -1, 0, 1], [-1, 1, 1, 0]] as const, MID = (CRANE.core + CRANE.out) / 2, HALF = (CRANE.out - CRANE.core) / 2;
interface Step { x: number; z: number; top: number; hx: number; hz: number }
function treads(): Step[] {
  const { core, flights, risers, rise } = CRANE, all: Step[] = [], n = risers - 1, run = core * 2 / n;
  for (let f = 0; f < flights; f++) { const [cx, cz, dx, dz] = SIDES[f % 4]!, low = Y + f * risers * rise; for (let i = 0; i < n; i++) { const along = HALF + (i + .5) * run; all.push({ x: CRANE.x + cx * MID + dx * along, z: CRANE.z + cz * MID + dz * along, top: low + (i + 1) * rise, hx: dx ? run / 2 + .02 : HALF, hz: dz ? run / 2 + .02 : HALF }); }
    const [ex, ez] = SIDES[(f + 1) % 4]!; all.push({ x: CRANE.x + ex * MID, z: CRANE.z + ez * MID, top: low + risers * rise, hx: HALF, hz: HALF }); }
  return all;
}
/** the deck on top: its core, and the strip along the side behind the last corner */
const DECK = (() => { const [cx, cz, dx, dz] = SIDES[CRANE.flights % 4]!, { x, z, core, out } = CRANE; return { cx, cz, dx, dz, boxes: [[x - core, x + core, z - core, z + core], [Math.min(x + cx * core, x + (dx ? -cx * core : cx * out)), Math.max(x + cx * core, x + (dx ? -cx * core : cx * out)), Math.min(z + cz * core, z + (dz ? -cz * core : cz * out)), Math.max(z + cz * core, z + (dz ? -cz * core : cz * out))]] as const }; })();
/** what one holds on to up there: x, z to x, z. Open only where the last step comes up */
const HOLD = (() => { const { x, z, core: c, out: o } = CRANE; return [[x - c, z - o, x - o, z - o], [x - o, z - o, x - o, z + c], [x - o, z + c, x - c, z + c], [x - c, z + c, x + c, z + c], [x + c, z + c, x + c, z - c], [x + c, z - c, x - c, z - c]] as const; })();
function crane(s: Shape): void {
  const { x, z, core } = CRANE; for (const u of [-1, 1]) for (const v of [-1, 1]) { s.box([x + u * core - .13, Y, z + v * core - .13], [x + u * core + .13, TOP + 2.6, z + v * core + .13], ORANGE, { bevel: .02, skip: 'y' }); s.box([x + u * core - .3, Y, z + v * core - .3], [x + u * core + .3, Y + .3, z + v * core + .3], STONE, { bevel: .03, skip: 'y' }); }
  for (let y = Y; y < TOP - 1; y += 3.3) for (const v of [-1, 1]) { s.tube([[x - core, y + .2, z + v * core], [x + core, y + 3.3, z + v * core]], .045, ORANGE, 5); s.tube([[x + v * core, y + 3.3, z - core], [x + v * core, y + .2, z + core]], .045, ORANGE, 5); for (const q of [[[-core, v * core], [core, v * core]], [[v * core, -core], [v * core, core]]] as const) s.tube(q.map(([a, b]) => [x + a!, y + 3.3, z + b!] as V3), .06, ORANGE, 5); }
  for (const { x: a, z: b, top, hx, hz } of treads()) s.box([a - hx, top - .07, b - hz], [a + hx, top, b + hz], P.planks, { bevel: .01 });
  // a stringer under each flight, and a lamp at every second corner
  for (let f = 0; f < CRANE.flights; f++) { const [cx, cz] = SIDES[f % 4]!, [ex, ez] = SIDES[(f + 1) % 4]!, y = Y + f * CRANE.risers * CRANE.rise; for (const q of [CRANE.out - .08, core + .08]) { const p = (a: number, b: number, k: number): V3 => [x + a * (Math.sign(ex - cx) ? core * k : q), y, z + b * (Math.sign(ez - cz) ? core * k : q)], from = p(cx, cz, 1), to = p(ex, ez, 1); s.tube([[from[0], y + .02, from[2]], [to[0], y + CRANE.risers * CRANE.rise - .12, to[2]]], .06, OLD, 5); } if (f % 2) s.lamp({ at: [x + ex * (CRANE.out - .2), y + 4.2, z + ez * (CRANE.out - .2)], colour: WARM, power: 18, reach: 8, kind: 'lamp' }); }
  for (const [x0, x1, z0, z1] of DECK.boxes) s.box([x0, TOP - .1, z0], [x1, TOP, z1], P.planks, { bevel: .02 }); for (const [ax, az, bx, bz] of HOLD) rail(s, [[ax, TOP, az], [bx, TOP, bz]], { high: 1.05, paint: ORANGE });
  // the arm over the river, its stay and counterweight, and a stem post on the hook, on its way to the yard
  const y = TOP + 2.7, tip = x + 13.4; for (const k of [-.42, .42]) s.tube([[x - 4.6, y, z + k], [tip, y + 1.1, z + k * .4]], .1, ORANGE, 6); for (let i = 0; i < 12; i++) { const at = (q: number, k: number): V3 => [x - 4.6 + (tip - x + 4.6) * q / 12, y + 1.1 * q / 12, z + k * .42 * (1 - .6 * q / 12)]; s.tube([at(i, i % 2 ? 1 : -1), at(i + 1, i % 2 ? -1 : 1)], .04, ORANGE, 4); }
  s.tube([[x, y - .1, z], [x, y + 3.6, z]], .13, ORANGE, 8); s.tube([[x, y + 3.5, z], [tip - 1, y + 1.1, z]], .03, IRON, 4); s.tube([[x, y + 3.5, z], [x - 4.4, y + .1, z]], .03, IRON, 4); s.box([x - 5.2, y - 1.1, z - .7], [x - 4, y + .2, z + .7], STONE, { bevel: .06 });
  const hook = tip - 2.2; s.tube([[hook, y + .9, z], [hook, Y + 6.2, z]], .025, ROPE, 4); s.tube([[hook - 1.6, Y + 4.9, z], [hook, Y + 6.2, z], [hook + 1.6, Y + 4.9, z]], .025, ROPE, 4); s.box([hook - 2.6, Y + 4.55, z - .17], [hook + 2.6, Y + 4.9, z + .17], NEW, { bevel: .02 }); s.at([x, y + 3.9, z], 0, () => lantern(s, { size: .26, colour: [1, .1, .06] })); s.lamp({ at: [x, y - .5, z], colour: WARM, power: 26, reach: 9, kind: 'lamp' });
}
export function drawn({ walls: s }: Block): void {
  yard(s); bridge(s); crane(s);
  // poles with nets between them, at the gorge's edge and on the way to the dam
  for (const [ax, az, bx, bz] of NETS) { for (const [px, pz] of [[ax, az], [bx, bz]] as const) s.tube([[px, Y, pz], [px, Y + 2.7, pz]], .05, OLD, 6); const n = 9; for (let i = 0; i <= n; i++) { const k = i / n, sag = 2.55 - .5 * (1 - (2 * k - 1) ** 2), x = ax + (bx - ax) * k, z = az + (bz - az) * k; if (i < n) { const m = (i + 1) / n, sag2 = 2.55 - .5 * (1 - (2 * m - 1) ** 2), x2 = ax + (bx - ax) * m, z2 = az + (bz - az) * m; for (let j = 0; j < 6; j++) { s.tube([[x, Y + sag - j * .3, z], [x2, Y + sag2 - (j + 1) * .3, z2]], .009, ROPE, 3); s.tube([[x, Y + sag - (j + 1) * .3, z], [x2, Y + sag2 - j * .3, z2]], .009, ROPE, 3); } s.tube([[x, Y + sag, z], [x2, Y + sag2, z2]], .016, ROPE, 4); } } }
}
const NETS = [[-80.7, -134.4, -76.2, -134.4], [-66.6, -194.8, -62, -194.4]] as const;

/** all of it that is solid */
export function also(): Solid[] {
  const { x, to, z, half, low } = SLIP, run = Math.hypot(to - x, Y - low), a = -Math.atan2(Y - low, to - x), thick = .3, B = BRIDGE, rise = (B.deck - Y) / B.steps, C = CRANE;
  return [
    { tone: 'floor', x: (x + to) / 2 + Math.sin(a) * thick, y: (Y + low) / 2 - Math.cos(a) * thick, z, hx: run / 2, hy: thick, hz: half, rot: { x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) } },
    wall(BOAT.x, Y, Y + 2.3, BOAT.z, BOAT.long / 2 * .92, BOAT.half * .8), ...TIMBER.map(([tx, tz]) => wall(tx, Y, Y + .5, tz, 2.1, .55)), wall(SAW[0], Y, Y + .85, SAW[1], 1.5, .3, 'wall', 20 * Math.PI / 180), wall(TARS[0], Y, Y + .74, TARS[1], .42, .42), wall(OVER[0], Y, Y + 1.7, OVER[1], .85, 2.7),
    ...[-1, 1].map((k) => wall((B.west + B.east) / 2, B.deck, B.deck + .9, B.z + k * (B.half - .14), (B.east - B.west) / 2, .14)),
    ...([[B.west, -1], [B.east, 1]] as const).flatMap(([bx, d]) => Array.from({ length: B.steps - 1 }, (_, i) => wall(bx + d * (i + .5) * B.run, Y - .05, B.deck - (i + 1) * rise, B.z, B.run / 2, B.wide, 'floor'))),
    ...treads().map((t) => wall(t.x, t.top - .12, t.top, t.z, t.hx, t.hz, 'floor')), ...DECK.boxes.map(([x0, x1, z0, z1]) => wall((x0 + x1) / 2, TOP - .14, TOP, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 'floor')),
    ...HOLD.map(([ax, az, bx, bz]) => wall((ax + bx) / 2, TOP, TOP + 1.05, (az + bz) / 2, Math.abs(bx - ax) / 2 + .05, Math.abs(bz - az) / 2 + .05)), ...[-1, 1].flatMap((u) => [-1, 1].map((v) => wall(C.x + u * C.core, Y, TOP + 2.6, C.z + v * C.core, .13, .13))),
    ...NETS.flatMap(([ax, az, bx, bz]) => [[ax, az], [bx, bz]].map(([px, pz]) => wall(px!, Y, Y + 2.7, pz!, .06, .06))),
  ];
}
