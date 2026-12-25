// The line breaks while the worker for shapes, or the script it asks for, is under way: it is asked for again, and nothing is drawn on the page.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Answer, RoofWish } from '../../src/zone/city/shapes';

const MADE = { index: new Uint16Array([0, 1, 2]), attrs: [{ name: 'position', array: new Float32Array(9), size: 3, normalized: false }] };
/** what each worker does with what it is told: it never came, its district's script broke off, or it answers */ let does: ('gone' | 'half' | 'good')[] = [], opened = 0;
class Hand {
  onmessage: ((e: { data: Answer }) => void) | null = null; onerror: ((e: { message?: string }) => void) | null = null; private readonly how = does[opened++] ?? 'good';
  constructor() { if (this.how === 'gone') setTimeout(() => this.onerror?.({}), 1); }
  postMessage({ n }: RoofWish): void { if (this.how !== 'gone') setTimeout(() => this.onmessage?.({ data: this.how === 'half' ? { n, wrong: 'TypeError: Failed to fetch dynamically imported module: x' } : { n, roofs: MADE } }), 1); }
  terminate(): void { /* nothing runs here */ }
}
beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('Worker', Hand); opened = 0; }); afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

for (const [what, plan, workers] of [['its own script', ['gone', 'good'], 2], ['its own script twice', ['gone', 'gone', 'good'], 3], ['the script of a district', ['half', 'good'], 2]] as const) it(`asks again when the line breaks for ${what}`, async () => {
  does = [...plan]; const { roofsDrawn } = await import('../../src/zone/city/shapes'), got = roofsDrawn([], 'clothes', true); await vi.advanceTimersByTimeAsync(3000); expect((await got).index!.count).toBe(3); expect(opened).toBe(workers);
});
it('gives up when it never comes, so that the page draws it', async () => {
  does = Array<'gone'>(40).fill('gone'); const { roofsDrawn } = await import('../../src/zone/city/shapes'), got = roofsDrawn([], 'things', true).then(() => 'came', (e: Error) => e.message); await vi.advanceTimersByTimeAsync(60_000); expect(await got).toBe('the worker for shapes did not start');
});
