// The Stoker at the slag heap (story-v2/bosses-and-zone.md, the rares: "The Stoker"): he keeps one furnace going, for himself, and burns doors in it.
//
//   The hose     of his torch reaches six metres from the tank, and no further. Within that he comes after you with a flame of four metres, and he turns like a crane.
//   The tank     is good for three flames. Then the lance spits, and he has to walk back and pump. That is when he can be hurt: from in front his mask and his apron take most of it, from behind
//                they don't.
//   Who stays    out of the hose's reach gets a lump of slag thrown at his feet. It says where it comes down.
//   Below half   what he has burnt goes on burning for a while. So the way round him gets narrower, never shut.
//
// Plain rules and no picture: the tank, the hose and the fire on the ground are drawn by src/zone/open/stoker.ts.
import type { Vec } from '../../core/hook';
import { angDiff, clamp } from '../../core/rng';
import { M } from '../../metrics';
import type { Fight } from '../../combat/fight';
import type { Attack } from '../data';
import { way } from '../field';
import { Foe, type Blow } from '../foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../mind';

const DT = M.tick;
export const STOKER = {
  /** m: the hose; how far a flame goes */ hose: 6, flame: 4.2, /** s that one burns; how many the tank is good for; how fast he turns meanwhile (rad/s) */ burns: 2, flames: 3, turns: 0.8,
  /** m/s: after you; back to the tank */ walks: 3, back: 3.6, /** s that he pumps, for somebody who never lost to him, once, twice */ pumps: [4.6, 5.4, 6.4],
  /** what a cut does to him from in front, from behind, and while he has no gas */ front: 0.3, behind: 1, empty: 1.35,
  /** what burns on after a flame: from what share of his health on, s that it does, m round its middle, m from him, and the share it takes twice a second */ after: { from: 0.5, lasts: 4.5, round: 1.05, out: 2.7, takes: 0.02, every: 0.5 },
  /** a lump: thrown at whoever is further from him than this (m); s in the air */ far: 5.2, air: 0.75, /** lost to him never, once, twice: so much of his blows is left */ eases: [0.8, 0.6, 0.45],
} as const;
export const STOKER_BLOWS: readonly Attack[] = [
  { id: 'flame', name: 'The torch', strike: 'arc', does: 'dodge', from: [0, 4.4], wind: 1.05, recover: 0.9, cd: 1.1, mul: 0.4, reach: STOKER.flame, arc: 44, element: 'heat', knock: 2 },
  { id: 'shove', name: 'Shoves you off', strike: 'arc', does: 'parry', from: [0, 2.1], wind: 0.75, recover: 0.8, cd: 2.4, mul: 0.4, reach: 1.8, arc: 100, knock: 7 },
  { id: 'lump', name: 'Red slag', strike: 'ring', does: 'dodge', ground: true, from: [4.5, 18], wind: 1.7, lock: 0.75, recover: 0.5, cd: 2.6, mul: 0.7, reach: 1.9, knock: 5, heavy: true },
] as readonly Attack[];

export type StokerEvent = { type: 'empty' | 'pumps' | 'full' | 'half' | 'beaten' } | { type: 'lump' | 'burns'; at: Vec };
export interface StokerSetup { /** where the tank stands */ tank: Vec; /** he stands there to pump */ pump: Vec; tries?: number; on?: (e: StokerEvent) => void }
export interface Ember { readonly at: Vec; t: number }

