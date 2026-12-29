// Zhen with one hand. Her left arm is tied behind her back, so her left is open; her sword covers the rest of her. The rules
// of that are `Guard` (guard.ts); here is how she fights with them.
//
// What is true of her in every fight, and what a player learns to read:
//   the point of her sword rests on the ground, and lifts before every blow, never for anything else;
//   nothing moves her back. She steps back only to give him room (`gives`): when he is on the floor, or has nowhere left to go;
//   for a moment after a blow of her own she comes round at half her speed.
//   she is never cut the same way twice running (`Path`): what worked last time she has an answer to, and the answer is
//   the next way in.
// What changes from fight to fight is `Way`: in the first nobody gets past the sword, in the second the open side is open.
import { angDiff, clamp, TAU } from '../core/rng';
import type { Attack } from '../foes/data';
import { strideIn, type Blow, type Foe } from '../foes/foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../foes/mind';
import { foeHit } from '../combat/balance';
import type { Weak } from '../combat/events';
import { Guard, ONE_HAND } from './guard';

const DT = 1 / 60;
export type Stroke = 'across' | 'back' | 'rising' | 'long' | 'round';
/** `share`: of his full health, when it lands */
/** how far she steps in to each, at most (m): never nearer him than `NEAR`, and never through him */
const STEPS: Readonly<Record<Stroke, number>> = { across: 0.6, back: 0.6, rising: 0.4, long: 1.9, round: 0 }, NEAR = 1.45;
export const STROKES: Readonly<Record<Stroke, Attack>> = {
  across: { id: 'across', name: 'Across', does: 'parry', strike: 'arc', from: [0, 3], wind: 0.5, recover: 0.35, cd: 0.1, mul: 1, reach: 2.9, arc: 120, knock: 5 },
  back: { id: 'back', name: 'And back', does: 'parry', strike: 'arc', from: [0, 3], wind: 0.5, recover: 0.35, cd: 0.1, mul: 1, reach: 2.9, arc: 120, knock: 5 },
  rising: { id: 'rising', name: 'Off the ground', does: 'parry', strike: 'arc', from: [0, 2.4], wind: 0.5, recover: 0.4, cd: 0.1, mul: 1, reach: 2.6, arc: 60, knock: 5 },
  /** she breathes out and her back heel lifts; then all of her is behind the point. No blade turns that: it has to be got out of the way of */
  long: { id: 'long', name: 'The long thrust', does: 'dodge', strike: 'arc', from: [2.6, 5.2], wind: 0.7, recover: 0.6, cd: 0.1, mul: 1, reach: 3.2, arc: 26, knock: 7, heavy: true },
  /** her answer to somebody who is on his way past her left: right round, low, the sword last */
  round: { id: 'round', name: 'Right round', strike: 'arc', from: [0, 3.4], wind: 0.5, recover: 0.5, cd: 0.1, mul: 1, reach: 2.4, arc: 360, knock: 6 },
};

/**
 * How he got past her sword.
 *   dash    past her left shoulder when she has finished. Next time she sweeps that side as he gets there
 *   sweep   he turned that sweep, or kept out of it, and her arm was across her. Next time she steps round with him
 *   thrust  past the long thrust, with all of her behind the point. Next time she keeps it to herself
 */
