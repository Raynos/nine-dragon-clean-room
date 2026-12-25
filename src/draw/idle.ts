// The page's helpers in other threads. One that waits keeps all it has ever used, since nothing makes it tidy up: on the first square a dozen of them held hundreds of MB
// with nothing to do (23 December 2026). So whoever has had nothing to do for a while is let go, and made again when somebody asks for him.
import { HANDS } from '../core/hands';
import type { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';

/** ms without work */
export const RESTS = 12_000; /** the same on a phone, which has no room for anybody who waits */ const SOON = 1500;
export class Idle {
  private bell: ReturnType<typeof setTimeout> | undefined;
  /** `ends`: he goes. Whether somebody is at work again by then, that has to ask for itself */
  constructor(private readonly ends: () => void, private readonly after?: number) {}
  /** there is work */ works(): void { clearTimeout(this.bell); this.bell = undefined; }
  /** nothing left to do */ rests(): void { this.works(); this.bell = setTimeout(() => { this.bell = undefined; this.ends(); }, this.after ?? (HANDS.phone ? SOON : RESTS)); }
}

interface Pool { workerStatus: number; readonly queue: readonly unknown[]; dispose(): void }
/** For a loader of three's compressed pictures: say `rests` after each picture. Its threads come back by themselves with the next one */
export const decoders = (by: KTX2Loader): Idle => { if (HANDS.phone) by.setWorkerLimit(1); return new Idle(() => { const pool = (by as unknown as { workerPool: Pool }).workerPool; if (!pool.workerStatus && !pool.queue.length) pool.dispose(); }); };
