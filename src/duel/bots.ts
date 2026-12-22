// Two people who fight her, to prove her rules by: one goes at her front for as long as he is let, the other waits for a blow
// of hers, gets out of its way, and goes past her left shoulder. They have what a player has: a stick, a look and the buttons.
import { Hand } from '../combat/bot';
import type { Look } from '../actors/mover';
import type { Fight } from '../combat/fight';
import { angDiff, Rng } from '../core/rng';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import type { OneHand } from './zhen';

/** `front`: attack, attack, attack. `left`: wait, then commit, every time the same. `learns`: that, and what she does about it. `person`: the same, but he sees everything 0.3 s late, gets one thing in five wrong, has to be caught by each of her answers before he knows it, and draws breath. `any`: the same dash, whenever he feels like it. `round`: in a ring round her to her left, and cut */
/** (`middling`: turns what he can, some 0.12 s off, and three in ten far off; `late`: presses 0.6 s after her point has lifted, which is too late for most; `still`: does nothing at all, ever) */
export type Style = 'front' | 'left' | 'learns' | 'person' | 'any' | 'round' | 'parry' | 'middling' | 'late' | 'still';
export class DuelBot {
  readonly hand = new Hand(); look: Look = { yaw: 0, pitch: 0 };
  /** the way he is dashing, until he is off */
  private way: { x: number; z: number } | null = null;
  /** the middle of the floor: when she stands back from him he walks in to it, as anybody would who has the edge behind him */
  home: (() => { x: number; z: number }) | null = null;
  private rng: Rng; private go = 0; private rest = 0; private cuts = 0; private seen: unknown = null; private late = 0; private wait = 1;
  /** his last dash past her met her sword: she steps round with him now, so he stands off, and lets her come with the long one */
  private stands = false;
  constructor(readonly fight: Fight, readonly her: Foe, readonly style: Style, seed: number | string = 'duel') {
    this.rng = new Rng(seed);
    fight.on((e) => { if (this.learns && e.type === 'hit') this.stands = e.hit.blocked && this.cuts === 1 && !this.stands ? true : this.stands && e.hit.blocked; });
  }
  private get learns(): boolean { return this.style === 'learns' || this.style === 'person'; }
  /** what a person is slow by (s), and whether he gets this one wrong */
  private get slow(): number { return this.style === 'person' ? 0.3 : 0; }
  private wrong(): boolean { return this.style === 'person' && this.rng.next() < 0.2; }
  /** how often she has come right round at him; since when he has known she has finished */
  private rounds = 0; private round: unknown = null; private slips = false; private open = -1; private took = false;
  /** `x`, `z`: the way in the world */
  private stick(x: number, z: number): void { const s = Math.sin(this.look.yaw), c = Math.cos(this.look.yaw); this.hand.move.x = c * x - s * z; this.hand.move.y = -s * x - c * z; }
  think(): void {
    const { hand, her, fight, style, rng } = this, p = fight.hero.pos, x = her.pos.x - p.x, z = her.pos.z - p.z, d = Math.hypot(x, z) || 1, ux = x / d, uz = z / d;
    hand.now += M.tick; hand.move.x = hand.move.y = 0; if (style === 'still') return;
    this.look = { yaw: Math.atan2(-ux, -uz), pitch: -0.1 };
    this.rest -= M.tick; this.wait -= M.tick;
    const swing = () => { if (this.rest <= 0) { hand.tap('attack'); this.rest = 0.12; } };
    // (in the first fight she does nothing until he has swung at her three times)
    if ((her.mind as unknown as OneHand).phase === 'waits') { if (d > 2.3) this.stick(ux, uz); else swing(); return; }
    if (style === 'front') { if (d > 2.4) this.stick(ux, uz); else swing(); return; }
    // where he is, seen from her: + to her left
    const side = angDiff(her.facing, Math.atan2(-x, -z)), lx = Math.cos(her.facing), lz = -Math.sin(her.facing); // (her left)
    if (style === 'round') { const go = d > 2.7 ? 0.5 : d < 2.3 ? -0.5 : 0, r = Math.hypot(1, go); this.stick((-uz + ux * go) / r, (ux + uz * go) / r); if (side > 0.8) swing(); return; }
    if (this.go > 0) { // past her shoulder, and as soon as he may, round and in
      this.go -= M.tick;
      if (this.way) { this.stick(this.way.x, this.way.z); if (fight.hero.dodging >= 0) this.way = null; else hand.tap('dodge'); return; }
      const sweep = her.act?.a.id === 'round' && !her.act.tell.struck ? her.act.tell.strikeAt - fight.time : null;
      // (she is coming round: turn that first)
      if (this.learns && sweep !== null) {
        if (this.round !== her.act!.tell) { this.round = her.act!.tell; this.slips = this.wrong() || (style === 'person' && this.rounds === 0); this.rounds++; }
        this.go = 1; this.cuts = 2; if (!this.slips && sweep < 0.1) hand.tap('parry'); return;
      }
      if (fight.hero.dodging < 0) { if (this.cuts > 0) { if (this.rest <= 0) { hand.tap('attack'); this.rest = 0.2; this.cuts--; } } else this.go = 0; }
      return;
    }
    const act = her.act, tell = act?.tell;
    const dash = () => { // to a place behind her left shoulder
      const tx = her.pos.x + lx * 1.5 - Math.sin(her.facing) * 1.6 - p.x, tz = her.pos.z + lz * 1.5 - Math.cos(her.facing) * 1.6 - p.z;
      // (not through her: first past the shoulder)
      const wx = her.pos.x + lx * 1.25 - p.x, wz = her.pos.z + lz * 1.25 - p.z, k = 0.55, vx = tx * (1 - k) + wx * k, vz = tz * (1 - k) + wz * k, l = Math.hypot(vx, vz) || 1;
      this.way = { x: vx / l, z: vz / l }; this.stick(vx / l, vz / l); hand.tap('dodge'); this.go = 1.1; this.cuts = 2; this.rest = 0.02;
    };
    if (style === 'any') { if (d > 2.6) this.stick(ux, uz); else if (this.wait <= 0 && !act) { dash(); this.wait = rng.range(1, 2.4); } return; }
    // he keeps her at the reach of her sword, and watches the point
    if (tell && !tell.struck) {
      if (this.seen !== tell) { this.seen = tell; this.late = style === 'late' ? -0.2 : style === 'middling' ? (rng.next() < 0.3 ? (rng.next() < 0.5 ? 0.45 : -0.25) : rng.range(-0.12, 0.12) * 1.5) : this.wrong() ? (rng.next() < 0.5 ? 0.3 : -0.2) : rng.range(-1, 1) * (style === 'person' ? 0.05 : 0.03); }
      const left = tell.strikeAt - fight.time;
      // (what no blade turns he goes past, on the side where her arm is tied)
      if (tell.attack.heavy) { if (left < 0.14 + this.late && d < 4.4) { this.seen = null; if (style === 'parry' || style === 'middling' || style === 'late') { this.way = { x: lx, z: lz }; this.go = 0.5; this.cuts = 0; hand.tap('dodge'); } else dash(); } } else if (style === 'late' ? fight.time - tell.t0 > 0.6 : left < 0.1 + this.late) hand.tap('parry');
      return;
    }
    // her blow has gone. Her point on its way down: she has finished, and he goes
    if ((style === 'left' || this.learns) && this.seen && d < 3.6 && !(tell && !tell.struck)) {
      const m = her.mind as unknown as OneHand;
      // (she stands still: a person takes it for the end now and then)
      if (m.still && !this.took) { this.took = true; if (this.wrong()) { this.seen = null; return dash(); } } else if (!m.still) this.took = false;
      if (m.look.tip >= 0.97) { this.open = -1; return; }
      if (this.open < 0) this.open = fight.time;
      if (fight.time - this.open < this.slow) return;
      this.open = -1; this.seen = null; if (!this.stands && !this.wrong()) dash();
      return;
    }
    const m = this.home?.(), hx = m ? m.x - p.x : 0, hz = m ? m.z - p.z : 0, hl = Math.hypot(hx, hz);
    if (d > 3 && hl > 1.2) { this.stick(hx / hl, hz / hl); return; }
    const keep = this.stands ? 3.7 : 2.7;
    if (d > keep) this.stick(ux, uz); else if (this.stands && d < keep - 0.4) this.stick(-ux, -uz);
  }
}
