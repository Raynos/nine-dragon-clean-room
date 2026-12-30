// A change of network drops whatever is under way. What the page's own `fetch` does not ask for is asked for again here: the worker that puts shapes in order, and the signs' letters.
import { afterEach, expect, it, vi } from 'vitest';
import { tilesOf } from '../../src/draw/tiles';
import { ordered, plain, rest, type Order } from '../../src/look/far/cells';
import { Shape } from '../../src/look/parts/shape';
import { faceAgain } from '../../src/look/signs';

afterEach(() => { rest(); vi.unstubAllGlobals(); });
const tile = () => { const s = new Shape(); s.box([0, 0, 0], [3, 3, 3], { scan: 'plain', tint: [1, 1, 1] }); return tilesOf(s.build(), 32)[0]!; };
/** workers of which the first `fail` do not come, or come and break with a message of their own */
const workers = (fail: number, says?: string) => {
  const log = { opened: 0, received: [] as Order[] };
  vi.stubGlobal('Worker', class {
    onmessage: ((e: { data: unknown }) => void) | null = null; onerror: ((e: { message?: string }) => void) | null = null; private readonly nth = ++log.opened; terminate(): void {}
    postMessage(o: Order, transfer: ArrayBuffer[]): void {
      log.received.push(structuredClone(o, { transfer }));
      queueMicrotask(() => { if (this.nth <= fail) this.onerror?.({ message: says }); else { const made = plain(tile()); this.onmessage?.({ data: { id: o.id, made: { ...made, levels: [], low: [0, 0, 0], high: [3, 3, 3] } } }); } });
    }
  }); return log;
};

it('opens the worker anew when its script did not come, and the shape comes in order all the same', async () => {
  const log = workers(1), g = tile(); const { geometry } = await ordered(g); expect(log.opened).toBe(2); expect(geometry.boundingBox!.max.x).toBe(3); /* (the copies went to the worker that broke: the thing itself is still whole) */ expect(g.attributes.position!.array.length).toBeGreaterThan(0);
});
it('hands over a batched wall after the worker replies, keeping live meshes and startup retries readable', async () => {
  const log = workers(1), first = tile(), batched = tile(), live = tile();
  const points = batched.attributes.position!.array.slice(), n = batched.index!.count;
  await ordered(first, undefined, undefined, 'batched');
  expect(log.opened).toBe(2);
  expect(first.attributes.position!.array).toEqual(points);
  await ordered(batched, undefined, undefined, 'batched');
  expect(batched.attributes.position!.array.byteLength).toBe(0);
  expect(batched.index!.array.byteLength).toBe(0);
  expect(batched.index!.count).toBe(n);
  await ordered(live);
  expect(live.attributes.position!.array).toEqual(points);
  for (const got of log.received) {
    expect(got.index.length).toBe(n);
    expect(got.attrs.find((a) => a.name === 'position')!.array).toEqual(points);
  }
});

it('gives up after three, and does not ask again when the worker came and broke', async () => {
  const none = workers(9); await expect(ordered(tile())).rejects.toThrow('did not come'); expect(none.opened).toBe(3);
  const broke = workers(9, 'x is not a function'); await expect(ordered(tile())).rejects.toThrow('not a function'); expect(broke.opened).toBe(1);
});
it('fetches the letters of a face that broke off, and puts them on the page', async () => {
  const added: string[] = [], asked: string[] = []; vi.stubGlobal('fetch', async (u: URL) => { asked.push(String(u)); return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }; });
  vi.stubGlobal('FontFace', class { constructor(readonly family: string, _: ArrayBuffer, readonly how: { weight: string }) {} async load() { return this; } }); vi.stubGlobal('document', { fonts: { add: (f: { family: string; how: { weight: string } }) => added.push(`${f.family} ${f.how.weight}`) } });
  await Promise.all([faceAgain('700 120px "Nine Dragon Kai"'), faceAgain('700 90px "Nine Dragon Kai"')]); expect(added).toEqual(['Nine Dragon Kai 700']); expect(asked[0]).toContain('kai.woff2'); await faceAgain('700 120px serif'); expect(asked.length).toBe(1);
});
