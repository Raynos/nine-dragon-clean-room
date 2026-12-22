// Cuts the crowd's people off the main thread, in the order they are asked for (cut.ts).
import { make, type Wanted } from './cut';

const scope = globalThis as unknown as { onmessage: (e: { data: Wanted }) => void; postMessage(m: unknown, give?: Transferable[]): void };
const cutOne = async ({ data }: { data: Wanted }): Promise<void> => {
  const c = await make(data), f = c.figure, give: Transferable[] = [];
  for (const b of new Set(Object.values(c.body).flatMap((a) => (ArrayBuffer.isView(a) ? [a.buffer as ArrayBuffer] : [])))) give.push(b);
  if (c.face) give.push(c.face);
  if (f) give.push(f.pic.buffer as ArrayBuffer, f.index.buffer as ArrayBuffer, ...Object.values(f.parts).map((a) => a.buffer as ArrayBuffer));
  scope.postMessage(c, give);
};
// (what goes wrong in a promise reaches nobody: thrown again outside it, the page hears of it and cuts them itself)
scope.onmessage = (e) => { cutOne(e).catch((bad: unknown) => setTimeout(() => { throw bad; })); };
