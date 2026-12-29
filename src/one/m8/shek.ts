// Brother Shek (missions/m06-m10.md, M8, part 3): the rules of his fight, with no renderer. He has the canvas strap he lowers coffins with, five
// metres of it. Wet canvas grips and dry canvas slides, and every throw dries it a little: that is all there is to know, and one can see it.
//   One    he throws low for the ankles and high for the blade. A high one that is wet winds round the sword: pull back and it is gone, across the
//          yard; go with it and it comes loose. The fourth throw is dry and slides off, and then he walks to the trough. He does not hurry.
//   Two    the pipe is cut and the water runs away. What he soaks now is the last, and good for six throws, all of them high. Block it, and the heavy button
//          turns the sword WITH the strap, and it is he who can't let go: the Wrap. Nothing else gets near him. If all six are wasted he finds one more bucket.
//   Three  a coil comes down burning, and the strap comes out of the ash. One Wrap ends it.
//
//   const shek = new ShekFight(fight, { tries, trough, pipe, spots });     shek.tick() once a tick, after the fight's own;  shek.state: 'on', 'won', 'lost'
import type { Nav } from '../../foes/nav';
import type { Look } from '../../actors/mover';
import type { Tell } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import type { FightControls } from '../../combat/fighter';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import type { Attack } from '../../foes/data';
import type { Blow, Foe } from '../../foes/foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../../foes/mind';
import { Less } from '../../kit/less';
import { M } from '../../metrics';
import { WRAP } from '../../moves/arts/wrap';
import type { MoveLayer } from '../../moves/layer';
import { Moves } from '../../moves/moves';

const DT = M.tick;
export const SHEK = {
  /** the strap (m) */ strap: 5,
  /** throws that one soaking is good for: in the first part, and the last of the water; the throw after them slides */ soaks: [3, 6, 6],
  /** his wrist has turned so long before it comes (s), which is what one reads; and the whole warning of each part */ wrist: 0.6, wind: [1.15, 1.05, 1.35],
  /** he looks down at his hands for so long (s): after a throw, and after one that slid off dry */ tight: 0.85, slid: 2.3,
  /** his breath between two throws (s) */ breath: [0.7, 0.55, 1.1],
  /** he walks (m/s), always as if he had time; so long he stands at the trough (s) */ pace: 1.7, dips: 1.5,
  /** the strap is round the sword for so long (s) before he pulls by himself: turned aside in time, and taken unawares */ winds: { met: 1.5, taken: 1.4 },
  /** so long back and it is gone, so long towards him and it comes loose (s of a pushed stick) */ pulls: 0.22, goes: 0.35,
  /** Wrapped he stumbles so near (m), and is open for so long (s); it costs him this by itself (share of his health) */ near: 1.45, open: 2.5, wrench: 0.05,
  /** what a cut does to him: while he is open, on his way to the trough and at it, and while he holds the strap between his hands */ soft: 1.15, walks: 0.7, held: 0.16,
  /** no nearer than this (m) for longer than this (s), or he puts his shoulder to it */ crowd: { near: 1.7, secs: 1.1 },
  /** Once the pipe is cut, after so many throws for the blade he sweeps for the ankles and comes along behind the strap (m/s, for so long at most): jump, then dodge. Whoever is not there any more
   *  when his shoulder comes has him open for so long (s) */ comes: { after: 2, pace: 6.5, secs: 1.1, near: 1.7, past: 1.5 },
  /** the first Wrap: the game goes at this pace for so long (s) */ lesson: { k: 0.33, secs: 0.34 },
  /** Nobody has shown him the Wrap before this yard, so the fight does. Until he has done it once a throw for the blade comes so much slower, winds round the sword whether it was up in time or not, holds it for so long (s)
   *  and then lets go by itself; and he has to pull at it, or go with it, for so long before that counts (s) */ first: { wind: 1.7, holds: 4, moves: 1 },
  /** lost to him never, once, twice: so much of his blows is left, and so much longer is everything he has to read */ eases: [1, 0.72, 0.5], waits: [1, 1.12, 1.25],
} as const;
const THIRD = 1 / 3;
/** a thumb that stays down so long means the heavy button (s): one button is both there (moves/arts/wrap.ts) */
const THUMB = 0.16;

