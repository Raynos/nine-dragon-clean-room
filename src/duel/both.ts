// Zhen with both hands, the fifth fight (missions/m16-m20.md, M20, part 3). One rule holds from the first blow to the last: watch the water. Both her points rest in it.
//
//   the point that lifts first strikes first
//   when both blades are up and crossed in front of her, it is his turn
//   she never lifts a point she does not mean to use
//   whoever was cut has had no turn: her points go straight back into the water
//
//   gap     the right hand only, as in the tower. Whoever goes past her left shoulder meets the other sword: the slowest blow of the fight. Stop it, and she is open
//   pairs   right, then left, so close that one held parry does for both. Three shapes, each seen before it starts
//   runs    two pairs without a rest, then three; the last is always the one that crosses
//   hers    the same three the other way round, left before right, and quicker: whoever plays from memory is cut
//
// A foe has one blow at a time: the second of a pair begins when the first is over, whatever became of it, and lands exactly `gap` after it. Her points lift by her own
// clock (`lifts`), so both are seen before the first blow lands. She never kills: what is left of her at the end is the owner's scene and not here.
import { angDiff, clamp, TAU } from '../core/rng';
import { foeHit } from '../combat/balance';
import type { Weak } from '../combat/events';
import type { Attack } from '../foes/data';
import { strideIn, type Blow, type Foe } from '../foes/foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../foes/mind';
import { STROKES } from './zhen';

const DT = 1 / 60, LIVE = 0.05;
export type Side = 'right' | 'left';
export type StageId = 'gap' | 'pairs' | 'runs' | 'hers';
/** `high`: one point high, one still in the water: down at the head, then across the shins. `breath`: she breathes out: the long thrust, then a sweep where a dodger would
 *  be. `cross`: both lift at once, and both blades cut in from the sides */
export type Shape = 'high' | 'breath' | 'cross';
export interface Stage {
  /** what she has as it begins and as it ends, of all her health; and how many cuts take her there */ from: number; to: number; needs: number;
  /** the hand that leads; from the first blow of a pair to the second (s) */ leads: Side; gap: number;
  /** how many pairs in a run, at first and later */ runs: readonly [number, number]; /** her points lie in the water between two runs (s), and between two pairs of one run */ rests: readonly [number, number]; between: number;
  /** what a blow of hers takes of his full health */ share: number;
}
export const STAGES: Readonly<Record<StageId, Stage>> = {
  gap: { from: 1, to: 0.8, needs: 3, leads: 'right', gap: 0, runs: [1, 1], rests: [1.1, 1.6], between: 0, share: 0.12 },
  pairs: { from: 0.8, to: 0.6, needs: 10, leads: 'right', gap: 0.35, runs: [1, 1], rests: [1.2, 1.8], between: 0, share: 0.15 },
  runs: { from: 0.6, to: 0.3, needs: 6, leads: 'right', gap: 0.3, runs: [2, 3], rests: [1.3, 1.9], between: 0.4, share: 0.14 },
  hers: { from: 0.3, to: 0.1, needs: 10, leads: 'left', gap: 0.25, runs: [1, 2], rests: [1.1, 1.7], between: 0.4, share: 0.14 },
};
export const BOTH = {
  /** a point has left the water so long before it strikes (s); the left one's first cut, the slowest there is (s) */ wind: 0.85, left: 0.9,
  /** both blades are out in front of her: so long he may cut (s); after a cross, for he had to go back from it; and when the second was wrapped */ open: 0.75, crossed: 1.25, wrapped: 1,
  /** the other hand is stopped: one step back, and open for so long (s) */ stopped: 1.6, /** one opening is this many cuts at most, so far apart (s) */ cuts: 2, apart: 0.22,
  /** he has not gone left for so long (s): she uses it anyway */ anyway: 14, /** it leaves him so much of his health; and he has stood straight for so long before she goes on (s) */ sixth: 1 / 6, stands: 1.3,
  /** the sweep after the thrust finds only whoever has left his place: so far (m) */ dodger: 0.9, /** she comes to within so much of him (m), so fast (m/s) */ keeps: 2.3, walks: 3.2, turns: 3.4,
} as const;
const blow = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, does: 'parry', strike: 'arc', from: [0, 4.4], wind: BOTH.wind, recover: 0.25, cd: 0, mul: 1, reach: 2.9, arc: 90, knock: 3, ...o });
export const BLOWS = {
  other: blow('other', 'The left', { wind: BOTH.left, reach: 3.1, arc: 200, knock: 7 }), down: blow('down', 'Down at the head', { arc: 60 }), shins: blow('shins', 'Across the shins', { arc: 150 }),
  thrust: blow('thrust', 'The long thrust', { reach: 3.7, arc: 34, knock: 4 }), sweep: blow('sweep', 'Where a dodger would be', { reach: 3.4, arc: 300 }), cross: blow('cross', 'Both blades', { does: 'dodge', reach: 2.45, arc: 220, knock: 6, heavy: true }),
} as const;
const PAIRS: Readonly<Record<Shape, readonly [Attack, Attack | null]>> = { high: [BLOWS.down, BLOWS.shins], breath: [BLOWS.thrust, BLOWS.sweep], cross: [BLOWS.cross, null] };
/** how far she steps in to each, at most (m) */
const STEPS: Readonly<Record<string, number>> = { thrust: 1.5, sweep: 0.2, cross: 0.8, down: 0.8, shins: 0.4, across: 0.6, back: 0.6, rising: 0.4, other: 0.3 }, NEAR = 1.4;

