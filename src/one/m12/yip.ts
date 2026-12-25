// Captain Yip (missions/m11-m15.md, M12): the rules of her fight, with no renderer. She never hits hard. She has a river pike, and she lets him do the work:
// whatever he puts his weight into she rides, turns her hips, and he goes stumbling past her on his own blow. It can be seen before it happens: her hands open on
// the shaft and slide together, and her back foot turns out.
//   One    she keeps him at the end of the pike. A heavy blow sends him past her; light cuts and then a step inside the point reach her.
//   Two    she drives him to the gaps where the arms of the great wheels come through. Once a child gets behind him: she drags her thrust wide, and he has her.
//   Three  a ball rolls out from under the doors, and for the first time SHE pushes. Stop the thrust, then lean the way it was going: the Turn. Three of them end it.
//
//   const yip = new YipFight(fight, { tries, at, gaps });     yip.tick() once a tick, after the fight's own;  yip.state: 'on', 'won', 'lost'
import type { Look } from '../../actors/mover';
import type { Tell } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import type { FightControls } from '../../combat/fighter';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import type { Attack } from '../../foes/data';
import type { Blow, Foe } from '../../foes/foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../../foes/mind';
import { foesOf, Hazards, heroOf, Wheel, type Body, type Struck } from '../../kit/hazards';
import { M } from '../../metrics';
import type { MoveLayer } from '../../moves/layer';

const DT = M.tick;
export const YIP = {
  /** she wants him so far off (m); inside this her point is past him */ keep: 3.3, inside: 1.75,
  /** his own weight: so far past her (m), in so long (s); from this ride on it costs him something, and how much (share of his health) */ past: 3.8, secs: 0.42, hurts: 3, costs: 0.03, /** and so much of what a wheel's arm does to anybody is left for him here: she drives him into them again and again */ arm: 0.4,
  /** light cuts one after another without a pause: that many are weight too, and so long apart they count as a row (s) */ row: 4, apart: 0.75,
  /** she can be reached for so long (s): after her thrust was turned aside, after one that found nothing, after the child, after a Turn */ open: { met: 1.5, spent: 0.55, child: 2.4, turn: 2.2 },
  /** what a cut does to her: open, inside the point, and at the end of the pike */ soft: 1.15, near: 0.75, held: 0.2,
  /** no longer than this inside her point (s), or the shaft pushes him off */ crowd: 1.3,
  /** her breath between two thrusts, by part (s); how fast she walks (m/s) */ breath: [1.4, 1, 0.8], pace: [2.6, 3.3, 4],
  /** after a thrust is stopped he may lean for so long (s); she goes round in so long (s) */ lean: 0.8, round: 0.24,
  /** Turns that end it; the thrust of part two that she drags wide; how long the ball takes (s) */ turns: 3, wide: 3, ball: 2.4,
  /** an arm's sign lights so long (s) before it is there, as over a boss's blow; after so many arms he got away from he knows it */ sign: 0.42, learns: 2,
  /** the first Turn: the game goes at this pace for so long (s) */ lesson: { k: 0.35, secs: 0.4 },
  /** lost to her never, once, twice: so much of her blows is left, and so much longer is everything he has to read */ eases: [1, 0.7, 0.35], waits: [1, 1.12, 1.3],
} as const;
const THIRD = 1 / 3;
const blow = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, strike: 'arc', from: [YIP.inside - 0.2, 4.1], wind: 0.8, lock: 0.15, recover: 0.6, cd: 0.2, mul: 0.52, reach: 4, arc: 24, inside: 1.5, knock: 4, ...o });
// (`does`: what the sign over her says. It helps against all three, also for whoever presses 0.25 s after it lights: tests/one/m12-yip.test.ts)
export const BLOWS = {
  thrust: blow('thrust', 'The pike', { does: 'parry' }),
  long: blow('long', 'With all her weight', { does: 'parry', from: [YIP.inside - 0.2, 5.6], wind: 1, reach: 4.4, lunge: 1.4, mul: 0.85, knock: 7, recover: 0.9 }),
  shaft: blow('shaft', 'The shaft', { does: 'parry', from: [0, 2.7], wind: 0.8, recover: 0.8, reach: 2.6, arc: 130, inside: undefined, mul: 0.25, knock: 9 }),
} as const;

