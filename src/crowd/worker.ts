// Cuts the crowd's people off the main thread, in the order they are asked for (cut.ts).
import { make, type Wanted } from './cut';

const scope = globalThis as unknown as { onmessage: (e: { data: Wanted }) => void; postMessage(m: unknown, give?: Transferable[]): void };
scope.onmessage = async ({ data }) => {
  const c = await make(data), f = c.figure, give: Transferable[] = [];
  for (const b of new Set(Object.values(c.body).map((a) => a.buffer as ArrayBuffer))) give.push(b);
  if (c.face) give.push(c.face);
  if (f) give.push(f.pic.buffer as ArrayBuffer, f.index.buffer as ArrayBuffer, ...Object.values(f.parts).map((a) => a.buffer as ArrayBuffer));
  scope.postMessage(c, give);
};
