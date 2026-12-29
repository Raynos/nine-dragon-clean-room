// Master Lo (missions/m06-m10.md, M10, part 3): the rules of her fight, with no renderer. Bright iron is soft: that is all there is to know, and one can see it,
// and hear it, and see how the blade hangs.
//   One    she comes with a blade out of the fire and three quick cuts. While it is soft (bright, smoking, it whips and sounds flat) one heavy blow folds it, and her way
//          to the rack is the opening. Left alone it goes dull, stands straight and rings, and turns everything. Three folded or two gone dull, and she
//          dips the next one herself. It comes out black, and his own sword is in two pieces.
//   Two    steam. The clogs on the iron say where she is; then they stop, and she comes. The black blade is turned aside and taken from her: the Wrap.
//   Three  the plain sword off the wall: a wall of light cuts, which half a sword doesn't get round. Hold heavy, take the small one, go through: the Break, three times.
// The plates of the floor only move him along; she has clogs on.
//
//   const lo = new LoFight(fight, { ...FLOOR, tries });     lo.tick() once a tick, after the fight's own;  lo.state: 'on', 'won', 'lost'
import type { Look } from '../../actors/mover';
import type { Tell } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import type { FightControls } from '../../combat/fighter';
import type { Vec } from '../../core/hook';
import type { Attack } from '../../foes/data';
import type { Blow, Foe } from '../../foes/foe';
import type { Nav } from '../../foes/nav';
import type { Act, Grip, Mind, OwnKind, Shown } from '../../foes/mind';
import { Hazards, heroOf, Plate, type Cue } from '../../kit/hazards';
import { Less } from '../../kit/less';
import { M } from '../../metrics';
import type { MoveLayer } from '../../moves/layer';
import { Moves } from '../../moves/moves';

const DT = M.tick, THIRD = 1 / 3;
export const LO = {
  /** she stops so far from him in a blow, middle to middle (m) */ stands: 1.1,
  /** a blade out of the fire is soft for so long (s), and hard after that */ soft: 8.5,
  /** so many folded, or so many gone dull, and the first part is over */ folds: 3, dulls: 2,
  /** she walks (m/s): to the rack, at him, and round him in the steam; and picks the next one out so long (s) */ pace: 1.9, comes: 2.5, round: 2.6, picks: 1.1,
  /** the trough: it lies in the water so long, and then she looks at his sword so long (s) */ dips: 1.5, regards: 0.8,
  /** between two phrases (s), by part */ rests: [1.25, 0, 1],
  /** in the steam she goes round him so far off (m) and for so long (s), and stands so long before she comes: no clogs */ off: 4.4, hunts: [1.8, 2.8], hush: 0.45, /** from one step to the next (m) */ stride: 0.62,
  /** the black blade is his: she is open for so long (s) */ taken: 2.4,
  /** her wall: so many light ones, then a heavy one that nobody goes through. After a Break she stands open for so long (s) */ wall: 5, reels: 1.05, breaks: 3,
  /** what a cut does to her: open, and behind her iron */ bare: 0.8, held: 0.05, /** what a folded blade, and a Break, cost her by themselves (share of her health) */ fold: 0.05,
  /** the first Break: the game goes at this pace for so long (s) */ lesson: { k: 0.33, secs: 0.34 },
  /** lost to her never, once, twice: so much of her blows is left, and so much longer is everything he has to read */ eases: [0.95, 0.6, 0.32], waits: [1, 1.15, 1.3],
  /** a plate under him is lit every so often (s), by part, and stays hot for so long once it is */ lights: [6.5, 0, 7.5], hot: 2.6,
} as const;
/** what he brings to it: the Break he learns here, by doing it */
const KNOWS = ['stop', 'listen', 'slide', 'wrap', 'false-cut', 'break'];