export type YipEvent =
  /** her hands open; he goes past her; his weight has cost him something this time */ | { type: 'gives' | 'rides' | 'falls' }
  /** the child is behind him, and she drags it wide */ | { type: 'child' }
  /** the ball comes out; she sends it back */ | { type: 'ball' | 'kick' }
  /** she pushes; it was stopped; she goes round on it, for the nth time */ | { type: 'push' | 'stopped' } | { type: 'turned'; n: number }
  | { type: 'stage'; n: 2 | 3 } | { type: 'won' };
export interface YipSetup { tries?: number; level?: number; at: Vec; /** before the doors: there she stops the ball */ doors: Vec; /** where the wheels' arms come through the walkway: `aside` is where the hub is, + or - x */ gaps: readonly { at: Vec; /** which way the hall lies (rad) */ yaw?: number; aside: number; up: number; r: number; arms: number; every: number; from?: number }[]; on?: (e: YipEvent) => void }
/** s before the middle of an arm is there that its edge is (kit/hazards.ts, Wheel) */
const reaches = (w: Wheel): number => ((w.arm + 0.3) / Math.hypot(w.o.up - 0.9, w.o.aside)) * ((w.o.every * w.o.arms) / (Math.PI * 2));
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
const pick = <T>(a: readonly T[], i: number): T => a[Math.min(i, a.length - 1)];
const kindOf = (o: Partial<OwnKind>): OwnKind => ({ id: 'yip', name: 'Captain Yip', family: 'cutoff', zh: '葉隊長', levels: [1, 20], outline: '', asks: '', speed: 3, keep: YIP.keep, poise: 999, radius: 0.42, height: 1.7, elite: true, attacks: [], hp: 8, ...o }) as OwnKind;

/** what the box at the bottom says after three such cuts in a row (src/play/weak-cuts.ts) */
const FAR = { word: 'Too far', line: 'Her pike keeps you off. Turn a thrust aside, step inside the point, and cut.' }, WEIGHT = { word: 'Past her', line: 'She turns your own weight against you. Cut three times, then wait for her thrust.' }, TURN = { word: 'Blocked', line: 'Cuts will not end this. Stop her thrust, then lean back and let it pass.' };
export class YipMind implements Mind {
  /** `gives` 0 to 1: how far her hands are open and her back foot is out. It is what one reads */
  readonly look: Shown & { gives: number } = { stance: 'points', k: 0, gives: 0 };
  readonly dogged = true; readonly stays = true;
  /** while she is led and does not fight */ acts: { stance: string; at?: Vec; pace?: number; face?: Vec } | null = null;
  /** s she can be reached for */ open = 0;
  private wait = 1.2; private crowd = 0; private saw: Act | null = null; private n = 0; private told = false; private row = 0; private cutAt = -9; private side = 1;
  constructor(readonly f: Foe, readonly b: Grip, readonly w: YipFight) {}
  private get far(): number { return flat(this.f.pos, this.f.fight.hero.pos); }
  get swivel(): number { return this.w.stage === 3 ? 3.5 : 6; }

