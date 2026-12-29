// K2, he holds one spot, in four grey rooms: Kang's doorway at the top of a stair (M3; M4's is the same with one man), the
// nine metres of floor by the iron door (M11), the footbridge with eleven people behind him (M17), and the brick doorway on
// the roof, with Zhen in front of it (M6). The rules are src/kit/stand.ts; here is only who comes, and when it is over.
import type * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import { clamp } from '../../core/rng';
import type { Foe } from '../../foes/foe';
import type { Nav } from '../../foes/nav';
import { M } from '../../metrics';
import { Moves } from '../../moves/moves';
import type { Bout, Player, Scene, Yard } from '../bout';
import type { One } from '../crowd';
import { comes, EXCHANGE, type Exchange } from '../exchange';
import { block, steps } from '../grey';
import { KitPad } from '../pad';
import type { Game, Shot } from '../room';
import { STAND, Stand, type StandPlan } from '../stand';
import { StandView } from '../stand-view';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });

export abstract class Holds implements Game {
  readonly said: string[] = [];
  ended: Game['ended'] = null;
  readonly stand: Stand; readonly moves: Moves;
  t = 0;
  /** people who are not in the fight, for whoever draws them */
  people: One[] = [];
  readonly wide: number;
  abstract readonly goal: string;
  /** on a long line the fight's own */
  get shot(): Partial<Shot> | undefined { return this.wide < 2 ? STAND.shot : undefined; }
  get lookFrom(): number | undefined { return this.wide < 2 ? this.stand.plan.out + Math.PI + STAND.beside : undefined; }
  constructor(readonly s: Scene, plan: StandPlan) {
    this.wide = plan.wide;
    // (all four come after Kang, so he has the Stop)
    s.fight.moves = this.moves = new Moves(s.fight, { does: (id) => id === 'stop' });
    this.stand = new Stand(s.fight, plan);
  }
  protected say(t: string): void { if (this.said.at(-1) !== t) this.said.push(t); }
  protected abstract goes(): void;
  tick(): void {
    this.t += M.tick;
    this.stand.tick(); this.goes();
    if (!this.ended && this.s.fight.fighter.down) this.ended = 'failed';
    if (this.ended) this.stand.end();
  }
}

// ---- 1. the doorway: fourteen of them, and one of him
export class Door extends Holds {
  readonly goal = 'Let nobody in'; readonly all = 14; readonly up = 6;
  private sent = 0; private nextT = 0.6; private in_ = 0;
  constructor(s: Scene) {
    super(s, { at: V(0, 0, 0), out: 0, wide: 0.75, inside: V(0, 0, -6), steps: Infinity });
    this.stand.onEvent((e) => {
      if (e.type === 'past') this.say('Behind you!');
      if (e.type === 'in') { this.in_++; this.say(this.in_ === 1 ? 'One is in.' : this.in_ === 2 ? 'Two are in.' : 'The show is over.'); }
    });
  }
  get beaten(): number { return this.sent - this.s.fight.foes.filter((f) => f.open && f.alive).length - this.in_; }
  get count(): string { return `${this.beaten} of ${this.all}`; }
  protected goes(): void {
    const here = this.s.fight.foes.filter((f) => f.open && f.alive).length;
    if ((this.nextT -= M.tick) <= 0 && this.sent < this.all && here < this.up) { this.stand.send('cleaver', 3, V(this.sent % 2 ? 0.7 : -0.7, -12 * 0.17, 8.4)); this.sent++; this.nextT = 1.1; }
    if (this.in_ >= 3) this.ended = 'failed';
    else if (this.sent === this.all && !here) this.ended = 'done';
  }
}