export class Stoker implements Mind {
  readonly look: Shown = { stance: 'torch', spent: false, k: 0 }; readonly dogged = true; readonly stays = true; swivel = 2;
  state: 'burns' | 'back' | 'pumps' = 'burns'; /** what is left in the tank, 0 to 1 */ gas = 1; /** he is below half */ half = false; /** what goes on burning on the ground */ readonly embers: Ember[] = [];
  /** the lump on its way (src/yard/fire.ts draws it) */ ball: { from: Vec; to: Vec; t: number; air: number; back: boolean } | null = null;
  private t = 0; private hot = 0; private begun = false;
  constructor(readonly f: Foe, private readonly b: Grip, readonly o: StokerSetup) {}
  private tell(e: StokerEvent): void { this.o.on?.(e); }
  private get ease(): number { return Math.min(this.o.tries ?? 0, STOKER.eases.length - 1); }
  /** as near to there as the hose lets him */
  private within(p: Vec): Vec { const { tank } = this.o, dx = p.x - tank.x, dz = p.z - tank.z, k = Math.min(1, STOKER.hose / (Math.hypot(dx, dz) || 1)); return { x: tank.x + dx * k, y: this.f.pos.y, z: tank.z + dz * k }; }
  get winded(): boolean { return this.state === 'pumps'; }
  tick(): void {
    const { f, b, embers } = this; if (!f.awake) return; if (!this.begun) { this.begun = true; const k = STOKER.eases[this.ease]!; f.change(STOKER_BLOWS.map((a) => ({ ...a, mul: a.mul * k })), STOKER.walks, 0); }
    if (f.st === 'stagger' || f.st === 'broken' || f.st === 'down') b.enter('fight'); if (f.st !== 'attack') { this.look.k = 0; this.ball = null; }
    for (let i = embers.length - 1; i >= 0; i--) if ((embers[i]!.t -= DT) <= 0) embers.splice(i, 1);
    this.hot -= DT; const { hero, fighter } = f.fight, h = hero.pos;
    if (this.hot <= 0 && hero.grounded && embers.some(({ at }) => Math.hypot(at.x - h.x, at.z - h.z) < STOKER.after.round && Math.abs(at.y - h.y) < 0.6)) { this.hot = STOKER.after.every; const share = Math.min(STOKER.after.takes, (fighter.hp - 2) / fighter.maxHp); if (share > 0) fighter.scathe('embers', share, { x: 0, y: 0, z: 0 }, 0, 'flinch'); }
  }
  fight(): boolean {
    const { f, b, look, o } = this, h = f.fight.hero.pos, w = way(h, f.pos);
    if (this.state === 'back') { look.stance = 'bare'; const d = way(o.pump, f.pos).d; if (d > 0.45) { b.go(o.pump, STOKER.back); return true; } this.state = 'pumps'; this.t = STOKER.pumps[this.ease]!; this.tell({ type: 'pumps' }); return true; }
    if (this.state === 'pumps') { b.face(o.tank, 7); this.t -= DT; this.gas = clamp(1 - this.t / STOKER.pumps[this.ease]!, 0, 1); if (this.t <= 0) { this.gas = 1; this.state = 'burns'; look.spent = false; this.tell({ type: 'full' }); } return true; }
    look.stance = 'torch'; b.face(h, 2.6); const ahead = Math.abs(angDiff(f.facing, Math.atan2(-w.x, -w.z)));
    if (w.d < 1.9 && ahead > 0.8 && b.ask('shove')) return true;
    if (w.d < STOKER.flame && ahead < 0.35 && b.ask('flame')) return true;
    if (w.d > STOKER.far && way(h, this.within(h)).d > 2.6 && b.ask('lump', { blind: true })) return true;
    const to = this.within(h); if (w.d > 2.7 && way(to, f.pos).d > 0.3) b.go(to, STOKER.walks); return true;
  }
  aim(act: Act): boolean {
    if (act.a.id !== 'lump') return false; const { f } = this, h = f.fight.heroGround, v = f.fight.hero.vel; act.tell.at = { ...f.pos }; act.tell.spot = f.nav.nearest({ x: h.x + v.x * 0.35, y: h.y, z: h.z + v.z * 0.35 }, 3) ?? act.tell.spot ?? { ...h }; this.b.face(h, 9); act.tell.yaw = f.facing; return true;
  }
  during(act: Act, left: number): void {
    const { f } = this, spot = act.tell.spot; if (act.a.id !== 'lump' || !spot || left > STOKER.air) return; if (!this.ball) { this.ball = { from: { x: f.pos.x, y: f.pos.y + 1.6, z: f.pos.z }, to: { ...spot }, t: 0, air: STOKER.air, back: false }; this.tell({ type: 'lump', at: { ...spot } }); } this.ball.t += DT;
  }
  strike(act: Act): boolean {
    const { f, b, look } = this, { a, tell } = act;
    if (a.id === 'lump') { b.sweep(a, tell, tell.spot ?? f.pos, a.reach); if (this.half && tell.spot) this.lies(tell.spot); this.ball = null; act.over = true; return true; }
    if (a.id !== 'flame') return false;
    b.face(f.fight.hero.pos, STOKER.turns); tell.yaw = f.facing; tell.at = { ...f.pos }; look.k = 1; act.dashed = act.t; b.sweep(a, tell, f.pos, a.reach);
    if (act.t > STOKER.burns) {
      act.over = true; look.k = 0; if (this.half) { const { out } = STOKER.after; this.lies({ x: f.pos.x + Math.sin(f.facing) * out, y: f.pos.y, z: f.pos.z + Math.cos(f.facing) * out }); }
      this.gas = Math.max(0, this.gas - 1 / STOKER.flames); if (this.gas < 0.01) { this.gas = 0; this.state = 'back'; look.spent = true; this.tell({ type: 'empty' }); }
    }
    return true;
  }
  /** it goes on burning there */
  private lies(at: Vec): void { this.embers.push({ at: { ...at }, t: STOKER.after.lasts }); this.tell({ type: 'burns', at }); }
  blow(b: Blow) {
    if (this.state !== 'burns') return { amount: b.amount * STOKER.empty, poise: 0, knock: 0 };
    const behind = Math.abs(angDiff(this.f.facing, Math.atan2(b.dx, b.dz))) < 1.1; return behind ? { amount: b.amount * STOKER.behind, poise: 0, knock: 0 } : { amount: b.amount * STOKER.front, poise: 0, knock: 0, blocked: true };
  }
  struck(): void { const { f } = this; if (!this.half && f.hp < f.maxHp * STOKER.after.from) { this.half = true; this.tell({ type: 'half' }); } }
  last(): boolean { this.look.spent = true; this.look.k = 0; this.embers.length = 0; this.tell({ type: 'beaten' }); quits(this.f); return true; }
  out(): void { this.look.stance = 'hands_up'; }
}
/** (a torch man in all that shows: his lance, his bottle's hose and how he stands) */
const kindOf = (o: StokerSetup, made: (m: Stoker) => void): OwnKind => ({
  id: 'torch', family: 'works', name: 'The Stoker', zh: '燒爐的', levels: [1, 20], elite: true, strong: true, asks: 'His hose reaches six metres. Hit him while he pumps.', outline: 'A big man in a welder\'s mask, a hose behind him to a tank that does not move.',
  hp: 11, speed: STOKER.walks, keep: 2.6, poise: 999, radius: 0.46, height: 1.88, attacks: [...STOKER_BLOWS], mind: (f: Foe, b: Grip) => { const m = new Stoker(f, b, o); made(m); return m; },
}) as unknown as OwnKind;
export function stokerIn(fight: Fight, level: number, at: Vec, facing: number, o: StokerSetup, more: ConstructorParameters<typeof Foe>[5] = {}): { foe: Foe; stoker: Stoker } {
  let stoker!: Stoker; const foe = fight.spawn('cleaver_boy', level, at, { ...more, own: kindOf(o, (m) => { stoker = m; }), facing, committed: true }); return { foe, stoker };
}
