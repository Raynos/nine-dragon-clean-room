// The winding gate (missions/m06-m10.md, M9, 7), its rules with no renderer. He winds; every full turn lifts it a hand, and the ratchet holds what he has. From knee
// height on those behind it come under it, one after another. Twice he has to leave the handle: a porter's bag is jammed in the bars, and the laundry
// boy has gone back for his basket. Meanwhile the steel door at the first landing comes down at its own speed, and nothing he does changes that. When it is at
// head height somebody shouts, and whoever still waits believes the lift and runs back under it. Four get out however slow he is; all nine if he is quick.
import type { Vec } from '../../core/hook';
import { STREET } from './place';

export const GATE = {
  people: 9, sure: 4, /** s for a turn, and m that it lifts */ turn: 0.85, lift: 0.13, /** how high they come under it, he himself, and it is all the way up (m) */ knee: 0.52, his: 1.15, top: 1.95,
  /** one comes after another (s) */ each: 2.1, /** the bag jams at this height (m); so many are out when the boy is missed */ jams: 0.8, missed: 5,
  /** the steel's time runs so much faster when all are out or gone back */ clear: 2.5, /** s after it is down until he is told where to go */ told: 7,
  /** the steel: s from the top to head height, where they shout (m), and s from there to the stone. The lower it is, the faster it comes */ slow: 32, shout: 1.75, fast: 20, /** m that it comes down between two blows of its chain */ link: 0.29, /** m from where he can wind, cut, or take the boy by the arm */ near: 1.3, boy: 1.6,
} as const;
/** where the bag is, and where the boy stands: on the landing, with his basket */
export const AT = { bag: { x: -0.5, y: 0, z: 0.55 }, boy: { x: 0.4, y: STREET.foot.y, z: STREET.foot.z - 1.9 }, /** and he, before the steel */ hand: { x: STREET.steel.x, y: STREET.foot.y, z: STREET.steel.z - 0.72 } } as const;
export type GateEvent = 'click' | 'jams' | 'cut' | 'out' | 'missed' | 'boy' | 'shout' | 'link' | 'shut';
export type Does = 'wind' | 'cut' | 'boy' | 'hand';
/** how high the steel stands after `t` seconds, whatever he does (m) */
export const steelAt = (t: number): number => (t < GATE.slow ? STREET.tall - ((STREET.tall - GATE.shout) * t) / GATE.slow : Math.max(0, GATE.shout * (1 - (t - GATE.slow) / GATE.fast)));
/** Her tables, thrown over when the lamps went out: they lie across his way from the wall, and he goes over them with a jump, or round their end by the rail. Null where they are not in his way, or the side that he stays on */
export function fence(p: Vec, from: number): number | null {
  const { x, to, high, thick } = STREET.tables; return p.z > to + 0.25 || p.y > high - 0.12 || Math.abs(p.x - x) > thick ? null : x + (from >= x ? thick : -thick);
}
/** Puts him there, and with him the body that he meets walls with. (His `pos` alone is not enough: that body stays behind, and from then on he is stopped by walls that are not there) */
interface Him { readonly pos: Vec; facing: number; carry(to: Vec, turned: number): void }
const shift = (him: Him, x: number, z: number, y = him.pos.y): void => { if (x !== him.pos.x || z !== him.pos.z) him.carry({ x, y, z }, 0); };
/** nobody gets through a gate that is down: he is put back */
export function bars(him: Him, lets: boolean): void { const { pos } = him, g = STREET.gate; if (!lets && Math.abs(pos.x) < STREET.open + 0.2 && pos.y > -0.6 && pos.z < g + 0.42 && pos.z > g - 1) shift(him, pos.x, g + 0.42); }
/** What holds him while the gate is wound: the handle draws him to it, and the bars, her tables and the steel stop him. `side`: where he last stood beside the tables (x); it gives back where he stands now */
export function holdsHim(him: Him, rules: WindingGate, winds: boolean, side: number, dt: number): number {
  const { pos } = him; if (winds) { const k = Math.min(1, dt * 7); shift(him, pos.x + (STREET.post.x + 0.1 - pos.x) * k, pos.z + (STREET.post.z + 0.66 - pos.z) * k); him.facing = Math.PI; }
  bars(him, rules.lets); const stop = fence(pos, side); if (stop !== null) shift(him, stop, pos.z); const now = stop === null ? pos.x : side;
  // (nobody walks through steel that is down. Whoever had gone on down the stair meanwhile is on this side of it)
  const { steel: at, wide } = STREET; if (rules.steel < 1.9 && pos.y < -1.2 && pos.x > at.x - wide - 0.1 && pos.z > at.z - 0.55) shift(him, Math.max(pos.x, at.x - wide + 0.3), at.z - 0.55, at.y + 0.02); return now;
}
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);

