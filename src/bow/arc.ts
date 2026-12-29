// The city's hand-built crossbow. Other games may use the arena's repeating
// weapons. Here a press and release buys exactly one shot, even over a hit stop.
import type { Look } from '../actors/mover';
import { RULES, WEAPONS } from '../combat/data';
import type { Fight } from '../combat/fight';
import { lookDir, type FightControls } from '../combat/fighter';
import type { ShotSpec } from '../combat/shots';
import type { Vec } from '../core/hook';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import { MAGAZINE } from '../zone/parts/bow';
import { hostile, links, type Water } from './current';

const w = WEAPONS.crossbow;
export { MAGAZINE };
export const FULL_DRAW = w.charge, STRING_DRAW = .84;
export interface Rack { rounds: number }
export interface Range {
  sweep(charged: boolean): NonNullable<ShotSpec['target']>;
}
export class Arc {
  /** The private fight in the smith's 6:10 drill keeps no records. */
  rehearsal = false;
  /** In the city only the 6:10 has moving signal arms. */
  signal?: () => string | undefined;
  /** Null outside the smith's yard. Practice bolts never leave the lesson. */
  range: Range | null = null;
  wet: Water;
  /** A script requiring a particular reply can take the weapon out of play. */
  restriction = '';
  notice?: (text: string) => void;
  private trigger = false;
  private cool = 0;
  private bank = 0;
  private bankTime = 0;
  private retry = 0;
  private volley = 0;

  constructor(readonly fight: Fight, private readonly rack: Rack, private readonly save: () => void) {
    this.wet = fight.wet;
    this.reset();
  }
  get ready(): boolean { return !!this.range || this.fight.fighter.worn.fit === 'arc'; }
  get available(): boolean {
    const { fighter, hero, boss, shield } = this.fight;
    return this.ready && !this.restriction && !shield && !boss.holds && fighter.alive && !fighter.instead && hero.st === 'move';
  }
  get banked(): number { return this.bank; }
  get drawn(): boolean { return this.fight.fighter.drawn === 'ranged'; }
  get tension(): number { return Math.max(this.bank, this.fight.fighter.charge); }
  explain(): void {
    if (this.ready && this.retry <= 0) {
      this.notice?.(this.restriction || (this.fight.hero.st === 'move' ? 'Use the blade for this exchange.' : 'Draw again on your feet.'));
      this.retry = 2;
    }
  }
  reset(): void {
    this.cancel();
    this.fight.fighter.ranged = 'crossbow';
    this.fight.fighter.ammo = this.range ? MAGAZINE : this.rack.rounds;
    this.cool = 0;
  }
  /** A conversation, ride, equipment change or loss of focus must not release
   * a charged shot. Only a real dodge can keep tension on the waxed string. */
  cancel(dodge = false): void {
    const f = this.fight.fighter;
    this.bank = dodge && f.hasPerk('crossbow-string') ? Math.min(f.charge, .55) : 0;
    this.bankTime = this.bank ? 2.25 : 0;
    this.trigger = false;
    f.drawn = 'melee';
    f.fp = f.sights = f.charge = f.reloading = 0;
    f.aiming = false;
    f.aimFoe = null;
  }
  before(): void {
    this.cool -= M.tick;
    this.retry -= M.tick;
    if (this.bank && (this.bankTime -= M.tick) <= 0) this.bank = 0;
    const { fighter, hero, boss, shield } = this.fight;
    if (this.restriction || shield || boss.holds || !this.ready || !fighter.alive || hero.st === 'dead' || fighter.instead) {
      if (this.drawn || this.bank) this.cancel();
      this.volley++;
    } else this.after();
  }
  after(): void {
    const h = this.fight.hero;
    if (this.drawn && h.st !== 'move') this.cancel(h.st === 'dodge');
  }
  private rounds(count: number): void {
    this.fight.fighter.ammo = count;
    if (this.range) return;
    this.rack.rounds = count;
    this.save();
  }
  private reload(): void {
    const f = this.fight.fighter;
    this.trigger = false;
    f.reloading = w.reload;
    f.charge = this.bank = 0;
    this.fight.emit({ type: 'reload', weapon: 'crossbow', done: false });
  }
  tick(c: FightControls, look: Look): void {
    const { fight } = this, f = fight.fighter;
    if (!this.available) { this.cancel(); return; }
    if (c.consume('aim')) f.aiming = !f.aiming;
    if (c.consume('reload') && f.ammo < MAGAZINE && f.reloading <= 0) this.reload();
    if (f.reloading > 0) {
      f.reloading = Math.max(0, f.reloading - M.tick);
      if (!f.reloading) {
        this.rounds(MAGAZINE);
        fight.emit({ type: 'reload', weapon: 'crossbow', done: true });
      }
      c.consume('fire');
      return;
    }
    if (!f.ammo) { this.reload(); return; }
    if (this.cool > RULES.buffer) { c.consume('fire'); return; }
    if (!this.trigger && c.consume('fire')) this.trigger = true;
    if (!this.trigger) return;
    if (c.isHeld('fire')) {
      c.consumeRelease?.('fire'); // forget an earlier tap
      const was = f.charge;
      f.charge = Math.min(1, this.tension + M.tick / (f.hasPerk('crossbow-string') ? STRING_DRAW : FULL_DRAW));
      this.bank = 0;
      if (was < 1 && f.charge >= 1) fight.emit({ type: 'charged', weapon: 'crossbow' });
      return;
    }
    if (this.cool > 0 || f.fp < RULES.drawn) return;
    this.trigger = false;
    if (c.consumeRelease && c.consumeRelease('fire') < 0) { f.charge = 0; return; }
    this.fire(look);
  }