const cut = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, strike: 'arc', from: [0, 3], wind: 0.5, recover: 0.2, cd: 0.05, mul: 0.55, reach: 2.4, arc: 110, lunge: 1, knock: 2, ...o });
export const CUTS = {
  one: cut('one', 'The first of three', { from: [0, 3.4], wind: 0.62, lunge: 1.5 }), two: cut('two', 'The second', { wind: 0.4 }), three: cut('three', 'The third', { wind: 0.46, mul: 0.8, knock: 4, recover: 0.4 }),
  /** edge to edge: it isn't him she strikes at */ edge: cut('edge', 'Edge to edge', { from: [0, 3.6], wind: 0.95, mul: 0.01, reach: 3, arc: 160, lunge: 2, knock: 0, recover: 0.5 }),
  black: cut('black', 'Out of the steam', { from: [0, 5.4], wind: 0.95, mul: 1.05, reach: 2.6, arc: 100, lunge: 3, knock: 5, recover: 0.6 }),
  flick: cut('flick', 'Her wall', { from: [0, 3.2], wind: 0.4, mul: 0.36, reach: 2.5, arc: 130, lunge: 0.9, knock: 1, recover: 0.12 }),
  push: cut('push', 'With all of her', { from: [0, 3.4], wind: 0.85, mul: 1.1, reach: 2.6, arc: 80, lunge: 1.4, knock: 8, recover: 0.7, heavy: true }),
} as const;
type CutId = keyof typeof CUTS;

/** what she has in her hand. `soft`: out of the fire, bright; `dull`: the same, gone cold; `black`: out of the trough; `good`: the plain one off the wall */
export type Iron = 'soft' | 'dull' | 'black' | 'good' | null;
export type LoEvent =
  /** a blade out of the rack; it has gone dull; it folds under his blow; into the water, and out of it black */ | { type: 'takes' | 'dulls' | 'folds' | 'dips' | 'black' }
  /** a cut of hers is on its way: how the iron sounds */ | { type: 'swings'; iron: Iron; id: string }
  /** his blow met hard iron; his sword is in two pieces */ | { type: 'rings' | 'snaps' }
  /** steam; one clog on the iron; the clogs have stopped */ | { type: 'steam' } | { type: 'clog'; at: Vec } | { type: 'hush'; at: Vec }
  /** the black blade is his; it is clear again; she has the plain sword; he went through (so often now); it is over */ | { type: 'taken' | 'clears' | 'good' | 'won' } | { type: 'through'; n: number }
  /** the floor: a plate begins to warm, his boots smoke */ | { type: 'plate'; cue: Cue };
export interface LoSetup {
  tries?: number; level?: number;
  /** where she stands at first; the rack with the thirty, the trough, the wall with the good one; where the plates lie, and half of one */ at: Vec; rack: Vec; trough: Vec; wall: Vec; plates: readonly Vec[]; half: number;
  on?: (e: LoEvent) => void;
  /** the floor she walks on, where the fight's own ways know none */ nav?: Nav;
}
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z), pick = <T>(a: readonly T[], i: number): T => a[Math.min(i, a.length - 1)];

/** what the box at the bottom says after three such cuts in a row (src/play/weak-cuts.ts) */
const SOFT = { word: 'Too light', line: 'Bright iron is soft. One heavy blow folds it.' }, DULL = { word: 'Rings', line: 'Dull iron turns every cut. Wait for the next bright blade, then strike it hard.' };
const BLACK = { word: 'Blocked', line: 'The black blade stops yours. Turn it aside, then take it with a heavy blow.' }, WALL = { word: 'Blocked', line: 'Hold a heavy blow, take one small cut, and go through her guard.' };
export class LoMind implements Mind {
  /** `heat`: 1 out of the fire, 0 cold. `sag`: how far the blade hangs and whips; none when it is hard */
  readonly look: Shown & { heat: number; sag: number; iron: Iron } = { stance: 'lo_holds', k: 0, heat: 1, sag: 1, iron: 'soft' };
  readonly dogged = true; readonly stays = true;
  /** while she is led and does not fight (entrance, end) */ acts: { stance: string; at?: Vec; pace?: number; face?: Vec } | null = null;
  /** what she is about */ does: 'fights' | 'rack' | 'trough' | 'regards' | 'breaks' | 'wall' | 'hunts' | 'hush' = 'fights';
  /** s she is open for */ open = 0;
  private left = 0; private wait = 0.9; private phrase: CutId[] = []; private said: Act | null = null; private step = 0; private way = 1; private was: Vec;
  constructor(readonly f: Foe, readonly b: Grip, readonly w: LoFight) { this.was = { ...f.pos }; }
  private get far(): number { return flat(this.f.pos, this.f.fight.hero.pos); }
  get swivel(): number { return 6; }
  /** nothing of hers is between them */
  get bare(): boolean { return this.open > 0 || this.look.iron === null; }

