// Who stands on the lessons' practice ground. Each lesson has two: a stand-in for the boss who teaches it, and does it to him
// first; and somebody after that whom nothing else gets past. The real bosses are other rows' (P7 to P13); of them only the
// one thing is here that the lesson is about. None of them dies: beaten, they stay down.
import { angDiff } from '../../core/rng';
import type { Attack } from '../../foes/data';
import type { Blow, Foe } from '../../foes/foe';
import { FOES } from '../../foes/data';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../../foes/mind';
import type { Moves } from '../moves';

const DT = 1 / 60;
export const cut = (o: Partial<Attack> & { unseen?: boolean } = {}): Attack => ({ id: 'slash', name: 'A cut', strike: 'arc', from: [0, 3], wind: 0.65, recover: 0.8, cd: 1.1, mul: 0.8, reach: 2.5, arc: 110, knock: 2, ...o });

/** what makes one of them different */
interface Way {
  /** he stands where he was put, and does not come */
  stays?: boolean;
  /** does this blow meet his sword? */
  covers?(p: Person, b: Blow): boolean;
  /** ... and does he guard with his own blow just turned aside? Else he reels, and nothing does */
  sure?: boolean;
  /** it did */
  met?(p: Person, b: Blow): void;
  /** a light cut is on its way to him: true, and he is not there */
  slips?(p: Person): boolean;
  strike?(p: Person, act: Act): void;
  tick?(p: Person): void;
  /** his own blow was turned aside */
  parried?(p: Person): void;
  /** clean cuts he takes before he has had enough */
  takes: number;
  /** ... and none of them counts before he has done his own move so often: the player has felt it first */
  shows?: number;
}
export class Person implements Mind {
  readonly look: Shown = { stance: 'stand' };
  readonly dogged = true;
  /** until when nothing guards him, on the fight's clock (held, he does not count) */
  private openTo = -9;
  get open(): number { return this.openTo - this.f.fight.time; }
  set open(secs: number) { this.openTo = this.f.fight.time + secs; }
  /** his sword is held; he went for a cut that never came */
  wrapped(secs: number): void { this.open = secs; }
  fooled(): void { this.open = 0.5; }
  turned(secs: number): void { this.open = secs; }
  broken(): void { this.open = 0.4; }
  /** the same, by a second form or a finisher, and by nothing else */
  private bareTo = -9;
  get bare(): number { return this.bareTo - this.f.fight.time; }
  bared(secs: number): void { this.bareTo = this.f.fight.time + secs; }
  /** up he goes, whatever he weighs */
  lifted(): void { const { x, z } = this.to; this.bared(1.3); this.b.drop(); this.b.enter('air'); this.b.shove(-x * 1.4, -z * 1.4, 6.5); this.up = true; }
  /** ... and comes down on his back, not on his feet */
  private up = false;
  land(): void { if (!this.up) return; this.up = false; if (this.f.st === 'air') this.b.enter('down'); }
  /** the blow he owes for the last one, and whether a line is bringing him over */
  wants: string | null = null; pulled = false;
  /** when a blow last met his sword */
  metAt = -9;
  before: Act | null = null;
  taken = 0; run: { x: number; z: number; left: number } | null = null; times = 0;
  constructor(readonly f: Foe, readonly b: Grip, readonly m: Moves, private readonly way: Way) {}
  get hero() { return this.f.fight.hero.pos; }
  /** from him to the hero */
  get to() { const h = this.hero, p = this.f.pos, x = h.x - p.x, z = h.z - p.z, d = Math.hypot(x, z) || 1; return { x: x / d, z: z / d, d, yaw: Math.atan2(x, z) }; }
  /** how much of him is left, 0 to 1 */
  get left(): number { return Math.max(0, 1 - this.taken / this.way.takes); }
  front(b: Blow, half: number): boolean { return Math.abs(angDiff(this.f.facing, Math.atan2(-b.dx, -b.dz))) < half; }
  tick(): void {
    
    if (this.run) { const r = this.run; if ((r.left -= DT) > 0) this.b.shove(r.x, r.z); else { this.b.shove(0, 0); this.run = null; this.f.facing = this.to.yaw; } }
    this.way.tick?.(this);
  }
  fight(): boolean {
    const { f, b, to } = this;
    if (this.run) return true;
    b.face(this.hero, 8);
    if (this.open > 0 || this.bare > 0) return true;
    for (const a of f.kind.attacks) if (!a.chained && b.ask(a.id)) return true;
    if (!this.way.stays && to.d > f.kind.keep) b.step(to.x, to.z, f.kind.speed);
    return true;
  }
  strike(act: Act): boolean { this.went = act.a.id; if (act.t <= 0) this.way.strike?.(this, act); return false; }
  slips(): boolean { return this.way.slips?.(this) ?? false; }
  blow(b: Blow) {
    const reels = this.f.st === 'stagger' || this.f.st === 'broken';
    if ((reels && !this.way.sure) || !this.way.covers?.(this, b)) return { knock: this.way.stays ? 0 : b.knock };
    this.f.fight.emit({ type: 'clang' });
    this.way.met?.(this, b);
    return { amount: 0, poise: 0, knock: 0, blocked: true };
  }
  struck(_b: Blow, blocked: boolean): void {
    if (blocked || this.times < (this.way.shows ?? 0) || ++this.taken < this.way.takes || this.f.yielded) return;
    // (who lies there already does not fall down again)
    const { f } = this, lay = f.st === 'down' ? f.stT : 0;
    quits(f); f.stT = lay;
  }
  /** which blow of his was the last to go */
  went = '';
  parried(): void { this.way.parried?.(this); }
  last(): boolean { quits(this.f); return true; }
  /** beaten, he stays where he fell: on his feet again he would look as if he had not lost */
  out(): void { this.f.stT = Math.min(this.f.stT, FOES.down - 0.6); this.b.move(); }
}
export const person = (m: Moves, name: string, attacks: Attack[], way: Way, o: Partial<OwnKind> = {}): OwnKind => ({
  id: 'lesson', family: 'gang', name, zh: '', levels: [1, 20], outline: '', asks: '', hp: 600, speed: 3, keep: 2, poise: 60, // (he stops when he has shown it and been cut for it, and not because he has bled enough)
  radius: 0.35, height: 1.75, elite: true, attacks,
  mind: (f, b) => new Person(f, b, m, way), ...o,
} as OwnKind);

