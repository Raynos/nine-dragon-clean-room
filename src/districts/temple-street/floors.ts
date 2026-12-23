// The slab from Temple Street's ledge over to Lady Sung's terrace, and the railings that end at it, without anything that needs a page: the bake of the enemies' floors reads them too
// (src/zone/city/bake.ts). While it didn't know the slab, the quest's arrow led whoever stood before it back over the stair's landing, to and fro without end.
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';
import { LEDGE, OVER, TURN, edge, toCity } from './where';

const post = (z: number): V3 => [edge(z) - 0.42, 0.16, z];
/** the rail goes on from the hollow's (s 0.4) to where the wall stair's landing begins; at the slab it turns out along its two sides */
export const RAILS: readonly (readonly V3[])[] = [[...[0.4, -2.8, -6, -9.2, -12.4, -15.6, -18.8, -22, -25.2, OVER.south].map(post), [OVER.far[0], 0.16, OVER.south]], [[OVER.far[1], 0.16, OVER.north], ...[OVER.north, LEDGE[0]].map(post)]];
/** in the hollow's own metres: the railings, the slab, and the two posts of the beam over it */
export const SLAB: readonly Solid[] = [
  ...RAILS.flatMap((line) => line.slice(1).map(([x, y, z], i): Solid => { const [a, , c] = line[i]!, h = Math.atan2(x - a, z - c) / 2; return { x: (x + a) / 2, y: y + 0.45, z: (z + c) / 2, hx: 0.1, hy: 0.6, hz: Math.hypot(x - a, z - c) / 2, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' }; })),
  { x: 5.55, y: -0.15, z: (OVER.south + OVER.north) / 2, hx: 1.3, hy: 0.15, hz: (OVER.south - OVER.north) / 2, tone: 'floor' }, ...[OVER.south + 0.12, OVER.north - 0.12].map((z): Solid => ({ x: edge(z) - 0.42, y: 1.6, z, hx: 0.1, hy: 1.6, hz: 0.1, tone: 'wall' })),
];
/** the same in the city's metres, turned with the street */
export const floors = (): Solid[] => SLAB.map((b) => { const h = (TURN * Math.PI) / 360 + (b.rot ? Math.atan2(b.rot.y, b.rot.w) : 0); return { ...b, ...toCity(b.x, b.y, b.z), rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) } }; });
