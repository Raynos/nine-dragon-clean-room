// What the night market of mission 1 gets from the art catalogue: cooked food, the fish counter, a tea cart, and small things that people
// left behind. All of it stands at walls, pillars and shop fronts; the aisle where he fights stays as it is.
//
//   const { mesh, solids, kept } = await marketProps(STANDS, LAID);   // one mesh; what stops feet, for `ground.solids` and for the light; and
//   m.states.takes(kept);                                 // what goes with the stall it lies on: its parts are called `stall 5: whole`
import type * as THREE from 'three/webgpu';
import { Kept } from '../market/states';
import { PROPS, openProps, type PropName, type PutProp } from './catalogue';

type V3 = readonly [number, number, number];
interface Stood extends PutProp { name: PropName; at: V3; turn: number; /** it stands on another thing, or is so small that he steps over it: nothing stops at it */ small?: boolean }
/** zero is where he lies (src/look/market/hall.ts); `turn` 0 faces south, 180 north, 90 east */
export const STANDS: readonly Stood[] = [
  // the fishmonger, before the shop in the west: the counter, his scale on it, and the sign over it
  { name: 'ice-counter', at: [.25, 0, 6.42], turn: 180 }, { name: 'scale', at: [-.42, .94, 6.5], turn: 172, small: true }, { name: 'fish-sign', at: [1.95, 2.35, 6.86], turn: 180, small: true }, { name: 'bin', at: [-1.35, 0, 6.35], turn: 205 },
  // dumplings and noodles before the shop in the east, with something to sit on
  { name: 'dumpling-stall', at: [11.35, 0, 6.25], turn: 180 }, { name: 'steamer', at: [11.93, .92, 6.3], turn: 160, small: true }, { name: 'noodle-cart', at: [9.35, 0, 6.32], turn: 180, near: 2 }, { name: 'soup-boiler', at: [8.75, 1, 6.34], turn: 170, small: true },
  { name: 'stool', at: [10.9, 0, 5.1], turn: 20, small: true }, { name: 'stool', at: [11.75, 0, 5.25], turn: -35, paint: 'blue', small: true }, { name: 'stool', at: [9.75, 0, 4.95], turn: 60, paint: 'green', small: true }, { name: 'folding-chair', at: [12.75, 0, 4.7], turn: 215, small: true },
  // tea in the passage between the shops, against the wall behind the tank: where it stood, .44 m were left between the two, and nobody got to Mrs Fong's table in mission 19
  { name: 'tea-cart', at: [3.3, 0, 8.35], turn: 92, paint: 'cream' }, { name: 'folding-chair', at: [5.95, 0, 7.4], turn: 280, small: true },
  // the north side: a telephone on the pillar, and what stands behind and between the tables
  { name: 'payphone', at: [4.5, 1.02, -4.36], turn: 0, small: true }, { name: 'bin', at: [-4.42, 0, -2.35], turn: 60 }, { name: 'steamer-shelf', at: [10.63, 0, -4.35], turn: 8 }, { name: 'carrots', at: [4.42, 0, -3.1], turn: 12, small: true }, { name: 'pears', at: [7.8, 0, -3.35], turn: -15, small: true }, { name: 'sugar-fruit', at: [-1.85, 0, -3.4], turn: 10, small: true },
];

/** goods on one of the market's own tables, seen from the buyer's side: x along the table, z from its back (0) to the buyer (1), y its board */
export interface Laid { /** the stall's number in the order of HALL.stalls, and the middle of its table's back */ stall: number; back: V3; turn: number; goods: readonly Stood[] }
const TOP = .74, heads = (name: PropName, places: readonly (readonly [number, number, number])[], y = TOP): Stood[] => places.map(([x, z, turn]) => ({ name, at: [x, y, z], turn, dirt: .15 }));
export const LAID: readonly Laid[] = [
  { stall: 5, back: [2.72, 0, -3.975], turn: 0, goods: [...heads('pak-choi', [[-.88, .68, 4], [-.3, .7, -7]]), ...heads('herbs', [[.82, .66, -8]]), ...heads('napa', [[-.98, .24, 20], [-.68, .22, 145], [-.38, .26, 250], [-.08, .22, 80], [.25, .3, 310]]), ...heads('bok-choy', [[.55, .22, 0], [.8, .26, 120], [1.03, .2, 230], [.3, .78, 60]])] },
];

export interface MarketProps { /** what is in the mesh; its parts `stall N: whole` can be shown and hidden */ kept: Kept; mesh: THREE.Mesh; triangles: number; solids: { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }[] }
/** `laid`: LAID, once those tables are bare and `kept` is taken in */
export async function marketProps(stands: readonly Stood[] = STANDS, laid: readonly Laid[] = []): Promise<MarketProps> {
  const props = await openProps(), g = new Kept(); let triangles = 0;
  const lay = (list: readonly Stood[]): void => { for (const { name, at, turn, small: _, ...o } of list) g.at(at, turn, () => { triangles += props.put(g, name, o); }); }; lay(stands);
  for (const q of laid) g.part(`stall ${q.stall}: whole`, () => g.at(q.back, q.turn, () => lay(q.goods)));
  return { kept: g, mesh: props.mesh(g), triangles, solids: stands.filter((s) => !s.small).map(({ name, at, turn }) => { const [w, h, d] = PROPS[name].size as [number, number, number]; return { x: at[0], y: at[1] + h / 2, z: at[2], hx: w / 2, hy: h / 2, hz: d / 2, yaw: turn * Math.PI / 180 }; }) };
}
