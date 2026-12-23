// The rare of these roofs, who steps off the wind engine every evening under a canopy of parachute silk (story-v2/bosses-and-zone.md, "Fourteen rares").
//
//   he flies   from rising wind to rising wind (air.ts), round and round, and rides up in each as an umbrella does
//   his trick  only in the air can anybody get him. With somebody close above or behind him he shuts the canopy, drops, and opens it again; and he cuts at
//              the umbrella of whoever hangs near him
//   the answer touch him in the air, or let the hook take you there. Every catch tears the silk by a third and makes him faster
//   after      he sails down into the net along the cliff, which he has kept there for years, and bows
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { quits, type Act, type Grip, type Mind, type OwnKind, type Shown } from '../../foes/mind';
import { OWN } from '../../foes/kinds';
import { M } from '../../metrics';
import type { Rare } from '../../zone/grounds';
import { GUSTS } from './air';
import { ENGINE, NET } from './where';

const DT = M.tick;
export const SIX = {
  /** m/s along, and so much more after each catch; up in a rising wind; down between two of them; down with the canopy shut */ pace: 7.6, faster: 1, climbs: 7, sinks: 2, falls: 15,
  /** he is caught by whoever is in the air and so near his middle (m). So often, and s after a catch in which nobody gets him */ reach: 2.3, times: 3, slips: 2.6,
  /** somebody so near (m) and no lower than this under him: he drops so far (m), and not again before so long (s) */ shy: 6.5, under: 1.5, drop: 9, again: 5,
  /** s on the rim before he steps off */ stands: 5, /** m: from so near he sees whoever comes up to him there, and goes at once */ sees: 9,
} as const;
export interface Rise { x: number; z: number; /** he leaves it so high */ top: number }
/** the way round: up in each wind to just under its top */
export const ROUND: readonly Rise[] = GUSTS.map((g) => ({ x: g.x, z: g.z, top: g.y1 - 1.5 }));
/** where he comes down in the end, and bows */
export const NEST: Vec = { x: 164.6, y: NET + .02, z: -150 };
/** the floor he starts from: the city's own ways don't know the roof of the engine house */
export const ROOF = { min: { x: ENGINE.x - ENGINE.hx - 1, y: ENGINE.top - 1, z: ENGINE.z - ENGINE.hz - 1 }, max: { x: ENGINE.x + ENGINE.hx + 1, y: ENGINE.top + 4, z: ENGINE.z + ENGINE.hz + 1 } } as const;
export type Phase = 'stands' | 'sails' | 'rises' | 'drops' | 'beaten' | 'bows';

