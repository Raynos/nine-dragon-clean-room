// Fei's little box (row P17). It tells a machine to open, to come, or to change sides. He holds one button on a machine he
// can see, and it obeys; he may walk, run and dodge while he does it, and nothing else stops for it. A blow that lands on him
// breaks it, and so does his own sword arm. Afterwards the box has to rest.
//
// A machine is a few lines of data (gate.ts has a gate and a lift). Company drones are found by themselves: see taken.ts.
import type { Look } from '../actors/mover';
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import { angDiff } from '../core/rng';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import { Taken, TAKES } from './taken';

export const BOX = {
  /** how far it reaches (m), how long he holds it (s), and how long it rests after it was obeyed (s) */
  reach: 20, hold: 0.8, rest: 12,
  /** a machine further round than this from where he looks (rad) is not meant; one he can touch always is */
  cone: 0.6, touch: 2.6,
  /** the one he has now is let go only for one that is meant this much more (rad) */
  stays: 0.2,
  /** one outside the picture is offered only when there is none in it: more than any angle (rad) */
  unseen: 10,
  /** let go, it runs back this much faster than it filled */
  back: 2,
  /** something may pass between for this long (s) */
  blink: 0.25,
} as const;

export interface Machine {
  readonly id: string;
  /** its eye: what he points the box at */
  readonly at: Vec;
  /** the prompt, in as few words as will do */
  readonly text: string;
  /** when it takes longer than others (s), and when the box has to be nearer (m) */
  readonly hold?: number; readonly reach?: number;
  /** when the box need not rest as long after it (s) */
  readonly rest?: number;
  /** there is something to ask of it now */
  ready(): boolean;
  obeys(): void;
}
export type BoxEvent = { type: 'starts' | 'stops' | 'broken' | 'obeys' | 'rested'; on: Machine | null };

export class Box {
  /** the machine he would ask now, or is asking */
  on: Machine | null = null;
  /** how far that is, 0 to 1 */
  far = 0;
  /** until it can be used again (s) */
  rest = 0;
  /** the drone that fights for him */
  taken: Taken | null = null;
  asking = false;
  /** is this in the picture? The view says (view.ts); `now`: it is the one he has already. Without a view all of it is */
  sight: ((at: Vec, now: boolean) => boolean) | null = null;
  private lost = 0;
  /** a blow has landed: he has to press again */
  private again = false;
  private hit = false;
  private readonly ears: ((e: BoxEvent) => void)[] = [];
  private readonly drones = new WeakMap<Foe, Machine>();
  constructor(readonly fight: Fight, readonly machines: readonly Machine[], private readonly o: { /** may he take a company drone? */ drones?: () => boolean } = {}) {
    fight.on((e) => { if (e.type === 'hurt' || e.type === 'scathed') this.hit = true; });
  }
  onEvent(f: (e: BoxEvent) => void): void { this.ears.push(f); }
  private tell(type: BoxEvent['type'], on = this.on): void { for (const f of this.ears) f({ type, on }); }
  /** how long this one takes (s) */
  get secs(): number { return this.on?.hold ?? BOX.hold; }
  get offer(): { press: 'interact'; text: string; hold: number; far: number } | null { return this.on && this.rest <= 0 ? { press: 'interact', text: this.on.text, hold: this.secs, far: this.far } : null; }

  private *all(): Generator<Machine> {
    yield* this.machines;
    if (this.taken || !(this.o.drones?.() ?? true)) return;
    for (const f of this.fight.foes) {
      if (!f.open || !f.awake || !TAKES.has(f.kind.id as string)) continue;
      let m = this.drones.get(f);
      if (!m) this.drones.set(f, m = { id: `drone ${f.id}`, get at() { return f.chest; }, text: 'Take the drone', ready: () => f.open && f.awake, obeys: () => { this.taken = new Taken(this.fight, f); } });
      yield m;
    }
  }
  private get eye(): Vec { const p = this.fight.hero.pos; return { x: p.x, y: p.y + 1.35, z: p.z }; }
  /** how far from where he looks it is (rad); Infinity: out of reach, or behind something */
  private off(m: Machine, look: Look): number {
    const e = this.eye, x = m.at.x - e.x, y = m.at.y - e.y, z = m.at.z - e.z, d = Math.hypot(x, y, z), level = Math.hypot(x, z);
    if (!m.ready() || d > (m.reach ?? BOX.reach)) return Infinity;
    const a = level < 0.5 ? 0 : Math.abs(angDiff(look.yaw + Math.PI, Math.atan2(x, z)));
    if (a > BOX.cone && d > BOX.touch) return Infinity;
    return this.fight.clear(e, m.at, 0.5) ? a + d * 0.01 : Infinity;
  }
  private pick(look: Look): Machine | null {
    let best: Machine | null = null, bs = Infinity;
    for (const m of this.all()) { const now = m === this.on, s = this.off(m, look) - (now ? BOX.stays : 0) + (this.sight && !this.sight(m.at, now) ? BOX.unseen : 0); if (s < bs) { bs = s; best = m; } }
    return best;
  }

  /** once a tick, after the fight's own */
  tick(c: { isHeld(a: 'interact'): boolean }, look: Look): void {
    const { fight } = this, { fighter, hero } = fight, held = c.isHeld('interact');
    if (this.taken && !this.taken.tick(M.tick)) this.taken = null;
    if (this.rest > 0 && (this.rest = Math.max(0, this.rest - M.tick)) === 0) this.tell('rested', null);
    if (!held) this.again = false;
    if (this.hit) { this.hit = false; if (this.far > 0) { this.far = 0; this.asking = false; this.again = held; this.tell('broken'); } }
    if (this.rest > 0) { this.on = null; this.far = 0; this.asking = false; return; }
    // the one he is at stays the one until he lets go, or has lost sight of it
    if (this.on && this.far > 0) {
      this.lost = this.off(this.on, { ...look, yaw: this.towards(this.on) }) === Infinity ? this.lost + M.tick : 0;
      if (this.lost > BOX.blink || !this.on.ready()) { this.far = 0; this.tell('stops'); this.asking = false; }
    } else { this.on = this.pick(look); this.lost = 0; }
    if (!this.on) { this.far = 0; this.asking = false; return; }
    const free = !fighter.act && !fighter.floored && fighter.alive && hero.st !== 'stun', on = this.on;
    const asks = held && !this.again && free && this.lost === 0;
    if (asks !== this.asking) { this.asking = asks; this.tell(asks ? 'starts' : 'stops'); }
    this.far = asks ? Math.min(1, this.far + M.tick / this.secs) : Math.max(0, this.far - (BOX.back * M.tick) / this.secs);
    if (this.far < 1 - 1e-9) return;
    this.far = 0; this.asking = false; this.again = true; this.rest = on.rest ?? BOX.rest; this.on = null;
    on.obeys(); this.tell('obeys', on);
  }
  /** (once it has begun he may look where he likes) */
  private towards(m: Machine): number { const p = this.fight.hero.pos; return Math.atan2(m.at.x - p.x, m.at.z - p.z) - Math.PI; }
}
