// The room on the roof in the south-east (e6): somebody's home over the square, that one sees only from the roofs. In by the door in the north, by the
// window that looks over the square, or by the hatch from above. Its iron chest is one of the square's finds (finds.ts, 'roof-home').
import type * as THREE from 'three/webgpu';
import { between, turn } from '../../core/breath';
import type { Solid } from '../../core/place';
import { openHome, type HomeName } from '../../look/catalogue/home';
import { openNewTower } from '../../look/catalogue/new-tower';
import { Green } from '../../look/green/green';
import type { Block } from '../../look/kit/block';
import { hut, hutSolids, type Hut } from '../../look/street/hut';
import { HOUSES } from './plan';

const TOP = HOUSES.e6![4], [X, Y, Z] = [25.9, TOP, 140.05] as const, WARM = [1, .72, .42] as const;
/** the room's floor lies on the roof; 3.3 m are free before the door, where his line sets him down */
export const HOME: Hut = {
  at: [X, Y, Z], size: [7.4, 5.3, 3], hatch: { at: [.6, .2], /* (long enough that he falls through it at a run) */ size: [1.7, 2] },
  openings: [{ side: 'n', at: -2.2, wide: 1.2, high: 2.25 }, { side: 'w', at: .3, wide: 1.9, /* (two metres clear: he goes through it upright) */ low: .5, high: 2.5 }],
  outer: { scan: 'metal-green', tint: [.8, .9, .82], wet: .7, grime: .8 }, inner: { scan: 'plaster-teal', tint: [.86, .84, .74], grime: .45 }, floor: { scan: 'wood-planks', tint: [.62, .44, .3], grime: .4 }, roof: { scan: 'roof-tin', tint: [.6, .52, .46], wet: .9, grime: .8 }, frame: { scan: 'wood-dark', tint: [.5, .2, .13], grime: .4 },
};
/** what stands in it: from the middle of the room, its turn, and half its size where he would walk into it */
const STANDS: readonly (readonly [HomeName, x: number, y: number, z: number, turn: number, stops?: readonly [hx: number, hz: number, high: number]])[] = [
  ['desk', -2.95, 0, -1.35, 90, [.36, .62, .82]], ['desk-lamp', -3.1, .812, -1.7, 70], ['alarm-clock', -3.1, .812, -.95, 80], ['cane-chair', -2.25, 0, -1.3, 255],
  ['wardrobe', 3.1, 0, -.75, 270, [.3, .58, 1.65]], ['folding-screen', .8, 0, 1.8, 90, [.1, .62, 1.9]], ['bedside', 1.2, 0, 2.2, 180, [.28, .23, .44]], ['celadon-vase', 1.2, .434, 2.22, 0],
  ['gas-stove', 1.1, .78, -2.2, 0], ['kettle', .95, 1.02, -2.2, 30], ['rice-cooker', 1.75, .78, -2.2, 0], ['sink', 2.75, .42, -2.2, 0, [.3, .29, .82]], ['wall-shelf', 1.4, 1.62, -2.49, 0], ['vase-shelf', -1.2, 1.5, 2.49, 180], ['teacups', -2.9, .812, -1.25, 20], ['bird-cage', -2.95, 0, 1.95, 30, [.26, .26, .6]],
];
/** the kitchen's own table, under the stove */
const COUNTER = { x0: .65, x1: 2.1, z0: -2.49, z1: -1.93, high: .78 } as const, BUNK = { x: 2.55, z: 1.95 } as const;
export function rooms(b: Block): void {
  hut(b, HOME); const s = b.walls;
  s.at([X, Y, Z], 0, () => {
    const { x0, x1, z0, z1, high } = COUNTER, WOOD = { scan: 'wood-planks', tint: [.5, .34, .22], grime: .5 } as const, TILE = { scan: 'tile-white', tint: [.8, .82, .76], grime: .5 } as const;
    s.box([x0, high - .05, z0], [x1, high, z1], WOOD, { bevel: .01 }); for (const x of [x0 + .05, x1 - .05]) s.box([x - .04, .03, z0 + .03], [x + .04, high - .05, z1 - .03], WOOD); s.box([x0, .32, z0 + .03], [x1, .35, z1 - .06], WOOD); s.box([x0 - .1, high, z0 - .005], [3.1, high + .55, z0 + .012], TILE);
    s.box([2.45, .03, -2.49], [3.05, .42, -1.95], WOOD, { bevel: .01 });
    // a bulb over the rug, one over the stove, and the lamp on the desk
    s.tube([[-.9, 3, -.3], [-.9, 2.42, -.3]], .008, { scan: 'plain', tint: [.03, .03, .03] }, 5); s.tube([[-.9, 2.42, -.3], [-.9, 2.3, -.3]], .045, { scan: 'plain', tint: [1, .78, .46], glow: 1.1 }, 8, true);
    s.lamp({ at: [-.9, 2.2, -.3], colour: WARM, power: 26, reach: 7, kind: 'lamp' }); s.lamp({ at: [1.5, 1.55, -1.9], colour: WARM, power: 9, reach: 3.5, kind: 'lamp' }); s.lamp({ at: [-2.85, 1.16, -1.62], colour: [1, .66, .34], power: 7, reach: 3, kind: 'lamp' });
    // over the door, so that one finds it
    s.lamp({ at: [-2.2, 2.5, -2.9], colour: WARM, power: 14, reach: 6, kind: 'lamp' });
  });
}
const box = (x: number, z: number, hx: number, hz: number, high: number, low = 0): Solid => ({ tone: 'wall', x: X + x, y: Y + (low + high) / 2, z: Z + z, hx, hy: (high - low) / 2, hz });
export const roomStops = (): Solid[] => [...hutSolids(HOME), ...STANDS.flatMap(([, x, , z, , stops]) => (stops ? [box(x, z, stops[0], stops[1], stops[2])] : [])),
  box((COUNTER.x0 + COUNTER.x1) / 2, (COUNTER.z0 + COUNTER.z1) / 2, (COUNTER.x1 - COUNTER.x0) / 2, (COUNTER.z1 - COUNTER.z0) / 2, COUNTER.high), box(BUNK.x, BUNK.z, .98, .45, .5)];
export async function roomThings(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  const one = async (put: () => Promise<THREE.Object3D>): Promise<THREE.Object3D[]> => { try { return [await put()]; } catch (e) { console.warn('the room on the roof stands without some of its things:', e); return []; } };
  return (await Promise.all([
    one(async () => { const props = await openHome(...STANDS.map(([name]) => name), 'rug', 'door-lamp', 'curtain'), g = new Green(); await between((function* () { for (const [name, x, y, z, way] of STANDS) { g.at([X + x, Y + y + .03, Z + z], way, () => { props.put(g, name); }); yield; } })()); g.at([X - .9, Y + .031, Z + .35], 0, () => { props.put(g, 'rug', { near: 0 }); }); g.at([X - 2.2 + .72, Y, Z - 2.66], 180, () => { props.put(g, 'door-lamp'); }); g.at([X + 2.35, Y + 1.15, Z + 2.48], 180, () => { props.put(g, 'curtain'); }); await turn(); return props.mesh(g); }),
    one(async () => { const props = await openNewTower('bunk'), g = new Green(); g.at([X + BUNK.x, Y + .03, Z + BUNK.z], 180, () => { props.put(g, 'bunk'); }); return props.mesh(g); }),
  ])).flat();
}