/** `does`: what one does against it. The sign over his head says it (mmo/hud/target.ts); the blow's name alone taught nobody to jump */
type Answered = Attack & { readonly does: 'jump' | 'parry' | 'dodge' };
const throws = (id: string, name: string, o: Partial<Attack> & Pick<Answered, 'does'>): Answered => ({ id, name, strike: 'arc', from: [0, SHEK.strap + 0.2], wind: 1, recover: 0.35, cd: 0.1, mul: 0.7, reach: SHEK.strap, arc: 26, lock: 0.22, ...o });
export const BLOWS = {
  low: throws('low', 'For the ankles', { does: 'jump', low: true, mul: 0.9, knock: 3 }), high: throws('high', 'For the blade', { does: 'parry', mul: 1, knock: 4 }),
  shoulder: throws('shoulder', 'His shoulder', { does: 'dodge', from: [0, 1.9], wind: 0.75, recover: 0.6, mul: 0.6, reach: 1.9, arc: 130, knock: 8 }),
} as const;

export type ShekEvent =
  /** his wrist has turned; the strap flies; it is at full stretch */ | { type: 'wrist' | 'throw' | 'tight'; high: boolean; wet: boolean }
  /** at the trough, in the bucket; dry, it slid off; round the sword; he turned with it; it is gone; it came loose */ | { type: 'soak' | 'bucket' | 'slides' | 'wound' | 'wrapped' | 'torn' | 'loose' }
  /** the pipe is cut; the coil comes down */ | { type: 'pipe' | 'cord' | 'won' };
export interface ShekSetup {
  /** how often he has lost to him */ tries?: number; level?: number;
  /** where he stands at first; the trough (he stands before it), the pipe that feeds it; and where in the yard a sword may come down */ at: Vec; trough: Vec; pipe: Vec; spots: readonly Vec[];
  on?: (e: ShekEvent) => void; /** the yard's own ways, where the city knows none */ nav?: Nav | null;
}
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
const pick = <T>(a: readonly T[], i: number): T => a[Math.min(i, a.length - 1)];
const kindOf = (o: Partial<OwnKind>): OwnKind => ({ family: 'cutoff', zh: '', levels: [1, 20], outline: '', asks: '', speed: SHEK.pace, keep: 4, poise: 999, radius: 0.4, height: 1.78, elite: true, attacks: [], hp: 16, ...o }) as OwnKind;

export class ShekMind implements Mind {
  readonly look: Shown & { /** 1 soaked, 0 white */ wet: number; /** his wrist: 1 up, -1 down, 0 neither */ wrist: number } = { stance: 'holds', k: 0, wet: 1, wrist: 0 };
  readonly dogged = true; readonly stays = true;
  /** throws that this soaking is still good for */ left: number = SHEK.soaks[0];
  /** while he is led and does not fight: how he stands, how wet it is, and where he goes, at so many m/s */ acts: { stance: string; wet: number; at?: Vec; pace?: number; face?: Vec } | null = null;
  /** s he is open for */ open = 0; /** s left at the trough; -1: on his way there */ dips = 0;
  /** s that he runs behind his strap for; s that he is past him for */ private runs = 0; private past = 0; private follows = false; private highs = 0;
  private wait = 1; private crowd = 0; private n = 0; private saw: Act | null = null; private turned = false; private flew = false;
  constructor(readonly f: Foe, readonly b: Grip, readonly w: ShekFight) {}
  private get far(): number { return flat(this.f.pos, this.f.fight.hero.pos); }
  get swivel(): number { return 5; }
  get walking(): boolean { return this.dips !== 0; }

