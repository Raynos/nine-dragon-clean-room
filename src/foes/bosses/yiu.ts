// Mrs Yiu, who drives the lift in the Well (story-v2/bosses-and-zone.md): the rules of her fight, with no renderer. Level 5. The floor is the fight: when it lets go
// everybody is light, long jumps and weak blows; when it comes up everybody is heavy, no jumping, and whatever lands, lands hard. The chains say which: slack or tight.
//   Round one    between floors. She hardly leaves her lever, and strikes as the floor gets heavy. A cut thrown while he is light bounces off her; after her blow the same cut tells.
//   Round two    the weight. Her hook pulls him to the open side, and then the counterweight comes past there: four tonnes of iron and its wind. He gets away from that side.
//   Round three  she lets go of the lever: a long way down, and then the brake. In the air one comes down flat; with his knees bent he stands over her.
import type { Weak } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import { M } from '../../metrics';
import type { Attack } from '../data';
import type { Blow, Foe } from '../foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../mind';
import type { Ropes } from './tsang';

const DT = M.tick, THIRD = 1 / 3;
export const YIU = {
  /** s the floor is light before she reaches for the lever, in each round; and at the latest so long after that it is heavy, even if she had nobody to strike */
  light: [2.6, 2.2, 1.4], /** so much of the weight's blow is left when the pool is full */ swims: 0.5, waits: 1.6, /** her hook in the last round: so much of its warning (s), and so much harder */ last: { wind: 0.88, mul: 1.2 },
  /** s she is open after her blow, in each round; more when her hook met his blade; more once when a heavy cut has sat her down; and the floor lets go so long after it */
  open: [2.6, 2.4, 2.2], turned: 0.6, sits: 0.9, after: 0.5,
  /** what gets through: on a light floor, on a heavy one, and while she is open */
  bounce: 0.08, through: 0.4, tells: 1.4,
  /** so much of gravity is left on a light floor, and while she lets it fall; and so much of a jump on a heavy one */
  floats: 0.5, falls: 0.3, stuck: 0.35,
  /** m/s; and in round one she goes no further from her lever than this (m) */
  pace: [1.6, 2.3, 2.3], keeps: 1.1, /** only so near to it is her hand on it (m) */ hand: 0.35,
  /** so near the open side (m) the counterweight finds him; its wind throws him so far in (m/s) */
  side: 2.2, wind: 7, /** her hook takes him there: so far (m) in so long (s) */ pulls: 2.6, over: 0.32,
  /** the brake: knees bent for so long before it will do (s) */
  bent: 0.07, /** so long the whole of her is open if he stood, and if he did not */ whole: 3.6, short: 1.4,
  eases: [0.9, 0.65, 0.42],
} as const;
const blow = (id: string, name: string, o: Partial<Attack>): Attack => ({ id, name, strike: 'arc', from: [0, 3], wind: 1, recover: 0.5, cd: 0.2, mul: 1, reach: 2.7, arc: 130, lock: 0.2, ...o });
export const YIU_BLOWS: Readonly<Record<'hook' | 'butt' | 'weight' | 'brake', Attack>> = {
  hook: blow('hook', 'The landing hook', { does: 'parry', from: [0, 3.1], wind: 1.05, mul: 0.75, lunge: 0.5, knock: 3 }),
  butt: blow('butt', 'The butt of the hook', { does: 'dodge', from: [0, 2.2], wind: 0.75, recover: 0.4, mul: 0.3, reach: 1.8, arc: 100, lunge: 0.5, knock: 7 }),
  weight: blow('weight', 'The counterweight', { does: 'clear', strike: 'dash', from: [0, 60], wind: 1.9, recover: 0.2, mul: 1.1, reach: 1.1, far: 8, speed: 20, heavy: true, knock: 7, lock: 0 }),
  brake: blow('brake', 'The brake', { does: 'hold', strike: 'ring', from: [0, 60], wind: 2.4, recover: 0.2, mul: 1.15, reach: 12, arc: 360, heavy: true, knock: 0, lock: 0 }),
};
export type YiuEvent = /** her hand is on the lever: the chains begin to move */ { type: 'lever' } | { type: 'light' | 'heavy' | 'falls' | 'bounces' | 'sits' | 'pulled' | 'beaten' } | /** the cable's note drops: it is coming past; and it is there */ { type: 'comes' | 'passes' } | /** the brake: he stood, or he did not */ { type: 'brake'; stood: boolean } | { type: 'round'; round: 2 | 3 };
export interface YiuSetup {
  /** her platform: its chains, and its own metres: +x is the open side, and her lever stands at `lever` */ ropes: Ropes; lever?: { x: number; z: number };
  /** s he has held his parry: his knees are bent */ knees?: () => number; /** the pool below is full again: what goes over the side only gets wet, and the weight takes half */ swims?: boolean; tries?: number; on?: (e: YiuEvent) => void;
}
/** (story-v2: light, whatever he throws at her bounces off; the chains say which it is) */
const BOUNCES: Weak = { word: 'Bounced', line: 'While the chains hang slack you are too light to cut. Strike when they pull tight.' };
type Phase = 'light' | 'heavy' | 'falls';
export class Yiu implements Mind {
  readonly look: Shown = { stance: 'lever', k: 0 };
  readonly dogged = true; readonly swivel = 6; readonly looms = 12;
  round: 1 | 2 | 3 = 1; phase: Phase = 'light'; /** s she is open */ open = 0;
  /** her hand is on the lever */ get held(): boolean { const { stance } = this.look, { pos } = this.f, l = this.o.ropes.world(this.lever.x, this.lever.z); return (stance === 'lever' || stance === 'falls' || stance === 'done') && Math.hypot(l.x - pos.x, l.z - pos.z) < YIU.hand + 0.05; }
  /** how heavy the floor is, as the chains show it: -1 slack, 1 tight */ chains = -1;
  /** the counterweight on its way past: 0 to 1; -1 when there is none */ passing = -1;
  private t = 0; private struck_ = false; private butted = false; private sat = false; private weigh = false; private drops = false; private jumps = 0; private saw: Act | null = null; private met = false; private begun = false; private grace = 0; private readonly lever: { x: number; z: number };
  constructor(readonly f: Foe, private readonly b: Grip, readonly o: YiuSetup) {
    this.lever = o.lever ?? { x: 0, z: -2.7 }; this.jumps = f.fight.hero.jumps;
    f.fight.on((e) => { if (e.type === 'parry' && e.tell.foe === f && e.tell.attack.id === 'hook') this.met = true; if (e.type === 'hurt' && e.tell.foe === f && e.tell.attack.id === 'hook') this.pulls(); }, f);
  }
  private get hero(): Vec { return this.f.fight.hero.pos; }
  private get far(): number { return Math.hypot(this.hero.x - this.f.pos.x, this.hero.z - this.f.pos.z); }
  private get floor(): number { return this.round === 3 ? 0 : Math.ceil(this.f.maxHp * (1 - this.round * THIRD)); }
  /** m from where she stands at her lever */
  private get home(): number { const l = this.o.ropes.world(this.lever.x, this.lever.z); return Math.hypot(l.x - this.f.pos.x, l.z - this.f.pos.z); }
  private tell(e: YiuEvent): void { this.o.on?.(e); }
  private begins(): void { const k = YIU.eases[Math.min(this.o.tries ?? 0, YIU.eases.length - 1)]!; this.f.change(Object.values(YIU_BLOWS).map((a) => ({ ...a, ...(this.round === 3 && a.id === 'hook' ? { wind: YIU.last.wind, mul: a.mul * k * YIU.last.mul } : { mul: a.mul * k * (a.id === 'weight' && this.o.swims ? YIU.swims : 1) }) })), YIU.pace[this.round - 1]!, this.floor); }
  /** the floor lets go */
  private lightens(): void { this.phase = 'light'; this.t = 0; this.struck_ = this.butted = this.sat = this.weigh = false; this.open = 0; this.drops = this.round === 3 && !this.drops; this.tell({ type: 'light' }); }
  private weighs(): void { if (this.phase === 'heavy') return; this.phase = 'heavy'; this.t = 0; this.tell({ type: 'heavy' }); }
  private opens(secs: number): void { this.open = secs; this.struck_ = true; }

