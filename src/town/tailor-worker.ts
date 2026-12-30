// Makes people off the main thread, one after the other, in the order they are asked for: but those whose heads are in a file come after it (tailor.ts).
import { arrays, type Expression } from '../faces/expression';
import { preparedSkin } from '../faces/preparation';
import { fetchHeads } from '../heads/heads';
import { prepared, type Order } from './tailor';
import { packed } from './packed';
import { cutUniform } from './uniform';

const scope = globalThis as unknown as { onmessage: (e: { data: (Order & { cached?: boolean }) | { heads: string } | {id: number; job: Expression} }) => void; postMessage(m: unknown, give?: Transferable[]): void };
scope.onmessage = async ({ data }) => {
  if ('job' in data) {
    const {id, job} = data;
    try {
      const skin = preparedSkin(job);
      scope.postMessage({id, skin}, arrays(skin));
    } catch { scope.postMessage({id}); }
    return;
  }
  // (whoever needs no file does not wait behind one who does)
  if (data.heads) await fetchHeads(data.heads);
  if (!('key' in data)) return;
  const m = await prepared(data), f = m.figure;
  const give: Transferable[] = [...(m.face ? [m.face] : []), ...(f ? [f.pic.buffer as ArrayBuffer, f.index.buffer as ArrayBuffer, ...Object.values(f.parts).map((x) => x.buffer as ArrayBuffer)] : [])];
  if (!data.cached) {
    for (const a of [...m.head.morphs, ...(m.head.normals ?? [])]) give.push(a.buffer as ArrayBuffer);
    return scope.postMessage(m, give);
  }
  const out = packed(m, cutUniform(data));
  if (out.uniform) for (const cut of [out.uniform.cut, out.uniform.plates]) for (const a of Object.values(cut)) give.push(a.buffer);
  for (const a of [...out.head.morphs, ...(out.head.normals ?? [])]) give.push(a.at.buffer, a.by.buffer);
  for (const g of [out.head.geo, out.head.shade]) if (g) for (const v of Object.values(g)) give.push(v.buffer);
  scope.postMessage(out, give);
};
