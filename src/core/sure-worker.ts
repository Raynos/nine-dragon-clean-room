// A worker whose script may break off on its way. When the network changes the browser drops whatever is under way (net::ERR_NETWORK_CHANGED, seen on the live address on
// 23 December 2026) and never asks for a worker's script again: the lamps' light never came, and the cover waited 40 s for it. Here it is opened anew, and told again
// all that it was told. Buffers are handed over only after its first answer: before that they would be gone. (src/look/far/cells.ts hands them over, and asks anew itself.)

import { takesTurn } from './hands';

/** ms before each new try */
const TRIES = [300, 1500, 4000] as const;
type Hears = ((e: MessageEvent) => void) | null; type Breaks = ((e: ErrorEvent) => void) | null;
export class SureWorker {
  onmessage: Hears = null; /** it came and broke, or did not come at all in the end */ onerror: Breaks = null;
  private worker: Worker | null = null; private readonly gives: (() => void) | null = null; private tries = 0; private ended = false; /** until its first answer: from then on it is known to be here */ private told: unknown[] | null = [];
  /** `rank`: on a phone it waits for its turn (hands.ts), and has to be ended as soon as its work is done. Without one it is always there */
  constructor(private readonly open: () => Worker, rank?: number) { let now = true; const go = (): void => { this.opens(); if (!now) for (const m of this.told ?? []) this.worker!.postMessage(m); }; if (rank === undefined) go(); else this.gives = takesTurn(rank, go); now = false; }
  private opens(): void {
    const w = (this.worker = this.open());
    w.onmessage = (e) => { this.told = null; this.onmessage?.(e); };
    w.onerror = (e) => {
      /* (a script that came and has a fault says which) */ const ms = !e.message && this.told ? TRIES[this.tries++] : undefined; if (ms === undefined) { this.gives?.(); this.onerror?.(e); return; }
      w.terminate(); setTimeout(() => { if (this.ended) return; this.opens(); for (const m of this.told ?? []) this.worker!.postMessage(m); }, ms);
    };
  }
  /** `gives`: buffers inside it that nobody here needs any more, handed over and not copied. (Until its first answer they are copied all the same: it may have to be told again) */
  postMessage(m: unknown, gives: Transferable[] = []): void { if (!this.told) { this.worker!.postMessage(m, gives); return; } this.told.push(m); this.worker?.postMessage(m); }
  terminate(): void { this.ended = true; this.told = null; this.worker?.terminate(); this.gives?.(); }
}
