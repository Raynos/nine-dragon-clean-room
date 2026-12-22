// Towers worked out beforehand (mesh.ts, pack): several lists of them in one zipped file, which goes to the graphics chip as it is.
//
//   const { bytes, list } = joined({ town: pack(...), dark: pack(...) });      // the tool that makes them: tools/look/bake-valley.mjs
//   const { town, dark } = await opened(url, list);                            // the page: the browser unzips it beside the page's own thread
import { packedSize, type Packed } from './mesh';

type Said = Omit<Packed, 'bytes' | 'from'>;
export function joined<K extends string>(parts: Readonly<Record<K, readonly Packed[]>>): { bytes: Uint8Array; list: Record<K, Said[]> } {
  const names = Object.keys(parts) as K[], all = names.flatMap((k) => parts[k]), bytes = new Uint8Array(all.reduce((n, p) => n + p.bytes.byteLength, 0)); let at = 0; for (const p of all) { bytes.set(new Uint8Array(p.bytes), at); at += p.bytes.byteLength; }
  return { bytes, list: Object.fromEntries(names.map((k) => [k, parts[k].map(({ n, span, wide, round }) => ({ n, span, wide, round }))])) as Record<K, Said[]> };
}
export async function opened<K extends string>(url: string, list: Readonly<Record<K, readonly Said[]>>): Promise<Record<K, Packed[]>> {
  const answer = await fetch(url); if (!answer.ok || !answer.body) throw new Error(`the houses answered ${answer.status}: ${url}`); const bytes = await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); let from = 0;
  return Object.fromEntries((Object.keys(list) as K[]).map((k) => [k, list[k].map((p) => { const at = from; from += packedSize(p.n); return { ...p, bytes, from: at }; })])) as Record<K, Packed[]>;
}
