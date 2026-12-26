// Whoever helps in another thread goes when he has had nothing to do for a while, and is there again for the next one who asks
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { CompressedTexture } from 'three/webgpu';
import { HANDS } from '../../src/core/hands';
import { decoders, Idle, RESTS } from '../../src/draw/idle';
import { Tailoring } from '../../src/town/tailoring';
import type { Order } from '../../src/town/tailor';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

test('he goes after a while without work, not before, and once', () => {
  let gone = 0; const i = new Idle(() => { gone++; }); i.rests(); vi.advanceTimersByTime(RESTS - 1); i.works(); vi.advanceTimersByTime(RESTS * 3); expect(gone).toBe(0);
  i.rests(); i.rests(); vi.advanceTimersByTime(RESTS); expect(gone).toBe(1); vi.advanceTimersByTime(RESTS * 3); expect(gone).toBe(1);
});
test('the threads that unpack pictures stay as long as one of them is at work', () => {
  let gone = 0; const pool = { workerStatus: 1, queue: [] as unknown[], dispose() { gone++; } }, i = decoders({ workerPool: pool } as never); i.rests(); vi.advanceTimersByTime(RESTS); expect(gone).toBe(0);
  pool.workerStatus = 0; pool.queue.push(1); i.rests(); vi.advanceTimersByTime(RESTS); expect(gone).toBe(0); pool.queue.length = 0; i.rests(); vi.advanceTimersByTime(RESTS); expect(gone).toBe(1);
});
test('a tailor who was let go is hired again, and one who is still sewing is not let go', async () => {
  const hired: FakeWorker[] = []; class FakeWorker { gone = false; asked: Order[] = []; onmessage: ((e: { data: { key: string } }) => void) | null = null; constructor() { hired.push(this); } postMessage(o: Order): void { this.asked.push(o); } terminate(): void { this.gone = true; } }
  vi.stubGlobal('Worker', FakeWorker); const t = new Tailoring(), order = (key: string): Order => ({ key }) as Order; expect(hired).toHaveLength(1);
  const a = t.make(order('a')), b = t.make(order('b')); hired[0]!.onmessage!({ data: { key: 'a' } }); expect(await a).toEqual({ key: 'a' }); vi.advanceTimersByTime(RESTS * 2); expect(hired[0]!.gone).toBe(false);
  hired[0]!.onmessage!({ data: { key: 'b' } }); await b; vi.advanceTimersByTime(RESTS); expect(hired[0]!.gone).toBe(true);
  const c = t.make(order('c')); expect(hired).toHaveLength(2); expect(hired[1]!.asked).toEqual([{ key: 'c' }]); hired[1]!.onmessage!({ data: { key: 'c' } }); expect(await c).toEqual({ key: 'c' });
});
test('on a phone a decoder of pictures has one thread, from its first picture on', async () => {
  vi.useRealTimers(); const limits: number[] = [], made: string[] = []; HANDS.phone = true; vi.resetModules();
  vi.doMock('three/addons/loaders/KTX2Loader.js', () => ({ KTX2Loader: class { workerPool = { workerStatus: 0, queue: [], dispose() {} }; detectSupport() { return this; } setWorkerLimit(n: number) { limits.push(n); } parse(_: ArrayBuffer, done: (t: object) => void) { made.push(limits.join()); done(new CompressedTexture([], 4, 4)); } } }));
  vi.stubGlobal('ProgressEvent', class {}); vi.stubGlobal('navigator', { gpu: { requestAdapter: async () => ({ features: new Set() }) } }); vi.stubGlobal('fetch', async () => new Response(new ArrayBuffer(8)));
  try { (await import('../../src/core/hands')).HANDS.phone = true; const { compressed } = await import('../../src/look/pictures'); await compressed('http://x/a.ktx2', undefined, []); expect(made).toEqual(['1']); } finally { HANDS.phone = false; vi.doUnmock('three/addons/loaders/KTX2Loader.js'); vi.resetModules(); }
});
