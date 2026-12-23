// What stands on Station Road: the verge between the paving and the cliff, the lamps at the drop, and the station's own things on its forecourt.
// All of it is placed as the road runs: metres along it from its south end, and metres across from its middle, to the cliff side (the drop is at -3.9).
import { openStationRoad, STATION_ROAD, type StationRoadName } from '../../look/catalogue/station-road';
import { openProps, PROPS, type PropName } from '../../look/catalogue/catalogue';
import { openStation, STATION, type StationName } from '../../look/catalogue/station';
import type { Solid } from '../../core/place';
import { Green } from '../../look/green/green';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { painted, plain, turned } from '../../look/things/make';
import type * as THREE from 'three/webgpu';
import { LORRY, lorry, type Load } from './lorry';
import { BARE, CUT, PLAN, turned as boxTurn, Y } from './plan';
import type { Put } from './signs';

const RAD = Math.PI / 180, WAY = PLAN.way.map((w) => w.at);
/** a place on the road, and the turn that lets a thing there look across it to the drop */
export function on(along: number, across: number, up = 0): { at: V3; turn: number } {
  let run = 0; for (let i = 0; i + 1 < WAY.length; i++) {
    const a = WAY[i]!, b = WAY[i + 1]!, dx = b[0] - a[0], dz = b[2] - a[2], long = Math.hypot(dx, dz); if (along > run + long && i + 2 < WAY.length) { run += long; continue; }
    const t = (along - run) / long, nx = -dz / long, nz = dx / long; return { at: [a[0] + dx * t + nx * across, Y + up, a[2] + dz * t + nz * across], turn: Math.atan2(-nx, -nz) / RAD };
  } throw new Error('off the road');
}
export const LONG = WAY.slice(1).reduce((n, b, i) => n + Math.hypot(b[0] - WAY[i]![0], b[2] - WAY[i]![2]), 0);

const SLABS: Paint = { scan: 'concrete-stained', tint: [.62, .6, .57], wet: .9, grime: 1 }, KERB: Paint = { scan: 'paving-granite', tint: [.85, .85, .85], wet: .8, grime: .9 };
/** the hall's open stair, as the road runs: along it, and across */
const STAIR = { from: 23.1, to: 36.7, near: 5.28, far: 7.32 } as const;
const STONE: Paint = { scan: 'paving-slabs', tint: [.62, .6, .6], wet: .8, grime: .55 };
/** the paving, from the edge over the drop to the kerb before the cliff */
export const EDGE = -3.98;
export function paving(wet: Shape): void { const N = Math.ceil(LONG / 3); for (let i = 0; i < N; i++) { const [p, q] = [LONG * i / N, LONG * (i + 1) / N], a = on(p, EDGE).at, b = on(q, EDGE).at, c = on(q, 3.8).at, d = on(p, 3.8).at; wet.quad(a, d, c, b, STONE, { normal: [0, 1, 0], uv: [[p, -EDGE], [p, -3.8], [q, -3.8], [q, -EDGE]] }); } }
/** from the paving's edge to the foot of the cliff, a hand higher than the road, with a kerb */
export function verge(wet: Shape, s: Shape): void {
  const N = Math.ceil(LONG / 4), rim: V3[] = [];
  for (let i = 0; i < N; i++) { const a = LONG * i / N, b = LONG * (i + 1) / N, strip = (m: number, n: number): void => { const [p, q, r, t] = [on(a, m, .1).at, on(b, m, .1).at, on(b, n, .1).at, on(a, n, .1).at]; wet.quad(p, t, r, q, SLABS, { normal: [0, 1, 0], uv: [[p[0], p[2]], [t[0], t[2]], [r[0], r[2]], [q[0], q[2]]] }); }; if (CUT && b > STAIR.from && a < STAIR.to) { strip(3.72, STAIR.near); strip(STAIR.far, 21); } else strip(3.72, 21); strip(21, 29); /* (behind the stalls in the north, as far as the rock) */ }
  // the ends of the hole are not the ends of the strips: this closes what is left open
  if (CUT) for (const [a, b] of [[Math.floor(STAIR.from / (LONG / N)) * LONG / N, STAIR.from], [STAIR.to, Math.ceil(STAIR.to / (LONG / N)) * LONG / N]] as const) { const [p, q, r, t] = [on(a, STAIR.near, .1).at, on(b, STAIR.near, .1).at, on(b, STAIR.far, .1).at, on(a, STAIR.far, .1).at]; wet.quad(p, t, r, q, SLABS, { normal: [0, 1, 0], uv: [[p[0], p[2]], [t[0], t[2]], [r[0], r[2]], [q[0], q[2]]] }); }
  for (let i = 0; i <= N; i++) rim.push(on(LONG * i / N, 3.7).at); s.sweep([[-.11, -.2], [.11, -.2], [.11, .11], [-.09, .11], [-.11, .09]], rim, KERB);
}

