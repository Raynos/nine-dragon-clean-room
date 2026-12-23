// The spear has worked warehouse doors for twenty years. He puts his point on you and keeps it there, and as you come he goes
// back, step for step, so that whoever walks straight at him walks for ever, or onto the point. There are four ways in. Strike
// the shaft and it goes wide. Go round: he turns slowly, and once you are off his line he has to plant his feet and bring the
// whole length of it about. Go over: he cannot lift it that fast. Or drive him to a wall. Past the point he has only wood.
// Striking it takes one cut, meant for it, off firm feet: a blade swung on the run, or one cut on the tail of another, only
// slides along the shaft, and whoever comes on like that runs on to the point.
import { angDiff, TAU } from '../../core/rng';
import { pack, TOGETHER, way } from '../field';
import type { Blow, Foe } from '../foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../mind';

/** how far off he wants you; past the point; and where the point itself is (m from him) */
const HOLD = 3.7, PAST = 1.75, POINT = 2.6;
/** how fast he turns with the point on you, and how far off its line you are out of its way (rad) */
const TURN = 1.35, OFF = 0.5;
/** he goes back as fast as anybody runs; not as fast as they sprint or dash */
const BACK = 6.6;
/** the shaft is out of the way for so long (s): struck aside, and brought about after somebody who went round or over */
const ASIDE = 1.25, ABOUT = 0.8;
/** a cut knocks it aside if there was none for so long before it (s), and he was not coming on faster than this (m/s) */
const MEANT = 0.7, RUSH = 3;
/** among friends, from TOGETHER on: he keeps his thrust for the moment in which one of them strikes too, for so long at the most (s) */
const BIDES = 2.4;

