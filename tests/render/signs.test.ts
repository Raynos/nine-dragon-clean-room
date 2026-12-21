import { afterEach, expect, it, vi } from 'vitest';
import { signLetters } from '../../src/look/signs';

const signs = [{ text:'明月明' }, {text:'月臺'}, {text:'飯',font:'kai' as const}];
afterEach(() => { vi.useRealTimers(); });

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
