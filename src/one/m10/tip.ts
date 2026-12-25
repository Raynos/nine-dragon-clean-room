// Zhen as a wall: "Get past Zhen" alone doesn't say how, and every cut from the front is met. Whoever has had two of them blocked, or has got nothing through for a
// quarter of a minute in which there was something to hide behind, is told what to do; and it goes as soon as he has done it. (In a rehearsal the first part took 348 s instead of 26)
import type { Tip } from '../../combat/events';

/** cuts she met since he last got through; s without getting through. (Only while there is something to hide behind: whoever waits for the next pump plays well) */
export const TOLD = { blocked: 2, secs: 15 } as const;
const line = (what: string): Tip => ({ id: `past zhen ${what}`, way: 'attack', say: `Hide behind the ${what}, then strike from her left` });
const TIPS = { roller: line('roller'), pump: line('pump'), next: line('next pump') } as const;
export class PastHer {
  private blocked = 0; private t = 0;
  met(): void { this.blocked++; }
  through(): void { this.blocked = this.t = 0; }
  /** what stands on the screen now. `roller`: the third roller is still there; `pump`: one comes up the yard */
  tick(dt: number, roller: boolean, pump: boolean): Tip | null {
    if (roller || pump) this.t += dt; if (this.blocked < TOLD.blocked && this.t < TOLD.secs) return null; return TIPS[roller ? 'roller' : pump ? 'pump' : 'next'];
  }
}
