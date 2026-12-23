// Luk, head of the stair porters (story-v2/bosses-and-zone.md): the rules of his fight, with no renderer. West Market, level 2.
// Every blow of his says the same thing: he dips once, and dips again, and it comes on the SECOND. Whoever answers the first has answered nothing.
//   One    a full can at each end of his pole: slow, wide, and it takes a stack of rice with it. It can be turned aside, on the second beat. While a can goes by, cuts from the side find its rope.
//   Two    one can: the heavy end is a hammer, the light one hooks behind the knee. Before the sides change he moves the pole to the other shoulder.
//   Three  the bare pole: three times as fast, and it bends round a block that is held far out. By his hands there is no pole; whoever stays there gets the Yoke.
// Between two stacks his pole has no room and a blade has: a stack takes one blow for whoever stands behind it, and is gone.
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import type { Physics } from '../../core/physics';
import { angDiff, clamp } from '../../core/rng';
import { M } from '../../metrics';
import type { Attack } from '../data';
import type { Blow, Foe } from '../foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../mind';

const DT = M.tick, THIRD = 1 / 3;
export const LUK = {
  /** when the first dip begins and is deepest, when he is up again, and when the second begins; the blow is its end (shares of the warning) */
  dips: { from: 0.22, first: 0.45, up: 0.64, second: 0.78 },
  /** cuts that a rope takes */
  rope: 3,
  /** how fast he goes with two cans, with one, with none (m/s) */
  pace: [1.7, 2.3, 3.5],
  /** he is spent for so long (s): after a blow of each part, more if the rice has stopped it, after the Yoke, after one turned aside at the last moment, and while a can rolls away from him */
  spent: [1.25, 1.15, 0.5], stuck: 0.7, yoked: 1.9, turned: 1.7, drops: 2.6,
  /** what a cut does to him while he is spent, and a bolt at any time (against a cut) */
  soft: 1.2, bolt: 0.4,
  /** the pole goes over to the other shoulder (s), after so many blows from one side */
  shift: 0.9, blows: 2,
  /** whoever is nearer than this (m) for so long (s) gets the Yoke */
  crowd: { near: 1.7, secs: 1.5 },
  /** the bare pole bends round a block from further off than this (m), so long after it (s), and takes so much (share of his health) */
  bends: { far: 1.9, after: 0.16, takes: 0.05 },
  /** somebody who has lost to him never, once, twice: so much of his blows is left */
  eases: [0.85, 0.65, 0.5],
} as const;

const pole = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, strike: 'arc', from: [0, 2.9], wind: 1.5, recover: 0.5, cd: 0.5, mul: 1, reach: 2.5, arc: 250, lock: 0.3, ...o });
export const BLOWS: Readonly<Record<'cans' | 'hammer' | 'hook' | 'bare' | 'yoke', Attack>> = {
  cans: pole('cans', 'Both cans', { does: 'parry', knock: 7 }),
  hammer: pole('hammer', 'The full can', { does: 'dodge', from: [0, 3.2], wind: 1.4, mul: 1.2, reach: 2.6, arc: 80, lunge: 0.5, knock: 5, heavy: true }),
  hook: pole('hook', 'Behind the knee', { does: 'parry', from: [0, 2.7], wind: 1.1, mul: 0.65, reach: 2.3, arc: 170, low: true, knock: 2 }),
  bare: pole('bare', 'The bare pole', { does: 'dodge', wind: 0.8, recover: 0.3, cd: 0.25, mul: 0.5, reach: 2.6, lunge: 0.4, inside: 1.25, arc: 170, knock: 2 }),
  yoke: pole('yoke', 'The yoke', { does: 'dodge', from: [0, 2.3], wind: 0.9, recover: 0.6, cd: 3, mul: 1, reach: 2.2, arc: 360, knock: 9, heavy: true }),
};

