// The valley's houses, worked out beforehand by tools/look/bake-valley.mjs: they go to the graphics chip as they are (look/towers/mesh.ts, Packed),
// and the browser unzips them beside the page's own thread.
import { packedSize, type Packed } from '../look/towers/mesh';
import bin from './valley/towers.bin?url';
import list from './valley/towers.json';

/** `power`: with what stands where only the dead train goes */
export async function ready(power: boolean): Promise<Packed[]> {
  const answer = await fetch(bin); if (!answer.ok || !answer.body) throw new Error(`the valley's houses answered ${answer.status}`); const bytes = await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); let from = 0;
  const side = (packs: readonly Omit<Packed, 'bytes' | 'from'>[]): Packed[] => packs.map((p) => { const at = from; from += packedSize(p.n); return { ...p, bytes, from: at }; }), both = side(list.both), more = side(list.power); return power ? [...both, ...more] : both;
}