// ---- 2. nine metres: they run past his back, and the number is the clock
const NINE = { all: 40, every: 0.85, speed: 4.2, z: -1.7, x: 5.6 };
export class Nine extends Holds {
  readonly goal = 'Keep the floor clear behind you';
  through = 0; private left = NINE.all; private nextT = 0; private sendT = 0.4; private n = 0;
  readonly run: { x: number; stuck: boolean }[] = [];
  constructor(s: Scene) {
    super(s, { at: V(0, 0, 0), out: 0, wide: 4.5, front: 2, tries: 4.5, fills: 2, goods: [V(-4.2, 0, -1), V(0.4, 0, -1), V(4.2, 0, -1)] });
    const names = ['the rope', 'the masks', 'the lamp'];
    this.stand.onEvent((e) => {
      if (e.type === 'takes') this.say(`He has ${names[e.good!]}!`);
      if (e.type === 'away') this.say(`They have ${names[e.good!]}.`);
    });
  }
  get count(): string { return `${this.through} of ${NINE.all}`; }
  protected goes(): void {
    const { fight } = this.s, here = fight.foes.filter((f) => f.open && f.alive).length;
    if ((this.sendT -= M.tick) <= 0 && here < 4) { const x = [-3.4, 3.2, -0.6, 2, -2.2][this.n % 5]; this.stand.send(this.n % 3 === 2 ? 'lampbreaker' : 'cleaver', 8, V(x, 0, 11.5)); this.n++; this.sendT = 1.6; }
    // one behind the other: whoever has a thief in front of him stops, and so does everybody after him
    const them = fight.foes.filter((f) => f.alive && f.open && Math.abs(f.pos.z - NINE.z) < 1);
    this.run.forEach((r, i) => {
      r.stuck = them.some((f) => f.pos.x > r.x - 0.2 && f.pos.x < r.x + 1.5) || (i > 0 && this.run[i - 1].x - r.x < 0.75);
      if (!r.stuck) r.x += NINE.speed * M.tick;
    });
    if ((this.nextT -= M.tick) <= 0 && this.left > 0 && (this.run.at(-1)?.x ?? 9) > -NINE.x + 1) { this.run.push({ x: -NINE.x, stuck: false }); this.left--; this.nextT = NINE.every; }
    while (this.run[0] && this.run[0].x > NINE.x) { this.run.shift(); this.through++; }
    this.people = this.run.map((r) => ({ x: r.x, y: 0, z: NINE.z, facing: Math.PI / 2 }));
    if (this.stand.holds.every((h) => h === 'gone')) this.ended = 'failed';
    else if (this.through >= NINE.all) this.ended = 'done';
  }
}

// ---- 3. the bridge: each step he gives, the eleven behind him bunch up
const DECK = { people: 11, speed: 0.3, from: -1.5, to: -14, apart: 0.8 };
export class Deck extends Holds {
  readonly goal = 'Hold them until everyone is across';
  /** where the last of them is */
  override get shot(): Partial<Shot> { return STAND.low; }
  override get lookFrom(): undefined { return undefined; }
  tail = DECK.from; cries = 0; private bunched = false; private sent = 0;
  constructor(s: Scene) {
    super(s, { at: V(0, 0, 0), out: 0, wide: 0.95, fills: 1.2, steps: 40, moves: (t) => t.attack.id === 'shove' || t.attack.heavy === true });
    for (let i = 0; i < 4; i++) this.more(5 + Math.floor(i / 2) * 1.6);
  }
  private more(z: number): void { this.stand.send(this.sent < 2 || this.sent % 3 === 0 ? 'shield' : 'baton', 11, V(this.sent % 2 ? 0.5 : -0.5, 0, z)); this.sent++; }
  get count(): string { return `${this.ended === 'done' ? DECK.people : Array.from({ length: DECK.people }, (_, i) => this.tail - Math.floor((DECK.people - 1 - i) / 2) * DECK.apart).filter((z) => z < DECK.to).length} of ${DECK.people} across`; }
  protected goes(): void {
    const { fight, hero } = this.s, near = hero.pos.z - this.tail < 0.95;
    if (near && !this.bunched) { this.cries++; this.say('Mind the little one!'); }
    this.bunched = near;
    this.tail = Math.min(this.tail - (near ? 0 : DECK.speed * M.tick), hero.pos.z - 0.62);
    if (fight.foes.filter((f) => f.open && f.alive).length < 4) this.more(hero.pos.z + 9);
    this.people = Array.from({ length: DECK.people }, (_, i) => ({ x: i % 2 ? 0.4 : -0.4, y: 0, z: this.tail - Math.floor(i / 2) * DECK.apart * (near && i < 4 ? 0.7 : 1), facing: Math.PI }));
    if (this.stand.past > 0) { this.say('They are through.'); this.ended = 'failed'; }
    else if (this.tail <= DECK.to) this.ended = 'done';
  }
}

