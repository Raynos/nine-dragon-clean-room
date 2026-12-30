// Makes the pieces that src/zone/city/painters/fronts.ts asks for. Each lane's parts come in by themselves: one file a lane in parts/, which calls `fills` and `hangs` (form.ts). They may not
// ask for a picture or for `document`: there is none here.
import now from '../../pages/city/now.json';
import { roomsOf } from '../zone/city/cuts';
import type { Interior } from '../zone/city/district';
import { Passages } from './passages';
import type { CellId } from '../core/space';
import type { Plain } from '../look/far/cells';
import { Maker, type Flat, type Made, type Rest, type Standing, type Tile } from './make';
import { CityFronts } from './plain';

import.meta.glob('./parts/*.ts', { eager: true });

export type Wish = { n: number; eaves: CellId } | { open: string; phone: boolean; sills: Interior[] } | { stands: CellId; houses: Standing[] } | { n: number; flat: CellId; at: [number, number, number]; rest: Rest } | { n: number; far: Tile } | { n: number; near: Tile } | { n: number; digs: string } | { n: number; dug: Tile };
export type Answer = { n: number; ms: number; eaves?: Float32Array; flat?: Flat; made?: Made; tiles?: Tile[]; wrong?: string };
const buffers = (all: (Plain | undefined)[]): ArrayBuffer[] => [...new Set(all.flatMap((p) => (p ? [p.index.buffer, ...p.attrs.map((a) => a.array.buffer)] : [])))] as ArrayBuffer[];
const post = (a: Answer, own: Transferable[] = []): void => { (self as unknown as { postMessage(a: Answer, own: Transferable[]): void }).postMessage(a, own); };

let maker: Promise<Maker> | null = null;
async function fetched(url: string, what: string): Promise<Uint8Array> {
  const answer = await fetch(url); if (!answer.ok || !answer.body) throw new Error(`the file of the ${what} answered ${answer.status}`);
  const file = new Uint8Array(await new Response(answer.body).arrayBuffer()), zipped = file[0] === 0x1f && file[1] === 0x8b;
  return zipped ? new Uint8Array(await new Response(new Blob([file]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : file;
}
async function opens(url: string, phone: boolean, sills: Interior[]): Promise<Maker> {
  const [data, rooms] = await Promise.all([fetched(url, 'fronts'), roomsOf(now.city)]);
  return new Maker(new CityFronts(data), phone, new Passages(rooms, sills));
}
// (one after the other, in the order they were asked: `stands` must be in before what is made of it)
let last: Promise<void> = Promise.resolve();
self.onmessage = ({ data }: MessageEvent<Wish>) => { last = last.then(() => does(data)); };
async function does(w: Wish): Promise<void> {
  if ('open' in w) { maker = opens(w.open, w.phone, w.sills); maker.catch(() => undefined); return; }
  try {
    const m = await maker!; if ('stands' in w) { m.stands(w.stands, w.houses); return; }
    const t = performance.now();
    if ('eaves' in w) {
      const eaves = m.eaves(w.eaves);
      post({ n: w.n, ms: performance.now() - t, eaves }, [eaves.buffer]);
      return;
    }
    if ('flat' in w) { const flat = m.flat(w.flat, w.at, w.rest); post({ n: w.n, ms: performance.now() - t, flat }, buffers([flat.attrs, flat.bars?.attrs])); return; }
    if ('digs' in w) { post({ n: w.n, ms: 0, tiles: m.digs(await fetched(w.digs, 'rock windows')) }); return; }
    const made = 'far' in w ? m.far(w.far) : 'dug' in w ? m.dug(w.dug) : m.near(w.near); post({ n: w.n, ms: performance.now() - t, made }, buffers([...Object.values(made.skins), made.panes]));
  } catch (e) { if ('n' in w) post({ n: w.n, ms: 0, wrong: String(e) }); else console.error('fronts:', e); }
}
