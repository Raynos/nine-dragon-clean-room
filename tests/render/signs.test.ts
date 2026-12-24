import { afterEach, expect, it, vi } from 'vitest';
import { SignAtlas, signLetters, SIGNS } from '../../src/look/signs';

const signs = [{ text:'明月明' }, {text:'月臺'}, {text:'飯',font:'kai' as const}];
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('requests only the distinct glyphs each face will draw', async () => {
  const draw = vi.fn(), load = vi.fn(async (_font:string,_text:string) => []);
  await signLetters(signs,load,draw);
  expect(load.mock.calls).toEqual([[expect.stringContaining('Nine Dragon Song'),'明月臺'],[expect.stringContaining('Nine Dragon Kai'),'飯']]);
  expect(draw).toHaveBeenCalledTimes(1);
});

it('paints with resident faces even if both downloads fail', async () => {
  const draw = vi.fn();
  await signLetters(signs,async () => {throw new Error('offline');},draw);
  expect(draw).toHaveBeenCalledTimes(1);
});

it('bounds the initial wait and repaints once when the last range arrives', async () => {
  vi.useFakeTimers();
  let resume!: () => void;
  const stalled = new Promise<void>(resolve => {resume = resolve;});
  const draw = vi.fn();
  const start = signLetters(signs,async font => font.includes('Dragon Kai') ? stalled : undefined,draw);
  await vi.advanceTimersByTimeAsync(1999);
  expect(draw).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  await start;
  expect(draw).toHaveBeenCalledTimes(1);
  resume();
  await vi.advanceTimersByTimeAsync(0);
  expect(draw).toHaveBeenCalledTimes(2);
});

/** as much of a page as a sheet draws on; a letter of the second type is `wider` */
function page(): { wider: number; canvas: { width: number; height: number } } {
  const it = { wider: 1, canvas: { width: 0, height: 0 } }, ctx = new Proxy({}, { get: (_, k) => (k === 'measureText' ? (s: string) => ({ width: s.length * 20 * it.wider }) : k === 'createLinearGradient' ? () => ({ addColorStop: () => undefined }) : () => undefined), set: () => true });
  vi.stubGlobal('document', { createElement: () => Object.assign(it.canvas, { getContext: () => ctx }) }); return it;
}
const paints = (a: SignAtlas, some: typeof SIGNS): void => (a as unknown as { paint(s: typeof SIGNS): void }).paint(some);
it('has a sheet no larger than its boards, and every board whole on it', () => {
  const it = page(), few = new SignAtlas(1024); paints(few, SIGNS.slice(0, 2)); expect(it.canvas.width * it.canvas.height).toBeLessThan(1024 * 1024 / 3);
  const many = new SignAtlas(1024); paints(many, SIGNS); expect(it.canvas.width).toBeLessThanOrEqual(1024); expect(it.canvas.height).toBeLessThanOrEqual(1024); expect(many.rects.size).toBe(new Set(SIGNS.map((s) => s.id)).size);
  for (const q of [few, many]) for (const { u, v, du, dv } of q.rects.values()) { expect(Math.min(u, v)).toBeGreaterThanOrEqual(-1e-9); expect(Math.max(u + du, v + dv)).toBeLessThanOrEqual(1 + 1e-9); }
  // (as wide for its height on the sheet as the board itself)
  const r = many.rects.get(SIGNS[0]!.id)!; expect(r.du * it.canvas.width / (r.dv * it.canvas.height)).toBeCloseTo(r.aspect, 5);
});
it('leaves every board where it was when a late letter paints the sheet again', () => {
  const it = page(), a = new SignAtlas(1024), some = SIGNS.filter((s) => s.en).slice(0, 6); paints(a, some); const was = JSON.stringify([...a.rects]), { width, height } = it.canvas;
  it.wider = 3; paints(a, some); expect(JSON.stringify([...a.rects])).toBe(was); expect([it.canvas.width, it.canvas.height]).toEqual([width, height]);
});