  tick(): void {
    const { f, b, w, look } = this, { act } = f;
    if (this.acts) { look.stance = this.acts.stance; return; }
    if (f.st === 'broken' || f.st === 'stagger' || f.st === 'down') b.enter('fight');
    this.open = Math.max(0, this.open - DT);
    if (look.iron === 'soft' && this.does === 'fights' && (look.heat = Math.max(0, look.heat - DT / (LO.soft * w.waits))) <= 0) { look.iron = 'dull'; w.tell({ type: 'dulls' }); }
    look.sag += ((look.iron === 'soft' ? 0.35 + 0.65 * look.heat : 0) - look.sag) * Math.min(1, DT * 8);
    if (act !== this.said) { this.said = act; if (act) w.tell({ type: 'swings', iron: look.iron, id: act.a.id }); else look.k = 0; }
    look.stance = this.open > 0 ? 'lo_open' : this.does === 'rack' || this.does === 'wall' ? (this.left > 0 ? 'lo_picks' : 'lo_walks') : this.does === 'trough' ? (this.left > 0 ? 'lo_dips' : 'lo_walks') : this.does === 'regards' ? 'lo_looks' : 'lo_holds';
    // the clogs: one sound for each step, wherever she goes
    const { pos } = f; this.step += flat(pos, this.was); Object.assign(this.was, pos); if (this.step > LO.stride && this.does !== 'hush') { this.step = 0; w.tell({ type: 'clog', at: { ...pos } }); }
  }
  during(act: Act, left: number): void { this.look.k = 1 - Math.min(1, Math.max(0, left / Math.max(0.01, act.tell.strikeAt - act.tell.t0))); }
  /** walks there; true once she stands there */
  private to(at: Vec, pace: number): boolean { const { f, b } = this, d = flat(at, f.pos); if (d < 0.3) return true; b.face(at, 7); if (!b.go(at, pace)) b.step((at.x - f.pos.x) / d, (at.z - f.pos.z) / d, pace); return false; }
  /** there, and busy there for so long; true once she is through with it */
  private at(place: Vec, secs: number, face: Vec, begins?: () => void): boolean { if (this.left > 0) { this.b.face(face, 6); return (this.left -= DT) <= 0; } if (this.to(place, LO.pace)) { this.left = secs; begins?.(); } return false; }
  goes(does: LoMind['does']): void { this.b.drop(); this.b.enter('fight'); this.does = does; this.left = 0; this.phrase = []; this.said = null; this.look.k = 0; }