export type Path = 'dash' | 'sweep' | 'thrust';
/** the fight she is in */
export interface Way {
  /** she comes round with whoever goes for her left, and her sword is there first */
  arrives?: boolean;
  /** she stands and lets him come, and shows him so often what it would have meant */
  waits?: number;
  /** clean parries before she means it, and for how long she does (s) */
  asks?: number; means?: number;
  /** Nobody is stuck with her: he never swings, and she comes by herself after so long (s). But that she means it has to be earned: who turns no blow never sees it */
  comes?: number;
  /** clean cuts before it is over; none: it ends by the clock, on his first swing after the one and at the other whatever he does (s). It never ends while she means it: whoever has earned that has all of it */
  takes?: number; ends?: readonly [number, number];
  /** what a blow of hers takes of his full health; when she means it; and it never leaves him less than `least` */
  share: number; earnest: number; least: number;
  /** from one phrase to the next (s), more or less: and when she means it */
  rests: readonly [number, number];
  /** he got through: she stops, and they look at each other for so long (s). Her sword still turns what comes at it */
  looks: number;
  /** he keeps away from her for so long (s), and she comes to him, fast, and does not wait for the long thrust: she wants something of him */
  presses?: number;
  /** the most blows in a phrase, at first and later on. Between two of a phrase her point does not go back to the ground: when it does, she has finished */
  phrases: readonly [number, number];
  /** she says a thing in so many parts, at first and later on, and stands still between them with her point up: whoever takes that for the end of it meets the sword */
  parts: readonly [number, number];
  /** The third fight, at the gate. Nothing she learned in the second counts there, and what he has been taught works on her: the Wrap, the False Cut, the Break.
   *  `wall`: she stays where she stands and turns faster than he can run, but not towards what she can't see (`veiled`)
   *  `comes`: the long thrust twice, and after the second the sash pulls tight: her side is open for so long as `STRETCH`
   *  `last`: only a blow that has just gone through her guard counts */
  third?: 'wall' | 'comes' | 'last';
  /** The fourth, on the landing outside a sleeping child's door. Everything he was taught works on her, the Change and the Drop too.
   *  `softly` with the flat: the old reading, one cut for one opening. `bottles` with the flat still: what got him through last does not get him through again, as in
   *  the second fight. `edge` when she has stopped hiding how tired the arm is: whatever he does lands */
  fourth?: 'softly' | 'bottles' | 'edge';
  /** nobody may hear them: the blades slide, and never ring */ quiet?: boolean;
  /** one opening is one cut: for so long after it (s) her sword is back before her, whichever side he is on */ once?: number;
}
export const WAYS = {
  /** nothing works */
  first: { arrives: true, waits: 3, comes: 10, asks: 3, means: 20, ends: [60, 90], share: 0.09, earnest: 0.25, least: 0.1, rests: [1.5, 0.7], presses: 2, looks: 0, phrases: [1, 3], parts: [1, 1] },
  /** find the open side */
  second: { takes: 5, share: 0.15, earnest: 0.15, least: 0, rests: [2, 1.6], looks: 3.2, phrases: [2, 3], parts: [2, 3] },
  /** the third, in its three parts */
  wall: { third: 'wall', takes: 2, share: 0.11, earnest: 0.11, least: 0, rests: [1.7, 1.3], looks: 1.4, phrases: [1, 2], parts: [1, 1] },
  comes: { third: 'comes', takes: 3, share: 0.12, earnest: 0.12, least: 0, rests: [1.6, 1.3], looks: 2, presses: 3, phrases: [1, 2], parts: [1, 1] },
  last: { third: 'last', takes: 1, share: 0.12, earnest: 0.12, least: 0, rests: [1.4, 1.1], looks: 0, phrases: [1, 2], parts: [1, 1] },
  /** the fourth, in its three */
  softly: { fourth: 'softly', quiet: true, once: 1.2, takes: 3, share: 0.1, earnest: 0.1, least: 0, rests: [1.5, 1.3], looks: 1.4, presses: 3, phrases: [2, 3], parts: [2, 2] },
  bottles: { fourth: 'bottles', quiet: true, once: 1.2, takes: 3, share: 0.11, earnest: 0.11, least: 0, rests: [1.5, 1.2], looks: 1.4, presses: 3, phrases: [2, 3], parts: [2, 2] },
  edge: { fourth: 'edge', quiet: true, once: 0.9, takes: 4, share: 0.13, earnest: 0.13, least: 0, rests: [1.9, 1.6], looks: 1.2, presses: 3, phrases: [2, 3], parts: [1, 1] },
} as const satisfies Record<string, Way>;
export type WayId = keyof typeof WAYS;
/** s that her side is open when the sash has pulled tight; and how much faster she turns as a wall */
export const STRETCH = 1, TURNS = 2.4;
/** towards a door she cuts short: so much of a blow's reach and of its push is left. Her step in is as long as ever, so it still gets to him */
export const CAREFUL = { reach: 0.8, knock: 0.35 } as const;
/** in `bottles`: after so long without a cut she remembers only the last way he got through (s) */
export const FORGETS = 25;