/** the lesson's own boss, who does it to him */
export const TEACHERS: Record<string, (m: Moves) => OwnKind> = {
  /** he goes under every cut and comes up behind; spent for a moment, he can be cut there */
  slide: (m) => person(m, 'The Rail King', [cut({ wind: 0.6 })], {
    takes: 2, shows: 2,
    slips(p) {
      if (p.run) return true;
      if (p.open > 0 || p.f.act) return false;
      const { x, z, d } = p.to, far = d + 1.7, secs = 0.3;
      p.run = { x: (x * far) / secs, z: (z * far) / secs, left: secs }; p.open = 1.4; p.times++;
      p.f.fight.emit({ type: 'slipped', foe: p.f });
      return true;
    },
  }),
  /** nothing moves him: each cut stops dead on his blade. After a thrust of his own there is a moment */
  stop: (m) => person(m, 'Kang', [cut({ id: 'lunge', wind: 0.75, recover: 1.2, heavy: true, arc: 40, knock: 8, reach: 2.8 })], {
    stays: true, takes: 2, shows: 2, covers: (p, b) => !p.f.act?.tell.struck && p.front(b, 2), met(p) { p.times++; m.fight.freeze(6, p.f); },
  }),
  /** with her eyes shut, from any side. Only while she strikes does she not hear him */
  listen: (m) => person(m, 'Madam Rain', [cut({ wind: 0.7, recover: 1.1 })], { takes: 2, shows: 2, covers: (p) => !p.f.act?.tell.struck, met(p, b) { p.times++; p.f.facing = Math.atan2(-b.dx, -b.dz); } }),
  /** from further off than he should reach, and back; whoever comes nearer than that he pushes off again */
  inch: (m) => person(m, 'Foreman Wu', [cut({ id: 'lunge', from: [1.8, 3.6], wind: 0.6, recover: 0.7, reach: 3.3, arc: 30 }), cut({ id: 'shove', from: [0, 1.8], wind: 0.45, recover: 0.5, cd: 0.8, mul: 0.2, reach: 2.2, knock: 12, heavy: true })], { stays: true, takes: 2, shows: 2, strike(p, act) { if (act.a.id === 'lunge') p.times++; } }),
  /** he turns the cut aside, and keeps the sword */
  wrap: (m) => person(m, 'Brother Shek', [cut({ wind: 0.6 })], {
    takes: 2, shows: 2, covers: (p, b) => p.open <= 0 && !p.f.act?.tell.struck && p.front(b, 2),
    met(p) { p.times++; m.bind(1); p.b.rest('slash', 0.9); },
  }),
  /** a cut that is not one, and the true one a third of a second behind it */
  'false-cut': (m) => person(m, 'Lady Sung', [cut({ id: 'feint', feint: true, wind: 0.55, recover: 0.02, then: 'slash' }), cut({ wind: 0.35, recover: 1.1, chained: true, from: [0, 3.6] })], {
    takes: 2, shows: 2, covers: (p, b) => !p.f.act?.tell.struck && p.front(b, 2), tick(p) { const a = p.f.act; if (a && a !== p.before && a.a.chained) p.times++; p.before = a; }, // (the true one behind the false)
  }),
  /** she takes his cut on the arm in the middle of her own, and hers lands all the same */
  break: (m) => person(m, 'Master Lo', [cut({ id: 'slam', wind: 0.8, recover: 1.2, heavy: true, knock: 6, mul: 0.7 })], { stays: true, takes: 2, shows: 2, covers: (p) => !!p.f.act && !p.f.act.tell.struck, met(p) { p.times++; } }),
  /** he cuts, and is sent round on his own cut with his back to her */
  turn: (m) => person(m, 'Captain Yip', [cut({ wind: 0.6 })], {
    takes: 2, shows: 2, covers: (p, b) => p.open <= 0 && !p.f.act?.tell.struck && p.front(b, 2),
    met(p) { p.times++; m.fight.hero.facing += Math.PI; m.bind(0.45); p.b.rest('slash', 0.7); },
  }),
  /** her second cut is never on the side the first was */
  change: (m) => person(m, 'Doctor Lin', [cut({ wind: 0.6, recover: 0.02, then: 'backhand' }), cut({ id: 'backhand', wind: 0.3, recover: 1.1, chained: true, from: [0, 3.6] })], {
    takes: 2, shows: 2, covers: (p, b) => !p.f.act?.tell.struck && p.front(b, 2), tick(p) { const a = p.f.act; if (a && a !== p.before && a.a.chained) p.times++; p.before = a; },
    // (turn the first aside, and the other hand is already on its way)
    parried(p) { if (p.went !== 'backhand') { p.b.enter('fight'); p.b.ask('backhand', { blind: true }); } },
  }),
  /** he is out of reach, and then he is not: the line brings the player to him and past */
  pull: (m) => person(m, 'Old Sze', [cut({ id: 'hook', from: [1.2, 8], wind: 0.7, recover: 0.9, cd: 1.4, reach: 8, arc: 20, mul: 0.3, knock: 0 }), cut({ wind: 0.6 })], {
    takes: 2, shows: 2, strike(p, act) { if (act.a.id !== 'hook') return; p.times++; const { x, z } = p.to; m.fight.hero.toss(2); m.fight.hero.vel.x = -x * 9; m.fight.hero.vel.z = -z * 9; },
  }),
  /** she is over his head more than she is on the floor */
  drop: (m) => person(m, 'Siu', [cut({ id: 'slam', from: [0, 6], wind: 0.9, recover: 1.3, cd: 1, strike: 'leap', reach: 1.6, heavy: true, knock: 6 })], { takes: 2, shows: 2, strike(p, act) { if (act.a.id === 'slam') p.times++; } }),
  /** one cut, held back for longer than anybody can wait */
  draw: (m) => person(m, 'General Mok', [cut({ id: 'lunge', from: [0, 5], wind: 1.5, recover: 1.5, cd: 1, reach: 4.6, arc: 70, heavy: true, knock: 9 })], { stays: true, takes: 2, shows: 2, covers: (p, b) => !p.f.act?.tell.struck && p.front(b, 2), strike(p) { p.times++; } }),
};

