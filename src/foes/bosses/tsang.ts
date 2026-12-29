// Tsang, forty-one fights and no real one (story-v2/bosses-and-zone.md): the rules of his fight, with no renderer. Station Road, level 3. The sword hangs
// on the rope; both have their fists. What tires him is air: a block costs him nothing, a miss does.
//   Round one    straight punches, quick and correct. After three that hit nothing his gloves sink and his mouth opens: then he can be hit.
//   Round two    he works on the body and walks one into the ropes. With his own back on a rope he leans, and comes off it twice as fast.
//   Round three  he throws everything: his knees bend, and the right comes up from the floor. Slipped, there is the whole of him. He gets up at nine, once.
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Weak } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import type { Physics } from '../../core/physics';
import { angDiff, clamp } from '../../core/rng';
import { M } from '../../metrics';
import type { Attack } from '../data';
import type { Blow, Foe } from '../foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../mind';

const DT = M.tick, THIRD = 1 / 3;
export const TSANG = {
  /** punches into the air until his gloves sink, and for how long they do (s) */
  tires: 3, sinks: 2.2,
  /** a punch counts as a miss when he was no further away than this (m): nobody tires him from across the ring */
  near: 3,
  /** what gets through his gloves from the front; from the side; and while they are down */
  through: 0.25, side: 0.6, open: 1.5,
  /** m/s in each round */
  pace: [2.2, 2.6, 2.9],
  /** s between two of his rows of punches, in each round; between the rounds */
  rests: [0.9, 0.8, 0.7], bell: 3,
  /** s between two punches of one row, and once more after one that has hit: a slow hand has to see that there is another (tests/foes/tsang.test.ts) */
  gap: 0.4,
  /** so near a rope (m) his back is on it; how long he leans (s); at the latest he goes there by himself after so long (s) */
  rope: 0.55, leans: 0.55, goes: 7,
  /** how long the whole of him is open after the big one has met air (s) */
  whole: 2.6,
  /** he lies until nine (s), and gets up with so much of his health */
  count: 9, again: 0.24,
  eases: [1, 0.8, 0.6],
} as const;
const punch = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, strike: 'arc', does: 'dodge', from: [0, 2.1], wind: 0.45, recover: 0.2, cd: 0.05, mul: 0.3, reach: 1.25, arc: 70, lunge: 0.6, knock: 0.6, lock: 0.12, ...o });
export const PUNCHES: Readonly<Record<'jab' | 'cross' | 'body' | 'spring' | 'rise', Attack>> = {
  jab: punch('jab', 'Straight left', {}),
  cross: punch('cross', 'Straight right', { wind: 0.6, recover: 0.35, mul: 0.45, reach: 1.35, lunge: 0.7, knock: 1.5 }),
  body: punch('body', 'To the body', { wind: 0.65, recover: 0.3, mul: 0.45, arc: 100, knock: 3.5 }),
  spring: punch('spring', 'Off the rope', { from: [0, 4.4], wind: 0.5, recover: 0.5, mul: 0.7, lunge: 2.8, reach: 1.3, knock: 5 }),
  rise: punch('rise', 'Up from the floor', { wind: 0.7, recover: 0.4, mul: 1, reach: 1.3, lunge: 0.9, knock: 6, heavy: true, lock: 0.2 }),
};
/** what follows what */
const ROWS: readonly (readonly (readonly (keyof typeof PUNCHES)[])[])[] = [[['jab', 'jab', 'cross'], ['jab', 'cross']], [['body', 'body', 'cross'], ['jab', 'body']], [['jab', 'rise'], ['cross', 'rise'], ['rise']]];

