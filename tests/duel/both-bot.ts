// Whoever plays the last duel (src/duel/both.ts): he has a stick, a look and the buttons, and he goes by one thing, the water. `person` sees it late, gets one thing in
// six wrong, and draws breath. `memory` plays by heart: he holds for what came last time, whichever point has lifted. `once` presses for the first blow only. No test here.
import type { Look } from '../../src/actors/mover';
import { Hand } from '../../src/combat/bot';
import type { Fight } from '../../src/combat/fight';
import { Rng } from '../../src/core/rng';
import type { BothHands } from '../../src/duel/both';
import type { Foe } from '../../src/foes/foe';
import { M } from '../../src/metrics';

export type Plays = 'water' | 'person' | 'once' | 'still' | 'front';
export class BothBot {
  readonly hand: Hand; look: Look = { yaw: 0, pitch: 0 }; private readonly rng: Rng; private held = false; private rest = 0; private seen: unknown = null; private late = 0; private wrong = false; private back = 0; private turned = -9; private since = 0; private side = 0; private breath = 0; private way = { x: 0, z: 0 };
  /** the middle of the floor: with an edge or a wall behind him he gives ground to the side, the way the middle is */ home: { x: number; z: number } = { x: 0, z: 0 };
  private away(ux: number, uz: number): void { const p = this.fight.hero.pos, x = this.home.x - p.x, z = this.home.z - p.z, far = Math.hypot(x, z), s = Math.sign(-uz * x + ux * z) || 1, k = far > 4 ? 1.6 : 0.2, vx = -ux + -uz * s * k, vz = -uz + ux * s * k, l = Math.hypot(vx, vz) || 1; this.way = { x: vx / l, z: vz / l }; }
  constructor(private readonly fight: Fight, private readonly foe: Foe, private readonly how: Plays, seed: number | string = 'both', hand?: Hand) { this.rng = new Rng(seed); this.hand = hand ?? new Hand(); }
  private stick(x: number, z: number): void { const s = Math.sin(this.look.yaw), c = Math.cos(this.look.yaw); this.hand.move.x = c * x - s * z; this.hand.move.y = -s * x - c * z; }
  private holds(on: boolean): void { if (on === this.held) return; this.held = on; if (on) this.hand.press('parry'); else this.hand.release('parry'); }
  think(): void {
    const { hand, fight, foe, how, rng } = this, her = foe.mind as unknown as BothHands, h = fight.hero, p = h.pos, x = foe.pos.x - p.x, z = foe.pos.z - p.z, d = Math.hypot(x, z) || 1, ux = x / d, uz = z / d, now = fight.time, person = how === 'person';
    hand.now += M.tick; hand.move.x = hand.move.y = 0; this.rest -= M.tick; if (how === 'still') return; this.look = { yaw: Math.atan2(-ux, -uz), pitch: -0.1 }; const swing = (): void => { if (this.rest <= 0) { hand.tap('attack'); this.rest = 0.16; } };
    if (how === 'front') { if (d > 2) this.stick(ux, uz); else swing(); return; }
    if (this.back > 0) { this.back -= M.tick; this.holds(false); this.stick(this.way.x, this.way.z); if (h.dodging < 0 && this.back > 0.3) hand.tap('dodge'); return; }
    if (her.open) { this.holds(false); this.since += M.tick; if (person && this.since < 0.18 + this.late) return; if (d > 1.9) this.stick(ux, uz); if (d < 2.6) swing(); return; } this.since = 0;
    const g = her.going;
    if (g) {
      if (this.seen !== g) { this.seen = g; this.late = person ? rng.range(0, 0.14) : 0; this.wrong = person && rng.next() < 0.16; this.turned = -9; } const left = g.at - now, second = !!g.shape && !g.second && g.shape !== 'cross';
      if (this.wrong) { this.holds(false); if (left < 0.3 && left > 0.2 && rng.next() < 0.5) hand.tap('parry'); return; }
      if (g.shape === 'cross') { this.holds(false); if (left < 0.22 - this.late * 0.5) { this.back = 0.42; this.away(ux, uz); this.stick(this.way.x, this.way.z); hand.tap('dodge'); } return; }
      if (how === 'once' && second) { this.holds(false); return; } this.holds(left < 0.3 - this.late || second); return;
    }
    this.holds(false); if (fight.fighter.floored || her.phase === 'waits') return;
    if (her.id === 'gap' && her.phase === 'rests' && her.runs + her.past.length > 0) { // past her left shoulder, as he has since the sixth mission
      const lx = Math.cos(foe.facing), lz = -Math.sin(foe.facing), tx = foe.pos.x + lx * 1.7 - p.x, tz = foe.pos.z + lz * 1.7 - p.z, l = Math.hypot(tx, tz) || 1; if (person && (this.breath += M.tick) < 0.5) return; if (l > 0.35) this.stick(tx / l, tz / l); else this.breath = 0; return;
    }
    if (d > 2.7) this.stick(ux, uz); else if (d < 1.6) this.stick(-ux, -uz);
  }
}