const IRON = painted([.03, .07, .055], { wet: .6 }), SHADE = plain([.03, .1, .07], { wet: .9, grime: .8 }), INNER = plain([.95, .74, .48], { glow: .02 }), BULB = plain([1, .74, .42], { glow: .7 });
/** where a lamp stands: metres along the road */
export const LAMPS = [6, 19, 33, 46, 60, 74, 88, 102, 114] as const, /** two more by the cliff, where the railway takes the evening light */ INNER_LAMPS = [83, 110.5] as const;
/** a yard lamp on a tall iron post at the drop, its enamel shade out over the road */
export function lamps(s: Shape): void {
  for (const [a, across, more] of [...LAMPS.map((q) => [q, -3.62, 180] as const), ...INNER_LAMPS.map((q) => [q, 4.4, 0] as const)]) { const { at, turn } = on(a, across, across > 0 ? .1 : 0); s.at(at, turn + more, () => {
    turned(s, [0, 0, 0], [[.16, 0], [.16, .06], [.12, .1], [.1, .42], [.06, .5], [.05, 4.4], [.07, 4.44], [.03, 4.7], [0, 4.74]], IRON, 10);
    s.tube([[0, 4.3, 0], [0, 4.62, .5], [0, 4.7, 1.1], [0, 4.55, 1.5]], .024, IRON, 6, true); s.tube([[0, 3.7, 0], [0, 4.2, .3], [0, 4.63, .7]], .014, IRON, 5);
    turned(s, [0, 4.2, 1.5], [[.34, 0], [.35, .012], [.27, .1], [.09, .22], [.06, .34], [0, .35]], SHADE, 16); turned(s, [0, 4.2, 1.5], [[0, .2], [.09, .19], [.265, .085], [.335, .006]], INNER, 16); turned(s, [0, 4.17, 1.5], [[0, 0], [.04, .01], [.06, .06], [.04, .12], [.02, .16]], BULB, 8);
    s.lamp({ at: [0, 4.05, 1.5], colour: [1, .72, .42], power: 60, reach: 13, kind: 'lamp' });
  }); }
}

/** lorries that stand on the verge, their right wheels to the road; `turn` 90 looks south, -90 north */
export const LORRIES: readonly { along: number; across: number; turn: number; load: Load; seed: number; open?: boolean; lit?: boolean }[] = [
  { along: 9.6, across: 5.5, turn: -88, load: 'crates', seed: 0, open: true }, { along: 69, across: 5.6, turn: 91, load: 'canvas', seed: 1, lit: true }, { along: 98, across: 5.4, turn: -90, load: 'sacks', seed: 2 },
];
export function lorriesOf(s: Shape): Solid[] {
  return LORRIES.flatMap((q): Solid[] => {
    const { at, turn } = on(q.along, q.across, .1), way = turn + q.turn, t = way * RAD; s.at(at, way, () => lorry(s, q));
    const box = (z0: number, z1: number, y0: number, y1: number, half: number): Solid => { const z = (z0 + z1) / 2; return { x: at[0] + Math.sin(t) * z, y: at[1] + (y0 + y1) / 2, z: at[2] + Math.cos(t) * z, hx: half, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, rot: boxTurn(way), tone: 'wall' }; };
    // (the bed as high as its boards, the cab, the nose: one can jump from one to the other)
    return [box(LORRY.back, .57, 0, q.load === 'canvas' ? 2.5 : q.load === 'none' ? LORRY.bed : 1.6, LORRY.wide / 2), box(.6, 1.9, 0, 2.32, .95), box(1.9, 2.95, 0, 1.45, .98)];
  });
}

/** Tsang on every wall: on the house ends, the station's foot and the piers under the line. A few hang crooked */
export const POSTERS: readonly Put[] = [
  ...([[-.9, 1.75, 0], [0, 1.8, -2], [.9, 1.72, 1.5]] as const).map(([x, y, tilt]): Put => { const t = BARE.turn * RAD; return { face: 'poster', at: [BARE.x + Math.cos(t) * x + Math.sin(t) * .06, Y + y, BARE.z - Math.sin(t) * x + Math.cos(t) * .06], turn: BARE.turn, wide: .8, tall: 1.15, tilt }; }),
  ...([[6.1, 0], [7.4, 3]] as const).map(([z, tilt]): Put => ({ face: 'poster', at: [182.74, Y + .95, z], turn: -90, wide: .76, tall: 1.1, tilt })), { face: 'poster', at: [186.4, Y + .95, 10.16], turn: 0, wide: .76, tall: 1.1, tilt: -2 },
];

