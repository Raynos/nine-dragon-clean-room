// Puts in order what cells.ts sends, one after the other.
import { drawn, plain, type Answer, type Order } from './cells';
import { inOrder, ready } from './hand-over';

const post = (a: Answer, own: Transferable[] = []): void => { (self as unknown as { postMessage(a: Answer, own: Transferable[]): void }).postMessage(a, own); };
self.onmessage = async ({ data }: MessageEvent<Order>) => {
  try {
    await ready(); const { geometry, levels } = inOrder(drawn(data), data.many), made = plain(geometry), { min, max } = geometry.boundingBox!;
    post({ id: data.id, made: { ...made, levels, low: min.toArray(), high: max.toArray() } }, [...new Set([made.index.buffer, ...made.attrs.map((a) => a.array.buffer), ...levels.map((l) => l.counts.buffer)])] as ArrayBuffer[]);
  } catch (e) { post({ id: data.id, wrong: String(e) }); }
};