export type BothEvent =
  /** that point has left the water: at `first` it is the one that strikes first; `shape` null: a single blow */
  | { type: 'lifts'; side: Side; first: boolean; shape: Shape | null } /** and is back in it */ | { type: 'rests'; side: Side }
  /** both blades are out in front of her, for so long (s) */ | { type: 'open'; secs: number }
  /** he has stopped the other hand, for the first time and any other; it has found him, for the first time and any other */ | { type: 'stopped'; n: number } | { type: 'lands'; n: number }
  | { type: 'cut'; cuts: number } | { type: 'over' };
interface Going { shape: Shape | null; lead: Side; t0: number; first: Attack; second: Attack | null; at: number; gap: number; begun: boolean; lifted: boolean; from: { x: number; z: number }; stops: number }

export class BothHands implements Mind {
  readonly look: Shown = { stance: 'rest' }; readonly dogged = true; readonly looms = 6; /** no blade of his moves her feet (src/moves/moves.ts) */ readonly rooted = true; readonly swivel = BOTH.turns;
  phase: 'rests' | 'strikes' | 'open' | 'back' | 'waits' | 'over' = 'rests';
  /** cuts so far; runs so far; how often the other hand was stopped, and how often it found him */ cuts = 0; runs = 0; stops = 0; landed = 0;
  /** Unanswered cuts in this stage, for the tip beside the fight. */
  denied = 0;
  /** what is on its way; the pair before it */ going: Going | null = null; readonly past: { shape: Shape | null; lead: Side; gap: number }[] = [];
  private t = 0; private rest = 1.6; private openTo = -9; private got = 0; private gotAt = -9; private lie = 0; private quiet = 0; private left = 0; private before: 'across' | 'back' | 'rising' = 'back'; private stride = 0; private held = false; /** he was cut in the pair that has just been: in a run it is the last one that counts */ private cutHim = false;
  constructor(readonly f: Foe, private readonly b: Grip, readonly id: StageId, private readonly tells: (e: BothEvent) => void) { }
  get stage(): Stage { return STAGES[this.id]; }
  private get now(): number { return this.f.fight.time; }
  /** both blades are before her, and it is his turn */
  get open(): boolean { return this.openTo > this.now; }
  /** The blades can still be crossed when he has used up his cuts. */
  get canCut(): boolean { return this.open && this.got < (this.id === 'gap' ? 1 : BOTH.cuts) && this.now - this.gotAt >= BOTH.apart && this.cuts < this.stage.needs; }
  /** Keep the longer line true even if the box shows it several blows later. */
  private guard(): Weak {
    if (this.phase === 'over') return { word: 'Guard closed', line: 'She has drawn back her guard.' };
    const g = this.going;
    if (this.id === 'gap') {
      const word = this.phase === 'back' ? 'Too soon' : this.phase === 'waits' ? 'Guard closed' : g ? 'Point rising' : 'Guard up';
      return { word, line: 'Watch the water. Stand still and parry the rising point.' };
    }
    const word = g?.shape === 'cross' ? 'Both rising' : g?.stops || g?.lifted ? 'Second blade' : g ? 'Blade rising' : 'Guard up';
    return { word, line: 'Parry the pair. Dash back if both points lift together.' };
  }
  get winded(): boolean { return this.open; }
  /** which hand is up, and since when (s); for whoever draws her */
  up(side: Side): number { const g = this.going; if (!g) return -1; const t = this.now - g.t0; if (g.shape === 'cross') return t; if (side === g.lead) return t; return g.second && t >= g.gap ? t - g.gap : -1; }
  private get him(): { x: number; z: number; d: number } { const h = this.f.fight.hero.pos, p = this.f.pos, x = h.x - p.x, z = h.z - p.z, d = Math.hypot(x, z) || 1; return { x: x / d, z: z / d, d }; }
  private to(phase: BothHands['phase']): void { this.phase = phase; this.t = 0; }
  private begins(shape: Shape | null, first: Attack, second: Attack | null, lead: Side, gap: number): void {
    const { f, now } = this, at = now + first.wind; this.going = { shape, lead, t0: now, first, second, at, gap, begun: true, lifted: false, from: { x: f.fight.hero.pos.x, z: f.fight.hero.pos.z }, stops: 0 }; this.past.push({ shape, lead, gap }); this.b.enter('fight'); f.begin(first, at); this.to('strikes'); this.tells({ type: 'lifts', side: lead, first: true, shape }); if (shape === 'cross') this.tells({ type: 'lifts', side: lead === 'right' ? 'left' : 'right', first: true, shape });
  }
  private opens(secs: number): void { this.going = null; this.openTo = this.now + secs; this.got = 0; this.to('open'); this.tells({ type: 'open', secs }); }
  private downs(): void { for (const side of ['right', 'left'] as const) this.tells({ type: 'rests', side }); }
  private next(): void {
    const { stage, f } = this, { rng } = f.fight; if (this.id === 'gap') { const id = (this.before = this.before === 'across' ? 'back' : this.before === 'back' && this.him.d < 2.4 ? 'rising' : 'across'); this.begins(null, { ...STROKES[id], wind: BOTH.wind * 0.8 }, null, 'right', 0); return; }
    if (this.left === 0) this.left = stage.runs[this.cuts * 2 >= stage.needs ? 1 : 0]; const last = this.left === 1, long = stage.runs[1] > 1 && this.id === 'runs';
    // (in a run the last pair is always the one that crosses, and none before it is. In single pairs each shape comes in its turn, and then as it likes)
    const n = this.past.length, shape: Shape = long ? (last ? 'cross' : rng.next() < 0.5 ? 'high' : 'breath') : n < 3 && this.id === 'pairs' ? (['high', 'breath', 'cross'] as const)[n]! : rng.next() < 0.36 ? 'cross' : rng.next() < 0.5 ? 'high' : 'breath', [a, c] = PAIRS[shape]; this.begins(shape, a, c, stage.leads, stage.gap);
  }
  /** he has gone past her left shoulder, where in four fights there was nothing */
  private get beside(): boolean { const { f } = this, { x, z, d } = this.him, at = angDiff(f.facing, Math.atan2(x, z)); return d < 2.9 && at > TAU * 0.14 && at < TAU * 0.45; }
  private other(): void { this.quiet = 0; this.b.drop(); this.b.enter('fight'); this.begins(null, BLOWS.other, null, 'left', 0); }