  private fire(look: Look): void {
    const { fight, range, volley } = this, f = fight.fighter, p = f.eye, d = lookDir(look), charged = f.charge >= 1;
    const to = { x: p.x + d.x * w.range, y: p.y + d.y * w.range, z: p.z + d.z * w.range };
    this.rounds(f.ammo - 1);
    f.charge = 0;
    this.cool = charged ? w.charged.interval : w.interval;
    // The flight begins at the actual eye, never beyond a near wall. Cover,
    // moving actors and the practice plates all use Shots' swept segments.
    fight.shots.fire({
      by: 'hero', weapon: 'crossbow', p, d, far: w.range, speed: charged ? w.charged.speed : w.speed, r: .05, charged,
      accepts: foe => !range && this.volley === volley && hostile(foe) && !fight.shield && f.alive,
      target: range ? range.sweep(charged) : undefined,
      onFoe: (foe, at) => this.strike(foe, at, d, charged),
    });
    fight.emit({ type: 'fire', weapon: 'crossbow', charged, from: p, to });
  }
  private strike(foe: Foe, at: Vec, d: Vec, charged: boolean): void {
    const { fight } = this, f = fight.fighter, n = Math.hypot(d.x, d.z) || 1;
    const path = charged ? links(fight, this.wet, foe, f.hasPerk('glass-eel') ? 6 : 4.5) : [];
    const head = at.y > foe.pos.y + foe.kind.height * .84;
    const hit = f.land(foe, {
      weapon: 'crossbow', move: charged ? 'charged bolt' : head ? 'head shot' : 'bolt', base: w.base,
      mul: (charged ? w.charged.mul : 1) * (head ? w.head : 1), poise: charged ? 1.25 : .35,
      knock: .45, heavy: charged, stop: charged ? w.charged.stop : w.stop, dx: d.x / n, dz: d.z / n, at,
    });
    if (hit.blocked || !hit.amount) return;
    let mul: number = w.charged.mul;
    for (const { from, to, foe: other } of path) {
      if (!hostile(other)) break;
      mul *= w.charged.falloff;
      const x = to.x - from.x, z = to.z - from.z, len = Math.hypot(x, z) || 1;
      fight.emit({ type: 'arc', from, to });
      const next = f.land(other, { weapon: 'crossbow', move: 'arc', base: w.base, mul, poise: .45, knock: 0, heavy: false, stop: 0, dx: x / len, dz: z / len, at: to });
      if (next.blocked) break;
    }
  }
}