class Spear implements Mind {
  readonly look: Shown = { stance: 'level', spent: false };
  swivel = TURN;
  /** the point is not on you, for so long yet (s) */
  private wide = 0;
  private hears = false;
  private cut = -9;
  /** how fast you are coming at him, over the last moments (m/s) */
  private rush = 0;
  private was: { x: number; z: number } | null = null;
  private bided = 0;
  constructor(private f: Foe, private b: Grip) {}
  /** the point is on him and he is within reach of the end of it */
  private met(): boolean {
    const { f } = this, h = f.fight.hero.pos, w = way(h, f.pos), look = f.fight.look.yaw + Math.PI;
    return this.wide <= 0 && (f.st === 'fight' || (f.st === 'attack' && f.act?.a.id === 'thrust' && !f.act.tell.struck)) && w.d > PAST && w.d < POINT + 1.4 && Math.abs(h.y - f.pos.y) < 1
      && Math.abs(this.off()) < OFF && Math.abs(angDiff(look, Math.atan2(w.x, w.z))) < 0.8;
  }
  private beaten(): void {
    const { f, b } = this;
    if (f.st === 'attack') b.drop();
    this.wide = ASIDE;
    f.fight.emit({ type: 'clang' });
  }
  /** how far you are off the line of his point */
  private off(): number { const w = way(this.f.pos, this.f.fight.hero.pos); return angDiff(this.f.facing, Math.atan2(w.x, w.z)); }
  tick(): void {
    // a blade that meets the shaft: any swing of his from in front of the point, at it
    if (!this.hears) { this.hears = true; this.f.fight.on((e) => { if (e.type !== 'swing') return;
      const now = this.f.fight.time, meant = now - this.cut > MEANT && this.rush < RUSH;
      this.cut = now;
      if (meant && this.f.alive && !this.f.yielded && this.met()) this.beaten();
    }, this.f); }
    const p = this.f.fight.hero.pos, to = way(p, this.f.pos);
    if (this.was) this.rush += (((p.x - this.was.x) * to.x + (p.z - this.was.z) * to.z) * 60 - this.rush) * 0.15;
    this.was = { x: p.x, z: p.z };
    this.wide -= 1 / 60;
    this.look.spent = this.wide > 0;
    const { f, b } = this, act = f.act;
    // it went home: he takes it out and is off again at once
    if (f.st === 'attack' && act?.tell.struck && act.a.id === 'thrust' && act.hit && act.t > 0.03) this.back();
    if (this.wide > 0 && f.st === 'fight') b.face(f.fight.hero.pos, this.wide < 0.45 ? 5 : 0.6);
  }
  /** now, or does he wait for a friend's blow? */
  private now(): boolean {
    const { f } = this, mates = f.level < TOGETHER ? [] : pack(f); if (!mates.length || mates.some((m) => m.st === 'attack' && !m.act?.tell.struck)) return true;
    return (this.bided += 1 / 60) > BIDES;
  }
  /** as fast as you come */
  private back(): boolean {
    const { f, b } = this, w = way(f.fight.hero.pos, f.pos);
    if (w.d > HOLD) return false;
    const v = Math.min(BACK, 2 + (HOLD - w.d) * 14);
    // along a wall he is out of room, and that is the end of it
    return b.step(w.x, w.z, v);
  }
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, w = way(h, f.pos);
    if (this.wide > 0) { this.look.stance = 'aside'; if (w.d < PAST && this.wide < 0.5) b.ask('shaft'); return true; }
    if (w.d < 5.5 && (Math.abs(this.off()) > OFF || h.y - f.pos.y > 0.7)) { this.wide = ABOUT; this.look.stance = 'aside'; return true; }
    b.face(h, w.d < 5.5 ? TURN : 7);
    this.look.stance = w.d < PAST ? 'short' : 'level';
    if (w.d < PAST + 0.1 && b.ask('shaft')) return true;
    if (w.d > 2.1 && this.now() && b.ask('thrust')) return true;
    if (this.back()) return true;
    // the other one's side is his: a quarter turn from it, so that one point is always at yours
    const mate = pack(f, 'spear')[0];
    if (mate && w.d < 6.5) {
      const m = way(h, mate.pos), off = angDiff(Math.atan2(m.x, m.z), Math.atan2(w.x, w.z)), s = off === 0 ? (f.id > mate.id ? 1 : -1) : Math.sign(off);
      if (Math.abs(off) < TAU / 4 - 0.15 && b.step(w.z * s, -w.x * s, 3.4)) return true;
    }
    if (w.d > HOLD + 0.6) b.go(f.fight.heroGround, f.kind.speed);
    return true;
  }
  /** he aims on the way back: until the thrust is fixed he keeps the length of it between you */
  during(act: Act): void {
    this.bided = 0;
    this.look.stance = act.a.id === 'shaft' ? 'short' : 'level';
    if (act.a.id !== 'thrust') return;
    if (!act.tell.locked && (Math.abs(this.off()) > OFF || this.f.fight.hero.pos.y - this.f.pos.y > 0.7)) { this.b.drop(); this.wide = ABOUT; return; }
    if (!act.tell.locked) this.back();
  }
  /** his thrust met a blade: as good as a blow on the shaft */
  parried(near: boolean): void { if (near) this.wide = ASIDE; }
  /** past the point he has both hands full of wood and nothing in the way: every cut counts half as much again */
  blow(b: Blow) { return way(this.f.fight.hero.pos, this.f.pos).d < PAST ? { amount: b.amount * 1.5, poise: b.poise * 2 } : null; }
}

export const kind: OwnKind = {
  id: 'spear', family: 'hired', name: 'Spear', zh: '長槍', levels: [5, 20], outline: 'Side on, and a shaft half as long again as he is tall, level at your chest.',
  asks: 'Walk at him and he walks back, with the point on you. Stop, and strike the shaft aside with one cut, or go round, or over, and be inside it before he has it back.',
  hp: 0.95, speed: 5, keep: 3.7, poise: 2.5, radius: 0.38, height: 1.78,
  attacks: [
    { id: 'thrust', name: 'Thrust', strike: 'arc', from: [1.9, 4.6], wind: 0.8, lock: 0.13, recover: 0.85, cd: 1.7, mul: 1.1, reach: 4, arc: 22, inside: 1.7, lunge: 0.1, knock: 5 },
    { id: 'shaft', name: 'Shaft', strike: 'arc', from: [0, 2], wind: 0.8, recover: 0.8, cd: 2.4, mul: 0.45, reach: 1.8, arc: 120, knock: 11 },
  ],
  mind: (f, b) => new Spear(f, b),
};