/** what the fight says happened, for the voices, the camera and the scene after it */
export type DuelEvent =
  /** the flat of her blade came to rest on him: his neck, his wrist, his heart */
  | { type: 'touch'; n: number }
  /** she has shown him enough, and comes */
  | { type: 'comes' }
  /** the point has left the ground: a ring runs out from it over the water. Which blow it is: before `long`, 0.7 s ahead, she breathes out */
  | { type: 'lifts'; stroke: Stroke }
  /** he turned a blow of hers cleanly: the first, the second ... */
  | { type: 'clean'; n: number }
  /** she stops, and the sword rolls from flat to edge */
  | { type: 'rolls' }
  /** she means it now; and is done with that */
  | { type: 'means'; on: boolean }
  /** he went for her open side, and the sword was there first; or she has meant it for a while and he never tried (`tried`). Two lines are said on it, and it is not over before they are (`SAYS`) */
  | { type: 'left'; tried: boolean }
  /** he got through; so many are left */
  | { type: 'cut'; left: number; by: Path }
  /** they stand and look at each other, for so long (s): this is where somebody may say something */
  | { type: 'looks'; secs: number }
  /** at full stretch the sash pulls tight, and she looks down */
  | { type: 'pulls' }
  | { type: 'over' };

/** where her sword has gone to meet his: his side (+ her left), how high; and when */
export interface Met { side: number; at: number }
export type Phase = 'waits' | 'touch' | 'comes' | 'rolls' | 'over';

export class OneHand implements Mind {
  readonly look: Shown & { tip: number } = { stance: 'rest', tip: 0 };
  readonly dogged = true;
  /** she stands half turned, her right shoulder to him: her face and her chest are seen from her left (+1; combat/framing.ts) */
  readonly open = 1;
  readonly guard: Guard;
  phase: Phase; private phaseT = 0;
  met: Met = { side: 0, at: -9 };
  /** how often she has shown him; how many he has turned; how many got through */
  shown = 0; clean = 0; cuts = 0;
  /** her blows since the last he turned cleanly; how long she has been here (s); and whether she has made up her mind once */
  private missed = 0; private stood = 0; private decided = false;
  private gotAt = -9; private slow = 0; private meant = 0; private went = false; private wentAt = -99; private before: Stroke = 'back'; private rested = 0; private began = -1; private act: Act | null = null;
  constructor(readonly f: Foe, private readonly b: Grip, readonly way: Way, private readonly tells: (e: DuelEvent) => void) {
    this.guard = new Guard(() => f.fight.time);
    this.phase = way.waits ? 'waits' : 'comes';
    this.pause = way.looks;
    f.fight.on((e) => {
      if (e.type === 'hurt' && e.tell.foe === f) { if (way.asks && !this.decided) this.slow = Math.min(SLOWER[1], this.slow + SLOWER[0]); const { fighter } = f.fight, least = Math.ceil(fighter.maxHp * way.least); if (fighter.hp < least) fighter.hp = least; }
    }, f);
  }
  /** she means it */
  get earnest(): boolean { return this.meant > 0; }
  // On the car the lens faces the pair from one side. On a phone she is
  // visible beside him but outside the narrow cone measured from his feet.
  // Each blocked cut then restarts the director's blind-side wait. Count a
  // sword in front of him at arm's reach, keeping the normal warning.
  get looms(): number | undefined {
    if (!this.way.arrives) return;
    const { pos, fight } = this.f, h = fight.hero.pos;
    const yaw = Math.atan2(h.x - pos.x, h.z - pos.z);
    if (Math.abs(angDiff(fight.look.yaw, yaw)) < Math.PI / 3) return STROKES.across.from[1];
  }
  /** the sword goes from flat to edge, or she means it */
  private get turning(): boolean { return this.phase === 'rolls' || this.meant > 0; }
  /** how long this has gone on, from his first swing (s) */
  get lasted(): number { return this.began < 0 ? 0 : this.f.fight.time - this.began; }
  private goes(tried: boolean): void { this.went = true; this.wentAt = this.f.fight.time; this.tells({ type: 'left', tried }); }
  private get said(): boolean { return this.f.fight.time - this.wentAt > SAYS; }
  private decides(): void { this.decided = true; this.to('rolls'); this.tells({ type: 'rolls' }); }
  /** Until he has turned his three she makes it easier with each blow he does not turn: a sword he held up too soon is still there when hers comes */
  private helps(a: Act | null): void {
    const { fighter, time } = this.f.fight; if (!this.way.asks || this.decided || !a || a.tell.struck || a.a.heavy || fighter.parrying <= 0) return;
    const left = a.tell.strikeAt - time; if (left < Math.min(0.5, this.missed * HELPS)) fighter.parrying = Math.max(fighter.parrying, left + 0.04);
  }
  private to(phase: Phase): void { this.phase = phase; this.phaseT = 0; }
  private get him() { const h = this.f.fight.hero.pos, p = this.f.pos, x = h.x - p.x, z = h.z - p.z, d = Math.hypot(x, z) || 1; return { x: x / d, z: z / d, d }; }