/** how deep he is in his knees, so far (0 to 1) into the warning */
export function dip(u: number): number {
  const { from, first, up, second } = LUK.dips, s = (a: number, b: number): number => { const k = clamp((u - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  return u < first ? s(from, first) : u < up ? 1 - s(first, up) : s(second, 1);
}

// ---------------------------------------------------------------- the rice
/** half a stack (m): shoulder high, so that a blow at somebody behind it goes into the rice */
export const STACK = { hx: 0.55, hy: 0.69, hz: 0.38 } as const;
export interface Stack { readonly at: Vec; readonly yaw: number; /** it stands */ up: boolean; /** which way it went over (unit) */ dx: number; dz: number }
/** Two rows along the yard's edges, and free floor between them (m: across, and along the yard): further in they stood behind his back so often that the lens was
 *  pressed past him. Where the player comes in, before him, none stands in the way */
export const SPOTS = [[-3.9, -4], [-3.9, 0], [-3.9, 4], [3.9, -4], [3.9, 4], [0.3, -5.4]] as const;
export class Rice {
  readonly stacks: readonly Stack[]; private readonly bodies: (RAPIER.RigidBody | null)[]; private readonly ears: ((s: Stack) => void)[] = [];
  /** `middle`: of the yard, on its floor; `yaw`: which way its long side runs */
  constructor(private readonly phys: Physics, middle: Vec, yaw = 0, spots: readonly (readonly [number, number])[] = SPOTS) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    this.stacks = spots.map(([x, z]) => ({ at: { x: middle.x + x * c + z * s, y: middle.y, z: middle.z - x * s + z * c }, yaw, up: true, dx: 0, dz: 0 }));
    this.bodies = this.stacks.map(({ at }) => phys.addStatic([{ x: at.x, y: at.y + STACK.hy, z: at.z, ...STACK, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }]));
  }
  on(f: (s: Stack) => void): void { this.ears.push(f); }
  over(s: Stack, dx: number, dz: number): void {
    const i = this.stacks.indexOf(s), body = this.bodies[i]; if (!s.up || !body) return;
    const l = Math.hypot(dx, dz) || 1; s.up = false; s.dx = dx / l; s.dz = dz / l; this.phys.world.removeRigidBody(body); this.bodies[i] = null; for (const f of this.ears) f(s);
  }
  end(): void { this.bodies.forEach((b, i) => { if (b) this.phys.world.removeRigidBody(b); this.bodies[i] = null; }); }
}

// ---------------------------------------------------------------- him
export type LukEvent =
  /** the first dip, the second; the blow is out */ | { type: 'dip' | 'beat' | 'swing'; act: Act }
  /** a cut in a rope, and the can that falls: 1 his left, -1 his right */ | { type: 'rope' | 'can'; side: 1 | -1; left: number }
  /** the pole goes over to the other shoulder; it bent round a block; he sets it down */ | { type: 'shift' | 'bent' | 'beaten' } | { type: 'part'; part: 2 | 3 };
export interface LukSetup {
  rice?: Rice; /** how often he has lost to him */ tries?: number; /** cuts a rope takes: 1 when the crew that stole his good one is gone */ rope?: number; /** his cans are only half full */ half?: boolean;
  on?: (e: LukEvent) => void;
}
export class Luk implements Mind {
  readonly look: Shown & { side?: number } = { stance: 'cans', k: 0 };
  readonly dogged = true;
  /** a man with a pole across his neck is not overlooked: he strikes whichever way the lens is turned */ readonly looms = 2.6;
  part: 1 | 2 | 3 = 1;
  /** which shoulder the heavy end is on: 1 his left, -1 his right */
  side: 1 | -1 = 1;
  /** what is left of the two ropes, by side; 0: that can is gone */
  readonly ropes: { 1: number; [-1]: number };
  spent = 0; /** s until the pole lies on the other shoulder */ shift = 0;
  private n = 0; private crowd = 0; private saw: Act | null = null; private told = 0; private bends = 0; private begun = false; private swept: Stack[] = []; private covered = false;
  constructor(readonly f: Foe, private readonly b: Grip, readonly o: LukSetup = {}) {
    const rope = o.rope ?? LUK.rope; this.ropes = { 1: rope, [-1]: rope };
    f.fight.on((e) => { if (e.type === 'parry' && e.tell.foe === f && this.part === 3 && !e.precise && !e.tell.attack.heavy && this.far > LUK.bends.far) this.bends = LUK.bends.after; }, f);
  }
  get swivel(): number { return this.part === 3 ? 7 : 3.2; }
  private get far(): number { const h = this.f.fight.hero.pos; return Math.hypot(h.x - this.f.pos.x, h.z - this.f.pos.z); }
  private get floor(): number { return this.part === 3 ? 0 : Math.ceil(this.f.maxHp * (1 - this.part * THIRD)); }
  private tell(e: LukEvent): void { this.o.on?.(e); }
  /** what he can do now */
  private begins(): void {
    const k = LUK.eases[Math.min(this.o.tries ?? 0, LUK.eases.length - 1)] * (this.o.half && this.part < 3 ? 0.7 : 1), { cans, hammer, hook, bare, yoke } = BLOWS;
    this.f.change((this.part === 1 ? [cans] : this.part === 2 ? [hammer, hook] : [bare, yoke]).map((a) => ({ ...a, mul: a.mul * k })), LUK.pace[this.part - 1], this.floor);
  }

  tick(): void {
    const { f, b } = this, { act } = f, h = f.fight.hero.pos;
    if (!this.begun) { this.begun = true; this.begins(); }
    this.spent = Math.max(0, this.spent - DT);
    this.crowd = this.part === 3 && this.far < LUK.crowd.near ? this.crowd + DT : Math.max(0, this.crowd - DT);
    // (the blow is over: what it swept away goes now, and not before, for it has just stopped the pole for somebody)
    if (this.saw && act !== this.saw) {
      const was = this.saw; this.saw = null;
      if (was.tell.struck) { this.n++; this.rests(was.a.id === 'yoke' ? LUK.yoked : LUK.spent[this.part - 1] + (this.covered ? LUK.stuck : 0)); this.topples(); }
    }
    if (act && act !== this.saw) { this.saw = act; this.told = 0; this.covered = false; this.swept = []; }
    if (!act) this.look.k = Math.max(0, (this.look.k ?? 0) - DT / 0.25);
    if (this.bends > 0 && (this.bends -= DT) <= 0) { const d = this.far || 1; if (f.fight.fighter.scathe('the pole', LUK.bends.takes, { x: (f.pos.x - h.x) / d, y: 0, z: (f.pos.z - h.z) / d }, 1.5)) this.tell({ type: 'bent' }); }
    // (no stack holds him up: he walks through it)
    for (const s of this.o.rice?.stacks ?? []) if (s.up && Math.hypot(s.at.x - f.pos.x, s.at.z - f.pos.z) < STACK.hx + 0.42) this.o.rice!.over(s, s.at.x - f.pos.x, s.at.z - f.pos.z);
    this.look.stance = this.spent > 0 ? 'spent' : this.shift > 0 ? 'shift' : this.part === 1 ? 'cans' : this.part === 2 ? 'can' : 'bare'; this.look.side = this.side;
    if (f.st === 'broken') b.face(h, 1);
  }
  private rests(secs: number): void { this.spent = Math.max(this.spent, secs); }
  private topples(): void { const { f, o } = this; for (const s of this.swept) o.rice!.over(s, s.at.x - f.pos.x, s.at.z - f.pos.z); this.swept = []; }

  fight(): boolean {
    const { f, b, part } = this, h = f.fight.hero.pos, d = this.far;
    b.face(h, this.spent > 0 ? 1.4 : part === 3 ? 8 : 4);
    if (this.spent > 0) return true;
    if (this.shift > 0) { if ((this.shift -= DT) <= 0) { this.side = this.side === 1 ? -1 : 1; this.n = 0; } return true; }
    if (part === 2 && this.n >= LUK.blows) { this.shift = LUK.shift; this.tell({ type: 'shift' }); return true; }
    // (somebody behind the rice: the blow is for the rice, and the low one would not move it)
    const hid = d < 3.5 && !f.fight.clear({ ...f.pos, y: f.pos.y + 1.2 }, { x: h.x, y: h.y + 1.2, z: h.z });
    const id = part === 1 ? 'cans' : part === 2 ? (this.n % 2 && !hid ? 'hook' : 'hammer') : this.crowd > LUK.crowd.secs ? 'yoke' : 'bare';
    if (d <= BLOWS[id].from[1] - 0.2 && b.ask(id, { blind: hid })) return true;
    if (d > 2.1) b.go(f.fight.heroGround, LUK.pace[part - 1]);
    // (his pole wants room, and he gives himself some; in the last part he is quick enough without)
    else if (d < 1.5 && part < 3) b.step((f.pos.x - h.x) / (d || 1), (f.pos.z - h.z) / (d || 1), 0.9);
    return true;
  }
  during(act: Act, left: number): void {
    const u = 1 - left / Math.max(0.01, act.tell.strikeAt - act.tell.t0); this.look.k = dip(u);
    if (this.told === 0 && u >= LUK.dips.first) { this.told = 1; this.tell({ type: 'dip', act }); }
    if (this.told === 1 && u >= LUK.dips.second) { this.told = 2; this.tell({ type: 'beat', act }); }
  }
  strike(act: Act): boolean {
    if (this.told < 3) {
      this.told = 3; this.tell({ type: 'swing', act }); if (act.a.id === 'yoke') this.crowd = 0;
      const { f, o } = this, h = f.fight.hero.pos, reach = act.a.reach + STACK.hx * 0.6, half = ((act.a.arc ?? 360) * Math.PI) / 360;
      if (o.rice && !act.a.low) this.swept = o.rice.stacks.filter((s) => { const x = s.at.x - f.pos.x, z = s.at.z - f.pos.z; return s.up && Math.hypot(x, z) < reach && Math.abs(angDiff(act.tell.yaw, Math.atan2(x, z))) < half; });
      this.covered = this.swept.length > 0 && !f.fight.clear({ ...f.pos, y: f.pos.y + 1.2 }, { x: h.x, y: h.y + 1.2, z: h.z });
    }
    return false;
  }
  /** turned aside at the last moment he goes after his own pole, and stands there */
  parried(near: boolean): void { if (near) this.rests(LUK.turned); }
  blow(b: Blow) {
    const a = angDiff(this.f.facing, Math.atan2(-b.dx, -b.dz)), side = a > 0 ? 1 : -1;
    // while the can goes by, a cut from the side finds its rope
    if (this.part < 3 && !b.bolt && this.f.act && Math.abs(a) > 0.55 && Math.abs(a) < 2.6 && this.ropes[side] > 0) {
      const left = Math.max(0, this.ropes[side] -= b.heavy ? 2 : 1); this.tell({ type: 'rope', side, left });
      if (!left) { this.next(side); return { amount: b.amount, poise: 0, knock: 0 }; }
    }
    return { amount: b.amount * (b.bolt ? LUK.bolt : this.spent > 0 ? LUK.soft : 1), poise: b.poise * 0.5, knock: 0 };
  }
  struck(): void { if (this.part < 3 && this.f.hp <= this.floor) this.next(this.ropes[1] > 0 ? 1 : -1); }
  /** a can goes, and with it what was left of that part of him */
  private next(side: 1 | -1): void {
    const { f, b } = this; if (this.part === 3) return;
    f.hp = Math.min(f.hp, this.floor); this.ropes[side] = 0; this.tell({ type: 'can', side, left: 0 });
    const part = (this.part + 1) as 2 | 3; this.part = part; this.n = 0; this.shift = 0; this.side = side === 1 ? -1 : 1; this.spent = LUK.drops; this.swept = [];
    b.drop(); this.begins(); this.tell({ type: 'part', part });
  }
  slips(): boolean { return false; }
  /** he sets the pole down: he does not die of it */
  last(): boolean { quits(this.f); this.look.stance = 'knee'; this.tell({ type: 'beaten' }); return true; }
  out(): void { this.look.stance = 'knee'; this.look.k = 0; this.b.face(this.f.fight.hero.pos, 2); this.b.move(); }
}
/** `made`: whoever wants to look at him gets him here */
export const lukKind = (o: LukSetup = {}, made?: (m: Luk) => void): OwnKind => ({
  id: 'luk', family: 'gang', name: 'Luk', zh: '', levels: [1, 20], outline: 'Broad and bent, a pole over the shoulders and a can at each end.', asks: 'He dips twice. The blow comes on the second.',
  hp: 18, speed: LUK.pace[0], keep: 2.2, poise: 30, radius: 0.42, height: 1.84, elite: true, heavy: true, attacks: [BLOWS.cans],
  mind: (f: Foe, b: Grip) => { const m = new Luk(f, b, o); made?.(m); return m; },
} as OwnKind);
/** Luk, there; `foe.wake()` begins it */
export function lukIn(fight: Fight, level: number, at: Vec, facing: number, o: LukSetup = {}, more: ConstructorParameters<typeof Foe>[5] = {}): { foe: Foe; luk: Luk } {
  let luk!: Luk; const foe = fight.spawn('cleaver_boy', level, at, { ...more, own: lukKind(o, (m) => { luk = m; }), facing, committed: true }); return { foe, luk };
}