interface Stands<K> { name: K; along: number; across: number; /** degrees more than looking across the road to the drop */ turn?: number; /** nothing solid: one walks over or round it */ soft?: true }
/** the forecourt is from 44 to 56 m; freight waits by the south end, where lorries load */
const ROAD: readonly Stands<StationRoadName>[] = [
  { name: 'departures-board', along: 41.5, across: 4.9, turn: 14 }, { name: 'timetable-pole', along: 57.5, across: 4.4 }, { name: 'drinks-cabinet', along: 49.86, across: 5.2, turn: -26 }, { name: 'scroll-bench', along: 53.92, across: 7.16, turn: -26 }, { name: 'scroll-bench', along: 61.5, across: 7 },
  { name: 'case-stack', along: 55.19, across: 9.06, turn: 12 }, { name: 'dock-truck', along: 56.22, across: 7.8, turn: -35 },
  { name: 'tally-board', along: 21, across: 5.2, turn: -8 }, { name: 'case-stack', along: 17.6, across: 5.2, turn: -6 }, { name: 'case-stack', along: 15.9, across: 5.5, turn: 84 }, { name: 'dock-truck', along: 14.2, across: 4.9, turn: 40 }, { name: 'case-stack', along: 26, across: -3.1, turn: 6 }, { name: 'case-stack', along: 63.6, across: -3.1, turn: -5 }, { name: 'dock-truck', along: 96, across: -3, turn: 95 }, { name: 'tied-parcel', along: 18.9, across: 4.7, turn: 25, soft: true }, { name: 'tied-parcel', along: 19.5, across: 5, turn: -50, soft: true },
];
const OLD: readonly Stands<StationName>[] = [
  { name: 'ticket-office', along: 39.7, across: 7.26, turn: -24 }, { name: 'news-stand', along: 39.3, across: 5, turn: -10 }, { name: 'post-clock', along: 55.2, across: 4.6, turn: 90 }, { name: 'platform-cart', along: 16.6, across: 7.4, turn: 20 }, { name: 'litter-bin', along: 48.58, across: 4.69, turn: -26 }, { name: 'sack-truck', along: 19.9, across: 6.4, turn: 60 },
  { name: 'stone-bench', along: 66, across: -2.9, turn: 180 }, { name: 'stone-bench', along: 80, across: -2.9, turn: 180 }, { name: 'fuchsia', along: 40.96, across: 7.13, soft: true }, { name: 'fuchsia', along: 46.61, across: 9.58, soft: true },
];
/** a noodle cart under the lamp at the drop, and where its guests sit */
const COOK: readonly Stands<PropName>[] = [{ name: 'noodle-cart', along: 58.4, across: -2.9, turn: 180 }, { name: 'soup-boiler', along: 60.6, across: -3.15, turn: 180 }, { name: 'stool', along: 57.6, across: -1.75, soft: true }, { name: 'stool', along: 58.5, across: -1.62, turn: 30, soft: true }, { name: 'stool', along: 59.5, across: -1.8, turn: 60, soft: true }, { name: 'bin', along: 56.3, across: -3.2, turn: 180 }];
/** where each stands, and half its depth across the road */
export const stands = (): { name: string; at: V3; half: number }[] => [...ROAD.map((q) => ({ ...q, size: STATION_ROAD[q.name].size })), ...OLD.map((q) => ({ ...q, size: STATION[q.name].size })), ...COOK.filter((q) => !q.soft).map((q) => ({ ...q, size: PROPS[q.name].size }))].concat(LORRIES.map((q) => ({ ...q, name: 'lorry' as const, size: [LORRY.wide, LORRY.high, LORRY.long] })) as never[]).map((q) => { const t = (q.turn ?? 0) * RAD; return { name: q.name, at: on(q.along, q.across).at, half: (Math.abs(Math.cos(t)) * q.size[2]! + Math.abs(Math.sin(t)) * q.size[0]!) / 2 }; });
export async function furniture(): Promise<{ things: THREE.Object3D[]; solids: Solid[] }> {
  const [road, old, food] = await Promise.all([openStationRoad(), openStation(), openProps()]), a = new Green(), b = new Green(), c = new Green(), solids: Solid[] = [];
  const stand = <K extends string>(q: Stands<K>, [w, h, d]: readonly number[], put: () => void, g: Green): void => { const { at, turn } = on(q.along, q.across, q.across > 3.7 ? .1 : 0), way = turn + (q.turn ?? 0); g.at(at, way, put); if (!q.soft) solids.push({ x: at[0], y: at[1] + h! / 2, z: at[2], hx: w! / 2 * .92, hy: h! / 2, hz: d! / 2 * .92, rot: boxTurn(way), tone: 'wall' }); };
  for (const q of ROAD) stand(q, STATION_ROAD[q.name].size, () => road.put(a, q.name), a); for (const q of OLD) stand(q, STATION[q.name].size, () => old.put(b, q.name), b); for (const q of COOK) stand(q, PROPS[q.name].size, () => food.put(c, q.name), c);
  return { things: [road.mesh(a), old.mesh(b), food.mesh(c)], solids };
}