  fight(): boolean {
    const { f, b, w, look } = this, { rng, hero } = f.fight, h = hero.pos, { o } = w;
    if (this.acts) { const { at, pace = 1.35, face } = this.acts, d = at ? flat(at, f.pos) : 0; if (at && d > 0.04) { b.face(at, 6); b.step((at.x - f.pos.x) / d, (at.z - f.pos.z) / d, Math.min(pace, d * 30)); } else if (face) b.face(face, 5); return true; }
    if (w.state !== 'on') return true;
    switch (this.does) {
      case 'rack': if (this.at(o.rack, LO.picks, o.rack)) { look.iron = 'soft'; look.heat = 1; this.open = 0; this.does = 'fights'; this.wait = 0.5; w.tell({ type: 'takes' }); } return true;
      case 'trough': if (this.at(o.trough, LO.dips, o.trough, () => w.tell({ type: 'dips' }))) { look.iron = 'black'; look.heat = 0; this.does = 'regards'; this.left = LO.regards; w.tell({ type: 'black' }); } return true;
      case 'regards': b.face(h, 5); if ((this.left -= DT) <= 0) this.does = 'breaks'; return true;
      // edge to edge, as often as it takes: she wants his sword, not him
      case 'breaks': b.face(h, 6); if (!b.ask('edge', { far: true }) && this.far > 2.4) this.to(h, LO.comes); return true;
      case 'wall': if (this.open > 0) { b.face(h, 1); return true; } if (this.at(o.wall, LO.picks, o.wall)) { look.iron = 'good'; this.does = 'fights'; this.wait = 0.8; w.tell({ type: 'good' }); } return true;
      case 'hunts': {
        // round him, in the white; the clogs say where
        const p = f.pos, d = this.far || 1, x = (p.x - h.x) / d, z = (p.z - h.z) / d, out = Math.max(-1, Math.min(1, (LO.off - d) * 1.4)), sx = -z * this.way + x * out, sz = x * this.way + z * out, l = Math.hypot(sx, sz) || 1;
        b.face(h, 6); if (!b.step(sx / l, sz / l, LO.round) || flat(p, this.was) < 0.004) this.stuck += DT; if (this.stuck > 0.25) { this.stuck = 0; this.way = -this.way; }
        if ((this.left -= DT) <= 0) { this.does = 'hush'; this.left = LO.hush * w.waits; w.tell({ type: 'hush', at: { ...p } }); } return true;
      }
      case 'hush': b.face(h, 6); if ((this.left -= DT) <= 0 && !b.ask('black', { far: true }) && this.left < -0.6) { this.does = 'hunts'; this.left = 0.5; } return true;
      default: break;
    }
    b.face(h, 5); if (this.open > 0) return true;
    if (!this.phrase.length) {
      if ((this.wait -= DT) > 0) { if (this.far > 3.4) this.to(h, LO.comes * 0.8); return true; }
      this.phrase = w.stage === 1 ? ['one', 'two', 'three'] : [...Array.from({ length: LO.wall - (rng.next() < 0.5 ? 1 : 0) }, () => 'flick' as const), 'push'];
    }
    if (!b.ask(this.phrase[0], { far: true }) && this.far > 2.1) this.to(h, LO.comes);
    return true;
  }
  private stuck = 0;
  strike(act: Act): boolean {
    if (act.t > 0 || !(act.a.id in CUTS)) return false; const { w } = this;
    if (act.a.id === 'black') { this.does = 'hunts'; this.hunt(); return false; }
    if (act.a.id !== this.phrase[0]) return false; this.phrase.shift();
    // (the phrase is over: with a dull blade that was the last of it)
    if (!this.phrase.length) { this.wait = pick(LO.rests, w.stage - 1) * w.waits; if (this.look.iron === 'dull') w.gone(); }
    return false;
  }
  hunt(): void { const { rng } = this.f.fight; this.left = rng.range(LO.hunts[0], LO.hunts[1]); this.way = rng.next() < 0.5 ? 1 : -1; }
  /** a heavy blow has gone through one of hers (moves/arts/break.ts): what it does comes a moment later, with the blow itself */
  through = -9;
  broken(): void { if (this.w.stage === 3 && this.look.iron === 'good') this.through = this.f.fight.time; }
  /** the Wrap has her blade */
  wrapped(): void { if (this.look.iron === 'black' && this.w.stage === 2) this.w.takes(); }
  blow(b: Blow) {
    const { w, look, f } = this, { iron } = look, none = { poise: 0, knock: 0 };
    if (this.acts) return { ...none, amount: 0, blocked: true };
    if (iron === 'black' && w.stage === 1) { w.breaks(); return { ...none, amount: 0, blocked: true }; }
    if (iron === 'soft' && b.heavy && !b.bolt) { w.folds(); return { ...none, amount: 0, knock: 2 }; }
    if (iron === 'good' && b.heavy && f.fight.time - this.through < 0.7) { this.through = -9; w.goesThrough(); return { ...none, amount: 0, knock: 3 }; }
    if (this.bare) return { ...none, amount: b.amount * LO.bare * (b.bolt ? 0.5 : 1) };
    w.tell({ type: 'rings' }); return { ...none, amount: b.amount * LO.held, blocked: true, weak: iron === 'soft' ? SOFT : w.stage === 1 ? DULL : w.stage === 2 ? BLACK : WALL };
  }
  slips(): boolean { return false; }
  /** she doesn't die of it: she puts her good ear to the sword */
  last(): boolean { return true; }
}

