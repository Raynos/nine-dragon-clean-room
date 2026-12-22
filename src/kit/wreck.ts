// The wreck (M1, step 8). He lies on his back in what was a stall, and the first press of anything gets him up. Four guards come in
// over it one after another; he limps; a pole hooked away lets a striped roof down on two of them; then the sergeant. Three stalls
// broke under him and eight more go in the fight, whoever breaks them: it always comes to eleven. Then boots, and forty men on the
// stair, and he puts his back to a pillar and lifts the sword.
//
//   const w = new Wreck(scene, plan);   the plan says where everything is in that market
//   w.tick(c, look);                    once a tick, after the fight's own; `w.ended` says 'done' or 'failed'
//   w.end();                            before another try, and before the place is taken down
//
// It draws nothing: `stalls`, `brought`, `forty` and `on(...)` are what a view needs (one-wreck.ts for the first mission, bouts/wreck.ts in grey).
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Look } from '../actors/mover';
import { HURT } from '../combat/hurt';
import type { Action } from '../core/input';
import type { Vec } from '../core/hook';
import { angDiff, clamp } from '../core/rng';
import type { Foe } from '../foes/foe';
import { OWN } from '../foes/kinds';
import type { OwnKind } from '../foes/mind';
import { M } from '../metrics';
import type { Scene } from './bout';
import { Awning, Brought } from './brought';
import type { Buttons } from './pad';
import type { Game, Offer, Shot } from './room';
import { sergeant, sergeantOf, type Sergeant } from './sergeant';
import type { Ways } from './ways';

const DT = M.tick;
export const WRECK = {
  /** stalls: broken in the end, and by his fall */ stalls: 11, fell: 3,
  /** how high one is, and how many of his cuts break it */ high: 0.95, cuts: 2,
  /** the next guard comes when the last is down for so long, or after so long at the most (s) */ next: 0.9, most: 9,
  /** men on the stair, their pace down it (m/s), how far up the first are when their boots are heard, and when they halt (m) */ men: 40, pace: 1.3, far: 15, halt: 0.4,
  /** he has bled: with so much of his health he gets up; and so much of their usual weight their blows have, so that it lasts */ hurt: 0.5, soft: 0.32,
  /** beaten by the sergeant he begins again at the sergeant, each time with so much more of his health, up to `well` */ more: 0.12, well: 0.8,
  /** the leg is at its worst on his first metres (share of his usual limp, m), and has come to itself so much later (m) */ stiff: 2.2, first: 10, eases: 4,
  /** he may go where he likes for so long before he goes to the pillar (s) */ free: 7,
  /** two together hold under a striped roof for so long while he is this far off (s, m) */ holds: 4.5, off: 3.2, /** the pole's button comes when they have stood there so long (s) */ shown: 1.6,
  /** his hook finds the sergeant's legs from this near on, where it takes nothing else (m) */ legs: 9,
  /** a button is shown when he has not found it for so long (s), and never twice */ hint: 6, /** he gets up by himself when nothing has been pressed for so long (s) */ alone: 10,
} as const;

/** what is left standing when he is beaten by the sergeant, and how often he has been: whoever begins with this begins there */
export interface Again { readonly broken: readonly string[]; readonly roofs: readonly string[]; readonly tries: number }

export interface StallAt { id: string; at: Vec; /** half its length and half its depth; `yaw` turns it */ hx: number; hz: number; yaw?: number }
export interface RoofAt { id: string; at: Vec; hx: number; hz: number; high: number; /** where the hook takes its pole */ pole: Vec }
export interface WreckPlan {
  /** where he lies, and the way his feet point */ lies: { at: Vec; facing: number };
  /** the three under him first; then eight or more */ stalls: readonly StallAt[];
  roofs: readonly RoofAt[];
  /** where the four come in, and the sergeant */ guards: readonly Vec[]; sergeant: Vec;
  /** the way up the stair from where the first of them stops, corner by corner, and how wide it is */ stair: { way: readonly Vec[]; wide: number };
  /** his back goes here, and he looks that way */ pillar: { at: Vec; facing: number };
  /** the ground the fight is on, for whoever finds ways over it */ ground: { min: Vec; max: Vec };
}
export interface Stall extends StallAt { broken: boolean; /** s since it broke */ t: number; /** the way it went */ dx: number; dz: number; cuts: number }
export type Broke = 'fall' | 'cut' | 'guard' | 'body' | 'roof' | 'sergeant' | 'row';
export type WreckEvent = { type: 'breaks'; stall: Stall; by: Broke } | { type: 'boots'; at: Vec } | { type: 'up' | 'forty' | 'pillar'; at: Vec };
export type WreckPart = 'lies' | 'guards' | 'sergeant' | 'boots' | 'pillar';
const ANY: readonly Action[] = ['attack', 'parry', 'dodge', 'jump', 'grapple', 'interact', 'finish'] as Action[];