export class WindingGate {
  /** how high it is (m), and the turns he has done */ high = 0; turns = 0; /** the steel's foot over the stone (m) */ steel: number = STREET.tall; t = 0; out = 0;
  bag: 'not yet' | 'jammed' | 'cut' = 'not yet'; boy: 'waits' | 'missed' | 'follows' | 'out' | 'back' = 'waits'; /** how many have run back */ back = 0; shouted = false; /** s since the steel is on the stone */ down = 0; /** his hand is on the steel */ done = false;
  private next = 0;
  constructor(private readonly on: (e: GateEvent) => void = () => { /* nobody listens */ }) {}
  /** may he go under it? */ get lets(): boolean { return this.high >= GATE.his; }
  get waiting(): number { return GATE.people - this.out - this.back; }
  /** nobody is left to wind for */ get clear(): boolean { return this.waiting <= 0 && this.lets; }
  /** what he can do where he stands */
  can(p: Vec): Does | null {
    if (this.bag === 'jammed') return flat(p, AT.bag) < GATE.near && Math.abs(p.y) < 0.6 ? 'cut' : null;
    if (this.boy === 'missed') { if (flat(p, AT.boy) < GATE.boy && Math.abs(p.y - AT.boy.y) < 1) return 'boy'; if (this.lets) return null; }
    if (this.steel <= 0 && this.lets) return flat(p, AT.hand) < 1.7 && p.y < STREET.foot.y + 1 ? 'hand' : flat(p, STREET.post) < GATE.near && this.high < GATE.top && !this.clear ? 'wind' : null;
    if (this.clear) return null; return flat(p, STREET.post) < GATE.near && p.y > -0.6 && this.high < GATE.top ? 'wind' : null;
  }
  /** where he is wanted next: at the bag, with the boy, at the handle, at the steel when it is down. Null: he need only wait */
  get mark(): Vec | null {
    // (then no word and no mark, only the sound of it. Whoever still stands somewhere else a while after it is down is told)
    if (this.clear) return this.down > GATE.told ? AT.hand : null;
    if (this.bag === 'jammed') return AT.bag; if (this.boy === 'missed' && this.lets) return AT.boy; if (this.boy === 'follows') return { x: 0, y: 0, z: STREET.gate + 1.2 };
    return this.steel <= 0 && this.lets ? AT.hand : this.high < GATE.top ? STREET.post : null;
  }
  /** a press, for everything but the handle */
  press(p: Vec): void {
    const what = this.can(p); if (what === 'cut') { this.bag = 'cut'; this.on('cut'); } else if (what === 'boy') { this.boy = 'follows'; this.on('boy'); } else if (what === 'hand') this.done = true;
  }
  tick(dt: number, p: Vec, winds: boolean): void {
    // (once nobody is behind it any more he would only stand and wait: then its time runs faster, and it is still the steel's own)
    this.t += dt * (this.clear ? GATE.clear : 1); const was = this.steel; this.steel = steelAt(this.t); if (this.steel <= 0) this.down += dt; if (this.steel > 0 && Math.floor(this.steel / GATE.link) !== Math.floor(was / GATE.link)) this.on('link'); if (was > 0 && this.steel <= 0) this.on('shut');
    if (winds && this.can(p) === 'wind') { const n = Math.floor(this.turns); this.turns += dt / GATE.turn; this.high = Math.min(GATE.top, this.turns * GATE.lift); if (Math.floor(this.turns * 4) > n * 4 && Math.floor(this.turns * 4) !== Math.floor((this.turns - dt / GATE.turn) * 4)) this.on('click'); }
    if (this.bag === 'not yet' && this.high >= GATE.jams) { this.bag = 'jammed'; this.on('jams'); }
    if (this.boy === 'waits' && this.out >= GATE.missed) { this.boy = 'missed'; this.on('missed'); }
    // (he comes on Tao's arm, and is out when both are up)
    if (this.boy === 'follows' && p.z > STREET.gate + 0.5) { this.boy = 'out'; this.leaves(); }
    if (!this.shouted && this.steel <= GATE.shout) { this.shouted = true; this.on('shout'); const stay = Math.max(0, GATE.sure - this.out) + (this.boy === 'follows' ? 1 : 0); this.back = Math.max(0, this.waiting - stay); if (this.boy === 'waits' || this.boy === 'missed') this.boy = 'back'; }
    // (the bag is in their way as well; and the boy is not among those who stand at the bars)
    const free = this.high >= GATE.knee && this.bag !== 'jammed', atBars = this.waiting - (this.boy === 'out' || this.boy === 'back' ? 0 : 1); if (!free) return;
    if ((this.next -= dt) <= 0 && atBars > 0) { this.next = GATE.each; this.leaves(); }
  }
  private leaves(): void { this.out++; this.on('out'); }
  /** all who come are out, the steel is on the stone, and his hand has been on it */ get over(): boolean { return this.done && this.steel <= 0; }
}
