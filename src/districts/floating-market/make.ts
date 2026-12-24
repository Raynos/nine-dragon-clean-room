// What was built into the floating market, drawn and solid out of the same numbers: the banks, the steps out of the water, the broad way of planks, the flat boats, the hump-backed bridge and the
// flood door. For the worker: no pictures, no `document`. What was made elsewhere and only stands here is in things.ts.
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import type { Block } from '../../look/kit/block';
import { line } from './ferry';
import { flatSolids, paper, stove, wares } from './flats';
import { WARM, lantern } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { walls } from './walls';
import { boards } from '../riverside/crossing';
import { BASIN, BED, BOATS, CANAL, DECK, GATE, HUMP, OUTS, PLANKS, RISERS, STANDS, TABLES, TREAD, WATER, WAY, Y, type BoatName, type Deck } from './where';

const STONE: Paint = { scan: 'concrete-stained', tint: [.7, .66, .58], grime: .9, wet: .6 }, SLIME: Paint = { scan: 'concrete-stained', tint: [.3, .38, .27], grime: 1, wet: .95 }, OLD: Paint = { scan: 'wood-dark', tint: [1, .74, .5], grime: .6, wet: .4 }, TAR: Paint = { scan: 'wood-dark', tint: [.34, .28, .24], grime: .7, wet: .8 };
const IRON: Paint = { scan: 'metal-flaking', tint: [.42, .4, .38], grime: .8, wet: .5 }, DOOR: Paint = { scan: 'metal-green', tint: [.5, .62, .5], grime: .9, wet: .5 }, ROPE: Paint = { scan: 'plain', tint: [.34, .26, .16], grime: .4 }, MARK: Paint = { scan: 'plain', tint: [.62, .6, .52], wet: .2 }, INK: Paint = { scan: 'plain', tint: [.02, .02, .02] }, RED: Paint = { scan: 'plain', tint: [.5, .05, .03], wet: .5 };
const HULLS: Record<BoatName, Paint> = { fish: { scan: 'wood-dark', tint: [.5, 1.1, 1], grime: .6, wet: .6 }, kitchen: { scan: 'wood-dark', tint: [2, .5, .36], grime: .6, wet: .6 }, ice: { scan: 'wood-dark', tint: [.6, .85, 1.3], grime: .6, wet: .6 }, nets: TAR, old: { scan: 'wood-dark', tint: [1.5, 1.05, .4], grime: .7, wet: .6 } };
const plank = (i: number, k: number): Paint => { const t = .62 + hash2(i, k) * .6; return { scan: 'wood-planks', tint: [.74 * t, .56 * t, .4 * t], grime: .6, wet: .45 }; };

/** a stretch of bank: from its left to its right end as one sees it from the water */
type Bank = readonly [ax: number, az: number, bx: number, bz: number];
const B = BASIN, C = CANAL;
const BANKS: readonly Bank[] = [[0, B.z1, B.x0, B.z1], [C.x1, C.z1, C.x0, C.z1], [C.x0, C.z0, C.x1, C.z0], [B.x0, -91.9, B.x0, B.z0], [B.x0, B.z0, B.x1, B.z0], [B.x1, B.z0, B.x1, -95.3], [B.x1, -86.4, B.x1, -81.2]];

