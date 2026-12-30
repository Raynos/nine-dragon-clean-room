// One turn in the phone's queue. On a bad connection or a browser without worker fonts, paint on the page as before.
import { RANKS, takesTurn } from '../core/hands';

export function letterWork(cells: readonly string[], paint: (bitmap: ImageBitmap | null) => void): () => void {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') { paint(null); return () => {}; }
  let worker: Worker | undefined, give: (() => void) | undefined, done = false;
  const stop = (): void => { if (done) return; done = true; clearTimeout(timer); worker?.terminate(); give?.(); };
  const finish = (bitmap: ImageBitmap | null): void => {
    try { if (!done) { stop(); paint(bitmap); } } finally { bitmap?.close(); }
  };
  // Queue beside the street geometry. Waiting behind the whole crowd means the visible street opens blank.
  const timer = setTimeout(() => finish(null), 2000);
  give = takesTurn(RANKS.shapes, () => {
    try {
      worker = new Worker(new URL('./tubes-worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => finish(data);
      worker.onerror = () => finish(null); worker.onmessageerror = () => finish(null);
      worker.postMessage(cells);
    } catch { finish(null); }
  });
  if (done) give(); // A browser can decline to start the worker while takesTurn is still on the stack.
  return stop;
}