  tick(): void {
    const { f, w, look } = this, { act } = f, his = f.fight.fighter.act;
    if (this.acts) { look.stance = this.acts.stance; look.gives += -look.gives * Math.min(1, DT * 8); return; }
    if (f.st === 'broken' || f.st === 'down' || (f.st === 'stagger' && !this.open)) this.b.enter('fight');
    this.open = Math.max(0, this.open - DT); this.crowd = this.far < YIP.keep - 0.4 && !this.open ? this.crowd + (this.far < YIP.inside ? DT : 0) : 0;
    if (act !== this.saw) { const was = this.saw; this.saw = act; this.told = false; if (was?.tell.struck && !w.leans) { this.wait = pick(YIP.breath, w.stage - 1); if (!was.hit) this.open = Math.max(this.open, YIP.open.spent); } }
    // (between two thrusts she waits for his weight. While he puts it into a blow, or has only one light cut left in his row, all of it is there to be seen)
    const row = this.row >= YIP.row - 1 && f.fight.time - this.cutAt < YIP.apart, weight = (row || (!!his?.move.heavy && his.t < his.move.wind + his.move.active)) && this.far < 5, ready = this.rides && !act && w.ball <= 0, to = ready ? (weight ? 1 : 0.55) : 0;
    if (weight && ready && !this.sign) { this.sign = true; w.tell({ type: 'gives' }); } else if (!weight) this.sign = false;
    look.gives += (to - look.gives) * Math.min(1, DT * (weight ? 22 : 7));
    look.stance = w.round ? (w.turned === 2 && w.round.t > 0.3 ? 'knee' : 'turned') : w.leans ? 'pushes' : w.ball > 0 ? 'ball' : this.open > 0 ? 'open' : look.gives > 0.6 ? 'gives' : 'points';
  }
  private sign = false;
  /** can she ride a blow just now? */
  get rides(): boolean { const { w, f } = this; return w.state === 'on' && this.open <= 0 && !w.leans && !w.round && !(f.act && f.act.tell.struck); }
  fight(): boolean {
    const { f, b, w } = this, h = f.fight.hero.pos, d = this.far, x = (h.x - f.pos.x) / (d || 1), z = (h.z - f.pos.z) / (d || 1);
    if (this.acts) { const { at, pace = 1.5, face } = this.acts, l = at ? flat(at, f.pos) : 0; if (at && l > 0.05) { b.face(at, 6); b.step((at.x - f.pos.x) / l, (at.z - f.pos.z) / l, Math.min(pace, l * 30)); } else if (face) b.face(face, 6); return true; }
    if (w.state !== 'on' || w.leans || w.round || w.ball > 0) { if (w.ball > 0) {
      // (straight to the doors, whoever is in the way; the ball comes out when she stands before them)
      const l = flat(f.pos, w.o.doors); if (l > 0.4 && w.homes > 0) { b.face(w.o.doors, 9); if (!b.go(w.o.doors, 5.5)) b.step((w.o.doors.x - f.pos.x) / l, (w.o.doors.z - f.pos.z) / l, 5.5); } else { w.homes = 0; b.face(h, 8); }
    } return true; }
    if (this.open > 0) { b.face(h, 1); return true; }
    b.face(h, 7);
    // (her breath goes on while he stumbles: else whoever strikes without a pause never sees the thrust he is to turn)
    this.wait -= DT; if (w.riding > 0) return true;
    // (part two is over but for the child: she thrusts at once, however near he stands. Whoever stayed close to her struck at a third of her health for forty seconds)
    if (w.waitsForChild && this.wait <= 0 && b.ask('thrust', { far: true })) { this.n++; return true; }
    if (this.crowd > YIP.crowd && b.ask('shaft')) { this.crowd = 0; return true; }
    // she holds him at the pike's end; from the second part on she comes after him
    const pace = pick(YIP.pace, w.stage - 1), keep = w.stage === 1 ? YIP.keep : YIP.keep - 0.4;
    if (this.wait <= 0 && d < (w.stage === 3 ? 5.4 : 3.9) && d > YIP.inside && b.ask(w.stage === 3 ? 'long' : 'thrust', { far: true })) { this.n++; return true; }
    if (d > keep + 0.4) b.step(x, z, pace); else if (d < keep - 0.5 && !b.step(-x, -z, pace * 0.8)) b.step(z * this.side, -x * this.side, pace * 0.6) || (this.side = -this.side);
    // (a wall behind her, and he does not go: the shaft, sooner)
    if (d < keep - 1.2) this.crowd += DT;
    return true;
  }
  during(act: Act): void { if (this.told) return; this.told = true; if (act.a.id === 'long') this.w.tell({ type: 'push' }); if (this.w.stage === 2 && !this.w.child && act.a.id === 'thrust' && (++this.w.thrusts >= YIP.wide || this.w.waitsForChild)) { this.w.child = true; this.w.drags = true; this.w.tell({ type: 'child' }); } }
  /** the child is behind him: the point goes past them both, and nobody holds the shaft in between */
  strike(): boolean { if (!this.w.drags) return false; this.w.drags = false; this.open = YIP.open.child * this.w.waits; return true; }
  parried(near: boolean): void {
    if (!near) return; const { w, f } = this;
    if (w.stage === 3 && f.act?.a.id !== 'shaft') w.stopped(); else this.open = Math.max(this.open, YIP.open.met * w.waits);
  }
  /** the lesson itself, for whoever has learnt it already */
  turned(): void { this.w.turns(); }
  blow(b: Blow) {
    const { w, f } = this, now = f.fight.time; this.row = now - this.cutAt < YIP.apart ? this.row + 1 : 1; this.cutAt = now;
    if (this.rides && w.ball <= 0 && !b.bolt && (b.heavy || b.drop || (this.row >= YIP.row && !f.act))) { // (light cuts not while she thrusts: he would be past it before he could stop it)
      this.row = 0; w.rides(b); return { amount: 0, poise: 0, knock: 0, blocked: true, weak: WEIGHT }; }
    const share = this.open > 0 || w.round ? YIP.soft : this.far < YIP.inside ? YIP.near : YIP.held, k = w.stage === 3 && !w.round && this.open <= 0 ? YIP.held : share;
    return { amount: b.amount * k * (b.bolt ? 0.5 : 1), poise: 0, knock: 0, blocked: k <= YIP.held, ...(k <= YIP.held && { weak: w.stage === 3 ? TURN : FAR }) };
  }
  slips(): boolean { return false; }
  last(): boolean { return true; }
}

