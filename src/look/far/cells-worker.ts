// Puts in order what cells.ts sends, one after the other.
import { drawn, streams, type Answer, type Order } from './cells';
import { shelf } from '../light/first';
import { inOrder, lighter, ready } from './hand-over';
import { Kept, TILES } from './kept';

const post = (a: Answer, own: Transferable[] = []): void => { (self as unknown as { postMessage(a: Answer, own: Transferable[]): void }).postMessage(a, own); };
/* (on the dev server the script's name says nothing about what is in it) */ const kept = new Kept(import.meta.env.PROD ? shelf('tiles-in-order', TILES) : null, self.location.href);
self.onmessage = async ({ data }: MessageEvent<Order>) => {
  try {
    const tile = drawn(data), key = await kept.key(data, data.many).catch(() => null), had = await kept.had(key, tile); if (!had) await ready();
    const all = had ?? inOrder(tile, data.many); if (!had) void kept.keep(key, all); const { geometry, levels } = data.least ? lighter(all, data.least) : all; const made = streams(geometry), { min, max } = geometry.boundingBox!;
    post({ id: data.id, made: { ...made, levels, low: min.toArray(), high: max.toArray() } }, [...new Set([made.index.buffer, ...made.attrs.map((a) => a.array.buffer), ...levels.map((l) => l.counts.buffer)])] as ArrayBuffer[]);
  } catch (e) { post({ id: data.id, wrong: String(e) }); }
};
