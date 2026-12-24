// Mission 20, the first landing: two of Zhen's seniors, shoulder to shoulder, their inner arms tied, so that between them they have a right hand and a left. They stand in
// an inch of rain with their points resting in it. They are the lesson for the last duel:
//
//   the point that lifts first strikes first          blows come in pairs, half a second apart, then a little closer
//   parry the first and keep holding                  when both blades are out in front, it is his turn
//
// Nobody is killed: whoever is beaten sits down on the stair and holds the wrist. The other goes on alone, one blow at a time.
import type { Beat, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { angDiff, clamp } from '../../core/rng';
import { way } from '../../foes/field';
import type { Blow, Foe } from '../../foes/foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../../foes/mind';
import { OWN } from '../../foes/kinds';
import { Doorway } from '../m3/where';
import type { Goes } from '../plain';
import { STAIR, WATER, WIDE } from './stairs';
import { waterOf } from './water';

export const PAIR = {
  /** the second blow comes so long after the first (s): it begins like that and ends like that, a little closer with every pair */ gap: [0.5, 0.36] as const, closer: 0.035,
  /** a point has left the water so long before it strikes (s) */ wind: 0.85, /** both blades are out in front of them (s); they stand with their points in the water between two pairs (s) */ open: 1.7, rests: [1.5, 1.1] as const,
  /** each stands so far to the side of their middle (m), and their middle so far from him; so near they begin (m) */ side: 0.72, off: 2, near: 2.9, /** how fast they walk (m/s) */ walks: 2.6,
  /** alone: a blow, and then so long open (s) */ alone: 1.3, /** of a cut that finds their guard so much goes through, and of one that finds them open */ held: 0.06, free: 1.5, /** one opening takes at most so much of one's health: it is a lesson, and nobody has learnt it from two pairs */ takes: 0.2,
} as const;
const CUT = (id: 'right' | 'left'): OwnKind['attacks'][number] => ({ id, name: id === 'right' ? 'The right hand' : 'The left hand', strike: 'arc', from: [0, 3.4], wind: PAIR.wind, recover: 0.3, cd: 0, mul: 0.8, reach: 2.6, arc: 90, lunge: 0.5, knock: 2 });
type Side = 'right' | 'left';
/** what the two do together */
export class Pair {
  readonly halves: Half[] = []; /** pairs so far; and which of them leads this one */ pairs = 0; first: Side = 'right';
  phase: 'stands' | 'strikes' | 'open' = 'stands'; private t = 0; private second = false; private at: Vec; private facing = 0; private rest: number = PAIR.rests[0]; readonly gaps: number[] = [];
  constructor(private readonly game: Game, /** in the landing's own metres; where the two stand is told in the fight's */ at: Vec, private readonly lifts: (h: Half, up: boolean) => void, private readonly door = new Doorway()) { this.at = { ...at }; this.facing = 0; }
  /** so many of their pairs he has stopped, both blades of it, and s since they stood open for the first time: till then the screen says how it goes */ stopped = 0; met = 0;
  /** what to press, while it would do something and he has not done it yet: one parry, held, for two blades */
  get offer(): { text: string; press: 'parry' | 'attack' } | null { return this.up.length < 2 || this.stopped >= 2 ? null : this.phase === 'strikes' ? { text: 'Hold: one parry for both blades', press: 'parry' } : this.phase === 'open' ? { text: 'Both blades are out: strike', press: 'attack' } : null; }
  get gap(): number { return Math.max(PAIR.gap[1], PAIR.gap[0] - PAIR.closer * Math.max(0, this.pairs - 1)); }
  private get up(): Half[] { return this.halves.filter((h) => h.f.alive && !h.f.yielded); }
  half(side: Side): Half | undefined { return this.up.find((h) => h.side === side); }
  /** where that one stands */
  spot(side: Side): Vec { const s = this.up.length < 2 ? 0 : side === 'right' ? -1 : 1; return this.door.to(this.at.x + Math.cos(this.facing) * PAIR.side * s, this.at.y, this.at.z - Math.sin(this.facing) * PAIR.side * s); }
  tick(dt: number): void {
    const { hero, fight } = this.game, h = hero.pos, up = this.up; if (!up.length) return; this.t += dt; const dx = h.x - this.at.x, dz = h.z - this.at.z, d = Math.hypot(dx, dz) || 1;
    if (this.phase !== 'strikes') { this.facing += clamp(angDiff(this.facing, Math.atan2(dx, dz)), -2.2 * dt, 2.2 * dt); const go = this.phase === 'open' ? 0 : clamp(d - PAIR.off, -PAIR.walks * dt * 0.5, PAIR.walks * dt), w = WIDE.landing - 1.2; this.at.x = clamp(this.at.x + (dx / d) * go, -w, w); this.at.z = clamp(this.at.z + (dz / d) * go, STAIR.landing.z1 + 0.9, STAIR.landing.z0 - 0.9); }
    if (this.phase === 'stands') {
      const there = up.every((q) => Math.hypot(q.f.pos.x - this.spot(q.side).x, q.f.pos.z - this.spot(q.side).z) < 0.35 && q.f.st === 'fight'); if (this.t < this.rest || !there || d > PAIR.near || fight.fighter.down) return;
      // (never the same one three times, and nobody can count on it: only the water says)
      this.pairs++; this.met = 0; this.gaps.push(this.gap); if (up.length > 1) this.first = this.pairs === 1 ? 'right' : this.pairs === 2 ? 'left' : fight.rng.next() < 0.5 ? 'right' : 'left'; this.phase = 'strikes'; this.t = 0; this.second = up.length < 2; (this.half(this.first) ?? up[0]!).lift(); this.lifts(this.half(this.first) ?? up[0]!, true); return;
    }
    if (this.phase === 'strikes') {
      const other = this.half(this.first === 'right' ? 'left' : 'right'); if (!this.second && this.t >= this.gap) { this.second = true; if (other) { other.lift(); this.lifts(other, true); } } const end = PAIR.wind + (up.length > 1 ? this.gap : 0) + 0.12; if (this.t > end) { this.phase = 'open'; this.t = 0; if (this.met >= 2) this.stopped++; } return;
    }
    if (this.t > (up.length > 1 ? PAIR.open : PAIR.alone)) { this.phase = 'stands'; this.t = 0; this.rest = PAIR.rests[0] + (PAIR.rests[1] - PAIR.rests[0]) * clamp(this.pairs / 5, 0, 1); for (const q of up) this.lifts(q, false); }
  }
}
export class Half implements Mind {
  readonly look: Shown = { stance: 'one_hand' }; readonly dogged = true; readonly looms = 6;
  constructor(readonly f: Foe, private readonly b: Grip, readonly pair: Pair, readonly side: Side) { pair.halves.push(this); }
  private lost = 0; private of = -1;
  get winded(): boolean { return this.pair.phase === 'open'; }
  lift(): void { const { f, side } = this; if (f.st !== 'fight') this.b.enter('fight'); f.begin(CUT(side), f.fight.time + PAIR.wind); }
  fight(): boolean { const { f, b, pair } = this, to = pair.spot(this.side), off = Math.hypot(to.x - f.pos.x, to.z - f.pos.z); this.look.stance = pair.phase === 'open' ? 'spent' : 'one_hand'; b.face(f.fight.hero.pos, 6); if (pair.phase !== 'open' && off > 0.1) b.step((to.x - f.pos.x) / off, (to.z - f.pos.z) / off, Math.min(3.4, 0.6 + off * 4)); return true; }
  strike(_act: Act): boolean { return false; }
  blow(b: Blow) { if (this.pair.phase === 'open') { if (this.of !== this.pair.pairs) { this.of = this.pair.pairs; this.lost = 0; } const amount = Math.min(b.amount * PAIR.free, Math.max(0, this.f.maxHp * PAIR.takes - this.lost)); this.lost += amount; /* (never off their balance: a finishing blow would end the lesson at the third pair) */ return { amount, poise: 0 }; } if (b.bolt || b.drop) return null; this.f.fight.emit({ type: 'clang' }); return { amount: b.amount * PAIR.held, poise: 0, knock: 0, blocked: true }; }
  last(): boolean { quits(this.f); return true; }
  /** down on the stair, and holds the wrist */
  out(): void { this.look.stance = this.f.stT > 0.5 ? 'wrist' : 'one_hand'; const w = way(this.f.fight.hero.pos, this.f.pos); this.b.face(this.f.fight.hero.pos, 3); if (this.f.stT < 2.5 && w.d < 5) this.b.step(w.x, w.z, 1.2); this.b.move(); }
}
/** `door`: where the stair stands (its own metres); the fight is in the city's */
export const seniorsAt = (door: Doorway): Beat => ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('landing'); game.light.reset(); const { landing } = STAIR, { fight } = game, water = waterOf(game), y = landing.y + WATER, mid = { x: 0, y: landing.y, z: landing.z0 - 6.4 }; let over = 0, out = false;
  /** the point of that one's sword, where it rests */
  const point = (h: Half): Vec => { const a = h.f.facing - door.out + (h.side === 'right' ? -0.35 : 0.35), p = door.from(h.f.pos); return { x: p.x + Math.sin(a) * 0.85, y, z: p.z + Math.cos(a) * 0.85 }; };
  const pair = new Pair(game, mid, (h, up) => water.ring(point(h), y, up, h.side), door), foes = (['right', 'left'] as const).map((side) => { const at = pair.spot(side), f = fight.spawn('cleaver_boy', 20, at, { facing: door.out, committed: true, /* (the city knows no ground up there: by its ways they are lost at their first step on it) */ ...(game.ways ? { nav: game.ways as never } : {}), own: { ...OWN.senior!, id: 'senior', name: side === 'right' ? 'Senior' : 'Other senior', asks: '', hp: 1, attacks: [CUT('right'), CUT('left')], mind: (q, b) => new Half(q, b, pair, side) } }); f.wake(); return f; }); game.cue('first-landing'); const deaf = fight.on((e) => { if (e.type === 'parry' && foes.includes(e.tell.foe)) pair.met++; });
  const playing: Goes & Playing & { readonly pair: Pair } = {
    pair, hands: 'all', get prompt() { return pair.offer; }, get to() { return over > 0 ? { x: 0, y: landing.y, z: landing.z1 + 0.6 } : null; }, skip() { out = true; },
    tick(dt) { if (fight.fighter.down || !fight.fighter.alive) return 'lost'; pair.tick(dt); /* (one who has fallen off or is gone is out as well, or it would never end) */ if (foes.every((f) => f.yielded || f.gone || !f.alive)) over += dt; return out || over > 2.2 ? 'done' : 'on'; },
    stop() { deaf(); for (const f of foes) if (!f.yielded && !f.gone) fight.remove(f); },
  };
  return playing;
};
export const seniors = seniorsAt(new Doorway());
