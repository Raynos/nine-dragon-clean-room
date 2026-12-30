// Makes people off the main thread, one after the other, in the order they are asked for: but those whose heads are in a file come after it (tailor.ts).
import { fetchHeads } from '../heads/heads';
import { prepared, type Order } from './tailor';
import { packed } from './packed';

const scope = globalThis as unknown as { onmessage: (e: { data: (Order & { cached?: boolean }) | { heads: string } }) => void; postMessage(m: unknown, give?: Transferable[]): void };
scope.onmessage = async ({ data }) => {
  // (whoever needs no file does not wait behind one who does)
  if (data.heads) await fetchHeads(data.heads);
  if (!('key' in data)) return;
  const m = await prepared(data), f = m.figure;
  const morphs = [...m.head.morphs, ...(m.head.normals ?? [])];
  const give: Transferable[] = [...(m.face ? [m.face] : []), ...morphs.map((x) => x.buffer as ArrayBuffer), ...(f ? [f.pic.buffer as ArrayBuffer, f.index.buffer as ArrayBuffer, ...Object.values(f.parts).map((x) => x.buffer as ArrayBuffer)] : [])];
  if (!data.cached) return scope.postMessage(m, give);
  const out = packed(m);
  for (const g of [out.head.geo, out.head.shade]) if (g) for (const v of Object.values(g)) give.push(v.buffer);
  scope.postMessage(out, give);
};