  tick(): void {
    const { f, b, w, look } = this, { act } = f;
    if (this.acts) { look.stance = this.acts.stance; look.wrist = 0; look.wet += (this.acts.wet - look.wet) * Math.min(1, DT * 3); return; }
    if (f.st === 'broken' || f.st === 'stagger' || f.st === 'down') { if (this.open <= 0) b.enter('fight'); }
    this.open = Math.max(0, this.open - DT); this.past = Math.max(0, this.past - DT);
    this.crowd = this.far < SHEK.crowd.near && !this.open ? this.crowd + DT : Math.max(0, this.crowd - 2 * DT);
    if (act !== this.saw) {
      const was = this.saw; this.saw = act; this.turned = this.flew = false; look.wrist = 0;
      if (was?.tell.struck && was.a.id !== 'shoulder' && !w.wound) this.after();
      if (was?.a.id === 'shoulder') { /* (always: whoever stood too near and got out of its way has earned his cuts) */ if (was.tell.struck) { this.crowd = 0; this.open = this.past = SHEK.comes.past; } }
    }
    const soak = pick(SHEK.soaks, w.stage - 1); /* (as long as it still grips it is dark: white means that it slides, and nothing else) */ look.wet += ((this.left > 0 ? 0.62 + 0.38 * clamp(this.left / soak, 0, 1) : 0) - look.wet) * Math.min(1, DT * 4);
    look.stance = w.wound ? 'taut' : w.wrapped > 0 ? 'caught' : this.open > 0 ? 'hands' : this.dips > 0 ? 'soaks' : this.dips < 0 ? 'walks' : 'holds';
  }
  /** a throw is out: one less in the canvas, and he looks at his hands */
  after(): void {
    const dry = this.left <= 0; this.left--; if (this.follows && !dry) { this.follows = false; this.runs = SHEK.comes.secs; return; } this.follows = false; this.open = Math.max(this.open, dry ? SHEK.slid : SHEK.tight); this.wait = pick(SHEK.breath, this.w.stage - 1);
    if (dry) { this.dips = -1; this.w.tell({ type: 'slides' }); }
  }
  /** the strap is off the sword, one way or another: that throw is over */
  frees(): void { this.b.drop(); this.b.enter('fight'); this.saw = null; this.look.wrist = 0; this.after(); }
  /** Straight to the water, whoever is in the way */
  soaks(): void { this.dips = -1; this.open = this.runs = 0; this.follows = false; }
  fight(): boolean {
    const { f, b, w } = this, h = f.fight.hero.pos;
    if (this.acts) { const { at, pace = 1.35, face } = this.acts, d = at ? flat(at, f.pos) : 0; if (at && d > 0.04) { b.face(at, 6); b.step((at.x - f.pos.x) / d, (at.z - f.pos.z) / d, Math.min(pace, d * 30)); } else if (face) b.face(face, 5); return true; }
    if (w.state !== 'on' || w.wound || w.wrapped > 0) {
      // (he can't let go, so he comes along)
      const d = this.far; b.face(h, 6); if (w.wrapped > SHEK.open - 1 && d > SHEK.near) b.step((h.x - f.pos.x) / d, (h.z - f.pos.z) / d, Math.min(8, (d - SHEK.near) * 9)); return true;
    }
    if (this.open > 0) { b.face(h, 1); return true; }
    if (this.dips !== 0) {
      const { trough } = w.o, d = flat(f.pos, trough);
      if (this.dips < 0) { if (d > 0.35) { b.face(trough, 6); if (!b.go(trough, SHEK.pace)) b.step((trough.x - f.pos.x) / d, (trough.z - f.pos.z) / d, SHEK.pace); return true; } this.dips = SHEK.dips; w.tell({ type: w.stage === 2 && w.dipped ? 'bucket' : 'soak' }); }
      if ((this.dips = Math.max(0, this.dips - DT)) > 0) return true;
      this.left = pick(SHEK.soaks, w.stage - 1); w.dipped = true; this.wait = 0.5;
    }
    b.face(h, 5); const d = this.far;
    if (this.runs > 0) {
      this.runs -= DT; if (d < SHEK.comes.near) { if (b.ask('shoulder')) this.runs = 0; return true; }
      b.step((h.x - f.pos.x) / d, (h.z - f.pos.z) / d, SHEK.comes.pace); if (this.runs <= 0) this.wait = 0.4; return true;
    }
    if (this.crowd > SHEK.crowd.secs && b.ask('shoulder')) { this.crowd = 0; return true; }
    if (d > SHEK.strap - 0.5) { /* (there are corners no way of the yard leads into: then straight at him, or whoever stands there is left alone for good) */ if (!b.go(h, SHEK.pace)) b.step((h.x - f.pos.x) / d, (h.z - f.pos.z) / d, SHEK.pace); return true; }
    if ((this.wait -= DT) > 0) return true;
    // (for the blade only while there is one; after two of a kind the other one comes)
    let high = w.stage > 1 ? w.less.armed || this.n++ % 2 === 0 : w.less.armed && this.next();
    if (w.stage > 1 && w.less.armed && this.left > 0 && this.highs >= SHEK.comes.after) { high = false; this.follows = true; } this.highs = high ? this.highs + 1 : 0;
    b.ask(high ? 'high' : 'low', { far: true }); return true;
  }
  /** what he threw, high or low */ private readonly kinds: boolean[] = [];
  private next(): boolean { const [a, b] = this.kinds.slice(-2), high = this.kinds.length === 0 ? true : a === b && this.kinds.length > 1 ? !a : this.f.fight.rng.next() < 0.5; this.pending = high; return high; }
  private pending: boolean | null = null;
  during(act: Act, left: number): void {
    if (act.a.id === 'shoulder') return; const high = act.a.id === 'high';
    if (this.pending !== null) { this.kinds.push(this.pending); this.pending = null; }
    if (!this.turned && left <= SHEK.wrist * this.w.waits) { this.turned = true; this.look.wrist = high ? 1 : -1; this.w.tell({ type: 'wrist', high, wet: this.left > 0 }); }
    this.look.k = 1 - clamp(left / Math.max(0.01, act.tell.strikeAt - act.tell.t0), 0, 1);
  }
  strike(act: Act): boolean {
    if (!this.flew && act.a.id !== 'shoulder') { this.flew = true; const high = act.a.id === 'high', wet = this.left > 0; this.w.tell({ type: 'throw', high, wet }); this.w.tell({ type: 'tight', high, wet }); }
    return false;
  }
  /** a low one or a dry one, turned aside: he stands there a little longer */
  parried(near: boolean): void { if (near) this.open = Math.max(this.open, SHEK.tight + 0.5); }
  blow(b: Blow) {
    const { w } = this, soft = w.wrapped > 0 || this.open > 0 || this.past > 0, share = soft ? SHEK.soft : this.dips !== 0 ? SHEK.walks : SHEK.held;
    // (with the last of the water he keeps the strap between them, and looks at nothing but the sword: only the Wrap opens him, and his own run past whoever is gone)
    const k = w.stage >= 2 && w.wrapped <= 0 && this.past <= 0 ? Math.min(share, SHEK.held) : share;
    // (what can cost him nothing shows no number: the pipe has to go first, and at the very end only the Wrap is left)
    if (w.spent) return { amount: 0, poise: 0, knock: 0, blocked: true, weak: w.dries ? WET : WRAPS };
    return { amount: b.amount * k * (b.bolt ? 0.5 : 1), poise: 0, knock: 0, blocked: k <= SHEK.held, ...(k <= SHEK.held && { weak: w.stage > 1 ? WRAPS : HELD }) };
  }
  slips(): boolean { return false; }
  /** he does not die of it: he sits down on the edge of the trough */
  last(): boolean { return true; }
}

