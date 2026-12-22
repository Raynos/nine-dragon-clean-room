// The gorge's houses, worked out beforehand by tools/look/bake-towers.mjs: gorge/towers.bin goes to the graphics chip as it is (look/towers/mesh.ts,
// Packed). It's zipped, and the browser unzips it beside the page's own thread.
import type { Packed } from '../look/towers/mesh';
import { packedSize } from '../look/towers/mesh';
import type { Spot } from '../look/towers/clothe';
import type { Glow } from './gorge-market';
import type { Sign } from './cable-gorge';
import bin from './gorge/towers.bin?url';
import list from './gorge/towers.json';

export interface Side { packs: Packed[]; signs: Sign[]; glows: Glow[]; spots: Spot[] }
/** what comes round again and again, and the drawn city */
export async function ready(): Promise<{ round: Side; real: Side }> {
  const answer = await fetch(bin); if (!answer.ok || !answer.body) throw new Error(`the gorge's houses answered ${answer.status}`); const bytes = await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); let from = 0;
  const side = (s: Omit<Side, 'packs'> & { packs: Omit<Packed, 'bytes' | 'from'>[] }): Side => ({ ...s, packs: s.packs.map((p) => { const at = from; from += packedSize(p.n); return { ...p, bytes, from: at }; }) }), all = list as unknown as Record<'round' | 'real', Parameters<typeof side>[0]>;
  return { round: side(all.round), real: side(all.real) };
}
