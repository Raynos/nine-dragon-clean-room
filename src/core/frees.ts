// Graphics uploads leave large backing stores alive until a later GC.
// A phone takes them back immediately. On desktop let the current frame
// finish and spread large batches over short tasks.
export const FREES = { phone: false };
const LARGE = 1 << 18; // 256 KiB
const SHARE = .5; // ms before yielding between releases
const pending: ArrayBuffer[] = [];

function release(own: ArrayBuffer): void {
  try { (own as { transfer?(n: number): ArrayBuffer }).transfer?.(0); } catch { /* in use */ }
}
function drain(): void {
  const start = performance.now();
  do { release(pending.pop()!); } while (pending.length && performance.now() - start < SHARE);
  if (pending.length) setTimeout(drain, 0);
}

/** A complete buffer with no other readers. Shared views stay with their owner. */
export function frees(a: ArrayBufferView | ArrayBuffer, after?: 'upload'): void {
  if (!FREES.phone && (after !== 'upload' || a.byteLength < LARGE)) return;
  const own = a instanceof ArrayBuffer ? a : a.byteLength === a.buffer.byteLength && a.buffer instanceof ArrayBuffer ? a.buffer : null;
  // Browsers without transfer collect these buffers as before.
  if (!own || !('transfer' in own)) return;
  if (FREES.phone) release(own);
  else if (pending.push(own) === 1) setTimeout(drain, 0);
}
