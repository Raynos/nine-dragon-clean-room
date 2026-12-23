// A shader the graphics chip refused is made once more. three.js marks it as failed and never asks again: whatever wears it is missing for as long as the page is
// open (23 December 2026: two shaders of a journey, "Failed to read the 'depthStencil' property", made beside the picture while there was no picture yet to make them for).
// The second try comes when the thing would be drawn the next time: in the middle of a real picture, whose size and depth stand.

/** a thing on its way into the picture, and the shader it waits for; many may wait for the same one */
export interface Wants { pipeline?: object }
/** what three keeps of a shader: there, or refused */
interface Kept { pipeline?: unknown; error?: boolean }

/** so often one is made anew. One that fails every time is wrong itself, and stays away */
const TRIES = 3;
/** ms: whoever was not to be drawn for so long is out of the picture, or gone with his place, and nobody misses him there */
const WANTED = 1000;

export class OnceMore {
  /** whose shaders failed, each time one did, in that order: for whoever checks a page */ readonly failed: string[] = [];
  /** the refused ones, and when a thing that wears it was last to be drawn */ private readonly lost = new Map<object, number>(); private readonly tried = new WeakMap<object, number>();
  /** `keeps`: three's own store. `makes`: asks the chip for that thing's shader */
  constructor(private readonly keeps: (pipeline: object) => Kept, private readonly makes: (item: Wants) => void, private readonly now: () => number = () => performance.now()) {}
  /** how many are missing from the picture now, those that wait for their next try among them. Not whoever was refused and is not drawn any more: he gets his next try if he comes back */
  get missing(): number { const since = this.now() - WANTED; let n = 0; for (const at of this.lost.values()) if (at >= since) n++; return n; }
  /** the chip has answered for this one */
  answered(pipeline: object | undefined, name: string): void {
    if (!pipeline) return; if (this.keeps(pipeline).error) { this.failed.push(name); this.lost.set(pipeline, this.lost.get(pipeline) ?? -Infinity); } else this.lost.delete(pipeline);
  }
  /** Before a thing is drawn. Nothing for all that are well */
  drawn(item: Wants): void {
    const p = item.pipeline; if (!p || !this.lost.size || !this.lost.has(p)) return; this.lost.set(p, this.now()); const is = this.keeps(p), n = this.tried.get(p) ?? 0;
    /* (without the mark it is on its way already: the next thing with the same shader waits for that one) */ if (!is.error || n >= TRIES) return;
    this.tried.set(p, n + 1); delete is.error; this.makes(item);
  }
}
