// The room on the tea lodging's roof: somebody mends radios here and lives beside the bench. One sees its mast from the road, and his line leads up to the
// lodging (hooks.ts). In by the door from the edge of the roof, by the window in the south, or by the hatch, from the scale house. What there is to find out
// stands on the desk: a set that he tunes himself (zone/open/radio.ts); what there is to take lies in the corner behind it (finds.ts, 'mender').
import type * as THREE from 'three/webgpu';
import { openHome, type HomeName } from '../../look/catalogue/home';
import { openNewTower } from '../../look/catalogue/new-tower';
import { openWorkshop, type WorkshopName } from '../../look/catalogue/workshop';
import { Green } from '../../look/green/green';
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { hut, hutBoxes, inHut, type Hut } from '../../look/street/hut';
import { MENDER, SHUT, east, inRoom } from './where';

const WARM = [1, .72, .42] as const, FLOOR = .03, BENCH = .958, DESK = .812;
const plain = (r: number, g: number, b: number, glow?: number): Paint => ({ scan: 'plain', tint: [r, g, b], ...(glow && { glow }) }), MAST: Paint = { scan: 'metal-green', tint: [.55, .5, .46], wet: .6, grime: .8 }, WOOD: Paint = { scan: 'wood-planks', tint: [.5, .34, .22], grime: .5 };
export const ROOM: Hut = {
  at: inRoom(0, 0), turn: east(MENDER.s), size: [6.6, 4.6, 2.9], hatch: { at: [.5, .1], size: [1.7, 2] },
  openings: [{ side: 's', at: -1.6, wide: 1.2, high: 2.25 }, { side: 'w', at: .45, wide: 1.9, low: .5, high: 2.5 }],
  outer: { scan: 'metal-sheet', tint: [.72, .62, .5], wet: .7, grime: .85 }, inner: { scan: 'plaster-teal', tint: [.95, .82, .62], grime: .5 }, floor: { scan: 'wood-planks', tint: [.56, .4, .28], grime: .5 }, roof: { scan: 'roof-tin', tint: [.6, .5, .42], wet: .9, grime: .8 }, frame: { scan: 'wood-dark', tint: [.2, .42, .36], grime: .4 },
};
/** from the middle of the room: where, how high over its floor, the turn, and half its size where he would walk into it (as it stands, north and out) */
type Put<N> = readonly [name: N, x: number, y: number, z: number, turn: number, stops?: readonly [hx: number, hz: number, high: number]];
const WORK: readonly Put<WorkshopName>[] = [
  ['workbench', 1, 0, -1.76, 0, [1.36, .36, .96]], ['pegboard', .2, 1.5, -2.13, 0], ['parts-cabinet', 1.15, 1.5, -2.13, 0], ['pegboard', 2.05, 1.5, -2.13, 0],
  ['task-lamp', 1.7, BENCH, -1.86, -20], ['receiver', .95, BENCH, -1.78, 12], ['receiver', -.02, BENCH, -1.9, -14], ['magnifier', .5, BENCH, -1.62, 30], ['parts-tray', 1.35, BENCH, -1.56, 8], ['wire-spool', .22, BENCH, -1.55, 50], ['fuse-drawers', 2.2, BENCH, -1.9, -8], ['bench-fan', 2.05, BENCH, -1.62, -35],
  // two sets that wait on the floor for their turn
  ['repair-stool', .75, 0, -1.02, 0], ['receiver', -.72, 0, -1.92, 20], ['receiver', -.7, .33, -1.94, -6], ['boots', -.6, 0, 1.92, 170], ['apron', .35, .85, 2.13, 180],
  // outside by the window: the way up to the mast
  ['wall-ladder', -3.31, 0, -1.35, 270],
];
const HOME: readonly Put<HomeName>[] = [
  ['desk', 2.78, 0, .55, 270, [.36, .62, .82]], ['alarm-clock', 2.88, DESK, 1.02, 250], ['teacups', 2.72, DESK, .08, 40],
  ['gas-stove', 1.3, .78, 1.86, 180], ['kettle', 1.45, 1.02, 1.86, 210], ['rice-cooker', 1.95, .78, 1.88, 180], ['wall-shelf', 1.6, 1.6, 2.13, 180],
];
/** the board under the stove, and the bunk against the rock */
const COUNTER = { x0: .95, x1: 2.25, z0: 1.6, z1: 2.13, high: .78 } as const, BUNK = { x: -2.15, z: -1.7 } as const;
/** the mast on its roof: from the middle of the room, and how high (m over the tin) */
const TOP = 3.04, POLE = { x: -2.5, z: -1.5, high: 6.2 } as const;
/** its combs: how high (m over the tin), how long, which way (degrees off the gorge), how many teeth */
const COMBS = [[2.1, 1.5, 0, 6], [3, 1.9, 38, 7], [3.9, 1.3, -30, 5], [4.8, 1.7, 14, 6], [5.6, 1, -12, 4]] as const;
/** what closes the openings while it is shut: the middle of each, and half its size */
const BOARDS: readonly { at: V3; half: V3 }[] = !SHUT ? [] : [
  ...ROOM.openings.map(({ side, at, wide, high, low = 0 }): { at: V3; half: V3 } => { const along = side === 'n' || side === 's', n = side === 's' || side === 'e' ? 1 : -1, far = n * (ROOM.size[along ? 1 : 0] / 2 - .08), y = (low + high) / 2, t = .05; return along ? { at: [at, y, far], half: [wide / 2, (high - low) / 2, t] } : { at: [far, y, at], half: [t, (high - low) / 2, wide / 2] }; }),
  { at: [ROOM.hatch!.at[0], ROOM.size[2] + .07, ROOM.hatch!.at[1]], half: [ROOM.hatch!.size[0] / 2, .05, ROOM.hatch!.size[1] / 2] },
];
type Three = [number, number, number];
/** boards side by side, and two battens across them */
function boarded(b: Block): void {
  const s = b.walls; for (const { at: [x, y, z], half: [hx, hy, hz] } of BOARDS) {
    const flat = hy < .06, long = flat ? 0 : hx > hz ? 0 : 2, half = long ? hz : hx, n = Math.round(half * 2 / .2), w = half / n; for (let i = 0; i < n; i++) { const c = -half + w * (2 * i + 1), lo: Three = [x - hx, y - hy, z - hz], hi: Three = [x + hx, y + hy, z + hz], mid = long ? z : x; lo[long] = mid + c - w + .004; hi[long] = mid + c + w - .004; s.box(lo, hi, WOOD, { bevel: .006 }); }
    for (const e of [-.6, .6]) { const lo: Three = [x - hx, y - hy, z - hz], hi: Three = [x + hx, y + hy, z + hz]; if (flat) { lo[2] = z + e * hz - .05; hi[2] = z + e * hz + .05; hi[1] += .04; } else { lo[1] = y + e * hy - .05; hi[1] = y + e * hy + .05; const out = long ? 0 : 2; if ((out ? z : x) > 0) hi[out] += .04; else lo[out] -= .04; } s.box(lo, hi, WOOD, { bevel: .008 }); }
  }
}
export function room(b: Block): void {
  hut(b, ROOM); const s = b.walls;
  s.at(ROOM.at, ROOM.turn!, () => {
    boarded(b);
    const { x0, x1, z0, z1, high } = COUNTER; s.box([x0, high - .05, z0], [x1, high, z1], WOOD, { bevel: .01 }); for (const x of [x0 + .05, x1 - .05]) s.box([x - .04, FLOOR, z0 + .03], [x + .04, high - .05, z1 - .03], WOOD); s.box([x0, .32, z0 + .05], [x1, .35, z1 - .03], WOOD);
    // a bulb in the middle, one over the bench, and one before the door
    s.tube([[-.9, 2.9, .3], [-.9, 2.36, .3]], .008, plain(.03, .03, .03), 5); s.tube([[-.9, 2.36, .3], [-.9, 2.24, .3]], .045, plain(1, .78, .46, 1.1), 8, true);
    s.lamp({ at: [-.9, 2.14, .3], colour: WARM, power: 22, reach: 6.5, kind: 'lamp' }); s.lamp({ at: [1.35, 1.62, -1.5], colour: [1, .8, .55], power: 14, reach: 4, kind: 'lamp' });
    s.tube([[-1.6, 2.5, 2.3], [-1.6, 2.62, 2.62]], .016, MAST, 5); s.tube([[-1.6, 2.46, 2.62], [-1.6, 2.6, 2.62]], .06, plain(1, .76, .44, 1), 8, true); s.lamp({ at: [-1.6, 2.36, 2.75], colour: WARM, power: 14, reach: 6, kind: 'lamp' });
    // the mast: a pole on a foot, five combs that point over the gorge, wires to the roof's corners, and a red light on top
    const { x, z } = POLE, peak = TOP + POLE.high; s.box([x - .22, TOP, z - .22], [x + .22, TOP + .12, z + .22], WOOD); s.tube([[x, TOP + .1, z], [x, peak, z]], .045, MAST, 7, true);
    for (const [up, long, turn, teeth] of COMBS) {
      const a = turn * Math.PI / 180, ax = Math.sin(a), az = Math.cos(a), y = TOP + up; s.tube([[x - ax * .4, y, z - az * .4], [x + ax * long, y, z + az * long]], .018, MAST, 5, true);
      for (let i = 0; i < teeth; i++) { const d = -.35 + (long + .3) * i / (teeth - 1), w = .52 - i * .045; s.tube([[x + ax * d - az * w, y, z + az * d + ax * w], [x + ax * d + az * w, y, z + az * d - ax * w]], .009, MAST, 4, true); }
    }
    for (const [cx, cz] of [[3.3, 2.2], [3.3, -2.2], [-3.3, 2.2], [-3.3, -2.25]] as const) { const sag: V3 = [(x + cx) / 2, (peak - .7 + TOP) / 2 - .12, (z + cz) / 2]; s.tube([[x, peak - .7, z], sag, [cx, TOP + .02, cz]], .008, plain(.04, .04, .045), 3); }
    s.tube([[x, peak, z], [x, peak + .16, z]], .06, plain(1, .12, .08, 1.4), 8, true); s.lamp({ at: [x, peak + .3, z], colour: [1, .16, .1], power: 12, reach: 6, kind: 'lamp' });
  });
}
/** what one bumps into, turned with the room */
export const roomBoxes = (): ReturnType<typeof inHut>[] => [
  ...hutBoxes(ROOM), ...BOARDS.map(({ at, half }) => inHut(ROOM, ...at, ...half)), ...[...WORK, ...HOME].flatMap(([, x, y, z, , stops]) => (stops ? [inHut(ROOM, x, y + stops[2] / 2, z, stops[0], stops[2] / 2, stops[1])] : [])),
  inHut(ROOM, (COUNTER.x0 + COUNTER.x1) / 2, COUNTER.high / 2, (COUNTER.z0 + COUNTER.z1) / 2, (COUNTER.x1 - COUNTER.x0) / 2, COUNTER.high / 2, (COUNTER.z1 - COUNTER.z0) / 2), inHut(ROOM, BUNK.x, .25, BUNK.z, .95, .25, .42),
];
export async function roomThings(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  const one = async (put: () => Promise<THREE.Object3D>): Promise<THREE.Object3D[]> => { try { return [await put()]; } catch (e) { console.warn("the radio mender's room stands without some of its things:", e); return []; } };
  const all = <N extends string>(props: { put(g: Green, name: N): void }, list: readonly Put<N>[]): Green => { const g = new Green(); g.at(ROOM.at, ROOM.turn!, () => { for (const [name, x, y, z, turn] of list) g.at([x, y + (y ? 0 : FLOOR), z], turn, () => { props.put(g, name); }); }); return g; };
  return (await Promise.all([
    one(async () => { const props = await openWorkshop(); return props.mesh(all(props, WORK)); }),
    one(async () => { const props = await openHome(), g = all(props, HOME); g.at(ROOM.at, ROOM.turn!, () => { g.at([-1, FLOOR + .001, .1], 90, () => { props.put(g, 'rug', { near: 0 }); }); g.at([-1.6 + .75, 0, 2.31], 0, () => { props.put(g, 'door-lamp'); }); }); return props.mesh(g); }),
    one(async () => { const props = await openNewTower(), g = new Green(); g.at(ROOM.at, ROOM.turn!, () => { g.at([BUNK.x, FLOOR, BUNK.z], 0, () => { props.put(g, 'bunk'); }); }); return props.mesh(g); }),
  ])).flat();
}
