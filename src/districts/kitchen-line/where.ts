// Where the cooks of Kitchen Line have their stalls, tables and stools: for what stands there (look.ts) and for who does (people.ts).
import type { KitchenStreetName } from '../../look/catalogue/kitchen-street';
import type { V3 } from '../../look/parts/shape';
import { FOOT } from './card';

const RAD = Math.PI / 180;
/** a stall: the middle of its back on the ground, and which way its cook looks (degrees, 0: +z) */
export interface Stand { x: number; z: number; turn: number; wide: number; cooks: readonly KitchenStreetName[] }
/** the plinth of the railway's pier: its middle, and half its width. The railway's legs are still being redrawn: the tables round it hang on these numbers alone */
export const PIER = { x: -179, z: 6.9, half: 3.25 } as const;
/** The yard lies between the walk and the cliff's houses, and has the walk on its valley side; the pier's plinth stands in the square, two metres high */
const YARD = 62;
export const STANDS: readonly Stand[] = [
  { x: -164.6, z: -34.6, turn: YARD - 12, wide: 3, cooks: ['noodle-stove', 'stock-pot'] }, { x: -166.9, z: -30.6, turn: YARD, wide: 3.2, cooks: ['steamers', 'steamers', 'steamers', 'steamers'] }, { x: -168.8, z: -26.4, turn: YARD, wide: 3, cooks: ['stock-pot', 'noodle-stove'] }, { x: -170.7, z: -22.2, turn: YARD + 4, wide: 2.8, cooks: ['steamers', 'noodle-stove'] },
  { x: PIER.x, z: PIER.z - PIER.half - 0.1, turn: 180, wide: 3.4, cooks: ['noodle-stove', 'stock-pot', 'steamers'] }, { x: PIER.x - PIER.half - 0.1, z: PIER.z, turn: -90, wide: 3, cooks: ['steamers', 'stock-pot'] }, /* (moved off the pier's corner: past it he goes from the lane by the noodle shops to the long tables in one straight line) */ { x: PIER.x - 1.1, z: PIER.z + PIER.half + 0.1, turn: 0, wide: 2.8, cooks: ['stock-pot', 'stock-pot', 'noodle-stove'] },
];
/** and two more at the northern end, in sight of whoever has to do with the Conductor: side by side before the trestle's foot, with room for a cook behind each */
export const STALLS: readonly Stand[] = [{ x: -139.8, z: -49.9, turn: -90, wide: 3.1, cooks: ['steamers', 'noodle-stove'] }, { x: -139.8, z: -46.1, turn: -90, wide: 3.1, cooks: ['stock-pot', 'steamers'] }];
/** round tables where the light falls, clear of the walk */
export const TABLES = [[-179.6, -2.2], [-182.6, 0.6], [-184.2, -3.4], [-162.9, -32.6], [-168.4, -20.6]] as const;
/** and those on the roofs, all with their backs to the wind: where, turned how, and a number for their looks */
export const ROOFS = [[-168.8, -8.2, 0, 101], [-157.4, -8.4, 0, 108], [-168.4, 7.4, 180, 115]] as const;
/** from a stall's own frame to the city: `a` along it, `out` before it */
export const at = (s: Stand, a: number, out: number, up = 0): V3 => { const t = s.turn * RAD; return [s.x + Math.cos(t) * a + Math.sin(t) * out, FOOT + up, s.z - Math.sin(t) * a + Math.cos(t) * out]; };
/** the three low stools before a stall, the i-th of them all */
export const stoolsOf = (s: Stand, i: number): V3[] => [-0.95, 0, 0.95].map((a) => at(s, a + (i % 3) * 0.12, 1.55 + (i * 7 % 3) * 0.12));
/** the two shop fronts of the northern end, before the long house there: the middle of each one's back, and which way it looks (degrees) */
export const NORTH = [{ name: 'hairdresser-front', x: -155.74, z: -42.68, turn: 34.3 }, { name: 'repair-front', x: -152.55, z: -44.86, turn: 34.3 }] as const;
