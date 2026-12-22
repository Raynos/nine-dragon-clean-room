// Somebody who has understood the game, and has ordinary hands: a stick, buttons, a finger on a table. Each kind says what is wise
// (game.ts: wise), and this does it. Tests and test pages play with it.
import { Bot, Hand } from '../combat/bot';
import type { FightControls } from '../combat/fighter';
import type { Action } from '../core/input';
import type { Look } from '../actors/mover';
import { M } from '../metrics';
import type { Hands } from '../play/ask';
import { off } from './game';
import type { Playing } from './playing';

export class SideBot {
  private readonly own = new Hand();
  private readonly fighter: Bot;
  private fights = false;
  private wait = 0;
  constructor(private readonly playing: Playing, private readonly look: Look, seed = 1) { this.fighter = new Bot(playing.fight, undefined, seed); }
  get hand(): FightControls { return this.fights ? this.fighter.hand : this.own; }
  /** which way it looks: while it fights, its own way */
  get eyes(): Look { return this.fights ? this.fighter.look : this.look; }
  get hands(): Hands { const h = (): FightControls => this.hand; return { held: (b) => h().isHeld(b as Action), hit: (b, early) => h().consume(b as Action, early) }; }
  think(): void {
    const { game, fight } = this.playing, me = fight.hero.pos, w = game.wise({ ...me }), o = this.own;
    o.now += M.tick; this.wait -= M.tick; o.move.x = o.move.y = 0; this.fights = !!w.fight;
    if (w.fight) { this.fighter.think(); return; }
    if (w.to && off(w.to, me) > 0.12) {
      const d = off(w.to, me), k = Math.min(1, Math.max(0.35, d / 0.8)), x = (w.to.x - me.x) / d * k, z = (w.to.z - me.z) / d * k, s = Math.sin(this.look.yaw), c = Math.cos(this.look.yaw);
      o.move.x = c * x - s * z; o.move.y = -s * x - c * z;
    }
    const a = game.asking, b = (w.button ?? a?.ask.button ?? 'interact') as Action;
    for (const x of ['interact', 'attack', 'parry', 'jump'] as const) if ((x !== b || !w.press) && !(x === 'jump' && this.wait > 0.1)) o.release(x);
    if (w.press) {
      if (a && (a.how === 'hold' || a.how === 'wind') && a.ask.button === b) o.press(b);
      else if (this.wait <= 0) { o.release(b); o.press(b); this.wait = b === 'jump' ? 0.6 : 0.22; } else if (this.wait < 0.1) o.release(b);
    }
    if (w.pick && this.wait <= 0) { game.pick(w.pick); this.wait = 0.4; }
  }
}
