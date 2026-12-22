// The marksman lies on a ledge with a long gun. Before he fires you see his line: thin, red and slow. It cannot keep up with
// a man who crosses it, and it shoots where it points. Found, he picks the gun up and goes to another ledge. He has no
// answer at all to somebody standing beside him, and says so with both hands.
import { angDiff, clamp } from '../../core/rng';
import { fieldOf, flat, way } from '../field';
import type { Foe } from '../foe';
import type { Vec } from '../../core/hook';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../mind';

/** how fast the line follows (rad/s), and up and down */
const TRACK = 0.42, TILT = 0.6, CLIMB = 4.2;

class Marksman implements Mind {
  readonly look: Shown = { stance: 'prone' };
  readonly dogged = true;
  private yaw: number | null = null;
  private pitch = 0;
  private found = false;
  /** on his way: down a rope to the ground, along it, and up another */
  private legs: { to: Vec; air: boolean }[] = [];
  constructor(private f: Foe, private b: Grip) {}
  private get h(): Vec { return this.f.fight.hero.pos; }
  private get beside(): boolean { const { f, h } = this; return flat(f.pos, h) < 5 && Math.abs(f.pos.y - h.y) < 1.8; }

  fight(): boolean {
    const { f, b, h } = this, field = fieldOf(f.fight);
    if (this.legs.length) return this.travel();
    if (this.found) { this.found = false; if (this.flees()) return true; }
    b.face(h, 1.6);
    this.look.stance = 'prone';
    const here = field.perchOf(f) ?? field.perches.find((p) => flat(p.at, f.pos) < 1.2 && Math.abs(p.at.y - f.pos.y) < 1.2) ?? null;
    if (here && field.perchOf(f) !== here) field.take(here, f);
    if (this.beside) {
      if (f.stT < 0.5 || this.flees()) return true;
      if (f.hp < f.maxHp * 0.7 || f.stT > 2.5) quits(f);
      return true;
    }
    if (b.ask('shot')) return true;
    // cannot see him from here for long: elsewhere
    if (f.stT > 5 && !f.fight.clear(f.chest, { x: h.x, y: h.y + 1.2, z: h.z })) this.flees();
    return true;
  }
  private flees(): boolean {
    const { f, h } = this, field = fieldOf(f.fight), old = field.perchOf(f);
    const next = field.pick(f, (p) => (p === old || flat(p.at, h) < 8 ? null : -Math.abs(flat(p.at, h) - 18) * 0.4 - flat(p.at, f.pos) * 0.3 + (f.fight.clear({ ...p.at, y: p.at.y + 0.6 }, { ...h, y: h.y + 1.2 }) ? 5 : 0)));
    if (!next) return false;
    this.legs = [...(old ? [{ to: old.foot, air: true }] : []), { to: next.foot, air: false }, { to: { ...next.foot, y: next.at.y + 0.1 }, air: true }, { to: next.at, air: true }];
    field.take(next, f);
    this.yaw = null;
    return true;
  }
  private travel(): boolean {
    const { f, b } = this, leg = this.legs[0];
    this.look.stance = leg.air ? 'climb' : 'run_low';
    b.face(leg.to, 8);
    if (!leg.air) { if (flat(f.pos, leg.to) < 0.5 || !b.go(leg.to, f.kind.speed)) this.legs.shift(); return true; }
    return true;
  }
  move(): boolean {
    const leg = this.legs[0], { f } = this;
    if (!leg?.air || f.st !== 'fight') return false;
    const x = leg.to.x - f.pos.x, y = leg.to.y - f.pos.y, z = leg.to.z - f.pos.z, d = Math.hypot(x, y, z), s = CLIMB / 60;
    if (d <= s) { this.b.put(leg.to); this.legs.shift(); if (!this.legs.length) f.home = { ...leg.to }; }
    else this.b.put({ x: f.pos.x + (x / d) * s, y: f.pos.y + (y / d) * s, z: f.pos.z + (z / d) * s });
    return true;
  }
  aim(act: Act): boolean {
    if (act.a.id !== 'shot') return false;
    const { f, h } = this, { tell, dir } = act, from = { x: f.pos.x, y: f.pos.y + 0.55, z: f.pos.z };
    const w = way(from, h), yaw = Math.atan2(w.x, w.z), pitch = Math.atan2(h.y + 1 - from.y, w.d), t = 1 / 60;
    // it starts a little to one side and comes across
    if (this.yaw === null) { this.yaw = yaw + 0.3 * (f.id % 2 ? 1 : -1); this.pitch = pitch; }
    this.yaw += clamp(angDiff(this.yaw, yaw), -TRACK * t, TRACK * t);
    this.pitch += clamp(pitch - this.pitch, -TILT * t, TILT * t);
    dir.x = Math.sin(this.yaw) * Math.cos(this.pitch); dir.y = Math.sin(this.pitch); dir.z = Math.cos(this.yaw) * Math.cos(this.pitch);
    f.facing = this.yaw; tell.yaw = this.yaw; tell.at = from;
    const hit = f.fight.phys.cast(from.x, from.y, from.z, dir.x, dir.y, dir.z, act.a.far!), far = hit?.t ?? act.a.far!;
    tell.to = { x: from.x + dir.x * far, y: from.y + dir.y * far, z: from.z + dir.z * far };
    this.look.line = tell.to;
    return true;
  }
  during(_act: Act, left: number): void { this.look.hot = left < 0.4 ? 1 : 0; if (this.beside) this.b.drop(); }
  strike(act: Act): boolean {
    if (act.a.id !== 'shot') return false;
    const { f } = this, { tell, dir, a } = act;
    tell.flying++;
    f.fight.shots.fire({ by: f, tell, p: tell.at, d: dir, speed: a.speed!, far: a.far!, r: a.reach, onHero: () => { f.fight.fighter.hurt(tell, f.damageMul(a), dir, a.knock ?? 0, true); } });
    this.look.line = null; this.look.hot = 0; this.yaw = null;
    act.over = true;
    return true;
  }
  struck(): void { this.found = true; this.look.line = null; }
  /** pulled off his ledge: he is down here now */
  land(): void { if (this.f.st === 'air') { this.legs = []; fieldOf(this.f.fight).leave(this.f); } }
  out(): void { this.look.stance = 'hands_up'; this.look.line = null; this.b.face(this.h, 5); }
}

export const kind: OwnKind = {
  id: 'marksman', family: 'company', name: 'Marksman', zh: '狙擊手', levels: [5, 20], outline: 'Flat on a ledge behind a very long thin barrel on two legs, a cape over him. A red line comes out of it.',
  asks: 'Keep crossing his line and he cannot settle. Get up to him: he has nothing else.',
  hp: 0.6, speed: 5.4, keep: 20, poise: 1.5, radius: 0.38, height: 1.75,
  attacks: [{ id: 'shot', name: 'Laser sight', strike: 'shot', from: [5, 38], wind: 2.3, lock: 0.4, recover: 1.8, cd: 1.2, mul: 2.3, reach: 0.12, speed: 110, far: 45, shots: 1, knock: 8, heavy: true }],
  mind: (f, b) => new Marksman(f, b),
};