  tick(): void {
    const { f, o: { ropes } } = this, { act } = f, { hero } = f.fight;
    if (!this.begun) { this.begun = true; this.begins(); this.tell({ type: 'light' }); }
    const back = ropes.keeps(hero.pos); if (back) hero.teleport(back);
    this.grace = Math.max(0, this.grace - DT); this.t += DT; if (this.open > 0 && (this.open = Math.max(0, this.open - DT)) <= 0) this.t = 0;
    // what the floor does to whoever leaves it
    const v = hero.vel, jumped = hero.jumps > this.jumps; this.jumps = hero.jumps;
    if (this.phase === 'heavy') { if (jumped) v.y *= YIU.stuck; } else if (!hero.grounded && hero.st === 'move') v.y += (v.y > 0 ? M.gravityUp : M.gravityDown) * (1 - (this.phase === 'falls' ? YIU.falls : YIU.floats)) * DT;
    if (this.saw && act !== this.saw) { const was = this.saw; this.saw = null; if (was.tell.struck) this.over(was); else if (was.a.id === 'weight') this.passing = -1; else if (was.a.id === 'brake') this.lightens(); }
    if (act && act !== this.saw) { this.saw = act; if (act.a.id === 'hook') { this.met = false; this.tell({ type: 'lever' }); } if (act.a.id === 'weight') { this.passing = 0; this.tell({ type: 'comes' }); } if (act.a.id === 'brake') { this.phase = 'falls'; this.tell({ type: 'falls' }); } }
    const to = this.phase === 'heavy' ? 1 : act?.a.id === 'hook' ? 0.2 : this.phase === 'falls' ? -1.25 : -1, step = DT * (this.phase === 'heavy' ? 9 : 2.4); this.chains += Math.max(-step, Math.min(step, to - this.chains));
    this.look.stance = this.open > 0 ? (this.sat ? 'sits' : 'open') : this.phase === 'falls' ? 'falls' : act ? 'strikes' : this.home < YIU.hand ? 'lever' : 'hook'; this.look.k = this.chains; this.look.spent = this.open > 0;
  }
  /** that blow is over */
  private over({ a }: Act): void {
    if (a.id === 'hook') {
      if (this.round === 2 && !this.weigh) { this.weigh = true; this.struck_ = true; return; }
      this.opens(YIU.open[this.round - 1]! + (this.met ? YIU.turned : 0));
    } else if (a.id === 'weight') { this.passing = -1; this.weigh = false; this.opens(YIU.open[1]); }
  }
  /** her hook has him, and the open side is where she lets go of him */
  private pulls(): void {
    if (this.round !== 2) return; const { o: { ropes }, f: { fight } } = this, h = ropes.own(this.hero), far = Math.min(YIU.pulls, ropes.half - 0.7 - h.x); if (far < 0.3) return;
    const a = ropes.world(1, 0), yaw = Math.atan2(a.x - ropes.middle.x, a.z - ropes.middle.z); if (fight.fighter.step(yaw, far, YIU.over)) this.tell({ type: 'pulled' });
  }

