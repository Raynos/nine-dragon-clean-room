// Mission 18: where things are in the round tower. Metres from its middle, the axes the city's: the tower stands at TOWER in src/districts/new-tower/plan.ts, so
// that moving over is a shift and nothing more. Degrees from the east over the south, as there. Each landing's own floor is y 0 in its place.
//
//   the landing hangs inside the hollow, from the rail (r 22.1) to the wall with the doors (r 24.4); behind the wall are the homes
//   one goes along it with the degrees: from the stair's end, FROM, past door one, two ... to TO. A door has its number from the stair on
import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { V3 } from '../../look/parts/shape';

export const RAD = Math.PI / 180;
export const RING = { rail: 22.1, wall: 24.4, mid: 23.3, /** the wall is so thick */ thick: 0.16, /** the way he can walk, in degrees; beyond it stand two grilles */ from: 214, to: 316, high: 3.5, storey: 3.805 } as const;
/** a door: its middle in degrees, how wide and high; from one to the next */
export const DOOR = { first: 220, step: 9, wide: 0.95, high: 2.1, many: 11, sixth: 6 } as const;
/** the middle of door n, 1 the first from the stair */
export const doorAt = (n: number): number => DOOR.first + (n - 1) * DOOR.step;
export const on = (deg: number, r: number, y = 0): V3 => [Math.cos(deg * RAD) * r, y, Math.sin(deg * RAD) * r];
/** The tower's middle, and the floor of the landing he is on. Zero in a place of its own, and while a landing is drawn (`plain`); in the city it is the New Tower's, for as long as he is there */
const here: Vec = { x: 0, y: 0, z: 0 };
export const lies = (p: Vec | null): void => { Object.assign(here, p ?? { x: 0, y: 0, z: 0 }); };
/** a height over the landing's floor */ export const up = (y = 0): number => here.y + y;
/** what is built or drawn, round zero wherever he is */
export function plain<T>(draw: () => T): T { const was = { ...here }; lies(null); try { return draw(); } finally { lies(was); } }
export const at = (deg: number, r: number, y = 0): Vec => { const [x, , z] = on(deg, r); return { x: here.x + x, y: here.y + y, z: here.z + z }; };
export const degOf = (p: { x: number; z: number }): number => { const a = Math.atan2(p.z - here.z, p.x - here.x) / RAD; return a < 0 ? a + 360 : a; };
export const rOf = (p: { x: number; z: number }): number => Math.hypot(p.x - here.x, p.z - here.z);
/** where one looks: `on` along the landing with the degrees, `back` against them, `doors` at the wall, `well` over the rail */
export const facing = (deg: number, way: 'on' | 'back' | 'doors' | 'well'): number => { const out = Math.PI / 2 - deg * RAD; return way === 'doors' ? out : way === 'well' ? out + Math.PI : way === 'on' ? out - Math.PI / 2 : out + Math.PI / 2; };
export const mark = (deg: number, r: number, way: Parameters<typeof facing>[1], y = 0.02): Mark => ({ at: at(deg, r, y), facing: facing(deg, way) });
/** a point before or behind the wall at that angle: `x` to the side (+ against the degrees), `z` out through the wall (below 0: on the landing) */
export function beside(deg: number, x: number, z: number, y = 0): Vec { const a = deg * RAD, r = RING.wall + z; return { x: here.x + Math.cos(a) * r + Math.sin(a) * x, y: here.y + y, z: here.z + Math.sin(a) * r - Math.cos(a) * x }; }
/** the same the other way round: where a point is, seen from the wall at that angle */
export function seen(deg: number, p: { x: number; z: number }): { x: number; z: number } { const a = deg * RAD, x = p.x - here.x, z = p.z - here.z; return { x: Math.sin(a) * x - Math.cos(a) * z, z: Math.cos(a) * x + Math.sin(a) * z - RING.wall }; }

/** A home, from the wall at its door: x to the side, z deeper in. They are all the same */
export const HOME = { hx: 1.72, z0: RING.thick, z1: 5, high: 2.7, bed: { x: -1.2, z: 3.95, hx: 0.48, hz: 1 }, table: { x: 1.1, z: 2.7, h: 0.72 }, pipe: { x: 0.92, z: 0.34 }, sill: { x: -0.1, z: 4.86, y: 0.95 }, picture: { x: 1.7, y: 1.4, z: 1.6 }, slippers: { x: -0.75, z: 1.1 } } as const;
