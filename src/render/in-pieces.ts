// How shapes go up to a phone's graphics chip. three asks for each buffer "mapped at its creation": the browser then lays memory of the same size between the page and the chip, and
// keeps it: 120 MB of 170 stood there for that, at both places measured and in the first seconds, when a phone has the
// least to spare (Chrome on a Mac, held to a phone's settings, 24 December 2026; not tried on a phone). Here a large one is filled in pieces instead, which share a small piece of that memory.
//
//   await renderer.init(); inPieces(renderer, phone);         // before the first shape goes up
//
// Only on a phone: on a computer the renderer's own way stays as it is.

import { frees } from '../core/frees';

export const /** bytes in one go */ PIECE = 1 << 20, /** bytes: what is smaller goes three's own way */ SMALL = 1 << 18;
const /** GPUBufferUsage.COPY_DST: only such a buffer can be written into */ WRITTEN = 8;

interface Asked { size: number; usage: number; mappedAtCreation?: boolean; label?: string }
interface Buffer { getMappedRange(): ArrayBuffer; unmap(): void }
export interface Device { createBuffer(o: Asked): Buffer; queue: { writeBuffer(to: Buffer, at: number, from: ArrayBuffer, start: number, bytes: number): void } }

export function inPieces(renderer: { backend: unknown }, phone: boolean): void {
  const { device } = renderer.backend as { device?: Device }; if (!phone || !device) return;
  const was = device.createBuffer.bind(device);
  device.createBuffer = (o) => {
    if (!o.mappedAtCreation || o.size <= SMALL || !(o.usage & WRITTEN)) return was(o);
    // (three clears what it asked with right afterwards, so its size is noted down here)
    const { size } = o, b = was({ size, usage: o.usage, mappedAtCreation: false, ...(o.label && { label: o.label }) }), page = new ArrayBuffer(size);
    b.getMappedRange = () => page;
    b.unmap = () => { for (let at = 0; at < size; at += PIECE) device.queue.writeBuffer(b, at, page, at, Math.min(PIECE, size - at)); Reflect.deleteProperty(b, 'getMappedRange'); Reflect.deleteProperty(b, 'unmap'); frees(page); };
    return b;
  };
}