/** his buttons, and only so much of the stick */
const still = (c: FightControls, k: number): FightControls => ({ move: { x: c.move.x * k, y: c.move.y * k }, isHeld: (a) => c.isHeld(a), heldFor: (a) => c.heldFor(a), consume: (a, b) => c.consume(a, b) });
/** Between his buttons and his moves: the lean after a stopped thrust. It is hers to teach, so here he can do it before he has learnt it */
class Lean implements MoveLayer {
  constructor(readonly w: YipFight, readonly inner: MoveLayer | null) {}
  hands(c: FightControls, look: Look): FightControls {
    const { w } = this, l = w.leans; if (!l) return this.inner?.hands(c, look) ?? c;
    const n = Math.hypot(c.move.x, c.move.y), s = Math.sin(look.yaw), k = Math.cos(look.yaw), stick = n > 0.3 ? Math.atan2(-s * c.move.y + k * c.move.x, -k * c.move.y - s * c.move.x) : null;
    // (the way it was going is away from her; aside is as good, and only straight at her is not. A stick that was held already has to be let go or moved, or held a little)
    if (l.was === undefined) l.was = stick; if (stick === null) l.was = null; else if (Math.abs(angDiff(stick, l.way)) < 2.2 && (l.was === null || Math.abs(angDiff(l.was, stick)) > 0.5 || (l.held += DT) > 0.25)) { w.turns(); return still(c, 0); }
    return still(c, 0.2);
  }
  after(look: Look): void { this.inner?.after(look); }
  meets(tell: Tell, mul: number, d: Vec, heavy: boolean): boolean { return this.inner?.meets(tell, mul, d, heavy) ?? false; }
  may(what: 'drop'): boolean { return this.inner?.may(what) ?? false; }
}