/** The same guard, who first walks to that place: over it by then he fights as ever, and at once when the hero is near him or cuts him */
const by = (kind: OwnKind, at: Vec): OwnKind => ({ ...kind, mind: (f, b) => {
  const own = kind.mind(f, b), fight = own.fight?.bind(own); let there = false;
  own.fight = () => {
    const h = f.fight.hero.pos; if (!there && (Math.hypot(at.x - f.pos.x, at.z - f.pos.z) < 0.35 || Math.hypot(h.x - f.pos.x, h.z - f.pos.z) < WRECK.off || f.hp < f.maxHp)) there = true;
    if (!there && b.go(at, 3.4)) { b.face(at, 9); return true; } there = true; return fight?.() ?? false;
  };
  return own;
} });
type Stair = WreckPlan['stair'];
/** so far up the stair, round its corners: where that is, and which way is up there */
function along({ way }: Stair, d: number): { p: Vec; x: number; z: number } {
  for (let i = 0; ; i++) {
    const a = way[i], b = way[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z), k = d / l;
    if (d <= l || i + 2 >= way.length) return { p: { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * Math.min(1, k), z: a.z + (b.z - a.z) * k }, x: (b.x - a.x) / l, z: (b.z - a.z) / l };
    d -= l;
  }
}
/** somebody whose blows weigh less in here */
const softer = (k: OwnKind): OwnKind => ({ ...k, attacks: k.attacks.map((a) => ({ ...a, mul: a.mul * WRECK.soft })) });
/** m from shoulder to shoulder, and from rank to rank */
const SIDE = 0.64, DEEP = 0.9, acrossOf = (s: Stair): number => Math.max(2, Math.floor(s.wide / SIDE));
/** the forty on that stair, the first rank `front` metres up it: where each stands and looks */
export function ranks(s: Stair, front: number = WRECK.halt): { x: number; y: number; z: number; facing: number }[] {
  const n = acrossOf(s);
  return Array.from({ length: WRECK.men }, (_, i) => { const a = along(s, front + Math.floor(i / n) * DEEP), k = ((i % n) - (n - 1) / 2) * SIDE; return { x: a.p.x - a.z * k, y: a.p.y, z: a.p.z + a.x * k, facing: Math.atan2(-a.x, -a.z) }; });
}

export class Wreck implements Game {
  readonly goal = 'Stay on your feet'; readonly said: string[] = []; ended: Game['ended'] = null; offer: (Offer & { now: boolean }) | null = null;
  part: WreckPart = 'lies'; t = 0; private partT = 0;
  readonly stalls: Stall[]; readonly brought: Brought;
  /** the men on the stair: where each is; none before their boots are heard */ forty: { x: number; y: number; z: number; facing: number }[] = [];
  /** how far up the first rank still is (m) */ front: number = WRECK.far;
  sent = 0; private waitT = 1.2; private sinceT = 0; boss: Foe | null = null; private rowT = 0; private stepT = 0; private bigs = 0; private wasBig = false; private known = new Set<string>();
  private readonly bodies: (RAPIER.RigidBody | null)[]; private readonly wall: RAPIER.RigidBody; private readonly ears: ((e: WreckEvent) => void)[] = []; private over = false; private felt = false;
  private readonly pair: Foe[] = []; private heldT = 0; /** how far he has gone on that leg (m) */ private walked = 0; private readonly was: Vec = { x: 0, y: 0, z: 0 };
  private readonly entering: { f: Foe; t: number }[] = [];

