// Makes people off the main thread, one after the other, in the order they are asked for (tailor.ts).
import { tailor, type Order } from './tailor';

const scope = globalThis as unknown as { onmessage: (e: { data: Order }) => void; postMessage(m: unknown, give?: Transferable[]): void };
scope.onmessage = ({ data }) => {
  const m = tailor(data), f = m.figure;
  scope.postMessage(m, [...(m.face ? [m.face] : []), ...m.head.morphs.map((x) => x.buffer as ArrayBuffer), ...(f ? [f.pic.buffer as ArrayBuffer, f.index.buffer as ArrayBuffer, ...Object.values(f.parts).map((x) => x.buffer as ArrayBuffer)] : [])]);
};
