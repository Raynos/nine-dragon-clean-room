// Lines of a scene, one after the other, while something is played: the next begins when the one before has been heard out. No picture, no rules.
import type { Game } from '../../../pages/one/types';

/** s: at least so long is a line on the screen, at most so long (a voice that never says it is over), and so long is it quiet between two */
const LEAST = 1.1, MOST = 9, REST = 0.35;
export class Words {
  private readonly all: string[] = []; private end: (() => void) | null = null; private t = 0; private rest = 0; /** the line that is said just now */ now: string | null = null;
  constructor(private readonly game: Game, /** 'm17/dance' */ private readonly scene: string) {}
  /** all of them, in this order, after what is still to be said */
  say(...ids: string[]): void { this.all.push(...ids); }
  /** at once, and nothing of what was still to be said */
  only(id: string): void { this.stop(); this.all.push(id); this.rest = 0; }
  get quiet(): boolean { return !this.now && !this.all.length; }
  tick(dt: number): void {
    this.t += dt; if (this.now) { const said = this.t > LEAST && this.game.saying !== `${this.scene}.${this.now}`; if (said || this.t > MOST) { this.end?.(); this.end = null; this.now = null; this.rest = REST; } return; }
    if ((this.rest -= dt) > 0) return; const id = this.all.shift(); if (id) { this.now = id; this.t = 0; this.end = this.game.says(`${this.scene}.${id}`); }
  }
  stop(): void { this.end?.(); this.end = null; this.now = null; this.all.length = 0; }
}