  tick(): void {
    const { f, going: g, now, stage } = this, { fighter } = f.fight; this.t += DT; this.quiet += DT; if (this.phase === 'over') return;
    this.look.stance = this.phase === 'open' ? 'spent' : 'rest';
    if (this.phase === 'waits') { this.lie = fighter.floored ? 0 : this.lie + DT; if (this.lie > BOTH.stands) { this.to('rests'); this.rest = 0.8; } return; }
    if (this.phase === 'open') { if (!this.open) { if (this.cuts >= stage.needs) { this.over(); return; } this.downs(); this.rest = stage.rests[0] + (stage.rests[1] - stage.rests[0]) * f.fight.rng.next(); this.runs++; this.left = 0; this.to('rests'); } return; }
    if (this.id === 'gap' && this.phase !== 'back' && g?.first !== BLOWS.other && !(g && g.at - now < 0.12 && g.at > now) && !fighter.floored && (this.beside || (this.quiet > BOTH.anyway && this.him.d < 2.8))) { this.other(); return; }
    if (this.phase === 'back') { if (this.t > 0.3) this.opens(BOTH.stopped - 0.3); return; }
    if (!g) return;
    // (a stop holds both of them still for a moment, and what was on its way moves on by that much)
    if (f.act && !f.act.tell.struck) g.at = f.act.tell.strikeAt;
    if (g.second && !g.lifted && now >= g.t0 + g.gap) { g.lifted = true; this.tells({ type: 'lifts', side: g.lead === 'right' ? 'left' : 'right', first: false, shape: g.shape }); }
    // (the second begins when the first is over, and lands when it was always going to)
    if (g.second && g.begun && now >= g.at + LIVE + DT) { const a = g.second; g.second = null; g.at += g.gap; g.gap = 0; this.b.drop(); this.b.enter('fight'); f.begin({ ...a, wind: Math.max(0.12, g.at - now) }, g.at); return; }
    if (!g.second && now >= g.at + LIVE + DT && !(f.act && !f.act.tell.struck)) this.ends();
  }
  private ends(): void {
    const g = this.going!, { stage } = this; if (this.id === 'gap') { this.going = null; this.downs(); this.rest = stage.rests[0] + (stage.rests[1] - stage.rests[0]) * this.f.fight.rng.next(); this.to('rests'); return; }
    if (--this.left > 0) { this.cutHim = this.held = false; this.going = null; this.rest = stage.between; this.to('rests'); return; } if (this.cutHim) { this.cutHim = this.held = false; this.going = null; this.downs(); this.rest = stage.rests[1]; this.runs++; this.to('rests'); return; } this.opens(this.held ? BOTH.wrapped : g.shape === 'cross' ? BOTH.crossed : BOTH.open); this.held = false;
  }
  fight(): boolean {
    const { b, f } = this, { x, z, d } = this.him; if (this.phase === 'over' || this.phase === 'waits') { b.face(f.fight.hero.pos, 2); return true; } if (this.phase === 'open') { b.face(f.fight.hero.pos, 0.8); return true; } b.face(f.fight.hero.pos, this.id === 'gap' ? BOTH.turns * 0.8 : BOTH.turns);
    if (this.phase !== 'rests') return true; if (d > BOTH.keeps) b.step(x, z, Math.min(BOTH.walks, 0.8 + (d - BOTH.keeps) * 3)); const off = Math.abs(angDiff(f.facing, Math.atan2(x, z)));
    if (this.t >= this.rest && d < 3.3 && off < 0.45 && !f.fight.fighter.floored) this.next(); return true;
  }
  during(act: Act, left: number): void { if (left > 0.32) { this.stride = clamp(this.him.d - NEAR, 0, STEPS[act.a.id] ?? 0); return; } const { f, b, stride } = this, pace = stride > 0.05 && left > 0 ? strideIn(stride, left, act.a.wind) : 0; b.shove(Math.sin(f.facing) * pace, Math.cos(f.facing) * pace); }
  strike(act: Act): boolean {
    const { f, going: g, stage } = this, { fighter, hero } = f.fight, other = act.a.id === 'other', mul = ((stage.share) * fighter.maxHp * 1000) / foeHit(f.level, fighter.level, 1000);
    const stood = act.a.id === 'sweep' && g && Math.hypot(hero.pos.x - g.from.x, hero.pos.z - g.from.z) < BOTH.dodger;
    if (!act.hit && !stood) { const had = fighter.hp; act.hit = this.b.sweep({ ...act.a, mul }, act.tell, f.pos, act.a.reach); if (act.hit && fighter.hp < had) { this.cutHim = true; if (other) this.lands(had); } }
    if (act.t >= LIVE) act.over = true; return true;
  }
  /** the flat of the blade: hard, and it cannot kill him */
  private lands(had: number): void { this.cutHim = false; const { fighter } = this.f.fight; fighter.hp = Math.min(had, Math.max(1, Math.round(fighter.maxHp * BOTH.sixth))); if (!fighter.floored) { fighter.act = null; fighter.floored = { t: 0, way: 'back' } as never; } this.going = null; this.lie = 0; this.quiet = 0; this.to('waits'); this.downs(); this.tells({ type: 'lands', n: ++this.landed }); }
  parried(): void {
    const g = this.going, { b } = this; b.drop(); b.enter('fight'); if (!g) return; g.stops++; if (g.first !== BLOWS.other) return;
    // the first time in five fights that she steps back
    this.going = null; const { f } = this, { x, z } = this.him; b.shove(-x * 3.2, -z * 3.2); void f; this.to('back'); this.tells({ type: 'stopped', n: ++this.stops });
  }
  // ---- what his lessons do to her now (src/moves/moves.ts, Taught)
  /** Asked once, as he presses the Wrap or the Turn: not while the other sword is still to come */
  mayHold(): boolean { return !this.going?.second; }
  /** the second of a pair, held: a full second. The first: that sword only, and the other one comes */
  wrapped(secs: number): void { const g = this.going; if (g && !g.second) { this.held = true; void secs; } }
  /** a cut that never comes draws a whole pair, at nothing */
  fooled(): void { if (this.phase === 'rests' && this.id !== 'gap') this.next(); }
  broken(): void { /* she has a second blow: only on the cross, where she is open anyway */ }
  drawn(): void { /* let go as they cross: that is an opening like any other */ }
  blow(b: Blow) {
    const { f, stage, now } = this;
    if (this.phase === 'over' || !this.open) {
      if (this.phase !== 'over') { this.denied++; f.fight.emit({ type: 'clang' }); }
      return { amount: 0, poise: 0, knock: 0, blocked: true, weak: this.guard() };
    }
    if (!this.canCut) return { amount: 0, poise: 0, knock: 0 }; void b;
    this.denied = 0;
    this.got++; this.gotAt = now; this.cuts++; const to = f.maxHp * (stage.from + ((stage.to - stage.from) * this.cuts) / stage.needs); this.tells({ type: 'cut', cuts: this.cuts }); return { amount: Math.max(1, f.hp - to), poise: 0, knock: 0 };
  }
  private over(): void { this.to('over'); this.going = null; this.b.drop(); this.b.enter('fight'); this.downs(); this.tells({ type: 'over' }); }
  last(): boolean { return true; }
  slips(): boolean { return false; }
}
export const zhenBoth = (id: StageId, tells: (e: BothEvent) => void = () => {}): OwnKind => ({
  id: 'zhen', family: 'zhen', name: 'Zhen', zh: '真', levels: [1, 20], outline: 'A long plum robe, a sword in each hand with its point in the water, and she does not move back.', asks: 'Watch the water.',
  hp: 30, poise: 1e6, speed: 3.2, keep: 2, radius: 0.34, height: 1.72, elite: true, strong: true, attacks: [...Object.values(BLOWS), ...Object.values(STROKES)], mind: (f: Foe, b: Grip) => new BothHands(f, b, id, tells),
} as unknown as OwnKind);
