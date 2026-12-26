// The values of one material go to the chip in one write, however many of them have changed (src/draw/one-write.ts).
import { expect, it } from 'vitest';
import type { WebGPURenderer } from 'three/webgpu';
import { oneWrite, spans } from '../../src/draw/one-write';

interface Range { start: number; count: number }
const chip = (): { renderer: WebGPURenderer; sent: Range[][]; sends(b: object): void } => {
  const sent: Range[][] = [], backend = { isWebGPUBackend: true, updateBinding(b: { updateRanges: Range[] }) { sent.push(b.updateRanges.map((r) => ({ ...r }))); } };
  return { renderer: { backend } as unknown as WebGPURenderer, sent, sends: (b) => { backend.updateBinding(b as never); } };
};
it('writes from the first changed number to the last in one go, and leaves three its own stretches as they were', () => {
  const { renderer, sent, sends } = chip(), all = (): Range[] => [{ start: 0, count: 16 }, { start: 32, count: 16 }, { start: 60, count: 3 }], own = all(); oneWrite(renderer);
  sends({ isUniformsGroup: true, updateRanges: [...own] }); expect(sent).toEqual([[{ start: 0, count: 63 }]]); expect(own).toEqual(all());
});
it("leaves alone what is one stretch or none, long lists, and buffers that are no material's values", () => {
  const { renderer, sent, sends } = chip(), far = [{ start: 0, count: 4 }, { start: 4000, count: 4 }], near = [{ start: 0, count: 4 }, { start: 8, count: 4 }]; oneWrite(renderer);
  for (const updateRanges of [[], [{ start: 4, count: 4 }], [...far]]) sends({ isUniformsGroup: true, updateRanges }); sends({ updateRanges: [...near] });
  expect(sent).toEqual([[], [{ start: 4, count: 4 }], far, near]); expect(spans(near)).toEqual({ start: 0, count: 12 });
});
it('sends 4 KB of one buffer at most for two small changes far apart: beyond that each goes by itself, as three has it', () => {
  const { renderer, sent, sends } = chip(), two = (end: number): Range[] => [{ start: 0, count: 1 }, { start: end - 1, count: 1 }]; oneWrite(renderer);
  for (const end of [1024, 1025, 1_000_000]) sends({ isUniformsGroup: true, updateRanges: two(end) }); expect(sent).toEqual([[{ start: 0, count: 1024 }], two(1025), two(1_000_000)]);
  sends({ isUniformsGroup: true, updateRanges: [{ start: 999_999, count: 1 }] }); expect(sent.at(-1), 'one change stays as small as it is').toEqual([{ start: 999_999, count: 1 }]);
});