  fight(): boolean {
    const { f, b, o: { ropes } } = this, h = this.hero, d = this.far, l = ropes.world(this.lever.x, this.lever.z), post = { x: l.x, y: f.pos.y, z: l.z }, home = Math.hypot(post.x - f.pos.x, post.z - f.pos.z);
    b.face(h, this.open > 0 ? 1.2 : 6); if (this.open > 0) return true;
    // (the counterweight is on its way: she says so, and stays clear of that side herself)
    if (this.weigh) { b.rest('weight', 0); b.ask('weight', { blind: true, far: true }); return true; }
    if (this.phase === 'heavy') {
      if (this.struck_) { if (this.t > YIU.after) this.lightens(); return true; }
      if (this.t > YIU.waits) { this.lightens(); return true; }
    } else {
      // round three, every other time: to the lever, and lets go of it
      if (this.drops) { if (home > 0.5 && this.t < 3) { b.go(post, 3); return true; } b.rest('brake', 0); b.ask('brake', { blind: true, far: true }); return true; }
      const ready = this.t > YIU.light[this.round - 1]!; if (!ready) { if (!this.butted && this.t > 0.8 && this.t < YIU.light[this.round - 1]! - 0.9 && d < YIU_BLOWS.butt.from[1]) { b.rest('butt', 0); if (b.ask('butt')) return true; } this.walks(home, post, d); return true; }
      if (this.t > YIU.light[this.round - 1]! + YIU.waits) { this.weighs(); return true; }
    }
    b.rest('hook', 0); if (d > YIU_BLOWS.hook.from[1] - 0.2 || !b.ask('hook')) this.walks(home, post, d);
    return true;
  }
  private walks(home: number, post: Vec, d: number): void {
    const { f, b } = this, h = f.fight.heroGround, pace = YIU.pace[this.round - 1]!;
    if (this.round === 1 && home > YIU.keeps) { b.go(post, pace); return; }
    if (d < 1.4) { b.step((f.pos.x - h.x) / (d || 1), (f.pos.z - h.z) / (d || 1), 0.8); return; }
    if (d > 2.3 && (this.round > 1 || Math.hypot(h.x - post.x, h.z - post.z) < 9)) b.go(h, pace * (this.round === 1 ? 0.8 : 1));
  }
  aim(act: Act): boolean {
    if (act.a.id === 'butt') this.butted = true;
    if (act.a.id === 'weight') { const { o: { ropes } } = this, x = ropes.half - YIU.side / 2, y = ropes.middle.y, p = ropes.world(x, -ropes.half), q = ropes.world(x, ropes.half); act.tell.at = { x: p.x, y, z: p.z }; act.tell.to = { x: q.x, y, z: q.z }; act.tell.yaw = Math.atan2(q.x - p.x, q.z - p.z); return true; }
    return act.a.id === 'brake';
  }
  during(act: Act, left: number): void { const { id } = act.a; if (id === 'weight') this.passing = 1 - left / YIU_BLOWS.weight.wind; if (id === 'hook' && left < 0.12) this.weighs(); }
  strike(act: Act): boolean {
    const { f, o: { ropes } } = this, { fight, fight: { hero, fighter } } = f, { id } = act.a;
    if (id === 'weight') {
      act.over = true; this.tell({ type: 'passes' }); const h = ropes.own(hero.pos); if (h.x < ropes.half - YIU.side) return true;
      const m = ropes.world(-1, 0); fighter.hurt(act.tell, f.damageMul(act.a), { x: m.x - ropes.middle.x, y: 0, z: m.z - ropes.middle.z }, YIU.wind, true); return true;
    }
    if (id !== 'brake') return false;
    act.over = true; const stood = hero.grounded && !fighter.floored && ((this.o.knees?.() ?? 0) >= YIU.bent || fighter.parrying > 0), x = hero.pos.x - f.pos.x, z = hero.pos.z - f.pos.z, l = Math.hypot(x, z) || 1;
    this.phase = 'light'; this.weighs(); this.tell({ type: 'brake', stood }); this.opens(stood ? YIU.whole : YIU.short);
    if (stood) fight.emit({ type: 'parry', tell: act.tell, at: { x: hero.pos.x, y: hero.pos.y + 0.2, z: hero.pos.z }, near: true, precise: true }); else fighter.hurt(act.tell, f.damageMul(act.a), { x: x / l, y: 0, z: z / l }, 0, true);
    return true;
  }
  parried(): void { if (this.f.st === 'stagger') this.b.enter('fight'); }
  blow(b: Blow) {
    if (this.open > 0) { let more = 1; if (b.heavy && !this.sat) { this.sat = true; this.open += YIU.sits; more = 1.15; this.tell({ type: 'sits' }); } return { amount: b.amount * YIU.tells * more, poise: 0, knock: 0 }; }
    if (this.phase !== 'heavy') { if (this.grace <= 0) { this.grace = 0.6; this.tell({ type: 'bounces' }); } return { amount: b.amount * YIU.bounce, poise: 0, knock: 0, blocked: true, weak: BOUNCES }; }
    return { amount: b.amount * YIU.through, poise: 0, knock: 0 };
  }
  struck(): void {
    const { f } = this; if (this.round === 3 || f.hp > this.floor) return;
    this.round = (this.round + 1) as 2 | 3; this.b.drop(); this.passing = -1; this.begins(); this.drops = false; this.lightens(); this.tell({ type: 'round', round: this.round as 2 | 3 });
  }
  slips(): boolean { return false; }
  last(): boolean { quits(this.f); this.passing = -1; this.phase = 'light'; this.look.stance = 'done'; this.tell({ type: 'beaten' }); return true; }
  out(): void { this.chains += (0 - this.chains) * 0.05; this.look.stance = 'done'; this.look.k = this.chains; this.b.face(this.hero, 2); this.b.move(); }
}
export const yiuKind = (o: YiuSetup, made?: (m: Yiu) => void): OwnKind => ({
  id: 'yiu', family: 'gang', name: 'Mrs Yiu', zh: '', levels: [1, 20], outline: 'Grey cardigan, one leather glove, a boathook as long as she is.', asks: 'Strike when the floor is heavy, move when it is light.',
  hp: 14, speed: YIU.pace[0], keep: 2, poise: 1000, radius: 0.34, height: 1.6, elite: true, attacks: Object.values(YIU_BLOWS),
  mind: (f: Foe, b: Grip) => { const m = new Yiu(f, b, o); made?.(m); return m; },
} as unknown as OwnKind);
/** Mrs Yiu, there; `foe.wake()` begins it */
export function yiuIn(fight: Fight, level: number, at: Vec, facing: number, o: YiuSetup, more: ConstructorParameters<typeof Foe>[5] = {}): { foe: Foe; yiu: Yiu } {
  let yiu!: Yiu; const foe = fight.spawn('cleaver_boy', level, at, { ...more, own: yiuKind(o, (m) => { yiu = m; }), facing, committed: true }); return { foe, yiu };
}