export class YipFight {
  state: 'on' | 'won' | 'lost' = 'on'; stage: 1 | 2 | 3 = 1;
  readonly foe: Foe; mind!: YipMind; readonly wheels: readonly Wheel[]; readonly hazards: Hazards;
  /** he has stopped her thrust, and may lean: s left */ leans: { t: number; way: number; was: number | null | undefined; held: number } | null = null;
  /** she goes round on her own thrust */ round: { t: number; from: number; by: number } | null = null;
  /** s he still stumbles for */ riding = 0; /** rides and Turns so far */ rode = 0; turned = 0;
  /** the ball: s left of it */ ball = 0; /** and on her way to the doors before it, at most (s) */ homes = 0; private kicked = false;
  child = false; drags = false; thrusts = 0; /** cuts are over in part two, and only the child is still to come */ get waitsForChild(): boolean { return this.stage === 2 && !this.child && this.foe.hp <= Math.ceil(this.foe.maxHp * THIRD); }
  readonly waits: number; private readonly ease: number; private readonly lean: Lean; private readonly before: MoveLayer | null; private missed = 0;
  constructor(readonly fight: Fight, readonly o: YipSetup) {
    const n = o.tries ?? 0; this.ease = pick(YIP.eases, n); this.waits = pick(YIP.waits, n);
    this.foe = fight.spawn('cleaver_boy', o.level ?? 12, o.at, { own: kindOf({ attacks: this.blows(), mind: (f, b) => (this.mind = new YipMind(f, b, this)) }), committed: true });
    this.wheels = o.gaps.map((g) => new Wheel({ yaw: 0, ...g })); this.hazards = new Hazards([...this.wheels]);
    this.before = fight.moves; this.lean = new Lean(this, fight.moves); fight.moves = this.lean; this.foe.wake(); this.floor();
  }
  tell(e: YipEvent): void { this.o.on?.(e); }
  private blows(): Attack[] { return Object.values(BLOWS).map((a) => ({ ...a, mul: a.mul * this.ease, wind: a.wind * this.waits })); }
  /** what she keeps of her health in this part, whatever is done to her */
  private floor(): void { this.foe.change(this.blows(), pick(YIP.pace, this.stage - 1), Math.max(1, Math.ceil(this.foe.maxHp * (this.stage < 3 ? 1 - this.stage * THIRD : THIRD * (1 - this.turned / YIP.turns))))); }
  /** what to press, while it would do something and he has not learned it yet, or has forgotten it */
  get offer(): { text: string; press: 'walk' | 'dodge' } | null { return this.leans && (this.turned === 0 || this.missed >= 2) ? { text: 'Lean back', press: 'walk' } : this.arm && this.cleared < YIP.learns ? { text: 'Dodge', press: 'dodge' } : null; }
  /** An arm of a wheel is about to come through where he stands: the wheel, from `YIP.sign` before it is there until it has gone by. It is no blow of hers, so it has a sign of its own */
  arm: Wheel | null = null; /** arms he has got away from after its sign */ cleared = 0; private hit = false;
  private arms(): void {
    const { hero } = this.fight, p = hero.pos, was = this.arm, at = this.wheels.find((w) => Math.abs(p.z - w.at.z) < 0.85 && w.next > 0 && w.next <= reaches(w) + YIP.sign) ?? null;
    if (was && (was.state === 'off' || (at && at !== was))) { if (!this.hit) this.cleared++; this.arm = null; } if (!this.arm && at && at.next > reaches(at)) { this.arm = at; this.hit = false; }
  }