function banks(s: Shape): void {
  for (const [k, [ax, az, bx, bz]] of BANKS.entries()) { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 1.5)), w = l / n; s.at([ax, 0, az], Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI, () => {
    for (let i = 0; i < n; i++) { const t = .86 + hash2(k * 40 + i, 7) * .3; s.box([i * w + .008, Y - .3, -.42], [(i + 1) * w - .008, Y + .05, .1], { ...STONE, tint: [.7 * t, .66 * t, .58 * t] }, { bevel: .025, skip: 'y' }); }
    s.box([0, BED - .1, -.3], [l, WATER + .22, .03], SLIME, { skip: 'yYz' }); s.box([0, WATER + .22, -.3], [l, Y - .3, .02], STONE, { skip: 'yYz' });
    // old tyres on ropes, that save the boats' sides
    for (let x = 2.2 + hash2(k, 3); x < l - 1; x += 3.7) s.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = i / 12 * 6.283; return [x + Math.cos(a) * .3, WATER + .24 + Math.sin(a) * .3, .13]; }), .085, INK, 7);
  }); }
}
function outs(s: Shape): void {
  const rise = (Y - BED) / RISERS; for (const [x, z, wide, turn] of OUTS) s.at([x, 0, z], turn, () => {
    for (let i = 1; i < RISERS; i++) s.box([-wide / 2, BED - .1, -i * TREAD], [wide / 2, Y - i * rise, -(i - 1) * TREAD + .03], i < 3 ? STONE : SLIME, { bevel: .02, skip: 'yZ' });
    for (const k of [-1, 1]) { const u = k * (wide / 2 + .1); s.tube([[u, Y, .1], [u, Y + .9, .1], [u, Y + .9, -.3], [u, WATER + .1, -RISERS * TREAD], [u, BED, -RISERS * TREAD]], .03, IRON, 7); }
  });
}
/** planks laid across, one by one */
function deck(s: Shape, [x0, x1, z0, z1]: Deck, y: number, seed: number, along: boolean): void {
  const l = along ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(l / .24)), w = l / n;
  for (let i = 0; i < n; i++) { const a = i * w + .006, b = (i + 1) * w - .006, d = (hash2(seed + 9, i) - .5) * .05; if (along) s.box([x0 + a, y - .045, z0 + d], [x0 + b, y, z1 + d], plank(seed, i), { bevel: .006 }); else s.box([x0 + d, y - .045, z0 + a], [x1 + d, y, z0 + b], plank(seed, i), { bevel: .006 }); }
}
/** where a rope is hung: along the broad way, open where a plank or the next stretch leaves it */
const ROPES: readonly Bank[] = [
  [-8.85, -81.4, -8.85, -82.7], [-8.85, -83.9, -8.85, -90], [-8.85, -91.2, -8.85, -92.9], [-6.75, -79.4, -6.75, -81.2], [-6.75, -82.8, -6.75, -87.2], [-6.75, -88.8, -6.75, -93.3], [-6.75, -95.15, -13.1, -95.15], [-9, -93.05, -15.35, -93.05], [-15.35, -93.05, -15.35, -95.2], [-15.35, -96.4, -15.35, -99.6], [-15.35, -101.2, -15.35, -105.1], [-13.25, -97, -13.25, -103.2],
];
function way(s: Shape): void {
  for (const [i, d] of WAY.entries()) { const [x0, x1, z0, z1] = d, along = x1 - x0 > z1 - z0, l = along ? x1 - x0 : z1 - z0; deck(s, d, DECK, 60 + i, along);
    for (const k of [0, 1]) s.box(along ? [x0, DECK - .2, k ? z1 - .3 : z0 + .14] : [k ? x1 - .3 : x0 + .14, DECK - .2, z0], along ? [x1, DECK - .045, k ? z1 - .14 : z0 + .3] : [k ? x1 - .14 : x0 + .3, DECK - .045, z1], TAR);
    // the barrels it swims on
    for (let a = .7; a < l; a += 1.5) { const p = (t: number): V3 => (along ? [x0 + a, WATER + .13, z0 + (z1 - z0) * t] : [x0 + (x1 - x0) * t, WATER + .13, z0 + a]), by = hash2(i, Math.round(a * 10)); s.tube([p(.03), p(.48)], .27, by < .4 ? DOOR : IRON, 11, true); s.tube([p(.52), p(.97)], .27, by < .7 ? IRON : DOOR, 11, true); }
  }
  for (const [k, [ax, az, bx, bz]] of ROPES.entries()) { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 2.1)), on = (t: number): [number, number] => [ax + (bx - ax) * t, az + (bz - az) * t];
    for (let i = 0; i <= n; i++) { const [x, z] = on(i / n); s.tube([[x, WATER - .2, z], [x + (hash2(k, i) - .5) * .04, DECK + 1.02, z]], .045, OLD, 7, true); }
    for (let i = 0; i < n; i++) { const [x0, z0] = on(i / n), [x1, z1] = on((i + 1) / n); for (const up of [.92, .5]) s.tube([0, .25, .5, .75, 1].map((t): V3 => [x0 + (x1 - x0) * t, DECK + up - .09 * (1 - (2 * t - 1) ** 2), z0 + (z1 - z0) * t]), .017, ROPE, 5); }
  }
}
/** a flat boat: a hull that comes in below, a deck of planks, a belt of wood, and a bollard on each corner */
function boat(s: Shape, name: BoatName, k: number): void {
  const [x0, x1, z0, z1] = BOATS[name], by = HULLS[name], along = x1 - x0 > z1 - z0, half = (along ? x1 - x0 : z1 - z0) / 2, wide = (along ? z1 - z0 : x1 - x0) / 2;
  s.at([(x0 + x1) / 2, 0, (z0 + z1) / 2], along ? 90 : 0, () => {
    const ring = (y: number, inn: number): V3[] => { const w = wide - inn, h = half - inn; return [[-w, y, h - .5], [-w + .45, y, h], [w - .45, y, h], [w, y, h - .5], [w, y, -h + .5], [w - .45, y, -h], [-w + .45, y, -h], [-w, y, -h + .5]]; };
    const a = ring(WATER - .35, .28), b = ring(DECK - .04, 0), belt = ring(DECK - .16, -.03); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; s.quad(a[i]!, a[j]!, b[j]!, b[i]!, by); s.tube([belt[i]!, belt[j]!], .05, OLD, 6); }
    deck(s, [-wide + .06, wide - .06, -half + .5, half - .5], DECK, 80 + k, false); for (const e of [-1, 1]) s.box([-wide + .42, DECK - .06, e > 0 ? half - .5 : -half + .02], [wide - .42, DECK + .01, e > 0 ? half - .02 : -half + .5], by, { bevel: .02 });
    for (const [u, v] of [[-1, -1], [1, 1], [1, -1], [-1, 1]] as const) s.box([u * (wide - .2) - .07, DECK - .1, v * (half - .62) - .07], [u * (wide - .2) + .07, DECK + .34, v * (half - .62) + .07], OLD, { bevel: .015 });
  });
}
/** a cord of small lanterns between two masts: from, to, and how high over the deck. High beside the way, where the lens goes round him, and low over the boats */
const CORDS: readonly (readonly [ax: number, az: number, bx: number, bz: number, up: number])[] = [
  // (and the way in: from the foot of the bridge's stair, past the first house to the gap in the fence)
  [-39.62, -73.4, -39.1, -75.1, 2.95], [-38.35, -77.5, -38.35, -79, 2.9], // (none at z -76: there the lens hangs when he comes by the travel stop)
  [-8.95, -81.4, -8.95, -86, 2.85], [-8.95, -86, -8.95, -92.6, 2.85], [-6.65, -83.2, -6.65, -87.2, 2.85], [-9.4, -95.25, -13, -95.25, 2.85], [-15.45, -96.45, -15.45, -104.8, 2.85],
  [-3.35, -91.2, -3.35, -85.2, 2], [-18.65, -103.6, -18.65, -97.2, 2], [-5.5, -83.5, -.2, -83.5, 2], [.5, -104, .5, -96.8, 2], [-32.4, CANAL.z0 + .3, -26.2, CANAL.z0 + .3, 2.5], [-26.2, CANAL.z0 + .3, -20, CANAL.z0 + .3, 2.5],
];
const PAPER = [[1, .42, .1], [1, .15, .05], [1, .34, .08], [1, .15, .05], [1, .5, .18]] as const;
/** every lantern on the cords: each lies in the water by itself (water.ts) */
export const hung = (): { at: V3; colour: readonly [number, number, number] }[] => CORDS.flatMap(([ax, az, bx, bz, up], k) => { const l = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(l / .85)); return Array.from({ length: n }, (_, i) => { const t = (i + .5) / n; return { at: [ax + (bx - ax) * t, DECK + up - Math.sin(t * Math.PI) * l * .06 - .2, az + (bz - az) * t] as V3, colour: PAPER[(i * 3 + k) % PAPER.length]! }; }); });
function cords(b: Block): void {
  const s = b.walls; for (const [ax, az, bx, bz, up] of CORDS) { for (const [x, z] of [[ax, az], [bx, bz]] as const) s.tube([[x, WATER - .3, z], [x + .02, DECK + up + .12, z]], .04, OLD, 7, true); const l = Math.hypot(bx - ax, bz - az); s.tube(Array.from({ length: 11 }, (_, i): V3 => { const t = i / 10; return [ax + (bx - ax) * t, DECK + up - Math.sin(t * Math.PI) * l * .06, az + (bz - az) * t]; }), .008, INK, 4); }
  hung().forEach(({ at, colour }, i) => { s.at(at, 0, () => { paper(s, .12 + i % 3 * .015, colour); }); if (i % 2 === 0) s.lamp({ at: [at[0], at[1] - .15, at[2]], colour, power: 13, reach: 5, kind: 'lamp' }); });
}
const LOW = CANAL.z1 + .1, FAR = CANAL.z0 - .1;
function hump(s: Shape): void {
  const { x, half, up, steps, run } = HUMP, r = up / steps;
  for (const [z, k] of [[LOW, 1], [FAR, -1]] as const) for (let i = 0; i < steps; i++) { const a = z + k * (steps - i - 1) * run, b = z + k * (steps - i) * run; s.box([x - half, Y - .05, Math.min(a, b) - .02], [x + half, Y + (i + 1) * r, Math.max(a, b)], STONE, { bevel: .02, skip: 'y' }); }
  deck(s, [x - half, x + half, FAR, LOW], Y + up, 97, false);
  for (const k of [-1, 1]) {
    const u = x + k * (half - .08), foot = steps * run; s.box([u - .09, Y + up - .34, FAR], [u + .09, Y + up - .045, LOW], TAR); s.tube([[u, Y + .95, LOW + foot], [u, Y + up + .95, LOW], [u, Y + up + .95, FAR], [u, Y + .95, FAR - foot]], .045, OLD, 7, true);
    for (const [z, y] of [[LOW + foot, Y], [LOW, Y + up], [(LOW + FAR) / 2, Y + up], [FAR, Y + up], [FAR - foot, Y]] as const) s.tube([[u, y, z], [u, y + .95, z]], .04, OLD, 7);
  }
  for (const z of [LOW, FAR]) s.at([x - half + .08, Y + up + 1.2, z], 0, () => lantern(s, { size: .17, colour: WARM })); s.lamp({ at: [x - half, Y + up + .9, (LOW + FAR) / 2], colour: WARM, power: 18, reach: 8, kind: 'lamp' });
}
/** The flood door: a leaf of iron in a frame, held down by its own weight, with the two chains and the wheel that would lift it. Before it the marks, and a red line where the river stops */
function gate(s: Shape): void {
  const { x, top } = GATE, z0 = CANAL.z0, z1 = CANAL.z1, mid = (z0 + z1) / 2, head = top + 1.7;
  s.box([x - .1, BED, z0 + .1], [x + .08, top, z1 - .1], DOOR, { bevel: .02 }); for (let y = 63; y < top; y += .7) s.box([x + .06, y, z0 + .3], [x + .2, y + .13, z1 - .3], DOOR, { bevel: .02 }); for (let z = z0 + .9; z < z1 - .5; z += 1.05) s.box([x + .06, BED, z - .06], [x + .15, top, z + .06], DOOR);
  for (const z of [z0 + .12, z1 - .12]) s.box([x - .32, BED, z - .22], [x + .32, head, z + .22], IRON, { bevel: .03, skip: 'y' }); s.box([x - .34, head, z0 - .15], [x + .34, head + .36, z1 + .15], IRON, { bevel: .04 });
  for (const z of [mid - 1.7, mid + 1.7]) { s.tube([[x, top, z], [x, head + .1, z]], .035, IRON, 6); s.tube([[x - .12, head + .6, z], [x + .12, head + .6, z]], .28, IRON, 14, true); } s.tube([[x, head + .6, mid - 1.9], [x, head + .6, mid + 1.9]], .06, IRON, 8, true);
  const hub: V3 = [x + .52, Y + 1.15, z1 - .12], spoke = (i: number): V3 => { const a = i / 18 * 6.283; return [hub[0], hub[1] + Math.cos(a) * .42, hub[2] + Math.sin(a) * .42]; };
  s.tube(Array.from({ length: 19 }, (_, i) => spoke(i)), .03, RED, 7); for (const i of [0, 6, 12]) s.tube([hub, spoke(i)], .018, RED, 5); s.tube([[x + .3, hub[1], hub[2]], [x + .56, hub[1], hub[2]]], .05, IRON, 8, true);
  s.box([x + .2, WATER - .5, z0 + .5], [x + .23, top - .3, z0 + .72], MARK); for (let i = 0; i < 28; i++) s.box([x + .23, WATER - .4 + i * .1, z0 + .5], [x + .234, WATER - .38 + i * .1, z0 + (i % 5 ? .6 : .68)], INK); s.box([x + .23, 63.89, z0 + .49], [x + .236, 63.92, z0 + .73], RED);
  s.lamp({ at: [x + 1, head - .3, mid], colour: [1, .25, .1], power: 22, reach: 9, kind: 'lamp' }); s.at([x + .5, head - .1, mid], 0, () => lantern(s, { size: .16, colour: [1, .16, .05] }));
}
/** fences where the yard's earth goes on: from corner to corner */
const FENCES: readonly (readonly [readonly [number, number], readonly [number, number]])[] = [[[-31.9, -72.6], [-30.2, -72.6]], [[-20.9, -72.4], [-19.2, -72.4]], /* (between these two the way to the lantern makers: ../lantern-yard) */ [[-6.8, -76.8], [-5.1, -76.8]], [[-.5, -76.8], [.9, -76.8]], [[3.4, -86.8], [3.4, -85.2]], [[3.4, -82], [3.4, -80.6]], [[8, -108.6], [8, -103.8]], [[8, -99.6], [8, -95.8]], [[-20.7, -111.2], [-16.6, -111.2]], [[-38.2, -89.7], [-38.2, -85.2]]];