// ---------------------------------------------------------------- the ring
/** The ropes, while they fight: low enough for the lens to see over, and nobody gets out over them */
export class Ropes {
  private body: RAPIER.RigidBody | null;
  constructor(private readonly phys: Physics, readonly middle: Vec, readonly yaw = 0, /** half the ring, inside the ropes (m) */ readonly half = 2.5) {
    const rot = { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, t = 0.08;
    this.body = phys.addStatic([[0, 1], [0, -1], [1, 0], [-1, 0]].map(([x, z]) => { const p = this.world(x * (half + t), z * (half + t)); return { x: p.x, y: middle.y + 0.5, z: p.z, hx: x ? t : half + 2 * t, hy: 0.5, hz: z ? t : half + 2 * t, rot }; }));
  }
  /** from the ring's own metres into the place's, and back */
  world(x: number, z: number): { x: number; z: number } { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return { x: this.middle.x + x * c + z * s, z: this.middle.z - x * s + z * c }; }
  own(p: { x: number; z: number }): { x: number; z: number } { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), dx = p.x - this.middle.x, dz = p.z - this.middle.z; return { x: dx * c - dz * s, z: dx * s + dz * c }; }
  /** how far the nearest rope is, and which way it is from the middle (unit) */
  nearest(p: Vec): { d: number; x: number; z: number } {
    const o = this.own(p), side = Math.abs(o.x) > Math.abs(o.z), to = side ? { x: Math.sign(o.x) || 1, z: 0 } : { x: 0, z: Math.sign(o.z) || 1 }, w = this.world(to.x, to.z);
    return { d: this.half - Math.max(Math.abs(o.x), Math.abs(o.z)), x: w.x - this.middle.x, z: w.z - this.middle.z };
  }
  /** who has got over them after all is put back inside */
  keeps(p: Vec): Vec | null { const o = this.own(p), m = this.half - 0.3; if (Math.abs(o.x) <= this.half + 0.05 && Math.abs(o.z) <= this.half + 0.05) return null; const w = this.world(clamp(o.x, -m, m), clamp(o.z, -m, m)); return { x: w.x, y: this.middle.y + 0.02, z: w.z }; }
  end(): void { if (this.body) this.phys.world.removeRigidBody(this.body); this.body = null; }
}

// ---------------------------------------------------------------- him
export type TsangEvent = { type: 'miss'; n: number } | { type: 'sinks' | 'leans' | 'up' | 'beaten' } | { type: 'bell'; round: 2 | 3 } | { type: 'count'; n: number };
export interface TsangSetup { ropes: Ropes; /** how often he has lost to him */ tries?: number; /** his brother's plaster is out of his wraps: a third less */ clean?: boolean; on?: (e: TsangEvent) => void }
export class Tsang implements Mind {
  readonly look: Shown = { stance: 'guard', k: 1 };
  readonly dogged = true; readonly swivel = 9;
  /** in a ring this small nobody overlooks him: he strikes whichever way the lens is turned */ readonly looms = 3;
  round: 1 | 2 | 3 = 1; /** punches into the air since his gloves last sank */ misses = 0; /** s his gloves are down */ open = 0; /** s on the floor */ down = 0; private fell = false;
  private rest = 0.6; /** s until the next punch of a row */ private gap = 0; private bell = 0; private lean = 0; private since = 0; private row: readonly (keyof typeof PUNCHES)[] = []; private turn = 0; private saw: Act | null = null; private met = false; private near = false; private begun = false;
  constructor(readonly f: Foe, private readonly b: Grip, readonly o: TsangSetup) {
    f.fight.on((e) => { if ((e.type !== 'hurt' && e.type !== 'parry') || e.tell.foe !== f) return; this.met = true; if (e.type === 'hurt') this.gap = TSANG.gap; }, f);
  }
  private get far(): number { const h = this.f.fight.hero.pos; return Math.hypot(h.x - this.f.pos.x, h.z - this.f.pos.z); }
  private get floor(): number { return this.round === 3 ? (this.fell ? 0 : 1) : Math.ceil(this.f.maxHp * (1 - this.round * THIRD)); }
  private tell(e: TsangEvent): void { this.o.on?.(e); }
  private begins(): void { const k = TSANG.eases[Math.min(this.o.tries ?? 0, TSANG.eases.length - 1)] * (this.o.clean ? 2 / 3 : 1); this.f.change(Object.values(PUNCHES).map((a) => ({ ...a, mul: a.mul * k })), TSANG.pace[this.round - 1], this.floor); this.row = []; }

