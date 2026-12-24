// The gold street under the Hanging Village: seventy-eight metres between the tall restaurants and the shops on the lip, whose counters are the city's own (878defec). Out of this list come paving,
// lamps, lanterns and stalls (../quarter.ts); and the public stair that leads up to it from the north road at 250, twelve storeys with homes on every landing, and the rock before its foot.
import type { Solid } from '../../core/place';
import type { Flights } from '../station-road/stair';
import { beside, type Quarter } from '../quarter';
import told from './stair.json';
import { ALLEY, BENCHES, EAST, east, HEAD, LOW, middle, NORTH, SHOPS, SOUTH, STALLS, west, Y } from './where';

export const FLIGHTS = told as unknown as Flights;
export const STOREY = 6.25, HIGH = 1.1;
/** the landings over the gorge and those at the rock, half a storey higher, with the underside over them: x, y, z, top */
export const LANDINGS: readonly (readonly [number, number, number, number])[] = Array.from({ length: 12 }, (_, i) => LOW + i * STOREY).flatMap((y, i) => [[i % 3 ? -125.3 : -123.7, y + .05, -181.8, y + STOREY - .55] as const, [-131.4, y + STOREY / 2, -181.7, y + STOREY * 1.45] as const]);
export type P3 = readonly [x: number, y: number, z: number];
/** the open ends of the wide landings, one every third storey, which the city left without a railing */
export const RAILS: readonly (readonly P3[])[] = [3, 6, 9, 12].map((i) => LOW + i * STOREY).flatMap((y): P3[][] => [[[-126.2, y, -178.2], [-121.2, y, -178.2]], [[-126.4, y, -191.5], [-121.45, y, -191.5]]]).concat([[[-134.15, HEAD, -191.2], [-133.2, HEAD, -191.2]]]);
/** lamps on the rock before its foot, and at its head */ export const POSTS = [[-119.6, LOW, -187.2, 90], [-111, LOW, -185.2, 180], [-126.1, HEAD, -190.9, 60]] as const;
const LINES = [-187, -178, -168.6, -158.6, -148.6, -138, -127, -116] as const;
export const QUARTER: Quarter = {
  plan: { id: 'gold-street', seed: 1625, bare: true, way: [-114, -126, -138, -150, -162, -174, -186].map((z) => ({ at: [middle(z), Y, z], free: 2.2 })), yard: 3, fronts: [] }, y: Y,
  ground: [...beside(EAST, west, NORTH, SOUTH, 'east'), [() => ALLEY.x0, () => ALLEY.x1 + .2, ALLEY.z0, ALLEY.z1]], rails: [], ends: [], benches: BENCHES,
  lamps: [[-152.95, -186.6, 90], [-152.95, -168.4, 90], [-152.95, -146.6, 90], [-153.5, -125, 90], [-154.1, -114, 90]],
  lines: LINES.map((z) => [west(z), z, east(z), z, 5.3] as const),
  goods: [
    ...STALLS.map(([x, z], i) => ['stall', x, z, 90, 61 + i * 7] as const), ['cart', -148.4, -140.9, 4, 23], ['crates', -152.8, -159, 90, 31], ['crates', -152.8, -149.4, 86, 37], ['crates', -147.6, -124.6, -88, 41], ['carton', -152.7, -177.6, 20, 5], ['basket', -152.8, -169.8, 0, 8], ['gas', -152.9, -166.4, 0, 3],
    ['pot', -147, -187.6, 0, 43], ['pot', -152.9, -190.4, 0, 46], ['pot', -147.1, -172.4, 0, 48], ['pot', -147, -155.4, 0, 51], ['pot', -153.6, -121, 0, 54], ['pot', -153.8, -116, 0, 57],
  ],
  things: [['hamper', -152.7, -171, 80], ['rice-jar', -152.8, -156.6, 0], ['jute-sack', -147.8, -139.6, 20]],
};
type XYZ = P3; const flat = ([ax, y, az]: XYZ, [bx, , bz]: XYZ): Solid => { const t = Math.atan2(-(bz - az), bx - ax) / 2; return { tone: 'wall', x: (ax + bx) / 2, y: y + HIGH / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2, hy: HIGH / 2, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
/** what is solid of the stair beyond the city's own */
export const added = (): Solid[] => [...SHOPS.map(([x, z]): Solid => ({ tone: 'wall', x: x - .4, y: Y + .5, z, hx: .4, hy: .5, hz: 1.75 })), ...RAILS.flatMap((way) => way.slice(1).map((b, i) => flat(way[i]!, b))), ...POSTS.map(([x, y, z]): Solid => ({ tone: 'wall', x, y: y + 1.6, z, hx: .12, hy: 1.6, hz: .12 }))];
