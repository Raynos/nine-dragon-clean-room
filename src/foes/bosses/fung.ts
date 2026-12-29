// Fung on the deck behind the sixth wind engine (story-v2/bosses-and-zone.md): twenty-six years with one machine have taken her hearing, and she fights by what comes to her through the iron.
//
//   What she feels   every step he makes on the deck. She turns to it, and strikes where it was, not where he is. Whoever stands still, or is in the air, she loses after a moment.
//   The wind         comes behind each blade's shadow and shakes the deck: as long as it blows she feels nothing. So one moves with the wind, and stands still when it drops.
//   A cut            that she has felt coming meets her bar. One out of nowhere counts whole and more, and one from the air stuns her.
//   Three parts      the brake half on, a blade every two seconds and a half; then off, and the wind takes him along; then on. No wind, no sound: she stands in the middle with her eyes
//                    shut and feels everything.
//
// Plain rules and no picture. The deck runs along z, the wind blows to +z. The wheel, the shadow and the wind are drawn by src/zone/open/fung.ts after `clock`.
import type { Weak } from '../../combat/events';
import type { Vec } from '../../core/hook';
import { angDiff, clamp } from '../../core/rng';
import { M } from '../../metrics';
import type { Fight } from '../../combat/fight';
import type { Attack } from '../data';
import { way } from '../field';
import { Foe, type Blow } from '../foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../mind';

const DT = M.tick;
export const FUNG = {
  /** s from blade to blade in the first and in the second part; and in the second, where the company's men at the brake house are beaten */ beats: [2.5, 1.6] as const, stiff: 2.05,
  /** of one beat: the shadow goes over the deck, and then the wind */ shadow: [0, 0.3] as const, wind: [0.34, 0.8] as const,
  /** m/s that the wind takes him along in the first part and the second, and the share of it where the students have been beaten and the deck grips */ force: [1.6, 3.4] as const, grips: 0.45,
  /** he makes a step from so fast on (m/s); s after his last step for which she knows where he is */ step: 0.7, knows: [0.75, 0.6, 0.45] as const,
  /** what a cut does that she felt coming; that she didn't; that came from the air; and while her bar is jarred */ met: 0.32, unseen: 1.35, air: 2, jarred: 1.15,
  /** s that she stands stunned after one from the air, jarred after a parry, and heaves at the wheel */ stuns: 2.6, jars: [1.7, 2.1, 2.6] as const, heaves: 3.2,
  /** the parts begin at these shares of her health */ from: [1, 0.66, 0.33] as const, walks: [2.9, 2.9, 0] as const, /** lost to her never, once, twice: so much of her blows is left */ eases: [0.95, 0.72, 0.5] as const,
} as const;
const blow = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, does: 'parry', strike: 'arc', from: [0, 3.2], wind: 1, recover: 0.7, cd: 1.1, mul: 0.6, reach: 2.8, arc: 130, lunge: 0.5, knock: 3, ...o });
export const FUNG_BLOWS: readonly Attack[] = [
  blow('bar', 'The brake bar', {}), blow('claw', 'The claw', { from: [2.2, 6.5], wind: 1.05, mul: 0.65, reach: 2.6, arc: 50, lunge: 2.6, cd: 2.2 }),
  blow('heel', 'Turns round', { wind: 0.72, mul: 0.4, reach: 2.5, arc: 200, lunge: 0, cd: 2.4, knock: 6 }), blow('round', 'All the way round', { does: 'dodge', strike: 'ring', from: [0, 3.4], wind: 1.2, recover: 1, cd: 5, mul: 0.8, reach: 3.1, knock: 7, heavy: true }),
];
export interface FungSetup {
  /** the deck she feels: its middle, half as wide (x) and half as long (z) */ deck: { x: number; z: number; hx: number; hz: number }; /** where she stands at the wheel's rim to heave */ wheel: Vec; /** where she stands in the third part */ middle: Vec;
  tries?: number; /** the brake house is beaten, the grease shed is beaten */ stiff?: boolean; grips?: boolean; on?: (e: FungEvent) => void;
}
export type FungEvent = { type: 'shadow' | 'wind' | 'heaves' | 'free' | 'brakes' | 'felt' | 'lost' | 'falls' | 'beaten' };

