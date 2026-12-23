// What stands about on the fourteen roofs, from the district's own set and those of the roofs and of the Hanging Village: data, and `stood`, which makes the pictures of it.
// What is as big as a man is solid. Nobody finds a way blocked: tests/districts/kite-roofs.test.ts.
import type * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import type { HangingVillageName } from '../../look/catalogue/hanging-village';
import type { RoofName } from '../../look/catalogue/roofs';
import type { KiteRoofsName } from '../../look/catalogue/kite-roofs';
import type { PosterName } from '../../look/catalogue/posters';
import { GUSTS, MAST, mastsOf } from './air';
import { isGreat } from './great';
import { LOFTS } from './solid';
import { ENGINE, HALL, LEGS, STREET, houseOf } from './where';

type Name = RoofName | HangingVillageName | KiteRoofsName;
export interface Thing { set: 'roofs' | 'village' | 'kites'; name: Name; at: readonly [x: number, y: number, z: number]; turn: number; /** half its width, height and depth, if one can't walk through it */ body?: readonly [number, number, number] }
const BODY: Partial<Record<Name, readonly [number, number, number]>> = { 'kite-bench': [.8, .45, .47], 'kite-rack': [1.2, 1.05, .26], 'line-reel': [.4, .6, .44], 'spool-rack': [.63, .87, .2], 'toll-table': [.65, .4, .33], 'gauge-stand': [.53, .69, .27], tank: [.73, .94, .65], cistern: [.5, .7, .5], chimney: [.49, .72, .45], 'pigeon-loft': [.75, .79, .53], 'hen-coop': [.65, .44, .51] };
const on = (house: string, all: readonly (readonly [Name, x: number, z: number, turn: number])[]): Thing[] => all.map(([name, x, z, turn]) => ({ set: SET.has(name) ? 'roofs' : OWN.has(name) ? 'kites' : 'village', name, at: [x, houseOf(house).top + .012, z], turn, body: BODY[name] }));
const SET: ReadonlySet<string> = new Set<RoofName>(['turbine', 'vent-cowl', 'cistern', 'tank', 'chimney', 'tea-umbrella']);
const OWN: ReadonlySet<string> = new Set<KiteRoofsName>(['kite-bench', 'kite-rack', 'line-reel', 'spool-rack', 'splits-bundle', 'paper-line', 'wind-sock', 'whirl-pole']);
export const THINGS: readonly Thing[] = [
  // the maker's roof: she stands at the bench, what is finished hangs behind her
  ...on('w1', [['kite-bench', 179.5, -153.1, 90], ['spool-rack', 178.1, -153.1, 90], ['kite-rack', 179, -157.7, 0], ['line-reel', 181.9, -151.3, 200], ['splits-bundle', 180.3, -151, 4]]),
  // paper that was pasted this morning dries on nearly every roof
  ...on('w2', [['paper-line', 178.6, -146.9, 90]]), ...on('w3', [['paper-line', 179.6, -137.8, 0]]), ...on('w4', [['paper-line', 181.5, -126.5, 20]]), ...on('w5', [['paper-line', 182.5, -118, 80]]), ...on('w6', [['paper-line', 187, -103.4, 0]]),
  ...on('b1', [['paper-line', 187.5, -163.4, 10], ['whirl-pole', 192.7, -162, 0]]), ...on('b2', [['paper-line', 188.2, -154.6, 90]]), ...on('b3', [['paper-line', 190.3, -135.6, 15], ['whirl-pole', 187.1, -131.2, 0]]), ...on('b5', [['paper-line', 195, -102.3, 90]]),
  ...on('e3', [['paper-line', 199.6, -145.2, 0], ['wind-sock', 203.9, -144.6, 30]]),
  ...on('w1', [['tank', 181.7, -157.3, 0], ['bamboo-bundle', 178.6, -151.1, 3]]),
  ...on('w2', [['cistern', 182.7, -149.6, 0], ['cane-chair', 180, -149, 210], ['rope-coil', 179.4, -141.5, 30], ['turbine', 182.8, -146.2, 0]]),
  ...on('w3', [['chimney', 183.6, -138.1, 0], ['vent-cowl', 181, -132.8, 200]]),
  ...on('w4', [['tank', 184.6, -130, 90], ['turbine', 181.2, -130.2, 0], ['buckets', 183, -123, 10]]),
  ...on('w5', [['pigeon-loft', 185.6, -120.9, 0], ['hemp-bale', 183, -114.9, 8]]),
  ...on('w6', [['cistern', 189.4, -105.4, 0], ['tea-umbrella', 187.2, -101.7, 0], ['cane-chair', 186.4, -100.6, 160]]),
  ...on('b1', [['turbine', 191.1, -162, 50], ['tank', 187.6, -167, 0]]),
  ...on('b2', [['pigeon-loft', 192.4, -158, 0], ['tank', 189, -158.1, 0], ['bamboo-bundle', 189.6, -150.9, -4]]),
  ...on('b3', [['chimney', 194.3, -131.6, 0], ['rope-wheel', 190, -131.4, 20], ['cistern', 188.2, -139.6, 0]]),
  ...on('b4', [['tank', 196.9, -121.5, 0], ['cane-chair', 195, -116.2, 250], ['rope-coil', 194.4, -114.4, 0]]),
  ...on('b5', [['cistern', 200.1, -105.8, 0], ['turbine', 198, -105.9, 0], ['hemp-bale', 199.8, -100.7, 85]]),
  ...on('e1', [['tank', 196.5, -168.5, 0], ['rope-bench', 198, -160.6, 5]]),
  ...on('e2', [['hen-coop', 197, -158, 0], ['chimney', 203.2, -158, 0], ['firewood', 199.4, -158.4, 0]]),
  ...on('e3', [['vent-cowl', 203.6, -142.5, 30], ['turbine', 198, -142.4, 0], ['bamboo-bundle', 200.8, -142.1, 2]]),
];
/** the set's other things: where the gang takes its toll, on the wind engine, and kites on the lofts' boards */
export const MADE: readonly { name: KiteRoofsName; at: readonly [number, number, number]; turn: number; body?: readonly [number, number, number] }[] = [
  { name: 'toll-table', at: [176.3, STREET + .015, -125.2], turn: 180, body: BODY['toll-table'] }, { name: 'gauge-stand', at: [178.2, ENGINE.deck, -176.2], turn: 39, body: BODY['gauge-stand'] },
  // what the kite cutters have brought down hangs on the yard's north wall, to be sold back
  ...([['kite-hawk', 189.4], ['kite-goldfish', 193.6], ['kite-butterfly', 195]] as const).map(([name, x], i) => ({ name, at: [x, 396.7 + (i % 2) * .25, -130.42] as const, turn: 0 })),
  ...LEGS.map(([[x, , z]]) => ({ name: 'engine-foot' as const, at: [x, ENGINE.deck + .4, z] as const, turn: 239.3 })),
  ...([['kite-swallow', 0, -1], ['kite-goldfish', 0, 1], ['kite-hawk', 2, -1], ['kite-butterfly', 2, 1]] as const).map(([name, n, side]) => { const l = LOFTS[n]!; return { name, at: [l.x + side * 1.03, l.y + .35, l.z + .12] as const, turn: 0 }; }),
];
/** on the engine house's bare foot: a painted crane to the south, and what is left of old posters on both sides of its door */
export const PASTED: readonly { name: PosterName; at: readonly [number, number, number]; turn: number; /** of its own size */ size?: number }[] = [
  { name: 'painting-crane', at: [HALL.x, HALL.from + 2.6, HALL.z + HALL.hz + .015], turn: 0 },
  { name: 'masks-column', at: [HALL.x - HALL.hx - .01, HALL.from + 1.1, HALL.z - 3.15], turn: -90 }, { name: 'masks-scraps', at: [HALL.x - HALL.hx - .01, HALL.from + 1.5, HALL.z + 3.1], turn: -90 },
];
/** as what one bumps into */
export const bodies = (): Solid[] => [...THINGS, ...MADE].flatMap(({ at: [x, y, z], turn, body }) => { if (!body) return []; const [hx, hy, hz] = body, a = turn * Math.PI / 360; return [{ tone: 'wall', x, y: y + hy, z, hx, hy, hz, ...(turn && { rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }) }]; });
/** the kites on the masts, by turns; each stands on its ribbon as on a tail */
const FLOWN = ['kite-swallow', 'kite-goldfish', 'kite-hawk', 'kite-butterfly'] as const;
/** as pictures, and what the wind turns or shakes: the whirligigs' wheels and the kites on the street's masts. The sets are fetched only when he comes near */
export async function stood(): Promise<{ things: THREE.Object3D[]; draw(dt: number): void }> {
  const [{ openRoofs }, { openHangingVillage }, { openPosters }, { openKiteRoofs, WHIRLS, WHIRL_AXLE }, { Green }, { LONG, tipOf }] = await Promise.all([import('../../look/catalogue/roofs'), import('../../look/catalogue/hanging-village'), import('../../look/catalogue/posters'), import('../../look/catalogue/kite-roofs'), import('../../look/green/green'), import('./blown')]), [roofs, village, posters, kites] = await Promise.all([openRoofs(), openHangingVillage(), openPosters(), openKiteRoofs()]), a = new Green(), b = new Green(), c = new Green(), d = new Green(), w = new Green();
  for (const { set, name, at, turn } of THINGS) if (set === 'roofs') a.at([...at], turn, () => roofs.put(a, name as RoofName, { dirt: .5 })); else if (set === 'kites') d.at([...at], turn, () => kites.put(d, name as KiteRoofsName)); else b.at([...at], turn, () => village.put(b, name as HangingVillageName, { dirt: .5 }));
  for (const { name, at, turn, size } of PASTED) if (!size) c.at([...at], turn, () => posters.put(c, name));
  const small = PASTED.filter((p) => p.size).map(({ name, at, turn, size }) => { const g = new Green(); g.at([0, 0, 0], 0, () => posters.put(g, name)); const m = posters.mesh(g); m.position.set(...at); m.rotation.y = turn * Math.PI / 180; m.scale.setScalar(size!); return m; });
  for (const { name, at, turn } of MADE) d.at([...at], turn, () => kites.put(d, name));
  // one wheel, its axle in its own middle, and the others are the same again
  w.at([0, -WHIRL_AXLE, 0], 0, () => kites.put(w, 'whirl-wheel')); const one = kites.mesh(w), wheels = THINGS.filter((t) => t.name === 'whirl-pole').flatMap(({ at, turn }) => WHIRLS.map(([x, y, z], i) => {
    const m = i || at !== THINGS.find((t) => t.name === 'whirl-pole')!.at ? one.clone() : one, q = turn * Math.PI / 180; m.rotation.order = 'YXZ'; m.rotation.y = q; m.position.set(at[0] + x * Math.cos(q) + z * Math.sin(q), at[1] + y + WHIRL_AXLE, at[2] - x * Math.sin(q) + z * Math.cos(q)); return m;
  }));
  const kinds = FLOWN.map((name) => { const g = new Green(); g.at([0, 0, 0], 0, () => kites.put(g, name)); return kites.mesh(g); }), used = new Set<THREE.Object3D>();
  const flown = GUSTS.flatMap((g) => mastsOf(g)).flatMap((m, i) => { if (m.y !== STREET || isGreat(m)) return []; const k = kinds[i % kinds.length]!, mesh = used.has(k) ? k.clone() : k; used.add(k); mesh.scale.setScalar(1.45); return [{ m, i, mesh }]; }); let s = 0;
  return { things: [roofs.mesh(a), village.mesh(b), posters.mesh(c), kites.mesh(d), ...small, ...wheels, ...flown.map((f) => f.mesh)], draw(dt) {
    s += dt; for (const { m, i, mesh } of flown) { const [x, z] = tipOf(i, s, m.turn); mesh.position.set(m.x + x, m.y + MAST + LONG - .15, m.z + z); mesh.rotation.set(-.12, .15 + Math.sin(s * .7 + i) * .3, -x * .5); }
    wheels.forEach((m, i) => { m.rotation.z += dt * (i % 2 ? -4.6 : 3.4); });
  } };
}