  tick(): void {
    const { f, o: { ropes } } = this, { act } = f, { hero } = f.fight;
    if (!this.begun) { this.begun = true; this.begins(); }
    const back = ropes.keeps(hero.pos); if (back) hero.teleport(back);
    if (this.down > 0) { const was = Math.ceil(this.down); this.down = Math.max(0, this.down - DT); if (Math.ceil(this.down) < was && this.down > 0) this.tell({ type: 'count', n: TSANG.count - Math.ceil(this.down) }); if (this.down <= 0) this.rises(); }
    this.open = Math.max(0, this.open - DT); this.bell = Math.max(0, this.bell - DT); this.since += DT;
    if (this.saw && act !== this.saw) { const was = this.saw; this.saw = null; if (was.tell.struck) this.over(was); }
    if (act && act !== this.saw) { this.saw = act; this.met = false; this.near = false; }
    if (act?.tell.struck === false) this.near = this.far < TSANG.near;
    this.look.stance = this.down > 0 ? 'down' : this.open > 0 ? 'spent' : this.lean > 0 ? 'lean' : this.bell > 0 ? 'corner' : 'guard'; this.look.k = this.open > 0 ? 0 : 1; this.look.spent = this.open > 0;
  }
  /** that punch is over: did it meet anything? */
  private over(was: Act): void {
    if (this.met || !this.near) return;
    if (was.a.id === 'rise') { this.sinks(TSANG.whole); return; }
    this.misses++; this.tell({ type: 'miss', n: this.misses }); if (this.misses >= TSANG.tires) this.sinks(TSANG.sinks);
  }
  private sinks(secs: number): void { this.open = secs; this.misses = 0; this.row = []; this.rest = 0; this.lean = 0; this.tell({ type: 'sinks' }); }