export class Fung implements Mind {
  readonly look: Shown = { stance: 'stands', spent: false, k: 0 }; readonly dogged = true; readonly stays = true; swivel = 3;
  /** 1, 2, 3 */ part = 1; state: 'goes' | 'heaves' = 'goes'; /** how far into this beat, 0 to 1; null: the wheel stands */ clock: number | null = 0; /** m/s of the wind now, along +z */ wind = 0;
  /** where she last felt a step, and s since then */ mark: Vec; since = 9; /** nothing for her now: she is jarred or stunned (s) */ open = 0; /** it has happened to her once */ fallen = false;
  private t = 0; private begun = false; private was = false; private leaves = 0; private all: Attack[] = [];
  constructor(readonly f: Foe, private readonly b: Grip, readonly o: FungSetup) { this.mark = { ...f.pos }; }
  private tell(type: FungEvent['type']): void { this.o.on?.({ type }); }
  private get ease(): number { return Math.min(this.o.tries ?? 0, FUNG.eases.length - 1); }
  get beat(): number { return this.part === 1 ? FUNG.beats[0] : this.o.stiff ? FUNG.stiff : FUNG.beats[1]; }
  /** the deck shakes, and she feels nothing */ get shakes(): boolean { return this.wind > 0; }
  /** she knows where he is */ get knows(): boolean { return this.since < FUNG.knows[this.ease]!; }
  get winded(): boolean { return this.open > 0 || this.state === 'heaves'; }
  private onDeck(p: Vec): boolean { const { x, z, hx, hz } = this.o.deck; return Math.abs(p.x - x) < hx + 0.3 && Math.abs(p.z - z) < hz + 0.3 && Math.abs(p.y - this.f.home.y) < 0.6; }
  tick(): void {
    const { f, b, look } = this; if (!f.awake) return; const { hero } = f.fight; if (!this.begun) { this.begun = true; const k = FUNG.eases[this.ease]!; this.all = FUNG_BLOWS.map((a) => ({ ...a, mul: a.mul * k })); f.change(this.all, FUNG.walks[0], 0); this.mark = { ...hero.pos }; this.since = 0; }
    if (f.st === 'stagger' || f.st === 'broken' || f.st === 'down') b.enter('fight'); this.open = Math.max(0, this.open - DT); this.blows();
    // (what the wind does to his feet is no step: only what he walks himself. A landing is one)
    const moved = Math.hypot(hero.vel.x, hero.vel.z) > FUNG.step, steps = hero.grounded && this.onDeck(hero.pos) && (moved || !this.was); this.was = hero.grounded;
    if (steps && !this.shakes) { if (!this.knows) this.tell('felt'); this.mark = { ...hero.pos }; this.since = 0; } else { const knew = this.knows; this.since += DT; if (knew && !this.knows) this.tell('lost'); }
    const share = f.hp / f.maxHp; if (this.part === 1 && share < FUNG.from[1] && this.state === 'goes') { this.state = 'heaves'; this.t = 0; this.open = 0; this.tell('heaves'); }
    if (this.part === 2 && share < FUNG.from[2]) { this.part = 3; this.clock = null; this.wind = 0; f.change(this.all, FUNG.walks[2], 0); this.leaves = 6; this.tell('brakes'); }
    look.stance = this.open > 0 ? 'open' : this.state === 'heaves' ? 'heaves' : this.part === 3 ? 'listens' : 'stands';
  }
  /** the wheel goes on by itself, whatever she does */
  private blows(): void {
    if (this.clock === null) return; const was = this.clock, now = was + DT / this.beat, u = now % 1; this.clock = u; if (now >= 1) this.tell('shadow'); const [from, to] = FUNG.wind; if (was < from && u >= from) this.tell('wind');
    this.wind = u > from && u < to ? Math.max(0.05, Math.sin(((u - from) / (to - from)) * Math.PI)) * FUNG.force[this.part === 1 ? 0 : 1] * (this.o.grips ? FUNG.grips : 1) : 0;
  }
  fight(): boolean {
    const { f, b, o, mark } = this;
    if (this.state === 'heaves') { const d = way(o.wheel, f.pos).d; if (d > 0.5 && this.t === 0) { b.go(o.wheel, 4); return true; } b.face({ x: o.wheel.x + 2, y: o.wheel.y, z: o.wheel.z }, 8); this.t += DT; this.look.k = clamp(this.t / FUNG.heaves, 0, 1); if (this.t > FUNG.heaves) { this.state = 'goes'; this.part = 2; this.clock = 0; this.look.k = 0; f.change(this.all, FUNG.walks[1], 0); this.tell('free'); } return true; }
    if (this.open > 0) return true;
    // (into the middle, and there she stays. She gets there for certain: after some seconds it counts as there)
    if (this.part === 3 && this.leaves > 0) { this.leaves -= DT; if (way(o.middle, f.pos).d > 0.4) { b.go(o.middle, 3.4); return true; } this.leaves = 0; }
    const w = way(mark, f.pos); if (this.knows) b.face(mark, 5.5); if (!this.knows) return true;
    const off = Math.abs(angDiff(f.facing, Math.atan2(-w.x, -w.z)));
    if (w.d < 2.3 && off > 1.5 && b.ask('heel', { blind: true })) return true;
    if (this.part === 3 && w.d < 3 && b.ask('round', { blind: true })) return true;
    if (w.d < 2.9 && off < 0.6 && b.ask('bar', { blind: true })) return true;
    if (w.d > 2.6 && w.d < 6.5 && off < 0.4 && b.ask('claw', { blind: true })) return true;
    if (this.part < 3 && w.d > 2.1) b.go(mark, FUNG.walks[0]); return true;
  }
  /** at where she felt him last, until the last third of a second */
  aim(act: Act): boolean { const { f } = this; this.b.face(this.mark, act.a.id === 'heel' ? 9 : 4); act.tell.at = { ...f.pos }; act.tell.yaw = f.facing; return true; }
  blow(b: Blow) {
    const plain = { poise: 0, knock: 0 }; if (b.drop) return { amount: b.amount * FUNG.air, ...plain }; if (this.state === 'heaves') return { amount: b.amount, ...plain }; if (this.open > 0) return { amount: b.amount * FUNG.jarred, ...plain };
    if (this.knows && Math.abs(angDiff(this.f.facing, Math.atan2(b.dx, b.dz))) > 1.3) {
      const weak: Weak = this.part === 3
        ? { word: 'Felt you', way: this.f.fight.fighter.drawn === 'ranged' ? 'fire' : 'attack', line: 'Stand still for a beat, then strike.' }
        : { word: 'Felt you', way: 'walk', line: 'Move with the wind. Pause before striking.' };
      return { amount: b.amount * FUNG.met, ...plain, blocked: true, weak };
    }
    return { amount: b.amount * (this.knows ? 1 : FUNG.unseen), ...plain };
  }
  struck(b: Blow): void {
    if (b.drop) { this.open = FUNG.stuns; this.f.act = null; this.b.enter('fight'); if (!this.fallen) { this.fallen = true; this.tell('falls'); } }
    // (a cut is felt as well)
    this.mark = { ...this.f.fight.hero.pos }; this.since = 0;
  }
  parried(): void { this.open = FUNG.jars[this.ease]!; }
  slips(): boolean { return false; }
  last(): boolean { this.look.spent = true; this.look.k = 0; this.wind = 0; this.clock = null; this.tell('beaten'); quits(this.f); return true; }
  out(): void { this.look.stance = 'done'; }
}
const kindOf = (o: FungSetup, made: (m: Fung) => void): OwnKind => ({
  id: 'fung', family: 'works', name: 'Fung', zh: '馮', levels: [1, 20], elite: true, strong: true, asks: 'She feels your steps. Move while the wind shakes the deck, and stand still when it drops.', outline: 'A blue boiler suit, a red cloth round her hair, a bar as long as she is.',
  hp: 12, speed: FUNG.walks[0], keep: 2.3, poise: 999, radius: 0.34, height: 1.67, attacks: [...FUNG_BLOWS], mind: (f: Foe, b: Grip) => { const m = new Fung(f, b, o); made(m); return m; },
}) as unknown as OwnKind;
/** Fung, there; `foe.wake()` begins it */
export function fungIn(fight: Fight, level: number, at: Vec, facing: number, o: FungSetup, more: ConstructorParameters<typeof Foe>[5] = {}): { foe: Foe; fung: Fung } {
  let fung!: Fung; const foe = fight.spawn('cleaver_boy', level, at, { ...more, own: kindOf(o, (m) => { fung = m; }), facing, committed: true }); return { foe, fung };
}
