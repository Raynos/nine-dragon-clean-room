// Mission 19, the valve hall (missions/m16-m20.md, M19, part 3): the rules of the fight, with no renderer. One long wall of pipes and six red wheels. Mrs Fong's
// people come two at a time, and with each pair she turns the hall itself against him:
//   steam   twin knives. A pipe knocks three times and then blows, always the one he stands nearest to. It takes her people too, and more of them: put them there
//   water   spears. It comes in to the shin: a dash is short in it, a step leaves a wake. The iron steps stay dry
//   dark    quick swords. Only the dials still glow, and one goes out when a man passes it
// Every wheel he opens takes something from her: after the second there is no more steam, after the fourth the water runs off, after the fifth the lamp comes back.
// The next pair does not wait for the wheels: whoever only fights has steam, water and the dark all at once in the end.
// She strolls along the wall behind her own people. She is nobody to fight: Tao does not swing at her, and if the player tries, he pulls it.
//
// The hall has metres of its own: where it lies in the city, `door` says (nothing said: at zero). The fight, the steam, the water and the men are the city's; `at`, the wheels and
// Mrs Fong's own place are the hall's.
//
//   const v = new Valves(fight, { pair: 0, open: 0, level });     v.tick(hand) once a tick, after the fight's own;  v.state: 'on', 'won', 'lost'
import { OWN } from '../../foes/kinds';
import type { Look } from '../../actors/mover';
import type { Tell } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import type { FightControls } from '../../combat/fighter';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import type { Foe } from '../../foes/foe';
import type { OwnKind } from '../../foes/mind';
import type { Nav } from '../../foes/nav';
import { Flood } from '../../kit/flood';
import { foesOf, Hazards, heroOf, Steam, type Body, type Cue } from '../../kit/hazards';
import { M } from '../../metrics';
import type { MoveLayer } from '../../moves/layer';
import { Doorway } from '../m3/where';

const DT = M.tick, V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** the hall: x along the wall of pipes, which is at -z; the market is behind +z */
export const HALL = {
  hx: 13, z0: -4.6, z1: 5, high: 5,
  /** the six wheels, in the order the water comes: where they are on the wall (x), and how high */ wheels: [-10.5, -6.3, -2.1, 2.1, 6.3, 10.5] as const, up: 1.35,
  /** between two wheels a pipe that blows into the hall: x, how high, how far (m) */ pipes: [-8.4, -4.2, 0, 4.2, 8.4] as const, mouth: 1.05, blows: 5.6,
  /** the iron steps: their middles, half of their width and depth, and how high they are */ steps: [V(-5.2, 0, 3.2), V(5.2, 0, 3.2)] as const, half: { x: 2, z: 1.1 }, stand: 0.44,
  /** the door from the market, and where her people come out of it */ door: V(0, 0, 5), comes: [V(-1, 0, 4.1), V(1, 0, 4.1)] as const,
} as const;
export const PAIRS = [
  { trick: 'steam', kind: 'knives', wheels: [0, 1] }, { trick: 'water', kind: 'spear', wheels: [2, 3] }, { trick: 'dark', kind: 'dashsword', wheels: [4] },
] as const;
export type Trick = (typeof PAIRS)[number]['trick'];
export const VALVES = {
  /** her six are the best there are for hire: elites, and as they come in twos each has half of what an elite has who comes alone (foes/data.ts: 6 and 8). The steam breaks their balance at once */ best: { hp: 3, poise: 4.2 },
  /** a wheel: held for so long (s), from so near (m) */ hold: 0.8, near: 1.25,
  /** the steam: the first of it after so long, and then every so often (s); for so long (s). Her people lose so many times what he would */ first: 2.2, every: 3.6, blows: 1.3, theirs: 2.5,
  /** the water: so deep (m), and it comes and goes at so much a second */ shin: 0.36, rises: 0.18, falls: 0.3,
  /** the dark comes so long after the pair (s) */ lamp: 2.5,
  /** Mrs Fong: how fast she strolls (m/s), and how far from him she always is (m) */ strolls: 0.9, apart: 6,
  /** a blow at her is pulled: nearer than this (m), and this much before him (rad) */ spared: { near: 2.8, wide: 0.8 },
} as const;
export type ValveEvent = { type: 'open'; wheel: number } | { type: 'trick'; trick: Trick; on: boolean } | { type: 'pulled' } | { type: 'broken'; wheel: number };

