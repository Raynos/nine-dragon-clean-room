// A step that has no game of its own, on this page's bare ground: walk to the post, and do what the step says there.
import type { Ask } from '../../src/play/ask';
import { at, off, show, type Show, type Wise, type World, Game } from '../../src/side/game';

export class Post extends Game {
  private readonly post = at(0, -9);
  /** without a press, being there is enough */
  constructor(private readonly ask: Ask | null, private readonly secs = 0) { super(); }
  private stood = 0;
  tick(w: World): void {
    if (this.over) return;
    if (off(w.him, this.post) > 1.7) { this.stood = 0; return this.dark(); }
    if (!this.ask) { if ((this.stood += w.dt) >= this.secs) this.over = true; return; }
    this.light(this.ask);
    if (this.heard(w) === 'done') { this.over = true; this.dark(); w.sound('pick'); }
  }
  show(): Show { return show({ things: [{ at: at(0, -9.8, 1.1), size: [0.24, 2.2, 0.24], hue: 0x5b4a3a }, { at: at(0, -9.8, 2.3), size: [1.2, 0.5, 0.12], hue: 0xe8e2d2 }], mark: this.post, light: 0.9 }); }
  wise(him: { x: number; y: number; z: number }): Wise { return off(him, this.post) > 1.2 ? { to: this.post } : { press: !!this.ask }; }
}