/** what the box at the bottom says after three such cuts in a row (src/play/weak-cuts.ts) */
const HELD = { word: 'Blocked', line: 'The strap stops your blade. Cut after a throw, while he looks at his hands.' }, WET = { word: 'Blocked', line: 'Water keeps his strap alive. Cut the pipe by the trough.' }, WRAPS = { word: 'Blocked', line: 'Only his own strap opens him now. Block a throw, then turn with a heavy blow.' };
/** Between his buttons and his moves: the strap round his sword, and what he does about it */
class Strap implements MoveLayer {
  readonly own: Moves;
  constructor(readonly w: ShekFight, readonly inner: MoveLayer | null) { this.own = new Moves(w.fight, { does: () => false }); }
  hands(c: FightControls, look: Look): FightControls {
    const { w } = this, u = w.wound; if (!u) return this.inner?.hands(c, look) ?? c;
    const l = Math.hypot(c.move.x, c.move.y), s = Math.sin(look.yaw), k = Math.cos(look.yaw), h = w.fight.hero.pos, d = flat(w.foe.pos, h) || 1;
    const x = (w.foe.pos.x - h.x) / d, z = (w.foe.pos.z - h.z) / d, to = l > 0.3 ? ((-s * c.move.y + k * c.move.x) * x + (-k * c.move.y - s * c.move.x) * z) / l : 0;
    // (a stick that was held back already when it came is no pull: he has to let go of it once, or go on for longer)
    if (to < -0.4) u.back += DT * (u.was ? 0.45 : 1); else { u.was = false; if (to > 0.4) u.with += DT; }
    const { thumb } = w.fight, heavy = thumb ? c.isHeld('attack') && c.heldFor('attack') >= THUMB && c.heldFor('attack') < u.t + THUMB : c.consume('heavy', 0.3);
    if (heavy && u.met) w.wraps(this.own); else if (u.back > (w.learns ? SHEK.first.moves : SHEK.pulls)) w.tears(); else if (u.with > (w.learns ? SHEK.first.moves : SHEK.goes)) w.loosens();
    return { move: { x: c.move.x * 0.25, y: c.move.y * 0.25 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
  }
  after(look: Look): void { this.inner?.after(look); this.own.after(); }
  meets(tell: Tell, mul: number, d: Vec, heavy: boolean): boolean {
    const { w } = this, f = w.fight.fighter;
    if (tell.foe !== w.foe || tell.attack.id !== 'high' || f.safe || w.mind.left <= 0 || w.wound) return this.inner?.meets(tell, mul, d, heavy) ?? false;
    w.winds(f.parrying > 0); return true;
  }
  may(what: 'drop'): boolean { return !this.w.wound && (this.inner?.may(what) ?? false); }
}

export class ShekFight {
  state: 'on' | 'won' | 'lost' = 'on'; stage: 1 | 2 | 3 = 1;
  readonly foe: Foe; readonly pipe: Foe; readonly less: Less; mind!: ShekMind;
  /** the strap is round his sword: for how long, and what he has done about it */ wound: { /** his blade was up in time: only then has he the hold to turn with it */ met: boolean; t: number; back: number; with: number; was: boolean } | null = null;
  /** s that Shek still can't let go for */ wrapped = 0; /** Wraps he has done; swords he has lost */ wraps_ = 0; lost = 0;
  /** he has had the last of the water */ dipped = false; /** the coil is down, and the yard is white */ ash = false;
  readonly waits: number; private readonly ease: number; private readonly strap: Strap; private readonly before: MoveLayer | null; private missed = 0;
  constructor(readonly fight: Fight, readonly o: ShekSetup) {
    const n = o.tries ?? 0; this.ease = pick(SHEK.eases, n); this.waits = pick(SHEK.waits, n);
    const level = o.level ?? 8;
    this.foe = fight.spawn('cleaver_boy', level, o.at, { own: kindOf({ id: 'shek', name: 'Brother Shek', attacks: this.blows(), mind: (f, b) => (this.mind = new ShekMind(f, b, this)) }), committed: true, ...(o.nav ? { nav: o.nav } : {}) });
    this.pipe = fight.spawn('cleaver_boy', 1, o.pipe, { own: kindOf({ id: 'pipe', name: 'Pipe', radius: 0.25, height: 1.3, speed: 0, mind: () => ({ dogged: true, stays: true, look: {}, fight: () => true, slips: () => false, last: () => true, blow: () => { this.cuts(); return { amount: 0, poise: 0, knock: 0 }; } }) }), committed: true, ...(o.nav ? { nav: o.nav } : {}) });
    this.pipe.staged = true; this.before = fight.moves; this.strap = new Strap(this, fight.moves); fight.moves = this.strap; this.less = new Less(fight);
    this.foe.wake(); this.pipe.wake(); this.floor();
  }
  tell(e: ShekEvent): void { this.o.on?.(e); }
  private blows(): Attack[] { const wind = pick(SHEK.wind, this.stage - 1); return [BLOWS.low, BLOWS.high, BLOWS.shoulder].map((a) => ({ ...a, mul: a.mul * this.ease, wind: (a.id === 'shoulder' ? a.wind : wind) * this.waits * (a.id === 'high' && this.learns ? SHEK.first.wind : 1) })); }
  /** what he keeps of his health in this part, whatever is done to him */
  private floor(): void { this.foe.change(this.blows(), SHEK.pace, Math.ceil(this.foe.maxHp * (1 - this.stage * THIRD)) || 1); }
  /** what to press, while it would do something and he has not learned it yet, or has forgotten it */
  get offer(): { text: string; press: 'heavy' } | null { return this.wound?.met && (this.learns || (this.stage > 1 && this.missed >= 1)) ? { text: this.learns ? 'Wrap: turn with the strap' : 'Wrap', press: 'heavy' } : null; }
  /** he has never done it in this fight: he is being taught (`SHEK.first`) */
  get learns(): boolean { return this.wraps_ === 0; }
  /** cuts are over for this part: something else has to be done */
  get spent(): boolean { return this.dries || (this.stage === 3 && this.foe.hp <= 1); }
  /** the first part is over for him, and only the water still helps Shek */
  get dries(): boolean { return this.stage === 1 && this.foe.hp <= Math.ceil(this.foe.maxHp * (1 - THIRD)); }

  // ---------------------------------------------------------------- the strap
  winds(met: boolean): void {
    const { fighter, hero } = this.fight; fighter.act = null; fighter.parrying = 0; fighter.counter = 0; hero.facing = Math.atan2(this.foe.pos.x - hero.pos.x, this.foe.pos.z - hero.pos.z);
    this.wound = { met: met || this.learns || (this.o.tries ?? 0) >= 2, t: this.learns ? SHEK.first.holds : (met ? SHEK.winds.met : SHEK.winds.taken) * this.waits, back: 0, with: 0, was: true }; this.fight.freeze(5, this.foe); this.tell({ type: 'wound' });
    if (this.offer) this.fight.slow(SHEK.lesson.k, SHEK.lesson.secs);
  }
  /** round once with it, and it is Shek who can't let go */
  wraps(own: Moves): void {
    const { fight, foe, mind } = this, h = fight.hero.pos;
    const first = this.learns; this.wound = null; this.wraps_++; this.missed = 0; own.swing(WRAP, Math.atan2(foe.pos.x - h.x, foe.pos.z - h.z), 0); own.did('wrap', foe); fight.freeze(8, foe);
    this.wrapped = SHEK.open; mind.frees(); mind.open = SHEK.open; foe.hp = Math.max(foe.hp - foe.maxHp * SHEK.wrench, Math.ceil(foe.maxHp * (1 - this.stage * THIRD)) || 1); this.tell({ type: 'wrapped' });
    if (this.stage === 3) this.ends(); else if (first) this.floor(); /* (from now on they come as fast as he throws) */
  }
  /** out of his hand, to the place in the yard that is furthest from Shek and not at his own feet */
  tears(): void {
    const { hero } = this.fight, at = [...this.o.spots].filter((s) => flat(s, hero.pos) > 3).sort((a, b) => flat(b, this.foe.pos) - flat(a, this.foe.pos))[0] ?? this.o.spots[0];
    this.wound = null; this.lost++; this.missed++; this.less.throws(at); this.mind.frees(); this.tell({ type: 'torn' });
  }
  loosens(): void { this.wound = null; this.missed++; this.mind.frees(); this.tell({ type: 'loose' }); }

  // ---------------------------------------------------------------- the yard
  private cuts(): void { if (this.stage !== 1 || this.state !== 'on') return; this.stage = 2; this.dipped = false; this.pipe.staged = true; this.tell({ type: 'pipe' }); this.floor(); this.mind.soaks(); }
  private ends(): void { this.state = 'won'; this.foe.hp = 1; this.tell({ type: 'won' }); }

  tick(): void {
    if (this.state !== 'on') return;
    const { fight, foe, mind } = this;
    // (cut, it is a pipe and nobody to fight any more)
    if (this.stage > 1 && !this.pipe.gone) fight.remove(this.pipe);
    // (the blow is over once it holds the sword: no sign asks for a parry any more, only for what comes next)
    if (this.wound && foe.act?.tell.struck) foe.act.tell.done = true;
    // (whoever is being taught, or has turned it aside in the first part as the sign asked, does not lose it for standing still)
    if (this.wound && (this.wound.t -= DT) <= 0) { if (this.learns || (this.wound.met && this.stage === 1)) this.loosens(); else this.tears(); }
    this.wrapped = Math.max(0, this.wrapped - DT);
    if (this.stage === 2 && this.wrapped <= 0 && foe.hp <= Math.ceil(foe.maxHp * THIRD)) { this.stage = 3; this.ash = true; this.floor(); mind.left = SHEK.soaks[2]; mind.dips = 0; this.tell({ type: 'cord' }); }
    if (fight.fighter.down || !fight.fighter.alive) this.state = 'lost';
  }
  /** nothing of his stays; he himself does, if he `stays` */
  stop(stays = false): void {
    this.less.end(); this.strap.own.end(); if (this.fight.moves === this.strap) this.fight.moves = this.before;
    for (const f of [this.pipe, ...(stays ? [] : [this.foe])]) if (!f.gone) this.fight.remove(f);
  }
}
