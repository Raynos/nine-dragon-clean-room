// The daylight of the Sunny City as a file of its own: each District's gathered light and the far city's sun and sky.
// Worked out when the site is built (it is many seconds of a phone's time), packed small, and only unpacked on the page.
import type { Part } from '../places/build';
import { gather, type Gathered } from '../places/light';
import { dayCells, type DayCells } from '../places/massing';
import { apart, type Move } from '../places/planes';
import type { HandCity } from './city';

export interface Shade { places: Record<string, Gathered>; far: DayCells; /** what has to go a hair aside, so that no two faces flicker (places/planes.ts) */ apart: Move[] }
/** all that is built, in the order the moves count in */
export const partsOf = (city: HandCity): Part[] => city.places.flatMap((p) => city.builds.get(p.id)!.parts);

export function shadeOf(city: HandCity): Shade {
  const parts = partsOf(city), places: Record<string, Gathered> = {};
  // (of everything that is built, so that one District stands in the next one's light)
  for (const { id, box, under } of city.places) places[id] = gather(parts, undefined, [0, 1, 2].map((k) => [box.min[k] - 6, box.max[k] + 6] as const), under);
  return { places, far: dayCells(city.places.map((p) => p.id)), apart: apart(parts) };
}

const squeeze = async (b: Uint8Array<ArrayBuffer>, by: CompressionStream | DecompressionStream): Promise<ArrayBuffer> => new Response(new Blob([b]).stream().pipeThrough(by)).arrayBuffer();

export async function packShade(s: Shade): Promise<ArrayBuffer> {
  const parts: Uint8Array[] = [], put = (a: ArrayBufferView): number => { parts.push(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); return a.byteLength; };
  const head = { places: Object.entries(s.places).map(([id, g]) => ({ id, n: g.n, min: g.min, lamps: g.lamps, a: put(g.a), b: put(g.b) })), far: { n: s.far.n, data: put(s.far.data) }, apart: s.apart.map((m) => [m.i, m.axis, m.sign, m.by]) };
  let text = JSON.stringify(head);
  while (new TextEncoder().encode(text).length % 4) text += ' ';
  const h = new TextEncoder().encode(text), all = new Uint8Array(4 + h.length + parts.reduce((n, p) => n + p.length, 0));
  new DataView(all.buffer).setUint32(0, h.length, true);
  all.set(h, 4);
  let at = 4 + h.length;
  for (const p of parts) { all.set(p, at); at += p.length; }
  return squeeze(all, new CompressionStream('gzip'));
}
export async function unpackShade(file: ArrayBuffer): Promise<Shade> {
  const b = await squeeze(new Uint8Array(file), new DecompressionStream('gzip')), len = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, len)));
  let at = 4 + len;
  const take = (n: number): ArrayBuffer => { const s = b.slice(at, at + n); at += n; return s; };
  const places = Object.fromEntries(head.places.map((p: { id: string; n: Gathered['n']; min: Gathered['min']; lamps: number; a: number; b: number }) => [p.id, { n: p.n, min: p.min, lamps: p.lamps, ms: 0, a: new Uint16Array(take(p.a)), b: new Uint8Array(take(p.b)) }]));
  return { places, far: { n: head.far.n, data: new Uint8Array(take(head.far.data)) }, apart: head.apart.map(([i, axis, sign, by]: [number, 0 | 1 | 2, 1 | -1, number]) => ({ i, axis, sign, by })) };
}
