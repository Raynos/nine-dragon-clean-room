// What is made beside the picture of one place: bodies, a car, a stage, whose shaders three.js writes a slice at a time. They are written for the place's own picture,
// so that must not go while one is on its way: "Failed to read the 'depthStencil' property", and the shield-bearer of the street he had just left was refused
// (23 December 2026). So whoever takes the picture away shuts this first: what is under way ends, nothing new begins, and then it goes.

/** all places make one after the other */
export interface Line { making: Promise<void> }

export class Workshop {
  private shut = false; private now: Promise<void> | null = null;
  constructor(private readonly line: Line) {}
  /** in its turn, if the place is still there then */
  does(work: () => Promise<void>): Promise<void> {
    return (this.line.making = this.line.making.then(async () => {
      if (this.shut) return; const is = work(); this.now = is.catch(() => undefined); try { await is; } finally { this.now = null; }
    }).catch((e: unknown) => { console.warn('not made beforehand:', e); }));
  }
  /** He leaves. `goes` at once if nothing is under way, else as soon as that has ended, unless he is back by then */
  shuts(goes: () => void): void { this.shut = true; if (!this.now) { goes(); return; } void this.now.then(() => { if (this.shut) goes(); }); }
  /** he is back */
  opens(): void { this.shut = false; }
}