// ---- 4. one step, and Zhen
/** One blow of hers that he does not stop is forgiven, and from the third try on two: it costs him health, never the last of it (`left`, a share), and her clock
 *  runs on. `after`: so long (s) the blow has him, and `back`: so fast he is on his spot again (m/s) */
export const FORGIVES = { first: 1, later: 2, tries: 2, left: 0.25, after: 0.5, back: 3 } as const;
export class Step extends Holds {
  readonly goal = 'Don\'t leave the step';
  readonly her: { foe: Foe; mind: Exchange };
  threads = 0; lostTries = 0; /** blows of this try that he did not stop */ missed = 0; private backT = 0; /** since a forgiven one hit him (s), until he is on his spot again */ private returns = -1; private readonly from: Vec;
  constructor(s: Scene, /** where that doorway stands, and which way it looks */ private readonly place: { at: Vec; out: number } = { at: V(0, 0, 0), out: 0 }, /** her ways, where the fight's own don't know the ground */ nav?: Nav) {
    const { at, out } = place, before = V(at.x + 0.3 * Math.cos(out) + EXCHANGE.off * Math.sin(out), at.y, at.z + EXCHANGE.off * Math.cos(out) - 0.3 * Math.sin(out));
    super(s, { at, out, wide: 0.75, steps: 3, step: 0.42, moves: () => true });
    this.from = { ...s.hero.pos };
    this.stand.fence(0.45);
    this.her = comes(s.fight, 6, before, Math.PI + out, () => this.backT <= 0 && !s.fight.fighter.down && this.stand.held, nav);
    this.stand.onEvent((e) => {
      if (e.type === 'stopped' && e.heavy) { this.threads++; this.say('A few threads of her tassel float away.'); }
      if (e.type === 'lost' && this.returns < 0) this.begins();
    });
    s.fight.on((e) => {
      const { fighter } = s.fight; if (e.type !== 'hurt' || e.tell.foe !== this.her.foe || this.ended) return;
      // (said before he would fall, combat/fighter.ts: nobody dies in it)
      fighter.hp = Math.max(fighter.hp, Math.ceil(fighter.maxHp * FORGIVES.left)); if (this.backT > 0) return;
      // (that it was a miss he feels as after any blow: he staggers or falls, is driven off his spot, and has to get back to it)
      if (++this.missed <= this.forgives) this.returns = 0; else this.begins();
    }, this.her.foe);
  }
  get forgives(): number { return this.lostTries >= FORGIVES.tries ? FORGIVES.later : FORGIVES.first; }
  /** once more, from her first cut */
  private begins(): void { if (this.backT > 0) return; this.lostTries++; this.missed = 0; this.returns = -1; this.backT = 1.6; this.say('Again, then. Quickly.'); }
  /** there is only her: she is seen coming, and the lens closes in as she does */
  private get wideOpen(): number { const p = this.her.foe.pos, h = this.s.hero.pos; return clamp((Math.hypot(p.x - h.x, p.z - h.z) - 2.4) / 2.4, 0, 1); }
  override get shot(): Partial<Shot> { const k = this.wideOpen, { tilt, boom, rise, side } = STAND.shot; return { tilt: tilt + 0.06 * k, boom: boom + 0.55 * k, rise, side: side + 1.1 * k }; }
  get count(): string { return `${Math.max(0, Math.ceil(EXCHANGE.lasts - this.her.mind.t))} s`; }
  protected goes(): void {
    const { fight, hero } = this.s, { mind } = this.her;
    // forgiven: as soon as he is on his feet he is back on his spot
    if (this.returns >= 0 && (this.returns += M.tick) > FORGIVES.after && !fight.fighter.floored) { const far = Math.hypot(hero.pos.x - this.from.x, hero.pos.z - this.from.z); if (far < 0.35) { this.returns = -1; this.stand.lost = false; } else fight.fighter.step(Math.atan2(this.from.x - hero.pos.x, this.from.z - hero.pos.z), far, far / FORGIVES.back); }
    if (this.backT > 0 && (this.backT -= M.tick) <= 0) { hero.teleport(this.from); hero.facing = this.place.out; fight.fighter.hp = fight.fighter.maxHp; mind.again(); this.stand.lost = false; }
    if (this.backT <= 0 && mind.t > 14 && mind.t < 14.1) this.say('Six hundred people. One stair.');
    if (this.backT <= 0 && mind.t > 33 && mind.t < 33.1) this.say('The east side\'s gone. There\'s no floor behind that door.');
    if (mind.over) this.ended = 'done';
  }
}

