// Woks, steamers, boilers, hoods and ventilators for the kitchens that the train goes through, out of the art catalogue. They are passed at
// 15 m/s: few triangles, bold outlines, no form for far off.
//
// `kitchenProps` lays all of them out along the line at once, inside the rooms and outside on the walls, in the line's own metres (x along
// the rails, y up, z across). The material reads the place in the line, not in the world, so the grime does not swim when the line moves.
import type * as THREE from 'three/webgpu';
import { positionLocal } from 'three/tsl';
import { Green } from '../green/green';
import { opener, propsMaterial, type PropFacts, type Props } from './catalogue';
import binUrl from './kitchen-line.bin?url';
import list from './kitchen-line.json';
import pageUrl from './kitchen-line.ktx2?url';

export type KitchenName = keyof typeof list.props;
export const KITCHEN = list.props as unknown as Readonly<Record<KitchenName, PropFacts>>;
export const KITCHEN_NAMES = Object.keys(KITCHEN) as KitchenName[];
export const openKitchen = opener(KITCHEN, binUrl, pageUrl);

export interface KitchenLine {
  /** the middle of bay `i` along x */ bayAt: (i: number) => number;
  /** how many bays a side */ bays: number;
  /** the walls, from the line's middle */ face: number;
  /** the middle of the windows over the rails' foot, and that foot */ level: number; foot: number;
  /** a room that stays as it is */ not?: { bay: number; side: number };
}
/** What stands in a room. 'cooker': boiler, steamer and hood; 'woks': woks on a rail over a boiler; 'rack': a rack of woks; 'barrel': a barrel stove by the window */
export type KitchenKind = 'cooker' | 'woks' | 'rack' | 'barrel';
export interface KitchenRoom { bay: number; side: 1 | -1; kind: KitchenKind }
const ORDER: readonly KitchenKind[] = ['cooker', 'woks', 'rack', 'woks', 'cooker', 'barrel', 'woks', 'rack'], ROOMS = 23;

/** which rooms are furnished here: in those the plain stove, wok and hood can go */
export function kitchenRooms(line: Pick<KitchenLine, 'bays' | 'not'>): KitchenRoom[] {
  const all = Array.from({ length: line.bays * 2 }, (_, i) => ({ bay: i >> 1, side: (i % 2 ? 1 : -1) as 1 | -1 })).filter((r) => r.bay !== line.not?.bay || r.side !== line.not.side);
  return Array.from({ length: ROOMS }, (_, n) => ({ ...all[Math.floor(((n + 0.5) * all.length) / ROOMS)]!, kind: ORDER[n % ORDER.length]! }));
}

/** one room: its origin is the middle of the bay on the wall, level with the windows' middle; the room lies behind it (-z) */
function furnish(props: Props<KitchenName>, g: Green, kind: KitchenKind): void {
  const bench = -0.52, floor = -1.38, back = -2.24;
  const put = (name: KitchenName, x: number, y: number, z: number, turn = 0): void => { g.at([x, y, z], turn, () => { props.put(g, name, { dirt: 0.6 }); }); };
  if (kind === 'cooker') { put('boiler', -0.42, bench, -1.93, 14); put('steamer', 0.42, bench, -1.95, -10); put('hood', 0, bench + 0.84, back); }
  else if (kind === 'woks') { put('wok-rail', 0.3, bench + 0.62, back); put('boiler', -0.72, bench, -1.93, -20); }
  else if (kind === 'rack') put('wok-rack', 0.1, bench, -1.98);
  else put('barrel-stove', 0.5, floor, -0.72, 24);
}

export async function kitchenProps(line: KitchenLine): Promise<{ inside: THREE.BufferGeometry; outside: THREE.BufferGeometry; material: THREE.MeshStandardNodeMaterial; rooms: KitchenRoom[] }> {
  const props = await openKitchen(), inside = new Green(), outside = new Green(), rooms = kitchenRooms(line);
  const at = (g: Green, bay: number, side: number, draw: () => void): void => { g.at([line.bayAt(bay), line.foot + line.level, side * line.face], side > 0 ? 180 : 0, draw); };
  for (const r of rooms) at(inside, r.bay, r.side, () => furnish(props, inside, r.kind));
  // outside, over the heads: ventilators under the upper windows' sills, ducts up the piers between them
  for (let i = 0; i < line.bays; i++) for (const side of [1, -1]) {
    const k = (i * 2 + (side > 0 ? 3 : 0)) % 7;
    at(outside, i, side, () => {
      if (k === 0) outside.at([0.45, 1.44, 0], 0, () => { props.put(outside, 'ventilator', { dirt: 0.8 }); });
      if (k === 4) outside.at([1.7, 1.5, 0], 0, () => { props.put(outside, 'duct', { dirt: 0.7 }); });
    });
  }
  return { inside: inside.build(), outside: outside.build(), material: propsMaterial(props.picture, positionLocal), rooms };
}