  /** She sees his blow coming, and her sword is where it will land before it does: that is what it looks like to be better. Which side, and how long until his blade is there; null when none is on its way that she would meet */
  get coming(): { side: number; left: number } | null {
    const { f } = this, a = f.fight.fighter.act;
    if (!a || a.hit.size || this.phase === 'over' || this.him.d > a.move.reach + 1.2) return null;
    const left = a.move.wind + a.late - a.t, at = angDiff(f.facing, Math.atan2(this.him.x, this.him.z));
    return left > 0.12 || left < -0.05 || (!this.way.arrives && !this.guard.covers(f.facing, f.facing + at)) ? null : { side: clamp(at / (TAU / 4), -1, 1), left };
  }
  /** (stepping round with him, she has a foot to turn on) */
  get swivel(): number { if (this.way.third === 'wall') return this.veiled?.() ? 0 : ONE_HAND.turns * TURNS; return this.guard.rate * (this.f.fight.time - this.rounds < 0.6 ? 1.6 : 1); }
  /** the third fight: is there something between him and her eyes, or was there a moment ago? The mission knows that */
  veiled: (() => boolean) | null = null;
  /** the fourth: is there a door close behind him? Towards a door she never thrusts, and what she does is short. The mission knows that as well */
  careful: (() => boolean) | null = null;
  /** she remembers how he got through last */
  private get minds(): boolean { return !this.taught || this.way.fourth === 'bottles'; }
  /** what he has been taught works on her */
  get taught(): boolean { return !!(this.way.third || this.way.fourth); }
  /** her second long thrust is still to come */ private again = false; private doubled = false; /** blows since her last long thrust, turned or not */ private plain = 0;
  // ---- what his lessons do to her (src/moves/moves.ts, Taught), in the third fight and the fourth
  wrapped(secs: number): void { if (this.taught) this.guard.opened(secs); }
  fooled(): void { if (this.taught) this.guard.opened(0.5); }
  broken(): void { if (this.taught) this.guard.opened(0.5); }
  drawn(): void { if (this.taught && !this.f.act) this.guard.opened(0.4); }
  /** the second cut came out of his other hand: nothing on her hears of that by itself, so the mission says it (MoveEvent `did`, 'change') */
  changed(): void { if (this.way.fourth) this.guard.opened(0.4); }
  /** Something has made a noise: whatever she was about to do she leaves, and stands still for so long (s) */
  listens(secs: number): void { this.b.drop(); this.b.enter('fight'); this.gives(this.f.pos, secs); }
  tick(): void {
    this.watch();
    const { f, look } = this, a = f.act;
    this.phaseT += DT; this.stood += DT;
    if (this.phase === 'waits' && this.stood > (this.way.comes ?? Infinity)) { if (this.began < 0) this.began = f.fight.time; this.to('comes'); this.tells({ type: 'comes' }); }
    this.helps(a);
    if (a !== this.act) { this.act = a; if (a) { this.plain = a.a.id === 'long' ? 0 : this.plain + 1; } if (a) this.tells({ type: 'lifts', stroke: a.a.id as Stroke }); }
    const up = !!a && !a.tell.struck;
    look.tip = clamp(look.tip + (up || this.left > 0 ? DT / 0.12 : -DT / 0.3), 0, 1);
    look.stance = this.phase === 'touch' ? 'touch' : this.phase === 'rolls' ? 'roll' : 'rest';
    if (this.meant > 0 && (this.meant -= DT) <= 0) this.tells({ type: 'means', on: false });
    if (this.phase === 'touch' && this.phaseT > TOUCH) { if (this.shown >= this.way.waits!) { this.to('comes'); this.tells({ type: 'comes' }); } else this.to('waits'); }
    if (this.phase === 'rolls' && this.phaseT > ROLL) { this.to('comes'); this.meant = this.way.means!; this.tells({ type: 'means', on: true }); }
    // (between two of her phrases, with nothing on its way)
    if (this.way.arrives && !this.went && this.meant > 0 && this.meant < this.way.means! - 7 && !a && this.left === 0) this.goes(false);
    if (this.way.ends && this.phase !== 'over' && this.lasted > this.way.ends[1] && !this.turning && this.said) this.over();
  }
  fight(): boolean {
    const { b, guard, f, way } = this, { x, z, d } = this.him;
    b.face(f.fight.hero.pos, this.swivel);
    if (this.phase !== 'comes') return true;
    this.rested += DT;
    if (this.again && !f.act) { if (guard.ready && this.rested >= ONE_HAND.rest && Math.abs(angDiff(f.facing, Math.atan2(x, z))) < 0.5) { this.again = false; this.doubled = true; b.enter('fight'); f.begin(STROKES.long, f.fight.time + STROKES.long.wind); } return true; }
    if (this.waitsForHim()) { this.away = 0; return true; }
    this.away = d > FAR ? this.away + DT : 0;
    const off = Math.abs(angDiff(f.facing, Math.atan2(x, z)));
    // (`left`: what is still to come of this phrase)
    const rest = this.left > 0 && !this.still ? ONE_HAND.rest : this.pause;
    if (guard.ready && this.rested >= rest && off < 0.5) {
      const id = this.next(d);
      if (id && !this.decided && this.slow > 0) { b.enter('fight'); f.begin(STROKES[id], f.fight.time + STROKES[id].wind + this.slow); return true; }
      // (in the third fight and the fourth she thrusts from close by as well: he may not stand where it can't be asked for)
      if (id === 'long' && (way.third === 'comes' || way.fourth)) { b.enter('fight'); f.begin(STROKES.long, f.fight.time + STROKES.long.wind); return true; }
      if (id && id !== 'long' && this.careful?.()) { const { reach, knock } = STROKES[id]; b.enter('fight'); f.begin({ ...STROKES[id], reach: reach * CAREFUL.reach, knock: knock! * CAREFUL.knock }, f.fight.time + STROKES[id].wind); return true; }
      if (id && b.ask(id)) return true;
    }
    if (d > 2.2 && way.third !== 'wall') b.step(x, z, f.kind.speed * (this.after ? 2.2 : this.earnest ? 1.5 : 1));
    return true;
  }
  /** he has kept away for too long */
  private get after(): boolean { return this.away > (this.way.presses ?? Infinity); }
  /** later in the fight she says more at a time */
  private get late(): boolean { return this.earnest || this.cuts >= 2; }
  private left = 0;
  /** how many phrases she has finished */
  phrases = 0;
  /** how long he has kept away (s) */
  private away = 0;
  /** where she steps to, one place after the other, until when at the latest, and how long she stands there (s) */
  private room: { way: { x: number; z: number }[]; until: number; lingers: number; walks?: boolean } | null = null;
  /** She has made her point: whatever else was to come of this phrase does not, and she goes there and waits till he is up, and so long after that (s). Once she is there, a blow of his ends it */
  gives(to: { x: number; z: number }, secs: number): void { this.left = this.parts = 0; this.still = false; this.room = { way: [to], until: this.f.fight.time + secs, lingers: secs }; }
  /** She has finished a phrase, and goes round him or away from him, her eyes on him: the fight goes on somewhere else */
  get walking(): boolean { return !!this.room?.walks; }
  walks(way: { x: number; z: number }[], secs: number): void { this.left = this.parts = 0; this.still = false; this.room = { way, until: this.f.fight.time + secs, lingers: 0.35, walks: true }; }
  private waitsForHim(): boolean {
    const { room, f, b } = this, { fighter, time } = f.fight; if (!room) return false;
    if (room.way.length > 1 && Math.hypot(room.way[0].x - f.pos.x, room.way[0].z - f.pos.z) < 0.5) room.way.shift();
    const [to] = room.way, x = to.x - f.pos.x, z = to.z - f.pos.z, d = Math.hypot(x, z), last = room.way.length === 1;
    if (last && d < 0.3) room.until = Math.min(room.until, time + room.lingers);
    if (fighter.floored) room.until = Math.max(room.until, time + UP); else if ((fighter.act && last && d < 0.3) || time > room.until) { this.room = null; return false; }
    if (d > 0.15) b.step(x / d, z / d, f.kind.speed * 1.3);
    return true;
  }
  /** the parts still to come after this one; and she stands between two of them */
  private parts = 0; still = false;
  /** how long she stands after what is over now (s) */
  private pause = 0;
  private breathes(): void { this.pause = this.way.rests[this.late ? 1 : 0] * this.f.fight.rng.range(0.75, 1.3); }
  /** how he got through last; when her last sweep and her last long thrust landed */
  knows: Path | null = null; private swept = -9; private thrust = -9;
  /** On the landing, in `bottles`, she remembers the last two ways he got through, so that he needs all three he has learnt. With a door close behind him she thinks of the
   *  door and not of him; and nobody is kept for ever: after so long without a cut she remembers only the last (s) */
  private ways: Path[] = []; private learnt = 0; remembers(p: Path): void { this.ways = [...this.ways, p].slice(-2); this.learnt = this.f.fight.time; }
  private shuts(p: Path): boolean { if (this.way.fourth !== 'bottles') return this.knows === p; return !this.careful?.() && this.ways.slice(this.f.fight.time - this.learnt > FORGETS ? -1 : -2).includes(p); }
  /** he is on his way past her left: seen once in each dash */
  private dashing = false; private rounds = -9;
  private get path(): Path { const now = this.f.fight.time; return now - this.swept < AFTER ? 'sweep' : now - this.thrust < AFTER ? 'thrust' : 'dash'; }
  private watch(): void {
    const { f, guard } = this, { hero } = f.fight, { x, z, d } = this.him, on = hero.dodging >= 0;
    if (!on) { this.dashing = false; return; }
    if (this.dashing || d > 4 || this.phase !== 'comes' || this.way.arrives || !this.minds) return;
    // (to her left, and not away from her)
    const side = hero.vel.x * Math.cos(f.facing) - hero.vel.z * Math.sin(f.facing), away = hero.vel.x * x + hero.vel.z * z;
    if (side < 3 || away > 6) return;
    this.dashing = true;
    if (this.path === 'thrust' || (f.act && !f.act.tell.struck)) return; // (all of her is somewhere else)
    if (this.shuts('dash') && !(this.ways.length && this.shuts('sweep'))) { this.left = this.parts = 0; this.still = false; this.b.drop(); this.b.enter('fight'); f.begin(STROKES.round, f.fight.time + STROKES.round.wind); }
    else if (this.way.fourth === 'bottles' ? this.shuts('sweep') && !this.shuts('thrust') : this.knows === 'sweep') { this.left = this.parts = 0; this.still = false; this.rounds = f.fight.time; guard.woke(); }
  }
  private next(d: number): Stroke | null {
    // (stepped round once, she would have him at the end of her sword: what is left to him is the thrust)
    // (and it is the last thing she says; but nobody keeps her waiting for ever by walking backwards)
    // (no blade turns the long one: while he is still learning to turn hers, she comes nearer instead)
    const learns = !!this.way.asks && !this.decided && this.missed >= 2;
    const ends = this.left === 1 && this.parts === 0 && this.before !== 'long', kept = this.rested > 3.5 || this.after;
    if (this.careful?.()) return d > STROKES.across.from[1] ? null : this.before === 'across' ? 'back' : this.before === 'back' && d < 2.4 ? 'rising' : 'across';
    if ((this.way.third === 'comes' || (this.way.fourth && !(this.minds && this.shuts('thrust')))) && this.plain >= 2 && d >= 1.2 && d <= STROKES.long.from[1]) return 'long';
    if (!learns && (ends || kept) && !this.shuts('thrust') && d >= STROKES.long.from[0] && d <= STROKES.long.from[1] && (d > 3 || this.knows === 'sweep' || this.before !== 'long')) return 'long';
    if (d > STROKES.across.from[1]) return null;
    return this.before === 'across' ? 'back' : this.before === 'back' && d < 2.4 ? 'rising' : 'across';
  }
  /** her step in, along the way she faces: she has made up her mind how far when it begins */
  during(act: Act, left: number): void {
    if (left > 0.4) { this.stride = clamp(this.him.d - NEAR, 0, STEPS[act.a.id as Stroke]); return; }
    const { f, b, stride } = this, pace = stride > 0.05 && left > 0 ? strideIn(stride, left, act.a.wind) : 0;
    b.shove(Math.sin(f.facing) * pace, Math.cos(f.facing) * pace);
  }
  private stride = 0;
  strike(act: Act): boolean {
    const { f, way } = this;
    if (act.t <= 0) {
      this.guard.struck(); this.rested = 0; this.missed++; this.before = act.a.id as Stroke;
      if (act.a.id === 'round') { this.swept = f.fight.time; this.guard.opened(0.6); } else if (act.a.id === 'long') this.thrust = f.fight.time;
      const { phrases } = way;
      // (the thrust ends one: she has nothing left to follow it with)
      const n = this.late ? 1 : 0, some = () => 1 + Math.floor(f.fight.rng.range(0, phrases[n]));
      if (this.left === 0) { this.left = some(); this.parts = way.parts[n] - 1; }
      this.still = false; this.left--;
      if (act.a.id === 'long' || act.a.id === 'round') this.left = this.parts = 0;
      else if (!this.left && this.parts > 0) { this.parts--; this.left = some(); this.still = true; }
      if (!this.left || this.still) this.breathes();
      if (!this.left) this.phrases++;
      if (way.third === 'comes' && act.a.id === 'long') { if (this.doubled) { this.doubled = false; this.guard.opened(STRETCH); this.tells({ type: 'pulls' }); } else this.again = true; }
    }
    // (a share of his health, whatever his level: it is the same fight for everybody)
    const { fighter } = f.fight, mul = ((this.earnest ? way.earnest : way.share) * fighter.maxHp * 1000) / foeHit(f.level, fighter.level, 1000);
    if (!act.hit) act.hit = this.b.sweep({ ...act.a, mul }, act.tell, f.pos, act.a.reach);
    if (act.t >= LIVE) act.over = true;
    return true;
  }
  parried(near: boolean): void {
    if (!near) return;
    // (it turns her sword, not her: she is as long coming round as after any blow, and no longer)
    if (this.f.fight.time - this.swept < 0.2) this.guard.opened(0.7);
    this.b.drop(); this.b.enter('fight'); this.guard.struck(); this.rested = 0;
    if (!this.way.asks || this.phase !== 'comes' || this.earnest) return;
    this.tells({ type: 'clean', n: ++this.clean });
    this.missed = 0; if (this.clean >= this.way.asks && !this.decided) this.decides();
  }
  private stopped() {
    const stop = { amount: 0, poise: 0, knock: 0, blocked: true };
    if (!this.way.arrives) return stop;
    const act = this.f.act;
    const weak: Weak = this.phase === 'over' ? { word: 'Blades locked', line: 'The blades lock.' }
      : act?.a.heavy && !act.tell.struck ? { word: 'Long thrust', way: 'dodge', line: 'Dodge across her thrust.' }
      : { word: 'Sword guard', way: 'parry', line: 'Watch the point. Parry her short cuts.' };
    return { ...stop, weak };
  }
  blow(b: Blow) {
    const { f, guard, way, met } = this, from = Math.atan2(-b.dx, -b.dz), at = angDiff(f.facing, from), round = f.act?.a.id === 'round' && !f.act.tell.struck && f.act.tell.strikeAt - f.fight.time < 0.2, over = this.taught ? (way.third === 'last' ? !guard.held : way.fourth ? f.fight.time - this.gotAt < (way.once ?? 0) || (!guard.held && /* (her sword is before her, not over her head) */ !b.drop && (guard.covers(f.facing, from) || (this.minds && this.shuts(this.path)))) : guard.covers(f.facing, from)) : round || guard.covers(f.facing, from) || this.path === this.knows;
    if (this.began < 0) this.began = f.fight.time;
    if (this.phase === 'over') return this.stopped();
    if (!over && !way.arrives) return { knock: 0, poise: 0 };
    met.side = clamp(at / (TAU / 4), -1, 1); met.at = f.fight.time;
    if (!over && way.arrives) { f.facing = from; if (!this.went) this.goes(true); }
    if (!way.quiet) f.fight.emit({ type: 'clang' });
    if (way.ends && !this.turning && this.lasted > way.ends[0] && this.said) this.over();
    else if (this.phase === 'waits') {
      this.to('touch'); f.fight.fighter.step(f.facing, 0.02, TOUCH - 0.1);
      this.tells({ type: 'touch', n: ++this.shown });
    }
    return this.stopped();
  }
  struck(_b: Blow, blocked: boolean): void {
    if (blocked) return;
    this.cuts++; this.gotAt = this.f.fight.time;
    this.knows = this.path; if (this.way.fourth === 'bottles') this.remembers(this.knows);
    this.again = this.doubled = false; this.guard.woke(); this.left = this.parts = 0; this.still = false; // (she knows where he is now)
    const left = (this.way.takes ?? Infinity) - this.cuts;
    this.tells({ type: 'cut', left, by: this.knows });
    if (left <= 0) return this.over();
    if (this.way.looks) { this.rested = 0; this.pause = this.way.looks * this.f.fight.rng.range(0.8, 1.2); this.tells({ type: 'looks', secs: this.pause }); }
  }
  private over(): void { if (this.meant > 0) this.tells({ type: 'means', on: false }); this.to('over'); this.meant = 0; this.b.drop(); quits(this.f); this.tells({ type: 'over' }); }
  last(): boolean { return true; }
  out(): void { this.b.face(this.f.fight.hero.pos, 3); this.b.move(); }
  slips(): boolean { return false; }
}
/** the flat of the blade rests on him so long; and the sword goes from flat to edge in this (s) */
export const TOUCH = 0.9, ROLL = 1.5;
/** Until he has earned it that she means it: with each blow that hits him her point lifts so much sooner before the next, at most so much (s). Slow hands get there too */
const SLOWER = [0.05, 0.3] as const;
/** what is said when he goes for her left takes so long (s) */
const SAYS = 5;
/** with each blow he did not turn, a sword held up too soon counts for so much longer (s) */
const HELPS = 0.08;
/** he keeps away: further from her than this (m). And once he is up again she gives him so long (s) */
const FAR = 2.8, UP = 0.8;
/** for so long after a sweep or a thrust of hers, a cut that lands got in by it (s) */
const AFTER = 0.95;
/** a blow is live for so long after it lands (s) */
const LIVE = 0.05;

export const zhenOneHand = (way: Way, tells: (e: DuelEvent) => void = () => {}): OwnKind => ({
  id: 'zhen', family: 'zhen', name: 'Zhen', zh: '真', levels: [1, 18], outline: 'A long plum robe, one sword with its point on the ground, and she does not move back.', asks: 'Watch the point of her sword.',
  // (nothing here runs out but her patience: how much she takes is `Way.takes`)
  hp: 1e5, poise: 1e6, speed: 2.2, keep: 2, radius: 0.34, height: 1.72, elite: true, strong: true,
  attacks: Object.values(STROKES), mind: (f: Foe, b: Grip) => new OneHand(f, b, way, tells),
} as unknown as OwnKind);