  fight(): boolean {
    const { f, b, o: { ropes } } = this, h = f.fight.hero.pos, d = this.far;
    if (this.down > 0) return true;
    if (this.bell > 0) { const c = ropes.world(-ropes.half + 0.7, -ropes.half + 0.7); if (Math.hypot(c.x - f.pos.x, c.z - f.pos.z) > 0.25) b.go({ x: c.x, y: f.pos.y, z: c.z }, 1.8); else b.face(h, 5); return true; }
    b.face(h, this.open > 0 ? 1.5 : 9); if (this.open > 0) return true;
    if (this.lean > 0) { if ((this.lean -= DT) <= 0) { this.since = 0; b.rest('spring', 0); if (!b.ask('spring', { blind: true })) this.rest = 0.2; } return true; }
    if (this.round === 2 && !this.row.length) {
      const rope = ropes.nearest(f.pos);
      if (rope.d < TSANG.rope && this.since > 1.5) { this.lean = TSANG.leans; this.tell({ type: 'leans' }); return true; }
      if (this.since > TSANG.goes) { b.step(rope.x, rope.z, TSANG.pace[1] * 1.2); return true; }
    }
    if (this.rest > 0) { this.rest -= DT; this.circles(d); return true; }
    if ((this.gap -= DT) > 0) { this.circles(d); return true; }
    if (!this.row.length) { const all = ROWS[this.round - 1]; this.row = all[this.turn++ % all.length]; }
    const id = this.row[0];
    if (d <= PUNCHES[id].from[1] - 0.15) { b.rest(id, 0); if (b.ask(id)) { this.row = this.row.slice(1); if (this.row.length) this.gap = TSANG.gap; else this.rest = TSANG.rests[this.round - 1]; } return true; }
    b.go(f.fight.heroGround, TSANG.pace[this.round - 1]); return true;
  }
  /** round him, at arm's length */
  private circles(d: number): void {
    const { f, b } = this, h = f.fight.hero.pos, x = (h.x - f.pos.x) / (d || 1), z = (h.z - f.pos.z) / (d || 1), side = this.turn % 2 ? 1 : -1, near = clamp((d - 1.7) * 1.5, -1, 1);
    b.step(x * near - z * side * 0.7, z * near + x * side * 0.7, 1.1);
  }
  /** a block costs him nothing */
  parried(): void { if (this.f.st === 'stagger') this.b.enter('fight'); }
  private gloves(): Weak {
    if (this.down > 0) return { word: 'Count', way: 'walk', line: 'Step back. Give him room to get up.' };
    if (this.bell > 0) return { word: 'Bell', way: 'walk', line: 'Circle him until the next round starts.' };
    // He only tires on a close miss. A missed uppercut opens him at once.
    const left = TSANG.tires - this.misses, { act } = this.f;
    const line = act?.a.id === 'rise' && !act.tell.struck ? 'Dodge the uppercut up close, then hit him.'
      : left === 1 ? 'Dodge one more punch up close. Then hit him.'
      : left === 2 ? 'Dodge two more punches up close.' : 'Dodge three punches up close to tire him.';
    return { word: 'Gloves up', way: 'dodge', line };
  }
  blow(b: Blow) {
    if (this.down > 0 || this.bell > 0) return { amount: 0, poise: 0, knock: 0, blocked: true, weak: this.gloves() };
    const a = Math.abs(angDiff(this.f.facing, Math.atan2(-b.dx, -b.dz)));
    if (this.open > 0) return { amount: b.amount * TSANG.open, poise: 0, knock: 0 };
    // (a clean one drives him back: in round two that is on to his rope)
    if (this.round === 2 && !this.f.act) this.b.shove(b.dx * 2.2, b.dz * 2.2);
    return a < 1.1 ? { amount: b.amount * TSANG.through, poise: 0, knock: 0, blocked: true, weak: this.gloves() } : { amount: b.amount * TSANG.side, poise: 0, knock: 0 };
  }
  struck(): void {
    const { f } = this; if (f.hp > this.floor) return;
    if (this.round < 3) { this.round = (this.round + 1) as 2 | 3; this.bell = TSANG.bell; this.open = 0; this.misses = 0; this.lean = 0; this.since = 0; this.b.drop(); this.begins(); this.tell({ type: 'bell', round: this.round as 2 | 3 }); return; }
    if (!this.fell) { this.fell = true; this.down = TSANG.count; this.open = 0; this.b.drop(); }
  }
  /** nobody has ever knocked him down before, and he likes it */
  private rises(): void { const { f } = this; f.hp = Math.ceil(f.maxHp * TSANG.again); this.begins(); this.rest = 0.8; this.tell({ type: 'up' }); }
  slips(): boolean { return false; }
  last(): boolean { quits(this.f); this.look.stance = 'done'; this.tell({ type: 'beaten' }); return true; }
  out(): void { this.look.stance = 'done'; this.b.face(this.f.fight.hero.pos, 2); this.b.move(); }
}
export const tsangKind = (o: TsangSetup, made?: (m: Tsang) => void): OwnKind => ({
  id: 'tsang', family: 'gang', name: 'Tsang', zh: '', levels: [1, 20], outline: 'Bare to the waist, two red gloves before his chin.', asks: 'Make him miss. Air tires him more than a block does.',
  hp: 4.9, speed: TSANG.pace[0], keep: 1.6, poise: 1000, radius: 0.36, height: 1.8, elite: true, attacks: Object.values(PUNCHES),
  mind: (f: Foe, b: Grip) => { const m = new Tsang(f, b, o); made?.(m); return m; },
} as unknown as OwnKind);
/** Tsang, there; `foe.wake()` begins it. The hero's fists are HANDS of kit/less.ts, in `fight.fighter.instead` */
export function tsangIn(fight: Fight, level: number, at: Vec, facing: number, o: TsangSetup, more: ConstructorParameters<typeof Foe>[5] = {}): { foe: Foe; tsang: Tsang } {
  let tsang!: Tsang; const foe = fight.spawn('cleaver_boy', level, at, { ...more, own: tsangKind(o, (m) => { tsang = m; }), facing, committed: true }); return { foe, tsang };
}