  /** `hint`: a button is offered when he has not found it for so long (s); 0: at once, and whoever shows it counts */
  constructor(readonly s: Pick<Scene, 'fight' | 'hero'>, readonly plan: WreckPlan, private readonly hint: number = WRECK.hint, private readonly from: Again | null = null) {
    const { fight, hero } = s, { phys } = fight;
    if (plan.stalls.length < WRECK.stalls) throw new Error(`the wreck needs ${WRECK.stalls} stalls, and the plan has ${plan.stalls.length}`);
    this.stalls = plan.stalls.map((a, i) => { const broken = i < WRECK.fell || !!from?.broken.includes(a.id); return { ...a, broken, t: broken ? 99 : 0, dx: 0, dz: 0, cuts: 0 }; });
    this.bodies = this.stalls.map((a) => { if (a.broken) return null; const y = a.yaw ?? 0, b = phys.platform([{ x: 0, y: 0, z: 0, hx: a.hx, hy: WRECK.high / 2, hz: a.hz }]); phys.movePlatform(b, a.at.x, a.at.y + WRECK.high / 2, a.at.z, { x: 0, y: Math.sin(y / 2), z: 0, w: Math.cos(y / 2) }); return b; });
    this.wall = phys.platform([{ x: 0, y: 0, z: 0, hx: plan.stair.wide / 2, hy: 1.5, hz: 0.3 }]); phys.movePlatform(this.wall, 0, -900, 0);
    this.brought = new Brought(fight, plan.roofs.map((r) => new Awning(r)));
    this.brought.onFell((e) => { if (e.what !== 'awning') return; this.known.add('pole'); if (e.how === 'down') { const roof = this.brought.get(e.id) as Awning; for (const q of this.stalls) if (roof.covers(q.at, 0.5)) this.breaks(q, 'roof', 0, 1); } });
    hero.teleport(plan.lies.at); hero.facing = plan.lies.facing; hero.limp = 1; Object.assign(this.was, plan.lies.at);
    if (from) {
      // (the four are behind him, and what he found by himself he knows)
      for (const id of from.roofs) this.brought.lies(this.brought.get(id)); this.sent = plan.guards.length; this.walked = WRECK.first + WRECK.eases; this.part = 'guards'; this.bigs = 1; for (const k of ['up', 'pole']) this.known.add(k);
      fight.fighter.hp = fight.fighter.maxHp * Math.min(WRECK.well, WRECK.hurt + WRECK.more * from.tries);
    } else fight.fighter.floored = { t: 0, way: 'back' };
    fight.on((e) => {
      if (this.over) return;
      if (e.type === 'swing') this.cuts(e.heavy);
      if (e.type === 'strike') this.struck(e.tell.foe, e.tell.attack.reach);
      if (e.type === 'parry') this.known.add('parry');
      if (e.type === 'yank' && e.foe === this.boss) this.known.add('legs');
    });
  }
  on(f: (e: WreckEvent) => void): void { this.ears.push(f); }
  /** where another try begins, now: null is at the beginning */
  get again(): Again | null { return this.boss && this.ended !== 'done' ? { broken: this.stalls.filter((q) => q.broken).map((q) => q.id), roofs: this.brought.all.filter((x) => x.state !== 'up').map((x) => x.id), tries: (this.from?.tries ?? 0) + 1 } : this.from; }
  private emit(e: WreckEvent): void { for (const f of this.ears) f(e); }
  get broken(): number { return this.stalls.filter((q) => q.broken).length; }
  get up(): Foe[] { return this.s.fight.foes.filter((f) => f.open && f.alive); }
  get chief(): Sergeant | undefined { return this.boss ? sergeantOf(this.boss) : undefined; }
  /** he is on the ground: from a little further back; and the men on the stair are looked up at */
  get shot(): Partial<Shot> | undefined { return this.part === 'boots' || this.part === 'pillar' ? { boom: 1.25, tilt: 0.05, rise: 0.1, side: 0.2 } : undefined; }
  get lookFrom(): number | undefined { const h = this.s.hero.pos, [a] = this.plan.stair.way; return this.part === 'boots' || this.part === 'pillar' ? Math.atan2(h.x - a.x, h.z - a.z) : undefined; }

