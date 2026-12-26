// The rooms that are cut out of the city that is out (cut.ts), from cuts/<city>.json: written and checked by tools/zone/cuts.mjs, which the fronts' and the rooms' lists go into.
import type { Room } from './cut';

/** its name; who opens it: a district by its folder, or a cell of the plain city; the box's middle, half its width, height and depth (m), and its turn (degrees) */
export type Row = readonly [id: string, group: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, deg: number];
export const rowOf = ({ id, group, box: { x, y, z, hx, hy, hz, rot } }: Room): Row => { const r = (v: number): number => Math.round(v * 1000) / 1000; return [id, group, r(x), r(y), r(z), r(hx), r(hy), r(hz), r(rot ? (360 * Math.atan2(rot.y, rot.w)) / Math.PI : 0)]; };
export const roomOfRow = ([id, group, x, y, z, hx, hy, hz, deg]: Row): Room => { const a = (deg * Math.PI) / 360; return { id, group, box: { x, y, z, hx, hy, hz, ...(deg && { rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }) } }; };
const FILES = import.meta.glob<readonly Row[]>('./cuts/*.json', { import: 'default' });
const had = new Map<string, Promise<readonly Room[]>>();
/** none: that city has no rooms yet */
export function roomsOf(city: string): Promise<readonly Room[]> { let is = had.get(city); if (!is) had.set(city, (is = FILES[`./cuts/${city}.json`]?.().then((rows) => rows.map(roomOfRow)) ?? Promise.resolve([]))); return is; }
