import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SureWorker } from '../../src/core/sure-worker';

class Thin { static all: Thin[] = []; onmessage: ((e: { data: unknown }) => void) | null = null; onerror: ((e: { message?: string }) => void) | null = null; told: unknown[] = []; ended = false; constructor() { Thin.all.push(this); } postMessage(m: unknown): void { this.told.push(m); } terminate(): void { this.ended = true; } }
const sure = (): SureWorker => new SureWorker(() => new Thin() as unknown as Worker), last = (): Thin => Thin.all.at(-1)!;
beforeEach(() => { vi.useFakeTimers(); Thin.all = []; }); afterEach(() => { vi.useRealTimers(); });

it('opens it anew when its script did not come, and tells it again all it was told, also what it was told meanwhile', async () => {
  const w = sure(), heard: unknown[] = []; w.onmessage = (e) => heard.push(e.data); w.postMessage('open'); w.postMessage('bake'); last().onerror!({}); w.postMessage('round'); await vi.advanceTimersByTimeAsync(300);
  expect(Thin.all.length).toBe(2); expect(Thin.all[0]!.ended).toBe(true); expect(last().told).toEqual(['open', 'bake', 'round']); last().onmessage!({ data: 'light' }); expect(heard).toEqual(['light']);
});
it('says so after three more tries', async () => {
  const w = sure(); let broke = 0; w.onerror = () => { broke++; }; for (let i = 0; i < 4; i++) { expect(broke).toBe(0); last().onerror!({}); await vi.advanceTimersByTimeAsync(5000); } expect(broke).toBe(1); expect(Thin.all.length).toBe(4);
});
it('does not open it again when it came and broke, nor after its end', async () => {
  const w = sure(); let broke = 0; w.onerror = () => { broke++; }; last().onerror!({ message: 'x is not a function' }); expect(broke).toBe(1); last().onmessage!({ data: 1 }); last().onerror!({}); expect(broke).toBe(2);
  const v = sure(); last().onerror!({}); v.terminate(); await vi.advanceTimersByTimeAsync(5000); expect(Thin.all.length).toBe(2);
});
it('hands buffers over only once it is known to be here: before that it may have to be told again', () => {
  const w = sure(), gave: unknown[] = []; last().postMessage = ((_: unknown, gives?: unknown[]) => { gave.push(gives?.length ?? 0); }) as never; const b = new Float32Array(4);
  w.postMessage({ b }, [b.buffer]); last().onmessage!({ data: 1 }); w.postMessage({ b }, [b.buffer]); expect(gave).toEqual([0, 1]);
});