  // ---------------------------------------------------------------- the stalls
  /** from the middle of it to that place, along and across it, less its own size: 0 is touching */
  private gap(q: Stall, p: Vec): number { const y = q.yaw ?? 0, x = p.x - q.at.x, z = p.z - q.at.z, a = x * Math.cos(y) - z * Math.sin(y), b = x * Math.sin(y) + z * Math.cos(y); return Math.hypot(Math.max(0, Math.abs(a) - q.hx), Math.max(0, Math.abs(b) - q.hz)); }
  breaks(q: Stall, by: Broke, dx: number, dz: number): boolean {
    if (q.broken || this.broken >= WRECK.stalls) return false;
    q.broken = true; q.t = 0; const l = Math.hypot(dx, dz) || 1; q.dx = dx / l; q.dz = dz / l;
    const b = this.bodies[this.stalls.indexOf(q)]; if (b) this.s.fight.phys.movePlatform(b, 0, -900, 0);
    this.felt = false; this.emit({ type: 'breaks', stall: q, by }); return true;
  }
  private before(p: Vec, facing: number, reach: number, wide: number): Stall[] {
    return this.stalls.filter((q) => !q.broken && this.gap(q, p) < reach && (this.gap(q, p) < 0.3 || Math.abs(angDiff(facing, Math.atan2(q.at.x - p.x, q.at.z - p.z))) < wide)).sort((a, b) => this.gap(a, p) - this.gap(b, p));
  }
  private cuts(heavy: boolean): void { const h = this.s.hero, [q] = this.before(h.pos, h.facing, 1.5, 0.9); if (q && (q.cuts += heavy ? WRECK.cuts : 1) >= WRECK.cuts) this.breaks(q, 'cut', Math.sin(h.facing), Math.cos(h.facing)); }
  private struck(f: Foe, reach: number): void {
    const big = f === this.boss; for (const q of this.before(f.pos, f.facing, big ? reach : Math.min(reach, 1.6), big ? 1.3 : 0.7).slice(0, big ? 2 : 1)) if (big || (q.cuts += 1) >= WRECK.cuts) this.breaks(q, big ? 'sergeant' : 'guard', Math.sin(f.facing), Math.cos(f.facing));
  }
  /** whoever is thrown into one, or rolls into it, goes through it */
  private bump(): void {
    const { hero } = this.s, all: { pos: Vec; vel: Vec; fast: boolean }[] = [{ pos: hero.pos, vel: hero.vel, fast: hero.st === 'dodge' }, ...this.s.fight.foes.map((f) => ({ pos: f.pos, vel: f.vel, fast: f.st === 'air' || f.st === 'stagger' || !f.alive }))];
    for (const o of all) if (o.fast && Math.hypot(o.vel.x, o.vel.z) > 3) for (const q of this.stalls) if (!q.broken && o.pos.y < q.at.y + WRECK.high && this.gap(q, o.pos) < 0.6 && (q.at.x - o.pos.x) * o.vel.x + (q.at.z - o.pos.z) * o.vel.z > 0) this.breaks(q, 'body', o.vel.x, o.vel.z);
  }