/** Between him and his moves: the black blade finds his, whatever he does with it */
class Edge implements MoveLayer {
  constructor(private readonly w: LoFight, readonly moves: Moves) {}
  hands(c: FightControls, look: Look): FightControls { return this.moves.hands(c, look); }
  after(): void { this.moves.after(); }
  meets(tell: Tell, mul: number, d: Vec, heavy: boolean): boolean { if (tell.foe === this.w.foe && tell.attack.id === 'edge') { this.w.breaks(); return true; } return this.moves.meets(tell, mul, d, heavy); }
  may(what: 'drop'): boolean { return this.moves.may(what); }
}

export class LoFight {
  state: 'on' | 'won' | 'lost' = 'on'; stage: 1 | 2 | 3 = 1;
  readonly foe: Foe; readonly less: Less; readonly moves: Moves; readonly plates: readonly Plate[]; readonly floor: Hazards; mind!: LoMind;
  folded = 0; dulled = 0; through = 0; /** how often she came out of the steam and kept her blade */ kept = 0;
  readonly waits: number; private readonly ease: number; private readonly before: MoveLayer | null; private next = 4; private readonly lit = new Map<Plate, number>();
  constructor(readonly fight: Fight, readonly o: LoSetup) {
    const n = o.tries ?? 0; this.ease = pick(LO.eases, n); this.waits = pick(LO.waits, n);
    const kind = { id: 'lo', name: 'Master Lo', family: 'works', zh: '', levels: [1, 20], outline: 'Grey silk with the sleeves tied back, wooden clogs, a blade out of the fire.', asks: 'Bright iron is soft.', speed: LO.comes, keep: 2.4, poise: 999, radius: 0.36, height: 1.64, elite: true, strong: true, attacks: [], hp: 13, mind: (f: Foe, b: Grip) => (this.mind = new LoMind(f, b, this)) } as unknown as OwnKind;
    this.foe = fight.spawn('cleaver_boy', o.level ?? 10, o.at, { own: kind, committed: true, ...(o.nav ? { nav: o.nav } : {}) });
    this.before = fight.moves; this.moves = new Moves(fight, { does: (id) => KNOWS.includes(id) }); fight.moves = new Edge(this, this.moves); this.less = new Less(fight);
    this.moves.listen((e) => { if (e.type === 'parry' && this.stage === 2 && this.state === 'on' && (e as { tell: Tell }).tell.foe === this.foe) this.kept++; });
    this.plates = o.plates.map((at) => new Plate({ at, hx: o.half, hz: o.half })); this.floor = new Hazards([...this.plates]); this.floor.onCue((cue) => this.tell({ type: 'plate', cue }));
    this.foe.wake(); this.ground();
  }
  tell(e: LoEvent): void { this.o.on?.(e); }
  private ground(): void { this.foe.change(Object.values(CUTS).map((a) => ({ ...a, mul: a.mul * this.ease, wind: a.wind * this.waits })).map((a) => Object.defineProperty(a, 'does', { enumerable: true, get: () => this.answers(a.id) })).map((a) => { const far = a.lunge ?? 0; return Object.defineProperty(a, 'lunge', { enumerable: true, get: () => this.steps(far) }); }), LO.comes, Math.ceil(this.foe.maxHp * (1 - this.stage * THIRD)) || 1); }
  /** What the sign over her head tells him to do (`Attack.does`), read anew for every blow, for it hangs on the iron. Bright iron has no such word: that one is
   *  folded, and `offer` says so. Nothing helps against the black edge that wants his sword and not him */
  /** a blow carries her so far, but never into him: what is free between them when it begins. (Her three in a row make 3.5 m, and she begins them 3.4 m off) */
  private steps(far: number): number { const { act, pos } = this.foe; if (!act) { this.stride = null; return far; } if (this.stride?.act !== act) this.stride = { act, free: Math.max(0, flat(this.fight.hero.pos, pos) - LO.stands) }; return Math.min(far, this.stride.free); }
  private stride: { act: object; free: number } | null = null;
  private answers(id: string): Attack['does'] { return id === 'edge' || this.mind?.look.iron === 'soft' ? undefined : id === 'push' ? 'dodge' : 'parry'; }
  private costs(share: number): void { const { foe } = this; foe.hp = Math.max(foe.hp - foe.maxHp * share, Math.ceil(foe.maxHp * (1 - this.stage * THIRD)) || 1); }
  /** what to press, while it would do something and he hasn't learned it yet, or has forgotten it */
  get offer(): { text: string; press: 'heavy' } | null {
    const can = (id: string): boolean => !!this.moves.arts.find((a) => a.id === id)?.chance?.();
    if (this.stage === 2 && can('wrap')) return { text: 'Wrap', press: 'heavy' };
    if (this.stage === 3 && this.through === 0 && this.mind.look.iron === 'good' && can('break')) return { text: 'Go through', press: 'heavy' };
    return this.stage === 1 && this.mind.look.iron === 'soft' && this.mind.does === 'fights' && flat(this.foe.pos, this.fight.hero.pos) < 3.4 ? { text: 'Fold it', press: 'heavy' } : null;
  }