/** Holds a spot as a player would: goes to where he is needed, puts the blade up for what comes and lets it go after, and cuts whoever is open */
export class Keeper implements Player {
  readonly hand = new KitPad(); look = { yaw: Math.PI, pitch: -0.12 };
  private cutT = 0; private seen = new WeakMap<object, number>();
  /** how: 'well'; 'idle' stands there; 'leaves' walks off; 'mashes' cuts and never stops one */
  constructor(readonly g: Holds, readonly s: Scene, readonly how: string) {}
  private spot(): { x: number; z: number } {
    const { stand: st } = this.g, { fight, hero } = this.s;
    if (this.g.wide < 2) return st.spot(Math.max(-0.1, st.line), 0);
    // on a long line: to whoever is through first, then to whoever is nearest to getting through
    const all = fight.foes.filter((f) => f.open && f.alive && f.awake), in_ = all.filter((f) => st.rel(f.pos).out < 0).sort((a, b) => st.rel(a.pos).out - st.rel(b.pos).out)[0];
    if (in_) return in_.pos;
    const next = all.sort((a, b) => st.rel(a.pos).out - st.rel(b.pos).out)[0];
    return next ? st.spot(0.3, clamp(st.rel(next.pos).side, -this.g.wide + 0.6, this.g.wide - 0.6)) : hero.pos;
  }
  think(): void {
    const { hand, look, how } = this, { fight, hero: h } = this.s;
    hand.now += M.tick; this.cutT -= M.tick; hand.move.x = hand.move.y = 0;
    if (how === 'idle' || fight.fighter.down) return;
    if (how === 'leaves') { hand.to(h.pos, 7, -5, look); return; }
    // a blow in front of him that he has had a fifth of a second to see
    const near = fight.director.tells.filter((t) => !t.struck && !t.cancelled && !t.attack.feint && t.attack.mul > 0 && t.foe.open && Math.hypot(t.foe.pos.x - h.pos.x, t.foe.pos.z - h.pos.z) < 5.4).filter((t) => { const at = this.seen.get(t) ?? fight.time; this.seen.set(t, at); return fight.time - at > 0.2; }).sort((a, b) => a.strikeAt - b.strikeAt)[0], left = near ? near.strikeAt - fight.time : 9;
    if (how !== 'mashes' && left < 0.32 && (fight.fighter.act === null || near?.attack.heavy)) { hand.press('parry'); return; }
    if (hand.isHeld('parry')) { hand.release('parry'); return; }
    const to = this.spot(), far = Math.hypot(to.x - h.pos.x, to.z - h.pos.z), foe = fight.foes.filter((f) => f.open && f.alive).sort((a, b) => Math.hypot(a.pos.x - h.pos.x, a.pos.z - h.pos.z) - Math.hypot(b.pos.x - h.pos.x, b.pos.z - h.pos.z))[0], d = foe ? Math.hypot(foe.pos.x - h.pos.x, foe.pos.z - h.pos.z) : 9;
    if (foe) look.yaw = Math.atan2(foe.pos.x - h.pos.x, foe.pos.z - h.pos.z) + Math.PI;
    if (far > (this.g.wide > 2 ? 1.1 : 0.3)) hand.to(h.pos, to.x, to.z, look, clamp(far * 1.6, 0.3, 1));
    // (no cut that he would still be in when the next blow lands)
    if (d < 2.3 && this.cutT <= 0 && (how === 'mashes' || left > 0.75)) { hand.tap('attack'); this.cutT = 0.3; }
  }
}