export function drawn(b: Block): void {
  const s = b.walls; banks(s); outs(s); way(s); hump(s); gate(s); (Object.keys(BOATS) as BoatName[]).forEach((name, k) => { boat(s, name, k); }); wares(b); walls(b); for (const z of [-100.1, -101.3]) s.at([-17.95, DECK, z], 0, () => { stove(s, true); }); const r = dice(53); for (const f of FENCES) boards(s, f, r);
  for (const [i, [x0, x1, z0, z1]] of PLANKS.entries()) { const along = x1 - x0 > z1 - z0, m = along ? (z0 + z1) / 2 : (x0 + x1) / 2; for (const k of [-.31, 0, .31]) s.box(along ? [x0, DECK + .005, m + k - .15] : [m + k - .15, DECK + .005, z0], along ? [x1, DECK + .05, m + k + .15] : [m + k + .15, DECK + .05, z1], plank(120 + i, Math.round(k * 9) + 4), { bevel: .008 }); }
  // the blocks that the ice lies on: slats round a zinc tray
  for (const [k, [, x, z, turn]] of TABLES.entries()) s.at([x, DECK, z], turn, () => { s.box([-.78, 0, -.43], [.78, .78, .43], plank(140 + k, 2), { bevel: .015 }); for (const u of [-.79, 0, .79]) s.box([u - .05, 0, .43], [u + .05, .8, .46], OLD); s.box([-.82, .78, -.47], [.82, .9, .47], { scan: 'metal-flaking', tint: [.9, .95, 1], wet: .9, grime: .4 }, { bevel: .015 }); s.lamp({ at: [0, 1.7, .5], colour: WARM, power: 15, reach: 6, kind: 'lamp' }); });
  cords(b); line(s);
}
const box = (tone: Solid['tone'], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: Math.abs(x1 - x0) / 2, hy: (y1 - y0) / 2, hz: Math.abs(z1 - z0) / 2 });
/** what he stands on and what holds him */
export function also(): Solid[] {
  const rise = (Y - BED) / RISERS, { x, half, up, steps, run } = HUMP;
  return [
    ...[...WAY, ...Object.values(BOATS)].map(([x0, x1, z0, z1]) => box('floor', x0, x1, DECK - .25, DECK, z0, z1)), ...PLANKS.map(([x0, x1, z0, z1]) => box('floor', x0, x1, DECK - .1, DECK + .05, z0, z1)),
    ...ROPES.map(([ax, az, bx, bz]) => box('wall', Math.min(ax, bx) - .04, Math.max(ax, bx) + .04, DECK, DECK + .95, Math.min(az, bz) - .04, Math.max(az, bz) + .04)),
    ...OUTS.flatMap(([ox, oz, wide, turn]) => { const a = turn * Math.PI / 180, dx = -Math.sin(a), dz = -Math.cos(a), across = Math.abs(dx) > .5, u = across ? TREAD / 2 : wide / 2, v = across ? wide / 2 : TREAD / 2; return Array.from({ length: RISERS - 1 }, (_, n) => { const m = (n + .5) * TREAD, cx = ox + dx * m, cz = oz + dz * m; return box('floor', cx - u, cx + u, BED - .1, Y - (n + 1) * rise, cz - v, cz + v); }); }),
    ...([[LOW, 1], [FAR, -1]] as const).flatMap(([z, k]) => Array.from({ length: steps }, (_, i) => box('floor', x - half, x + half, Y - .05, Y + (i + 1) * up / steps, z + k * (steps - i - 1) * run, z + k * (steps - i) * run))), box('floor', x - half, x + half, Y + up - .3, Y + up, FAR, LOW),
    ...[-1, 1].map((k) => box('wall', x + k * (half - .08) - .05, x + k * (half - .08) + .05, Y + up, Y + up + .95, FAR, LOW)), box('wall', GATE.x - .3, GATE.x + .2, BED, GATE.top, C.z0, C.z1),
    ...TABLES.map(([, tx, tz, turn]) => { const over = Math.abs(turn) === 90; return box('wall', tx - (over ? .47 : .82), tx + (over ? .47 : .82), DECK, DECK + 1.1, tz - (over ? .82 : .47), tz + (over ? .82 : .47)); }),
    ...STANDS.map(([, tx, tz, turn, w, d, high]) => { const over = Math.abs(turn) === 90, u = over ? d : w, v = over ? w : d; return box('wall', tx - u, tx + u, DECK, DECK + high, tz - v, tz + v); }),
    ...flatSolids(), box('wall', -18.25, -17.65, DECK, DECK + .75, -101.65, -99.75),
    ...FENCES.map(([[ax, az], [bx, bz]]) => box('wall', Math.min(ax, bx) - .05, Math.max(ax, bx) + .05, Y - .03, Y + 2.7, Math.min(az, bz) - .05, Math.max(az, bz) + .05)),
  ];
}
