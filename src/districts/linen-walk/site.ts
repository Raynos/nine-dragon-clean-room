// The service kitchens face Tower Road. Their rear hatches look across the
// drying court to the linen staff's inspection walk. Both wings have stairs
// on opposite ends so a cook can return without crossing the dining queue.
import type { Vec } from '../../core/hook';
import { sitesFor, type Gallery, type Port } from '../../zone/rooms/street/gallery';
import { workAt } from '../../zone/rooms/street/work';

export const STREET = 330.08, FIRST = 333.48;
export const area = 'linen-walk', owner = 'four-towers';
export const starts = [-212.5, -180.4] as const;
export const spans = [
  { z: -207.6, level: 0, width: 2.8 }, { z: -193.4, level: 0, width: 2.55 },
  { z: -198.7, level: 2, width: 2.65 }, { z: -210.6, level: 4, width: 2.6 },
] as const;
const back = (mid: number, direction: number): Port[] => spans.map(({ z, level, width }) =>
  ({ side: 'rear', centre: (mid - z) * direction, width, level }));
export const kitchens: Gallery = {
  area, owner, wing: 'kitchens', at: [123.14, FIRST, -192], turn: 90, length: 38.4, depth: 5.9, walk: 2.77,
  rows: ['rtfhrtsh', 'hftrshfr', 'trhsfrth', 'fhrtrsfh', 'srtfhsrt'],
  ports: [...starts.map((z): Port => ({ level: 0, side: 'front', centre: -192 - z, width: 2.55 })), ...back(-192, 1)],
};
export const linen: Gallery = {
  area, owner, wing: 'linen', at: [101.65, FIRST, -209.9], turn: -90, length: 37.6, depth: 5.84, walk: 2.78,
  rows: ['trhsfrth', 'rfhstrfh', 'hsthrftr', 'hfsrtrhf', 'trshftrs'],
  ports: back(-209.9, -1),
};
export const wings = [kitchens, linen] as const;
export const rooms = wings.flatMap(sitesFor);
export const work = rooms.map(workAt);
const stairAt = (z: number): Vec => ({ x: 125.42, y: FIRST + .05, z });
export const spots = {
  pantry: work[1]!.door,
  linen: work[40]!.door,
  stair: stairAt(starts[0]),
  return: stairAt(starts[1]),
};