const wall = (x0: number, x1: number, z0: number, z1: number, h = 4): Solid => block(x0, x1, 0, h, z0, z1);
const door = (z: number, half: number, x: number): Solid[] => [wall(-x, -half, z - 0.25, z + 0.25), wall(half, x, z - 0.25, z + 0.25), block(-half, half, 2.3, 4, z - 0.25, z + 0.25)];
const YARDS: Record<string, () => Yard> = {
  door: () => ({ solids: [block(-5, 5, -1, 0, -9, 3.2, 'floor'), ...door(0, 0.75, 5), wall(-5, -4.6, -9, 0), wall(4.6, 5, -9, 0), wall(-5, 5, -9.4, -9), wall(-1.9, -1.5, 3, 9.5, 1), wall(1.5, 1.9, 3, 9.5, 1),
    ...steps(0, -12 * 0.17, 3.2 + 12 * 0.32, '-z', 12, 0.17, 0.32, 1.5), block(-5, 5, -12 * 0.17 - 1, -12 * 0.17, 3.2 + 12 * 0.32, 13, 'floor')], spawn: V(0, 0, -0.1), facing: 0 }),
  nine: () => ({ solids: [block(-7, 7, -1, 0, -5, 14, 'floor'), wall(-7, 7, -5.4, -5), wall(-7.4, -7, -5, 14), wall(7, 7.4, -5, 14)], spawn: V(0, 0, 0), facing: 0 }),
  deck: () => ({ solids: [block(-1.05, 1.05, -0.4, 0, -22, 16, 'floor'), block(-1.12, -1.05, -0.4, 1, -22, 16), block(1.05, 1.12, -0.4, 1, -22, 16), block(-4, 4, -1, 0, -28, -22, 'pass')], spawn: V(0, 0, 0), facing: 0 }),
  step: () => ({ solids: [block(-6, 6, -1, 0, -5, 10, 'floor'), ...door(-0.55, 0.75, 2.4), wall(-2.4, -2, -5, -0.8), wall(2, 2.4, -5, -0.8), wall(-2.4, 2.4, -5, -4.6)], spawn: V(0, 0, 0), facing: 0 }),
};
const KEYS = 'Hold {parry} and stand still: the Stop, once for each blow.';
const bout = (id: string, name: string, level: number, begin: (s: Scene) => Holds): Bout<Holds> => ({
  id, name, row: 'K2', keys: KEYS, level, yard: YARDS[id], begin, bot: (g, s, how) => new Keeper(g, s, how), view: (g, _s, scene: THREE.Scene) => new StandView(g, scene),
});
export const bouts: Bout<Holds>[] = [
  bout('door', 'A doorway, alone', 4, (s) => new Door(s)), bout('nine', 'Nine metres of floor', 11, (s) => new Nine(s)),
  bout('deck', 'The middle of a bridge', 14, (s) => new Deck(s)), bout('step', 'One step, and Zhen', 8, (s) => new Step(s)),
];