  // ---------------------------------------------------------------- once a tick
  private to(p: WreckPart): void { this.part = p; this.partT = 0; }
  private looks(): void { this.felt = true; const n = this.s.fight.nav as Partial<Ways>; n.look?.(this.plan.ground); }
  tick(c: Buttons, look: Look): void {
    if (this.ended) return;
    const { fight, hero } = this.s, h = hero.pos; this.t += DT; this.partT += DT; this.offer = null;
    if (!this.felt) this.looks();
    if (this.part !== 'lies') this.walked += Math.hypot(h.x - this.was.x, h.z - this.was.z); Object.assign(this.was, h);
    hero.limp = 1 + (WRECK.stiff - 1) * clamp((WRECK.first + WRECK.eases - this.walked) / WRECK.eases, 0, 1);
    for (const q of this.stalls) if (q.broken) q.t += DT;
    this.brought.tick(look); this.bump();
    switch (this.part) {
      case 'lies': {
        const down = fight.fighter.floored, me = fight.fighter; me.hp = Math.min(me.hp, me.maxHp * WRECK.hurt);
        if (!down) { this.to('guards'); break; }
        // he lies there until something is pressed, or until he can by himself, and gets up more slowly than he will ever again
        if (!this.known.has('up')) { down.t = 0.5; if (this.partT > WRECK.alone || Math.hypot(c.move.x, c.move.y) > 0.3 || ANY.some((a) => c.isHeld(a) || c.consume(a))) { this.known.add('up'); down.t = HURT.down - HURT.rise; this.emit({ type: 'up', at: h }); } }
        else down.t = Math.min(down.t, HURT.down) - DT * 0.55;
        break;
      }
      case 'guards': this.guards(); this.pairs(); break;
      case 'sergeant': this.legs(c); if (!this.boss!.alive || this.boss!.yielded) { this.to('boots'); this.emit({ type: 'forty', at: this.plan.stair.way[0] }); } break;
      case 'boots': this.marches(); if (this.partT > WRECK.free || Math.hypot(h.x - this.plan.pillar.at.x, h.z - this.plan.pillar.at.z) < 1) { this.to('pillar'); hero.walk = { to: this.plan.pillar.at, pace: 0.55, facing: this.plan.pillar.facing }; this.emit({ type: 'pillar', at: h }); } break;
      case 'pillar':
        this.marches(); fight.fighter.parrying = hero.walk ? 0 : 0.1;
        // (ten seconds: whatever stands in his way there, the mission goes on)
        if ((!hero.walk && this.front <= 0.5 && this.broken >= WRECK.stalls && this.partT > 1.6) || this.partT > 10) { while (this.broken < WRECK.stalls) this.breaks(this.stalls.find((q) => !q.broken)!, 'row', 0, 1); this.ended = 'done'; }
    }
    this.hints();
    if (fight.fighter.down) this.ended = 'failed';
    if (this.ended) this.end();
  }
  /** he can only be hooked from three metres on, and the sergeant hangs over his stick right in front of him */
  private legs(c: Buttons): void {
    const chief = this.chief, h = this.s.hero, b = this.boss; if (!chief || chief.open <= 0 || !b) return;
    const x = b.pos.x - h.pos.x, z = b.pos.z - h.pos.z;
    if (Math.hypot(x, z) < WRECK.legs && c.consume('grapple')) { h.facing = Math.atan2(x, z); this.s.fight.freeze(3, b); this.s.fight.emit({ type: 'yank', foe: b }); }
  }
  /** the last two come together, stop under the roof and look at him: that is the moment for its pole */
  private pairs(): void {
    const h = this.s.hero.pos; if (this.pair.length < 2 || this.heldT > WRECK.holds) return;
    const roof = (this.brought.all as Awning[]).find((r) => r.state === 'up' && this.pair.some((f) => f.alive && r.covers(f.pos, -0.1))); if (!roof) return;
    this.heldT += DT;
    for (const f of this.pair) if (f.alive && roof.covers(f.pos, -0.1) && f.hp === f.maxHp && Math.hypot(f.pos.x - h.x, f.pos.z - h.z) > WRECK.off) f.hold(0.1);
  }
  private guards(): void {
    const { fight } = this.s, { guards } = this.plan, up = this.up.length; this.sinceT += DT;
    // (each comes in over a stall that still stood)
    for (const e of this.entering) if ((e.t -= DT) <= 0 && e.f.alive) { const q = this.stalls.filter((x) => !x.broken && this.gap(x, e.f.pos) < 2.6).sort((a, b) => this.gap(a, e.f.pos) - this.gap(b, e.f.pos))[0]; if (q) this.breaks(q, 'guard', Math.sin(e.f.facing), Math.cos(e.f.facing)); }
    for (let i = this.entering.length - 1; i >= 0; i--) if (this.entering[i].t <= 0) this.entering.splice(i, 1);
    this.waitT = up ? Math.max(this.waitT, WRECK.next) : this.waitT - DT;
    if (this.sent < guards.length) {
      // (the third and the fourth come almost together: a roof is for two)
      if (this.waitT > 0 && this.sinceT < (this.sent === 3 ? 0.3 : WRECK.most)) return;
      this.looks(); const at = guards[this.sent], h = this.s.hero.pos, last = this.sent > 1, roof = this.brought.all.find((x): x is Awning => x instanceof Awning && x.state === 'up' && x.o.id === this.plan.roofs[0].id);
      // (the last two by way of the roof, one behind the other under it)
      const under = last && roof ? { x: roof.o.at.x + (this.sent > 2 ? 0.45 : -0.45), y: at.y, z: roof.o.at.z + (this.sent > 2 ? 0.8 : -0.5) } : null;
      const f = fight.spawn('cleaver_boy', fight.fighter.level, { ...at, y: at.y + 0.05 }, { own: softer(under ? by(OWN.baton, under) : OWN.baton), facing: Math.atan2(h.x - at.x, h.z - at.z), committed: true });
      f.wake(); this.sent++; this.sinceT = 0; this.waitT = WRECK.next; this.entering.push({ f, t: 0.45 }); if (this.sent > 2) this.pair.push(f); return;
    }
    if (up || this.waitT > 0) return;
    this.looks(); const at = this.plan.sergeant, h = this.s.hero.pos;
    this.boss = fight.spawn('cleaver_boy', fight.fighter.level + 1, { ...at, y: at.y + 0.05 }, { own: softer(sergeant()), facing: Math.atan2(h.x - at.x, h.z - at.z), committed: true }); this.boss.wake(); this.to('sergeant');
  }
  /** forty men, shoulder to shoulder, in step; and what still stands of the eleven goes over: one pulls the next */
  private marches(): void {
    const { stair } = this.plan, foot = stair.way[0], was = this.front, first = along(stair, this.front);
    this.front = Math.max(WRECK.halt, this.front - WRECK.pace * DT);
    if (this.front < was && (this.stepT -= DT) <= 0) { this.stepT = 0.52; this.emit({ type: 'boots', at: first.p }); }
    this.forty = ranks(stair, this.front);
    const yaw = Math.atan2(first.x, first.z); this.s.fight.phys.movePlatform(this.wall, first.p.x, first.p.y + 1, first.p.z, { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) });
    if ((this.rowT -= DT) > 0 || this.broken >= WRECK.stalls) return;
    this.rowT = 0.7; const by = this.boss?.pos ?? foot, q = this.stalls.filter((x) => !x.broken).sort((a, b) => this.gap(a, by) - this.gap(b, by))[0]; if (q) this.breaks(q, 'row', q.at.x - by.x, q.at.z - by.z);
  }
  /** What he has not found by himself, and each only until he has. Getting up waits its six seconds; the others are there for a moment only: so the pole once two
   *  have stood under it for a while, and the block and the legs the second time (`now`: whoever shows it does not wait) */
  private hints(): void {
    const show = (id: string, press: Action, text: string, now = true): void => { if (!this.known.has(id)) this.offer = { press, text, now }; };
    const chief = this.chief, act = this.boss?.act, big = act?.a.id === 'over' && !act.tell.struck; if (big && !this.wasBig) this.bigs++; this.wasBig = big;
    if (this.part === 'lies' && this.partT >= this.hint) show('up', 'jump', 'Get up', false);
    if (this.part === 'guards' && this.heldT > WRECK.shown) show('pole', 'grapple', 'Hook the pole');
    if (this.part !== 'sergeant' || !this.boss?.alive) return; // (he is down: nothing more about him)
    if (chief && chief.open > 0) { if (chief.blocked > 1 || this.from) show('legs', 'grapple', 'Hook his legs'); } else if (big && this.bigs > 1) show('parry', 'parry', 'Block');
  }
  /** nothing of it stays behind */
  end(): void { if (this.over) return; this.over = true; const { phys } = this.s.fight; for (const b of this.bodies) if (b) phys.movePlatform(b, 0, -900, 0); phys.movePlatform(this.wall, 0, -900, 0); this.s.hero.walk = null; }
}
export const lean = (q: Stall): number => clamp(q.t / 0.45, 0, 1);