/** whoever stands in his way straight after it, and what nothing but the lesson does */
export const ASKERS: Record<string, (m: Moves) => OwnKind> = {
  /** beyond a gate that hangs at the height of his knees */
  slide: (m) => person(m, 'A guard', [cut({ id: 'chop', wind: 0.7, recover: 1.3, heavy: true, reach: 2.6, arc: 120, knock: 6 })], { stays: true, takes: 1, covers: (p, b) => p.front(b, 1.7) }),
  /** on a plank, with nowhere to go but back: a thrust as wide as it is, that no parry stops */
  stop: (m) => person(m, 'A pikeman', [cut({ id: 'lunge', from: [0, 3.8], wind: 0.75, recover: 0.5, heavy: true, reach: 3.8, arc: 60, knock: 9 })], { stays: true, takes: 2, covers: () => true }),
  /** in the dark, always from behind, and gone again: he is open only to somebody who has heard him */
  listen: (m) => person(m, 'Somebody', [cut({ wind: 0.8, recover: 0.4, unseen: true, heavy: true, from: [0, 2.6] })], {
    takes: 2, covers: () => true,
    tick(p) {
      if (p.f.st !== 'fight' || p.f.act || p.run) return;
      // round to his back, and in from there
      const h = p.hero, back = m.fight.hero.facing + Math.PI, at = Math.atan2(p.f.pos.x - h.x, p.f.pos.z - h.z), off = angDiff(at, back), r = Math.abs(off) > 0.6 ? 4 : 2, a = at + Math.sign(off) * Math.min(Math.abs(off), 0.5);
      p.b.go({ x: h.x + Math.sin(a) * r, y: h.y, z: h.z + Math.cos(a) * r }, 6.5);
    },
  }, { keep: 0 }),
  /** behind a live strip, and he lets nobody stand on it */
  inch: (m) => person(m, 'A fitter', [cut({ id: 'lunge', from: [0, 2], wind: 0.35, recover: 0.4, reach: 2, heavy: true, knock: 9 })], { stays: true, takes: 3, covers: (p) => p.to.d < 2.3 }),
  /** he guards against whatever comes after a parry as well. Not without a sword */
  wrap: (m) => person(m, 'A fencer', [cut({ wind: 0.55, recover: 0.35, cd: 0.5 })], { takes: 2, sure: true, covers: (p) => p.open <= 0 }),
  /** he turns every honest blow, a heavy one too */
  'false-cut': (m) => person(m, 'A card sharp', [cut({ wind: 0.6, recover: 0.4, cd: 1.6 })], { takes: 2, sure: true, covers: (p) => p.open <= 0 }),
  /** quick light cuts, one after another, and a guard between them: only a blow that is not talked out of gets in */
  break: (m) => person(m, 'A drummer', [cut({ wind: 0.4, recover: 0.2, cd: 0.25, mul: 0.4 })], { takes: 2, sure: true, covers: (p) => p.open <= 0 }),
  /** nothing in front of him gets through, after a parry or not */
  turn: (m) => person(m, 'A shield man', [cut({ wind: 0.6, recover: 0.5 })], { takes: 2, sure: true, covers: (p, b) => p.front(b, 2) }),
  /** he guards his right side and the front of him, and turns with the player */
  change: (m) => person(m, 'A cutler', [cut({ wind: 0.7, recover: 0.4, cd: 2 })], { stays: true, takes: 2, sure: true, covers: (p, b) => angDiff(p.f.facing, Math.atan2(-b.dx, -b.dz)) < 1 }),
  /** a long pole, a shield in front of him, and he gives nobody the time to walk round */
  pull: (m) => person(m, 'A pole man', [cut({ id: 'lunge', from: [2, 7], wind: 0.8, recover: 0.3, reach: 6.5, arc: 24, heavy: true, knock: 9 })], { takes: 2, sure: true, covers: (p, b) => p.front(b, 2) }),
  /** under a roof of shields: he is open only from above */
  drop: (m) => person(m, 'A tray man', [cut({ wind: 0.8, recover: 0.6 })], { stays: true, takes: 1, sure: true, covers: (_p, b) => !b.drop }),
  /** he waits, and turns whatever comes, until something comes that cannot be turned. He strikes only at somebody who stands on his toes */
  draw: (m) => person(m, 'A guard who waits', [cut({ from: [0, 1.9], wind: 0.7, recover: 0.4, cd: 4 })], { stays: true, takes: 1, sure: true, covers: () => m.fight.fighter.act?.move.id !== 'draw' }),
};
