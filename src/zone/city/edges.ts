// The unseen edges over every railing at a drop, in the open districts of the city that is out: they hold him on foot, and him alone, or a leap at a run takes him
// over (`edge`, src/core/physics.ts). Written by tools/zone/rails.mjs into
// edges/<city>/<district>.json: one file each, so that two builders never write the same one. Edges that a district has laid itself are not in it.
import type { Solid } from '../../core/place';

/** the railing's top (at its lowest) in the city's metres, half its length, how high the edge stands over that, and the way to the drop: degrees from +z towards +x */
export type Row = readonly [x: number, y: number, z: number, half: number, high: number, deg: number];
export const edge = ([x, y, z, half, high, deg]: Row): Solid => { const a = deg * Math.PI / 360; return { tone: 'wall', x, y: y + high / 2, z, hx: half, hy: high / 2, hz: .06, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }, edge: 1 }; };
// The city brings its published table with it. Tools can request it by itself.
// A failed request is never a city with no railings.
export async function edgesOf(city: string, published?: typeof import('./edges-files').FILES): Promise<Solid[]> {
  const files = published ?? (await import('./edges-files')).FILES;
  const all = Object.entries(files).filter(([path]) => path.startsWith(`./edges/${city}/`));
  if (!all.length) { console.warn(`no edges over the railings of the city ${city}: node tools/zone/rails.mjs`); return []; }
  return all.flatMap(([, rows]) => rows.map(edge));
}
