// The roofs round the square, made to be walked on. The street kit draws its houses a little lower than the city's own, on whose tops he stands: here each
// gets its roof at that very height, with a band round its edge, a low wall and a few things on it. The irons for his line are drawn with the city's (src/zone/open/hooks.ts).
// The city's own sheds and tanks up there are taken away by the card (`unpainted`). City metres.
import type * as THREE from 'three/webgpu';
import { between, turn } from '../../core/breath';
import type { Solid } from '../../core/place';
import type { Props } from '../../look/catalogue/catalogue';
import { openHomes, type HomesName } from '../../look/catalogue/red-door';
import { openRoofs, type RoofName } from '../../look/catalogue/roofs';
import { Green } from '../../look/green/green';
import type { Block } from '../../look/kit/block';
import type { Paint } from '../../look/parts/shape';
import type { Roof } from '../../look/street/dress';
import { HOUSES } from './plan';

/** how far the band goes down over the kit's own roof, how far it stands out, and the low wall: its height and thickness (m) */
const BAND = 1.5, OUT = .09, EDGE = .5, THICK = .2;
const TAR: Paint = { scan: 'concrete-stained', tint: [.62, .6, .6], wet: .9, grime: .7 }, COPING: Paint = { scan: 'concrete-cast', tint: [.8, .76, .7], wet: .8, grime: .8 };
/** what stands up there: house, metres from its north-west corner, turn, half its size and its height for his feet */
type Stands<K> = readonly [K, string, number, number, number, number, number, number];
const PLANT: readonly Stands<RoofName>[] = [
  ['tank', 'w1', 1.6, 7.2, 90, .65, .75, 1.8], ['turbine', 'w1', 2, 2, 0, .33, .33, 1.1], ['stair-house', 'w2', 2.4, 6.4, 90, 1.68, 1.65, 2.9], ['chimney', 'w3', 1.6, 7.4, 0, .5, .45, 1.4], ['cistern', 'w4', 1.6, 1.8, 0, .5, .5, 1.4], ['turbine', 'w4', 1.6, 7, 0, .33, .33, 1.1],
  ['stair-house', 'w5', 2.4, 6.6, 90, 1.68, 1.65, 2.9], ['tank', 'e1', 6.6, 1.8, -90, .65, .75, 1.8], ['cistern', 'e2', 7.8, 7.2, 0, .5, .5, 1.4], ['stair-house', 'e3', 7, 6.6, -90, 1.68, 1.65, 2.9], ['chimney', 'e4', 7.6, 2.2, 0, .5, .45, 1.4], ['tank', 'e5', 7.6, 6.8, -90, .65, .75, 1.8], ['turbine', 'tea', 1.4, 1.4, 0, .33, .33, 1.1], ['chimney', 'corner', 6, 1.5, 0, .5, .45, 1.4],
], HOUSEHOLD: readonly Stands<HomesName>[] = [
  ['aerial', 'w3', 2.2, 2.4, 60, .2, .2, 1.7], ['pigeon-house', 'w6', 2, 6.4, 90, .5, .85, 1.1], ['aerial', 'e4', 7.4, 7, 20, .2, .2, 1.7], ['bird-cages', 'tea', 1.6, 4.9, 60, .4, .45, 1.6], ['aerial', 'e2', 7.6, 1.8, 0, .2, .2, 1.7], ['sofa', 'w4', 5.2, 7.6, 180, 1.1, .5, .8], ['aerial', 'corner', 1.2, 1.4, 40, .2, .2, 1.7],
];
const place = <K>([name, id, dx, dz, turn, hx, hz, high]: Stands<K>) => { const [x0, , z0, , top] = HOUSES[id]!; return { name, x: x0 + dx, y: top, z: z0 + dz, turn, hx, hz, high }; };

export function roofs(b: Block): void {
  const s = b.walls;
  for (const [x0, x1, z0, z1, top] of Object.values(HOUSES)) {
    const a = x0 - OUT, c = x1 + OUT, d = z0 - OUT, e = z1 + OUT; s.box([a, top - BAND, d], [c, top, e], TAR, { skip: 'Y' });
    for (const [u0, u1, v0, v1] of [[a, c, d, d + THICK], [a, c, e - THICK, e], [a, a + THICK, d + THICK, e - THICK], [c - THICK, c, d + THICK, e - THICK]] as const) { s.box([u0, top, v0], [u1, top + EDGE - .08, v1], TAR, { skip: 'yY' }); s.box([u0 - .04, top + EDGE - .08, v0 - .04], [u1 + .04, top + EDGE, v1 + .04], COPING); }
  }
}
/** the low walls, the sheds the kit draws on its own roofs (they come up through these), and what stands there */
export function roofStops(kit: readonly Roof[]): Solid[] {
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, turn = 0): Solid => { const a = turn * Math.PI / 360; return { tone: 'wall', x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, ...(turn ? { rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } } : {}) }; };
  return [
    ...Object.values(HOUSES).flatMap(([x0, x1, z0, z1, y]) => [box(x0, x1, y, y + EDGE, z0 - OUT, z0 - OUT + THICK), box(x0, x1, y, y + EDGE, z1 + OUT - THICK, z1 + OUT), box(x0 - OUT, x0 - OUT + THICK, y, y + EDGE, z0, z1), box(x1 + OUT - THICK, x1 + OUT, y, y + EDGE, z0, z1)]),
    ...kit.flatMap(({ at: [x, , z], y, turn, shed }) => { if (!shed) return []; const a = turn * Math.PI / 180, mid = (shed[0] + shed[1]) / 2, back = -2.6, cx = x + mid * Math.cos(a) + back * Math.sin(a), cz = z - mid * Math.sin(a) + back * Math.cos(a), hx = (shed[1] - shed[0]) / 2; return [box(cx - hx, cx + hx, y, y + shed[2], cz - 1.4, cz + 1.4, turn)]; }),
    // (the water tanks that square.ts puts up there: on every roof but the one with the home)
    ...Object.entries(HOUSES).flatMap(([id, [x0, x1, z0, z1, y]], i) => { if (id === 'e6') return []; const x = (x0 + x1) / 2 - 2.4, z = (z0 + z1) / 2 + (i % 2 ? 2.4 : -2.2); return [box(x - .68, x + .68, y, y + 2.2, z - .68, z + .68, i * 40)]; }),
    ...[...PLANT.map(place), ...HOUSEHOLD.map(place)].map((q) => box(q.x - q.hx, q.x + q.hx, q.y, q.y + q.high, q.z - q.hz, q.z + q.hz, Math.abs(q.turn) === 90 ? 0 : q.turn)),
  ];
}
/** the things themselves, one draw for each of the two lists. If one does not come, the roofs stand without it */
export async function roofThings(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  const one = async <K extends string>(open: (...names: K[]) => Promise<Props<K>>, all: readonly Stands<K>[]): Promise<THREE.Object3D[]> => { try { const props = await open(...all.map((q) => place(q).name as K)), g = new Green(); await between((function* () { for (const q of all.map(place)) { g.at([q.x, q.y, q.z], q.turn, () => { props.put(g, q.name as K); }); yield; } })()); await turn(); return [props.mesh(g)]; } catch (e) { console.warn('the roofs of the square stand without some of their things:', e); return []; } };
  return (await Promise.all([one<RoofName>(openRoofs, PLANT), one<HomesName>(openHomes, HOUSEHOLD)])).flat();
}
