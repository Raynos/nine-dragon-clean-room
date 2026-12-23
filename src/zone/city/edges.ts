// The unseen edges over every railing at a drop, in the open districts of the city that is out: they hold him on foot, and him alone, or a leap at a run takes him
// over (`edge`, src/core/physics.ts). Written by tools/zone/rails.mjs into edges/<city>.json. Edges that a district has laid itself are not in it.
import type { Solid } from '../../core/place';

/** the railing's top (at its lowest) in the city's metres, half its length, how high the edge stands over that, and the way to the drop: degrees from +z towards +x */
export type Row = readonly [x: number, y: number, z: number, half: number, high: number, deg: number];
export type Rows = Readonly<Record<string, readonly Row[]>>;
const FILES = import.meta.glob<Rows>('./edges/*.json', { import: 'default' });
export const edge = ([x, y, z, half, high, deg]: Row): Solid => { const a = deg * Math.PI / 360; return { tone: 'wall', x, y: y + high / 2, z, hx: half, hy: high / 2, hz: .06, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }, edge: 1 }; };
export async function edgesOf(city: string): Promise<Solid[]> {
  const file = await FILES[`./edges/${city}.json`]?.().catch(() => null); if (!file) { console.warn(`no edges over the railings of the city ${city}: node tools/zone/rails.mjs`); return []; }
  return Object.values(file).flatMap((rows) => rows.map(edge));
}
