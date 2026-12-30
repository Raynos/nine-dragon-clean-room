// A material's values in one write. three keeps the values of each material in a small buffer and sends every changed stretch of it by itself. As soon as the lens moves, the view, the last view and the lens's
// place have changed in every one of them, and they do not lie side by side: so each material can cost several writes a pass, and none of that while he stands.
// The page's own copy is always whole, so all from the first changed number to the last may go in one.
import type { WebGPURenderer } from 'three/webgpu';

/** numbers of four bytes: a buffer whose changes lie farther apart than this is a long list, and keeps its own stretches */ const APART = 1024;
interface Range { start: number; count: number }
interface Values { isUniformsGroup?: boolean; updateRanges: Range[] }
interface Numbers { updateRanges: Range[]; clearUpdateRanges(): void }
interface Chip {
  isWebGPUBackend?: boolean; updateBinding?(b: Values): void;
  createAttribute?(a: unknown): void; createIndexAttribute?(a: unknown): void;
  getBufferAttribute(a: unknown): Numbers;
  get(a: Numbers): { buffer?: object };
}

export function oneWrite(renderer: WebGPURenderer): void {
  const chip = (renderer as unknown as { backend: Chip }).backend, was = chip.updateBinding; if (!chip.isWebGPUBackend || !was) return;
  for (const key of ['createAttribute', 'createIndexAttribute'] as const) {
    const create = chip[key]; if (!create) continue;
    // Three r187 fills the new buffer in full, leaving even the changes it
    // just sent on the list. The next wall then sends every earlier wall
    // a second time. A second view of an existing buffer sends nothing here.
    chip[key] = function (a) {
      const numbers = this.getBufferAttribute(a);
      const first = numbers.updateRanges.length && this.get(numbers).buffer === undefined;
      create.call(this, a);
      if (first && this.get(numbers).buffer) numbers.clearUpdateRanges();
    };
  }
  chip.updateBinding = function (this: Chip, b: Values): void { const all = b.updateRanges; if (b.isUniformsGroup && all.length > 1) { const is = spans(all); if (is) all.splice(0, all.length, is); } was.call(this, b); };
}
/** one stretch over all of them, or null if it would be too long. (A new one: three uses its own again) */
export function spans(all: readonly Range[]): Range | null {
  let from = Infinity, to = 0; for (const { start, count } of all) { from = Math.min(from, start); to = Math.max(to, start + count); } return to - from > APART ? null : { start: from, count: to - from };
}