  // ---------------------------------------------------------------- one
  folds(): void { const { mind } = this; this.folded++; this.costs(LO.fold); mind.look.iron = null; this.fight.freeze(7, this.foe); this.tell({ type: 'folds' }); mind.goes(this.folded >= LO.folds || this.dulled >= LO.dulls ? 'trough' : 'rack'); }
  /** she has done with a blade that went dull: it goes back into the fire, and she takes another */
  gone(): void { this.dulled++; this.mind.does = this.folded >= LO.folds || this.dulled >= LO.dulls ? 'trough' : 'rack'; }
  /** the black one meets his, and his is in two pieces. Play goes on */
  breaks(): void {
    if (this.stage !== 1) return; const { foe, mind } = this; this.stage = 2; Object.assign(mind.look, { iron: 'black', heat: 0, sag: 0 }); foe.hp = Math.min(foe.hp, foe.maxHp * 2 * THIRD); this.fight.fighter.act = null; this.fight.fighter.parrying = 0; this.less.snaps(); this.ground();
    for (const p of this.plates) p.cool(); this.lit.clear(); this.tell({ type: 'snaps' }); this.tell({ type: 'steam' }); mind.goes('hunts'); mind.hunt();
  }
  /** how thick the steam is to be, 0 or 1; the view follows it slowly */ get steam(): number { return this.stage === 2 && this.state === 'on' ? 1 : 0; }
  // ---------------------------------------------------------------- two
  takes(): void { const { foe, mind } = this; this.stage = 3; this.less.lies = null; mind.look.iron = null; foe.hp = Math.min(foe.hp, foe.maxHp * THIRD); this.ground(); mind.goes('wall'); mind.open = LO.taken; this.next = 6; this.tell({ type: 'taken' }); this.tell({ type: 'clears' }); }
  // ---------------------------------------------------------------- three
  goesThrough(): void {
    const { foe, mind, fight } = this; this.through++; foe.hp = Math.max(1, Math.min(foe.hp, foe.maxHp * THIRD * (1 - this.through / LO.breaks))); fight.freeze(9, foe); if (this.through === 1) fight.slow(LO.lesson.k, LO.lesson.secs);
    mind.goes('fights'); mind.open = LO.reels; this.tell({ type: 'through', n: this.through }); if (this.through >= LO.breaks) { this.state = 'won'; foe.hp = 1; for (const p of this.plates) p.cool(); this.tell({ type: 'won' }); }
  }

  /** the plate he stands on, and one beside it: never all of them, and never one that is hot already */
  private lights(): void {
    const every = LO.lights[this.stage - 1]; for (const [p, t] of this.lit) { if (p.state === 'on' && t > LO.hot) { p.cool(); this.lit.delete(p); } else if (p.state === 'on') this.lit.set(p, t + DT); }
    if (!every || (this.next -= DT) > 0) return; this.next = every * this.waits; const h = this.fight.hero.pos, near = this.plates.filter((p) => !this.lit.has(p)).sort((a, b) => flat(a.at, h) - flat(b.at, h)).slice(0, 2); for (const p of near) { p.light(); this.lit.set(p, 0); }
  }
  tick(): void {
    this.floor.tick(DT, this.state === 'on' ? [heroOf(this.fight)] : []); if (this.state !== 'on') return; this.lights();
    if (this.fight.fighter.down || !this.fight.fighter.alive) this.state = 'lost';
  }
  /** nothing of hers stays; she herself does, if she `stays` */
  stop(stays = false): void { this.less.end(); this.moves.end(); this.fight.moves = this.before; if (!stays && !this.foe.gone) this.fight.remove(this.foe); }
}