const best = (kind: string): OwnKind => { const own = OWN[kind]!; return { ...own, elite: true, ...VALVES.best }; };
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
/** She is nobody to swing at: a blow that would begin with her before him, and nobody nearer, does not begin */
class Pulls implements MoveLayer {
  constructor(private readonly v: Valves, readonly inner: MoveLayer | null) {}
  hands(c: FightControls, look: Look): FightControls {
    const { v } = this, own: FightControls = !v.atHer ? c : { get move() { return c.move; }, isHeld: (a) => a !== 'attack' && a !== 'heavy' && c.isHeld(a), heldFor: (a) => (a === 'attack' || a === 'heavy' ? 0 : c.heldFor(a)), consume: (a) => { const is = c.consume(a); if (!is || (a !== 'attack' && a !== 'heavy')) return is; v.pulls(); return false; } } as FightControls;
    return this.inner?.hands(own, look) ?? own;
  }
  after(look: Look): void { this.inner?.after(look); }
  meets(tell: Tell, mul: number, d: Vec, heavy: boolean): boolean { return this.inner?.meets(tell, mul, d, heavy) ?? false; }
  may(what: 'drop'): boolean { return this.inner?.may(what) ?? true; }
}

/** What is in the hall for good: the pipes that blow, and the water on its floor. One for all three pairs, so that nothing jumps between two of them */
export class Works {
  readonly flood: Flood; readonly steam: Steam[]; readonly hazards: Hazards;
  constructor(readonly door = new Doorway()) {
    const a = door.to(-HALL.hx, 0, HALL.z0 - 0.4), b = door.to(HALL.hx, 0, HALL.z1), { x, z } = door.dir(0, 1);
    this.flood = new Flood([{ id: 'hall', x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), floor: door.at.y, top: door.at.y }]);
    this.steam = HALL.pipes.map((p) => new Steam({ from: door.to(p, HALL.mouth, HALL.z0), dir: V(x, 0, z), len: HALL.blows, r: 0.7 })); this.hazards = new Hazards(this.steam);
  }
  /** the water goes that high over the floor (m), at so much a second */
  rises(to: number, speed: number): void { this.flood.rise('hall', this.door.at.y + to, speed); }
}
export class Valves {
  private readonly deaf: () => void;
  state: 'on' | 'won' | 'lost' = 'on';
  /** how many wheels are open, from the first on */ open: number;
  /** what she has turned on just now: this pair's, and whatever he has left her of those before */ readonly tricks = new Set<Trick>();
  /** the wheel he has his hands on, and for how long (s) */ turning: { wheel: number; t: number } | null = null;
  readonly men: Foe[] = []; readonly flood: Flood; readonly hazards: Hazards; readonly steam: Steam[]; readonly works: Works; private readonly door: Doorway;
  /** where she is, and which way she goes */ readonly fong = { pos: V(HALL.wheels[5], 0, HALL.z0 + 1.1), way: -1 };
  /** he pulled a blow at her so long ago (s) */ pulled = Infinity;
  private t = 0; private next: number = VALVES.first; private freed = true; private gone = false; private readonly before: MoveLayer | null; private readonly layer: Pulls; private readonly ears: ((e: ValveEvent) => void)[] = [];
  constructor(readonly fight: Fight, readonly o: { /** which of the three pairs */ pair: 0 | 1 | 2; /** how many wheels were open as it came */ open?: number; level: number; works?: Works; /** the ways in the hall, where the city's own don't know its floor */ nav?: Nav }) {
    this.open = o.open ?? PAIRS[o.pair].wheels[0]!; const works = (this.works = o.works ?? new Works()), door = (this.door = works.door);
    this.flood = works.flood; this.steam = works.steam; this.hazards = works.hazards; for (const p of this.steam) p.kill(); works.rises(o.pair > 0 && this.open < 4 ? VALVES.shin : 0, o.pair > 1 ? 9 : VALVES.rises);
    this.before = fight.moves; this.layer = new Pulls(this, fight.moves); fight.moves = this.layer;
    this.deaf = fight.on((e) => { if (!this.gone && e.type === 'hurt') this.breaks(); });
    for (const at of HALL.comes) { const f = fight.spawn('cleaver_boy', o.level, door.to(at.x, at.y, at.z), { facing: Math.PI + door.out, committed: true, ...(o.nav ? { nav: o.nav } : {}), own: best(PAIRS[o.pair].kind) }); f.wake(); this.men.push(f); }
    for (const p of PAIRS.slice(0, o.pair)) if (this.open <= p.wheels.at(-1)!) this.tricks.add(p.trick); if (this.pair.trick !== 'dark') this.turns(this.pair, true);
  }
  get pair(): (typeof PAIRS)[number] { return PAIRS[this.o.pair]; }
  on(f: (e: ValveEvent) => void): void { this.ears.push(f); }
  onCue(f: (c: Cue) => void): void { this.hazards.onCue((c) => { if (!this.gone) f(c); }); }
  private say(e: ValveEvent): void { for (const f of this.ears) f(e); }
  /** those of the pair who still stand */ get up(): Foe[] { return this.men.filter((f) => f.alive && f.open && !f.gone); }
  /** the wheel that can be turned now: always the next one, as far as this pair's */ get due(): number | null { const n = this.open; return this.state === 'on' && n <= this.pair.wheels.at(-1)! ? n : null; }
  /** he, in the hall's metres */ private get him(): Vec { return this.door.from(this.fight.hero.pos); }
  /** where he stands to turn it */ at(wheel: number): Vec { return V(HALL.wheels[wheel]!, 0, HALL.z0 + 0.75); }
  /** what his hands can do here */ get can(): number | null { const n = this.due; return n !== null && this.fight.hero.grounded && flat(this.him, this.at(n)) < VALVES.near ? n : null; }
  /** she stands before him, and nobody of hers is nearer */
  get atHer(): boolean {
    const h = this.him, d = flat(h, this.fong.pos), { near, wide } = VALVES.spared; if (d > near || Math.abs(angDiff(this.fight.hero.facing - this.door.out, Math.atan2(this.fong.pos.x - h.x, this.fong.pos.z - h.z))) > wide) return false;
    return !this.up.some((f) => flat(f.pos, this.fight.hero.pos) < d + 0.6);
  }
  pulls(): void { if (this.pulled > 0.6) { this.pulled = 0; this.say({ type: 'pulled' }); } }
  /** a hit takes his hands off the wheel, and he has to take hold of it again */
  private breaks(): void { const w = this.turning; this.freed = false; if (w && w.t > 0) this.say({ type: 'broken', wheel: w.wheel }); this.turning = null; }
  private turns({ trick }: (typeof PAIRS)[number], on: boolean): void {
    if (this.tricks.has(trick) === on) return; if (on) this.tricks.add(trick); else this.tricks.delete(trick);
    if (trick === 'water') this.works.rises(on ? VALVES.shin : 0, on ? VALVES.rises : VALVES.falls); if (trick === 'steam' && !on) for (const s of this.steam) s.kill();
    this.say({ type: 'trick', trick, on });
  }
  tick(hand: Pick<FightControls, 'isHeld'>): void {
    const { fight } = this, { hero } = fight; this.t += DT; this.pulled += DT;
    if (this.state === 'on' && (fight.fighter.down || !fight.fighter.alive)) this.state = 'lost';
    if (this.state === 'on') { this.hers(); this.winds(hand.isHeld('interact')); this.strolls(); if (!this.up.length && (this.o.pair < 2 || this.due === null)) this.state = 'won'; }
    const mine = heroOf(fight), theirs = foesOf(fight).map((b): Body => ({ id: b.id, get pos() { return b.pos; }, get grounded() { return b.grounded; }, get tall() { return b.tall; }, struck: (s) => b.struck({ ...s, share: s.share * VALVES.theirs, how: 'down' }) }));
    this.hazards.tick(DT, [mine, ...theirs]); this.flood.tick(DT, [hero, ...fight.foes]);
  }
  private hers(): void {
    if (this.pair.trick === 'dark' && this.due !== null && this.t > VALVES.lamp) this.turns(this.pair, true);
    if (!this.tricks.has('steam') || (this.next -= DT) > 0) return; this.next = VALVES.every;
    // (the one he stands nearest to: he hears which, and has a second to have somebody else stand there)
    const h = this.fight.hero.pos; this.steam.reduce((a, b) => (flat(b.at, h) < flat(a.at, h) ? b : a)).wake(VALVES.blows);
  }
  private winds(held: boolean): void {
    if (!held) this.freed = true; const n = this.can; if (n === null || !held || !this.freed) { this.turning = null; return; }
    const w = this.turning?.wheel === n ? this.turning : (this.turning = { wheel: n, t: 0 }); if ((w.t += DT) < VALVES.hold) return;
    // (and the next one wants a hold of its own)
    this.turning = null; this.freed = false; this.open = n + 1; this.say({ type: 'open', wheel: n }); for (const p of PAIRS) if (p.wheels.at(-1) === n) this.turns(p, false);
  }
  /** along the wall, never near him, and turning round where he is in her way */
  private strolls(): void {
    const { pos } = this.fong, h = this.him, end = HALL.wheels[5] + 1, away = Math.sign(pos.x - h.x) || 1, d = Math.abs(pos.x - h.x);
    if (Math.abs(pos.x) >= end) this.fong.way = -Math.sign(pos.x); if (d < VALVES.apart && Math.abs(pos.x + away) < end) this.fong.way = away; if (d < 2.4 && Math.abs(pos.x) >= end - 0.2) return;
    pos.x = Math.max(-end, Math.min(end, pos.x + this.fong.way * VALVES.strolls * (d < VALVES.apart ? 1.6 : 1) * DT));
  }
  /** nothing of it stays but the wheels that are open */
  stop(): void { this.gone = true; this.deaf(); if (this.fight.moves === this.layer) this.fight.moves = this.before; for (const f of this.men) if (!f.gone && f.alive) this.fight.remove(f); (this.fight.hero as { wade?: number }).wade = 1; }
}