export class SixOClock implements Mind {
  readonly look: Shown = { stance: 'guard' }; readonly dogged = true; readonly stays = true;
  phase: Phase = 'stands'; /** 0 shut to 1 open, for whoever draws it */ canopy = 0; caught = 0;
  private t = 0; private at = 0; private safe = 0; private shy = 0; private low = 0; private wants = 0;
  constructor(private readonly f: Foe, private readonly b: Grip, private readonly round: readonly Rise[] = ROUND, private readonly nest: Vec = NEST) {}
  private get pace(): number { return SIX.pace + SIX.faster * this.caught; }
  get flies(): boolean { return this.phase !== 'stands' && this.phase !== 'bows'; }
  private away(): number { const { f } = this, h = f.fight.hero.pos; return Math.hypot(h.x - f.pos.x, h.y - f.pos.y, h.z - f.pos.z); }
  tick(): void {
    const { f } = this; this.t += DT; this.safe -= DT; this.shy -= DT; this.canopy += ((this.flies && this.phase !== 'drops' ? 1 : 0) - this.canopy) * (1 - Math.exp(-7 * DT));
    if (this.phase === 'stands') { if (this.t > SIX.stands || this.away() < SIX.sees) this.goes('sails'); return; }
    const { hero, fighter } = f.fight; if (!fighter.alive || hero.grounded || this.safe > 0 || this.away() > SIX.reach) return;
    const dx = f.pos.x - hero.pos.x, dz = f.pos.z - hero.pos.z, d = Math.hypot(dx, dz) || 1; f.hit({ amount: 1, poise: 0, knock: 0, heavy: true, dx: dx / d, dz: dz / d } as Parameters<Foe['hit']>[0]);
  }
  private goes(p: Phase): void { this.phase = p; this.t = 0; this.low = this.f.pos.y - SIX.drop; }
  /** his cut at an umbrella near him */
  fight(): boolean { const { f, b } = this, { hero } = f.fight; b.face(hero.pos, 5); if (this.flies && hero.st === 'glide' && this.away() < 4.5 && b.ready('silk')) b.ask('silk', { far: true }); return true; }
  strike(act: Act): boolean { const { f, b } = this, { hero } = f.fight; if (b.sweep(act.a, act.tell, f.pos, act.a.reach) && hero.st === 'glide') hero.fold(); return true; }
  /** every blow in the air counts for a third of him, however hard it is; none right after another, and none while he stands on his roof: he only steps off */
  blow(): { amount: number; knock?: number; blocked?: boolean } {
    if (this.phase === 'stands') { this.goes('sails'); return { amount: 0, blocked: true }; } if (this.safe > 0) return { amount: 0, blocked: true };
    return { amount: Math.ceil(this.f.maxHp / SIX.times), knock: 0 };
  }
  struck(_: unknown, blocked: boolean): void { if (blocked) return; this.caught++; this.safe = SIX.slips; this.shy = SIX.again; this.drops(); if (this.f.st !== 'fight') this.b.enter('fight'); }
  last(): boolean { this.caught = SIX.times; quits(this.f); this.phase = 'beaten'; this.t = 0; this.look.stance = 'spent'; return true; }
  private drops(): void { const { f } = this, p = f.pos; if (f.fight.clear({ x: p.x, y: p.y + 1, z: p.z }, { x: p.x, y: p.y - SIX.drop - 2.5, z: p.z })) this.goes('drops'); }
  move(): boolean {
    const { f, b } = this, p = f.pos; if (this.phase === 'stands') return false; if (f.yielded) return true; const to = this.round[this.at]!, dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz) || 1e-6;
    if (this.shy <= 0 && this.phase !== 'drops') { const h = f.fight.hero; if (!h.grounded && this.away() < SIX.shy && h.pos.y > p.y - SIX.under) { this.shy = SIX.again; this.drops(); } }
    if (this.phase === 'drops' && (p.y <= this.low || this.t > 1)) this.goes('sails'); if (this.phase === 'sails' && d < 1.6) this.goes('rises'); if (this.phase === 'rises' && p.y >= to.top) { this.at = (this.at + 1) % this.round.length; this.goes('sails'); return true; }
    const k = this.phase === 'rises' ? Math.min(1, d) : 1, v = this.phase === 'rises' ? 2.5 : this.pace, up = this.phase === 'rises' ? SIX.climbs : this.phase === 'drops' ? -SIX.falls : -SIX.sinks; this.wants = up + (this.wants - up) * Math.exp(-6 * DT);
    if (f.st !== 'fight' && f.st !== 'attack' && this.phase !== 'rises') f.facing += Math.atan2(Math.sin(Math.atan2(dx, dz) - f.facing), Math.cos(Math.atan2(dx, dz) - f.facing)) * (1 - Math.exp(-3 * DT));
    // (something solid in his way: up along it)
    if (b.fly(dx / d * v * k, this.wants, dz / d * v * k) < .4 && this.phase !== 'rises') b.fly(0, 5, 0); return true;
  }
  /** beaten: down into his net, slower and slower, and there he bows */
  out(): void {
    const { f, b, nest } = this, p = f.pos, dx = nest.x - p.x, dy = nest.y - p.y, dz = nest.z - p.z, d = Math.hypot(dx, dy, dz); this.t += DT; this.canopy += ((d > 1 ? .7 : 0) - this.canopy) * (1 - Math.exp(-4 * DT)); if (this.phase !== 'beaten') return;
    if (d < .06) { this.phase = 'bows'; this.look.stance = 'bow'; return; } const step = Math.min(d, Math.min(9, 1.2 + d * 1.6) * DT); if (d > 2) f.facing = Math.atan2(dx, dz); b.put({ x: p.x + dx / d * step, y: p.y + dy / d * step, z: p.z + dz / d * step });
  }
}
export const kind: OwnKind = {
  ...OWN.dashsword!, look: 'cream-suit', name: "Six O'Clock", zh: '六點鐘', leaves: 'parachute-silk', levels: [16, 18], strong: true, heavy: true, hp: 3, poise: 99,
  outline: 'A man in a good suit under a canopy of parachute silk, a short sword in his right hand.',
  asks: 'Only in the air can you catch him. Touch him there, or let the hook take you to him, three times.',
  attacks: [{ id: 'silk', name: 'Cut the silk', strike: 'arc', from: [0, 5], wind: .85, recover: .4, cd: 4.5, mul: .4, reach: 3.6, arc: 360, knock: 0 }],
  mind: (f, b) => new SixOClock(f, b),
};
/** every evening at six, from the western rim of the wind engine. (Not in the zone's list before a rare can have a `roof`, as a camp has: without a floor of his own he is gone in the first tick) */
export const RARE: Rare = { id: 'six-oclock', name: kind.name, from: 18, to: 21, days: 7, at: ['rim'], level: 17, foe: { kind: 'cleaver_boy', own: kind, facing: -Math.PI / 2 }, spots: { rim: { x: ENGINE.x - ENGINE.hx + .5, y: ENGINE.top + .05, z: ENGINE.z + 4 } }, roof: ROOF };
