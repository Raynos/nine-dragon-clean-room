// Porters' Row as the street kit takes it: the four towers of the city (its pieces 2187 to 2190) with an eating house, the shop for rubber shoes, the
// bonesetter's, and a tea house with beds over it. Measures as on the first street: s metres north of the bridge, q metres out (west-market/where.ts).
import type { Front, StreetPlan } from '../../look/street/plan';
import { KIT_TOP, line, rails, sideOf, wallOf, type Tower } from '../west-market/plan';
import { SHELF, sOf } from '../west-market/where';

/** where it begins and ends */
export const FROM = -110.5, TO = -36.2;
/** The road's hall in the cliff, where loads come in: a floor before it, two piers and a room 10 m deep. The city's metres, square to its axes */
export const HALL = { z: 178.8, half: 6, front: -239.8, back: -249.4, roof: 259 } as const;
/** the doorway over the stair down, on the gorge's side: its middle at the road's edge */
export const DOWN = { x: -217.4, z: 181.7, wide: 5.2, high: 3.6 } as const;
export const TOWERS: readonly Tower[] = [{ id: 'row 1', x: -237.9, z: 196.4, hx: 4.65, hz: 5.75, yaw: -93.6, top: 276.6 }, { id: 'row 2', x: -238.6, z: 207.5, hx: 3.9, hz: 5.75, yaw: -92.7, top: 283.5 }, { id: 'row 3', x: -239.2, z: 218, hx: 5.4, hz: 5.75, yaw: -91.9, top: 295.3 }, { id: 'row 4', x: -240, z: 232.2, hx: 7.4, hz: 5.75, yaw: -90.6, top: 285.3 }];
/** The slits between the towers, 1.2 to 2.5 m wide: a brick wall stands in each, a man's length behind the fronts. Middle, half width, turn */
export const SLITS = TOWERS.slice(1).map((b, i) => { const a = TOWERS[i]!, from = a.z + a.hx, to = b.z - b.hx; return { x: (a.x + b.x) / 2 + a.hz - 1.7, z: (from + to) / 2, half: (to - from) / 2 + .35, turn: (a.yaw + b.yaw) / 2 + 180 }; });
/** the free sides of the first and the last */
export const SIDES = [sideOf(TOWERS[0]!, true), sideOf(TOWERS[3]!, false)];
/** Real doors, for the rooms one can enter, by house: metres from the left end of its front, and the room it leads into, once that is open. Then it shows light; without a room it hangs in padlocks */
const DOORS: Readonly<Record<string, readonly { at: number; to?: string }[]>> = { 'row 2': [{ at: 6.94 }] };
const SELLS: readonly Front['sells'][] = [['noodles', 'cakes'], ['tailor'], ['herbs', 'hardware'], ['tea', 'roast', 'noodles']];
export const PLAN: StreetPlan = {
  id: 'porters-row-1', seed: 2208, bare: true, way: [FROM + 1, -100, -90, -80, -70, -60, -48, TO].map(line),
  fronts: [
    ...TOWERS.map((t, i): Front => ({ id: t.id, ...wallOf(t), foot: [SHELF, SHELF], top: KIT_TOP, deep: 11.4, doors: (DOORS[t.id] ?? []).map(({ at, to }, k) => ({ id: `${t.id} door ${k}`, at, y: SHELF + .03, wide: 1.2, high: 2.3, open: !!to, to })), sells: SELLS[i]! })),
    // the cliff beside the hall, as real rock before the city's plain one
    { id: 'rock south', kind: 'rock', left: [-241.1, 193], right: [-240.9, 186.1], foot: [SHELF, SHELF], top: SHELF + 32, deep: 2, doors: [] }, { id: 'rock north', kind: 'rock', left: [-240.7, 171.5], right: [-240.1, 161.6], foot: [SHELF, SHELF], top: SHELF + 32, deep: 2, doors: [] },
    { id: 'rock end', kind: 'rock', left: [-236.7, 251.2], right: [-236.1, 239.7], foot: [SHELF, SHELF], top: SHELF + 32, deep: 2, doors: [] },
    ...rails(FROM + .2, sOf(DOWN.z + DOWN.wide / 2)), ...rails(sOf(DOWN.z - DOWN.wide / 2), TO),
  ],
};