  /** past her, the way he struck */
  rides(b: Blow): void {
    const { fighter, hero } = this.fight, yaw = Math.atan2(b.dx, b.dz); this.rode++; fighter.act = null; fighter.counter = 0;
    // (round her and not through her: a little to the side her hips give him)
    let went = false; for (const [off, far] of [[0.45, 1], [-0.45, 1], [0.45, 0.6], [-0.45, 0.6], [0.8, 0.4], [-0.8, 0.4]]) if ((went = fighter.step(yaw + off, YIP.past * far, YIP.secs))) break;
    hero.facing = yaw; this.riding = YIP.secs + 0.35; this.mind.look.gives = 1; this.fight.freeze(4, this.foe); this.tell({ type: 'rides' });
    if (this.rode >= YIP.hurts && went) { this.tell({ type: 'falls' }); fighter.scathe('his own weight', YIP.costs * this.ease, { x: b.dx, y: 0, z: b.dz }, 0, 'flinch'); }
  }
  /** her thrust met his blade, with all of her behind it */
  stopped(): void {
    const { hero } = this.fight, { pos } = this.foe; this.leans = { t: YIP.lean * this.waits, way: Math.atan2(hero.pos.x - pos.x, hero.pos.z - pos.z), was: undefined, held: 0 };
    this.fight.freeze(5, this.foe); this.tell({ type: 'stopped' }); if (this.offer) this.fight.slow(YIP.lesson.k, YIP.lesson.secs);
  }
  /** half round, on one knee, and through the doors */
  turns(): void {
    if (this.stage !== 3 || this.round || this.state !== 'on') return;
    const { foe, mind } = this, l = this.leans; this.leans = null; this.missed = 0; this.turned++; foe.hold(YIP.round + YIP.open.turn); mind.open = YIP.open.turn; this.round = { t: 0, from: foe.facing, by: Math.PI * (l && this.turned % 2 ? 1 : -1) };
    this.fight.fighter.parrying = 0; this.floor(); foe.hp = Math.max(1, Math.ceil(foe.maxHp * THIRD * (1 - this.turned / YIP.turns))); this.fight.freeze(6, foe); this.tell({ type: 'turned', n: this.turned });
    if (this.turned >= YIP.turns) { this.state = 'won'; this.tell({ type: 'won' }); }
  }

  tick(): void {
    const { fight, foe, mind } = this;
    if (this.round) { const r = this.round; r.t += DT; const u = Math.min(1, r.t / YIP.round); foe.facing = r.from + r.by * u * u * (3 - 2 * u); if (r.t > YIP.round && mind.open <= 0) this.round = null; }
    if (this.state !== 'on') return;
    this.arms();
    // (while he stumbles the arms let him by the first two times: he learns it before it hurts)
    this.riding = Math.max(0, this.riding - DT); const own = heroOf(fight), me: Body = Object.create(own, { struck: { value: (s: Struck) => { const took = own.struck({ ...s, share: s.share * YIP.arm * this.ease }); if (took) this.hit = true; return took; } } });
    this.hazards.tick(DT, this.riding > 0 && this.rode < YIP.hurts ? [] : [me, ...foesOf(fight, (f) => (f === foe ? ['wheel'] : undefined))]);
    if (this.leans && (this.leans.t -= DT) <= 0) { this.leans = null; this.missed++; mind.open = 0; }
    if (this.homes > 0) this.homes -= DT; else if (this.ball > 0) { if (this.ball === YIP.ball) this.tell({ type: 'ball' }); this.ball -= DT; if (!this.kicked && this.ball < YIP.ball / 2) { this.kicked = true; this.tell({ type: 'kick' }); } }
    for (const n of [2, 3] as const) if (this.stage === n - 1 && !this.riding && foe.hp <= Math.ceil(foe.maxHp * (1 - (n - 1) * THIRD)) && (n === 2 || this.child)) { this.stage = n; this.floor(); mind.open = 0; if (n === 3) { this.ball = YIP.ball; this.homes = 6; foe.hold(0.1); } this.tell({ type: 'stage', n }); break; }
    if (fight.fighter.down || !fight.fighter.alive) this.state = 'lost';
  }
  /** nothing of hers stays; she herself does, if she `stays` */
  stop(stays = false): void { if (this.fight.moves === this.lean) this.fight.moves = this.before; if (!stays && !this.foe.gone) this.fight.remove(this.foe); }
}
