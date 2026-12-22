// Six things that carry him (K6), each on plain ground: a stage's platform on ropes, a glass lift that rises, a sledge on greased
// rails, a water wheel, a cable he hangs from, and the counterweight of a lift. All six are rides (core/rides.ts): they take him
// along, push him clear, and wait when he has nowhere to go. What is here is only what is their own: how fast, and what he does.
import type { Look } from '../actors/mover';
import type { FightControls } from '../combat/fighter';
import { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import type { Action } from '../core/input';
import { Physics, type BoxCol } from '../core/physics';
import { Place, type Solid, type Tone } from '../core/place';
import { Rides, toCar, type Ride, type RideSpec } from '../core/rides';
import { angDiff, clamp } from '../core/rng';
import { Track } from '../core/track';
import { M } from '../metrics';
import { Climber } from '../move/climber';
import { clip, Deck, DeckFight } from '../move/deck';
import { N } from '../move/numbers';
import { send } from '../foes/kinds';
import { Moves } from '../moves/moves';
import { aside } from './aside';

const DT = M.tick, G = 9.81;
export const SIX = ['cloud', 'lift', 'sledge', 'wheel', 'cable', 'weight'] as const;
export type SixId = (typeof SIX)[number];

const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number): BoxCol => ({ x, y, z, hx, hy, hz });
/** a slab whose top is at y */
const slab = (tone: Tone, x: number, y: number, z: number, hx: number, hz: number, thick = 0.4): Solid => ({ tone, x, y: y - thick / 2, z, hx, hy: thick / 2, hz });
const wall = (x: number, y: number, z: number, hx: number, hy: number, hz: number): Solid => ({ tone: 'wall', x, y, z, hx, hy, hz });

export interface Say { way: Action; say: string }
/** what one of the six does beside being a ride */
interface Works {
  /** before he moves: what the machine does, and which of his presses it takes for itself */
  before(c: FightControls): FightControls;
  after?(): void;
  /** after he fell: as it was */
  reset?(): void;
  say(): Say | null;
  /** he is where it takes him */
  there(p: Vec): boolean;
}
interface Station { solids: Solid[]; spawn: Vec; facing: number; specs: RideSpec[]; works(r: Six): Works }
export type SixEvent = { type: 'brake'; on: boolean } | { type: 'root' | 'gap' | 'bend'; clean: boolean } | { type: 'bridge' | 'grab' | 'fell' | 'up' | 'there' };

/** his own presses, less those the machine has taken */
const without = (c: FightControls, still: boolean, taken: (a: Action) => boolean, forced: Action | null = null): FightControls => ({
  move: still ? { x: 0, y: 0 } : c.move, isHeld: (a) => !taken(a) && c.isHeld(a), heldFor: (a) => (taken(a) ? 0 : c.heldFor(a)), consume: (a, b) => a === forced || (!taken(a) && c.consume(a, b)),
});

// ------------------------------------------------------------------ 1. the platform that lowers gods on to the stage
export const CLOUD = { top: 12, foot: 0.16, half: 1.3, hole: 1.45, speed: 1.7 } as const;
const cloud = (): Station => {
  const { top, foot, half, hole } = CLOUD, side = (7 - hole) / 2, mid = (7 + hole) / 2;
  return {
    spawn: { x: 0, y: top + 0.05, z: -5 }, facing: 0,
    solids: [slab('floor', 0, 0, 4, 14, 14), slab('floor', -mid, top, 0, side, 7), slab('floor', mid, top, 0, side, 7), slab('floor', 0, top, -mid, hole, side), slab('floor', 0, top, mid, hole, side),
      wall(0, top + 2, -7.2, 7, 2.4, 0.2), wall(-7.2, top + 2, 0, 0.2, 2.4, 7), wall(7.2, top + 2, 0, 0.2, 2.4, 7), wall(0, top + 2, 7.2, 7, 2.4, 0.2), wall(0, 5.8, -10.2, 14, 5.8, 0.2), wall(-14.2, 5.8, 4, 0.2, 5.8, 14), wall(14.2, 5.8, 4, 0.2, 5.8, 14)],
    specs: [{ id: 'cloud', kind: 'lift', corners: [{ x: 0, y: top, z: 0 }, { x: 0, y: foot, z: 0 }], stops: [{ id: 'top', at: { x: 0, y: top, z: 0 } }, { id: 'stage', at: { x: 0, y: foot, z: 0 } }], speed: CLOUD.speed, car: { boxes: [box(0, -0.08, 0, half, 0.08, half)], doors: [], hx: half, hz: half } }],
    works: (r) => {
      const [ride] = r.rides.rides, still = (): void => { ride.setShut(true); }; still();
      return {
        before(c) { if (ride.at === 0 && ride.aboard === 0 && c.consume('interact')) { ride.setShut(false, 'stage'); ride.send('stage'); r.tell({ type: 'brake', on: false }); } if (ride.at === 1) still(); return c; },
        reset() { ride.load({ reached: [], shut: ['top', 'stage'], at: 'top' }); },
        say: () => (ride.at === 0 && ride.aboard === 0 ? { way: 'interact', say: 'let the brake off' } : null),
        there: (p) => ride.at === 1 && p.y < 1 && ride.aboard === null,
      };
    },
  };
};

// ------------------------------------------------------------------ 2. the glass lift, from its roof
export const LIFT = { hx: 3, hz: 4, from: 2, to: 202, heap: 10, fast: 2.6, slow: 1.1, bridges: [50, 90, 130, 170], near: 5, cabin: 3 } as const;
const lift = (): Station => {
  const { hx, hz, from, to, heap, bridges, cabin } = LIFT;
  return {
    spawn: { x: 0, y: heap + 0.05, z: -13 }, facing: 0,
    solids: [slab('floor', 0, 0, 0, 60, 60), slab('floor', 0, heap, -11, 2.6, 4, 10), slab('floor', hx + 6.05, to, 0, 6, 5),
      ...bridges.flatMap((y): Solid[] => [slab('floor', hx + 7, y, 0, 6.4, 1.6), slab('floor', -hx - 7, y, 0, 6.4, 1.6)])],
    specs: [{ id: 'lift', kind: 'lift', corners: [{ x: 0, y: from, z: 0 }, { x: 0, y: to, z: 0 }], stops: [{ id: 'low', at: { x: 0, y: from, z: 0 } }, { id: 'high', at: { x: 0, y: to, z: 0 } }], speed: LIFT.fast,
      car: { boxes: [box(0, -0.12, 0, hx, 0.12, hz), box(0, -0.24 - cabin / 2, 0, hx - 0.15, cabin / 2, hz - 0.15), box(0, 0.35, 0, 0.55, 0.35, 0.4)], doors: [], hx, hz } }],
    works: (r) => {
      const [ride] = r.rides.rides, deck = new Deck(ride, 0, 0), all = new DeckFight(r.fight, deck); let wait = 0, met = 0, called = false;
      r.aboard = () => all.aboard; r.carries = () => all.moved(); ride.setShut(true);
      ride.spec.speed = () => (bridges.some((y) => Math.abs(ride.s + from - y) < LIFT.near) ? LIFT.slow : LIFT.fast);
      return {
        before(c) {
          const p = r.hero.pos, on = ride.aboard !== null;
          if (ride.at === 0) { wait = p.z > -11.5 ? wait + DT : 0; if (wait > 0.2) { ride.setShut(false, 'high'); ride.send('high'); wait = 0; } }
          // (gone without him: it comes back for him)
          else if (ride.at === null && ride.to === 1 && !on && ride.s + from > heap + 5 && p.y < heap + 1) { ride.setShut(false, 'low'); ride.to = 0; }
          if (ride.at === 1) ride.setShut(true);
          if (met < bridges.length && ride.s + from > bridges[met] - LIFT.near) { met++; r.tell({ type: 'bridge' }); }
          if (r.guards && on && !called && ride.s > 14) { called = true; for (const x of [-1.8, 1.8]) { const at = deck.point(x, 2.6), f = send(r.fight, 'baton', r.fight.fighter.level, { ...at, y: at.y + 0.03 }, { nav: deck }); f.falls = 'his'; f.line = clip(deck, f.pos); f.wake(); } }
          return c;
        },
        reset() { ride.load({ reached: [], shut: ['low', 'high'], at: 'low' }); wait = met = 0; called = false; for (const f of r.fight.foes) f.gone = true; },
        say: () => null, there: (p) => p.y > to - 0.5 && ride.aboard === null && r.hero.grounded,
      };
    },
  };
};

// ------------------------------------------------------------------ 3. the sledge on two greased rails, round and round inside the rock
/** `bend`: as fast as a bend can be taken (m/s); `root`: how far over its boards the roots hang (m) */
export const SLEDGE = { hx: 0.62, hz: 1.35, turns: 5, long: 15, wide: 8, radius: 6, fall: 0.17, bend: 9.4, drag: 0.35, air: 0.005, brake: 3.6, stoop: 0.9, root: 1.35, start: 5, street: 8 } as const;
export type SledgeThing = { what: 'root' | 'gap'; s: number };
export interface SledgeLine { corners: Vec[]; track: Track; things: SledgeThing[]; bends: { from: number; to: number }[]; end: number }
export function sledgeLine(): SledgeLine {
  const { turns, long, wide, fall, radius } = SLEDGE, corners: Vec[] = [], ring = [[long, wide], [-long, wide], [-long, -wide], [long, -wide]]; let y = 0;
  corners.push({ x: 0, y, z: -wide });
  for (let k = 0; k < turns * 4; k++) { const [x, z] = ring[(k + 3) % 4], p = corners[corners.length - 1]; y -= Math.hypot(x - p.x, z - p.z) * fall; corners.push({ x, y, z }); }
  { const p = corners[corners.length - 1]; corners.push({ x: 0, y: y - Math.abs(p.x) * fall, z: p.z }); const q = corners[corners.length - 1]; corners.push({ x: -Math.sign(p.x) * 9, y: q.y, z: q.z }); }
  const track = new Track(corners, false, radius), bends: { from: number; to: number }[] = [], things: SledgeThing[] = [];
  let from = -1, last = track.at(0);
  for (let s = 0.5; s < track.length; s += 0.5) { const p = track.at(s), turn = Math.hypot(p.dx - last.dx, p.dz - last.dz) > 0.02; if (turn && from < 0) from = s - 0.5; if (!turn && from >= 0) { bends.push({ from, to: s }); from = -1; } last = p; }
  // (on the straights, and never where he should be braking: after one bend, well before the next)
  bends.forEach((b, i) => { const next = bends[i + 1]; if (!next || i < 1) return; const room = next.from - b.to; if (i % 5 === 3) things.push({ what: 'gap', s: b.to + room * 0.45 }); else if (room > 12) things.push({ what: 'root', s: b.to + room * 0.42 }); else if (i % 3 === 0) things.push({ what: 'root', s: b.to + 3 }); });
  return { corners, track, things, bends, end: track.length - 4 };
}
const sledge = (): Station => {
  const line = sledgeLine(), { track } = line, a = track.at(SLEDGE.start), z = track.at(line.end), solids: Solid[] = [];
  // the stair under the rails, and the rock on both sides of it
  for (let s = 0; s < track.length - 0.5; s += 1.5) { const p = track.at(s), yaw = Math.atan2(p.dx, p.dz), rot = { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, c = Math.cos(yaw), n = Math.sin(yaw); solids.push({ tone: 'floor', x: p.x, y: p.y - 0.65, z: p.z, hx: 2.2, hy: 0.2, hz: 1, rot }); for (const w of [-2.3, 2.3]) solids.push({ tone: 'wall', x: p.x + c * w, y: p.y + 1.4, z: p.z - n * w, hx: 0.15, hy: 2, hz: 1, rot }); }
  // the street at the bottom, for him to step out on
  { const e = track.at(track.length); solids.push(slab('floor', e.x + SLEDGE.street, e.y - 0.45, e.z, SLEDGE.street, 7)); }
  return {
    spawn: { x: a.x - a.dx * 3.6, y: a.y + 0.25, z: a.z - a.dz * 3.6 }, facing: Math.atan2(a.dx, a.dz), solids,
    specs: [{ id: 'sledge', kind: 'rail', loop: false, radius: SLEDGE.radius, corners: line.corners, speed: 0, stops: [{ id: 'top', at: a }, { id: 'street', at: z }], bank: (s) => sledgeBank(line, s),
      car: { boxes: [box(0, -0.09, 0, SLEDGE.hx, 0.09, SLEDGE.hz), box(0, 0.16, SLEDGE.hz - 0.05, SLEDGE.hx, 0.16, 0.05)], doors: [], hx: SLEDGE.hx, hz: SLEDGE.hz } }],
    works: (r) => new Sledge(r, line),
  };
};
const sledgeBank = (line: SledgeLine, s: number): number => { let k = 0; for (const b of line.bends) k = Math.max(k, clamp(Math.min(s - b.from + 2, b.to + 2 - s) / 4, 0, 1)); return 0.13 * k * k * (3 - 2 * k); };
export class Sledge implements Works {
  /** let go by its brake */
  off = false; braking = false;
  /** how far he is down under the roots, 0 to 1 */
  low = 0;
  private stoop = 0; private free = 0; private scraped = -1; private through = -1; private was = 0; private hop = 0; private hp = Infinity;
  /** how far it is off its rails (m) */ rise = 0;
  readonly ride: Ride;
  constructor(private readonly r: Six, readonly line: SledgeLine) { this.ride = r.rides.rides[0]; this.ride.spec.speed = () => this.free; this.ride.setShut(true); }
  before(c: FightControls): FightControls {
    const { ride, line, r } = this, on = ride.aboard === 0, gone = ride.at === null, s = ride.s;
    if (ride.at === 0 && on && c.consume('interact')) { ride.setShut(false, 'street'); ride.send('street'); this.off = true; this.hp = Infinity; r.tell({ type: 'brake', on: false }); }
    if (!gone) { if (ride.at === 1) ride.setShut(true); this.free = 0.6; this.was = s; this.low = this.stoop = this.rise = 0; this.braking = false; return c; }
    // with nobody at the brake it stops, and waits for him
    const held = on && (c.isHeld('parry') || c.isHeld('interact'));
    if (held !== this.braking) { this.braking = held; r.tell({ type: 'brake', on: held }); }
    this.free = on ? clamp(this.free + (G * SLEDGE.fall - SLEDGE.drag - SLEDGE.air * this.free ** 2 - (held ? SLEDGE.brake : 0)) * DT, held ? 2.2 : 0.6, 16) : 0;
    if (!on) return c;
    // (nobody mends on the way down: what it costs him, he brings to the bottom)
    const { fighter } = r.fight; this.hp = Math.min(this.hp, fighter.hp); fighter.hp = this.hp;
    // (his hand is on the brake, in front of him: whichever way he got on, he looks where it goes)
    r.hero.facing += angDiff(r.hero.facing, ride.cars[0].pose.yaw) * 0.12;
    if (this.stoop <= 0 && r.hero.grounded && c.consume('dodge')) this.stoop = SLEDGE.stoop;
    this.stoop = Math.max(0, this.stoop - DT); this.low = clamp(this.low + (this.stoop > 0.12 ? DT / 0.1 : -DT / 0.16), 0, 1);
    this.meets(s);
    // the sledge goes up with him when he jumps: he has it by the brake
    const over = r.hero.grounded ? 0 : toCar(ride.cars[0].pose, r.hero.pos).y; if (over > 0.4 && r.hero.vel.y > 0) r.hero.vel.y *= 0.7; this.hop = Math.min(over, 0.45); this.rise += (this.hop - this.rise) * 0.4;
    return without(c, true, (a) => a !== 'jump');
  }
  /** what is over the rails, and where there are none */
  private meets(s: number): void {
    const { r, line } = this, hit = (what: 'root' | 'gap' | 'bend', dmg: number, keeps: number): void => { r.fight.fighter.hp = Math.max(1, r.fight.fighter.hp - dmg); this.free *= keeps; r.tell({ type: what, clean: false }); };
    for (const t of line.things) if (this.was < t.s && s >= t.s) {
      const grounded = r.hero.grounded;
      if (t.what === 'root') { if (this.low > 0.5 && grounded) r.tell({ type: 'root', clean: true }); else hit('root', 10, 0.7); }
      else if (!grounded) r.tell({ type: 'gap', clean: true }); else hit('gap', 8, 0.5);
    }
    const i = line.bends.findIndex((b) => s > b.from + 1 && s < b.to);
    if (i >= 0 && i !== this.scraped) { if (this.free > SLEDGE.bend + 1) { this.scraped = i; hit('bend', 8, (SLEDGE.bend * 0.8) / this.free); } else if (i !== this.through) { this.through = i; r.tell({ type: 'bend', clean: true }); } }
    this.was = s;
  }
  /** what he should know of, and how long until then (s) */
  next(): { what: 'root' | 'gap' | 'bend'; t: number } | null {
    const { s, v } = this.ride, of = [...this.line.things, ...this.line.bends.map((b) => ({ what: 'bend' as const, s: b.from }))].filter((x) => x.s > s).sort((a, b) => a.s - b.s)[0];
    return of && v > 1 ? { what: of.what, t: (of.s - s) / v } : null;
  }
  reset(): void { this.ride.load({ reached: [], shut: ['top', 'street'], at: 'top' }); this.off = false; this.free = 0; this.scraped = this.through = -1; this.was = this.ride.s; }
  say(): Say | null {
    const { ride } = this; if (ride.aboard !== 0) return null; if (ride.at === 0) return { way: 'interact', say: 'let the brake off' };
    const n = this.next(); if (!n || ride.at !== null) return null;
    if (n.what === 'bend') return ride.v > SLEDGE.bend && n.t < 2.6 ? { way: 'parry', say: 'hold the brake' } : null;
    return n.t < 1.1 ? (n.what === 'root' ? { way: 'dodge', say: 'get down' } : { way: 'jump', say: 'jump the gap' }) : null;
  }
  there(): boolean { return this.ride.at === 1; }
}

// ------------------------------------------------------------------ 4. the water wheel: a ring of boards on pins, that hang level all the way round
export const WHEEL = { r: 13, low: 1.2, n: 12, rate: 1.1, z: 1.35, half: 1, step: 2.4 } as const;
const wheel = (): Station => {
  const { r: R, low, n, z, half, step } = WHEEL, y = low + R, corners = [{ x: R, y: y - R, z }, { x: R, y: y + R, z }, { x: -R, y: y + R, z }, { x: -R, y: y - R, z }];
  return {
    spawn: { x: -5, y: low + 0.05, z: step + 1.8 }, facing: Math.PI / 2,
    solids: [slab('floor', 0, 0, 0, 40, 30), slab('floor', 0, low, step + 1.5, 9, 1.5, 0.5), slab('floor', 0, low + 2 * R, step + 2, 5, 2, 0.5), slab('wall', 0, low + 2 * R + 4.4, step + 4, 5, 0.2, 4.4)],
    specs: Array.from({ length: n }, (_, i): RideSpec => ({ id: `board ${i}`, kind: 'lift', loop: true, radius: R, corners, stops: [{ id: 'a', at: { x: R, y, z } }, { id: 'b', at: { x: -R, y, z } }], speed: WHEEL.rate,
      car: { boxes: [box(0, -0.08, 0, half, 0.08, half), box(0, 0.5, -half + 0.05, half, 0.5, 0.05)], doors: [], hx: half, hz: half } })),
    works: (r) => {
      const { rides } = r.rides, L = rides[0].track.length, on = (s: number, to: number): number => (((to - s) % L) + L) % L; let turned = 0;
      const place = (): void => rides.forEach((b, i) => { b.load({ reached: [], shut: [], at: 'b' }); const s = ((i / n) * L) % L, far = { x: 0, y: -9e3, z: 0 }, to = b.track.nearest(b.spec.stops[1].at).s; if (!b.bring(1, on(s, to) || L, far)) throw new Error(`board ${i} is not on the wheel`); });
      place(); const lags = (b: Ride, i: number): number => { const e = on(b.s, ((i / n) * L + turned) % L); return e > L / 2 ? e - L : e; };
      rides.forEach((b, i) => { b.spec.speed = () => clamp(WHEEL.rate + 3 * lags(b, i), 0, WHEEL.rate * 2); });
      return {
        // it never stops by itself: before a board is where it was going, it goes on to the other side. When one of them waits for him, all do
        before(c) {
          // (and whoever stands under one that comes down is put out from under it)
          for (const b of rides) if (aside(b, r.hero, true)) break;
          if (!rides.some((b, i) => b.held > 0 || lags(b, i) > 0.2)) turned += WHEEL.rate * DT; for (const b of rides) { const to = b.track.nearest(b.spec.stops[b.to ?? 0].at).s; if (b.to === null || on(b.s, to) < 3) b.to = b.to === 1 ? 0 : 1; } return c; },
        reset() { turned = 0; place(); }, say: () => null, there: (p) => p.y > low + 2 * R - 0.3 && p.z > step && r.hero.grounded && r.rides.carrying === null,
      };
    },
  };
};

// ------------------------------------------------------------------ 5. the cable: 370 m of it, with his weight on a hook
export const CABLE = { from: 60, long: 366, fall: 0.15, bar: 2.32, out: 1.3, hx: 0.5, thick: 0.05, drag: 0.25, air: 0.0032, most: 19 } as const;
const cable = (): Station => {
  const { from, long, fall, bar, out, hx, thick } = CABLE, a = { x: 0, y: from + bar, z: out }, b = { x: 0, y: a.y - long * fall, z: out + long }, foot = b.y - N.hangDrop - 0.1;
  return {
    spawn: { x: 0, y: from + 0.05, z: -7 }, facing: 0,
    solids: [slab('floor', 0, 0, 180, 120, 230), slab('floor', 0, from, -5, 2.5, 5, 6), slab('floor', 0, foot, b.z + 3, 7, 6), wall(0, foot + 6, b.z + 9.5, 14, 14, 0.5)],
    specs: [{ id: 'cable', kind: 'rail', loop: false, corners: [{ x: 0, y: a.y + 3 * fall, z: a.z - 3 }, { x: 0, y: b.y - 3 * fall, z: b.z + 3 }], stops: [{ id: 'mast', at: a }, { id: 'cliff', at: b }], speed: 0, car: { boxes: [box(0, -thick, 0, hx, thick, thick)], doors: [], hx, hz: thick * 2 } }],
    works: (r) => {
      const [ride] = r.rides.rides; let free = 0, off = 0; ride.setShut(true); ride.spec.speed = () => free;
      const holds = (): boolean => ride.aboard === 0 && r.hero.st === 'hang';
      return {
        before(c) {
          const on = holds();
          if (on && ride.at === 0) { ride.setShut(false, 'cliff'); ride.send('cliff'); free = 1.5; r.tell({ type: 'grab' }); }
          if (ride.at === null) free = clamp(free + (G * fall - CABLE.drag - CABLE.air * free ** 2) * DT, 0, CABLE.most);
          if (ride.at === 1 && on && off === 0) { off = 1; return without(c, true, () => true, 'dodge'); }
          // (only his hands hold him: no stick, and a jump or a dodge lets go)
          return on ? (c.consume('jump') ? without(c, true, () => true, 'dodge') : without(c, true, (x) => x !== 'dodge')) : c;
        },
        reset() { ride.load({ reached: [], shut: ['mast', 'cliff'], at: 'mast' }); free = off = 0; },
        say: () => null, there: (p) => p.z > b.z - 6 && r.hero.grounded,
      };
    },
  };
};

// ------------------------------------------------------------------ 6. the counterweight, up a round well of forty floors
export const WEIGHT = { floors: 32, step: 3.2, inner: 7, ring: 1.8, x: 5.85, hx: 0.6, hz: 1, deep: 2.6, speed: 5.5, from: 3, to: 31, stands: 2.4 } as const;
const weight = (): Station => {
  const { floors, step, inner, ring, x, hx, hz, deep, from, to } = WEIGHT, solids: Solid[] = [slab('floor', 0, 0, 0, inner + ring + 6, inner + ring + 6)], mid = inner + ring / 2, high = to * step;
  for (let k = 1; k <= floors; k++) { const y = k * step; solids.push(slab('floor', mid, y, 0, ring / 2, inner + ring, 0.3), slab('floor', -mid, y, 0, ring / 2, inner + ring, 0.3), slab('floor', 0, y, mid, inner, ring / 2, 0.3), slab('floor', 0, y, -mid, inner, ring / 2, 0.3)); }
  // (a sill where the weight stops: over any gap that could kill him he stands still)
  solids.push(slab('floor', (x + hx + 0.05 + inner) / 2, high, 0, (inner - x - hx - 0.05) / 2, hz, 0.3));
  const h = (floors * step) / 2 + 2, w = inner + ring + 0.2; solids.push(wall(w, h, 0, 0.2, h, w), wall(-w, h, 0, 0.2, h, w), wall(0, h, w, w, h, 0.2), wall(0, h, -w, w, h, 0.2));
  const run = (id: string, at: number, up: boolean, car: RideSpec['car']): RideSpec => { const p = { x: at, y: deep + 0.1, z: 0 }, q = { x: at, y: high, z: 0 }; return { id, kind: 'lift', corners: up ? [p, q] : [q, p], stops: up ? [{ id: 'low', at: p }, { id: 'high', at: q }] : [{ id: 'low', at: q }, { id: 'high', at: p }], speed: WEIGHT.speed, car }; };
  return {
    spawn: { x: mid, y: from * step + 0.05, z: -5.5 }, facing: 0, solids,
    specs: [run('weight', x, true, { boxes: [box(0, -deep / 2, 0, hx, deep / 2, hz)], doors: [], hx, hz }), run('car', -inner + 1.7, false, { boxes: [box(0, -1.2, 0, 1.3, 1.2, 1.3)], doors: [], hx: 1.3, hz: 1.3 })],
    works: (r) => {
      const [w, car] = r.rides.rides; let t = 0, end = false; w.setShut(true); car.setShut(true);
      // (one rope over one drum: neither goes further than the other)
      w.spec.speed = () => clamp(WEIGHT.speed + 4 * (car.s - w.s) * (w.to === 1 ? 1 : -1), 0, WEIGHT.speed); car.spec.speed = () => clamp(WEIGHT.speed + 4 * (w.s - car.s) * (w.to === 1 ? 1 : -1), 0, WEIGHT.speed);
      return {
        before(c) {
          if (w.at !== null && car.at !== null && !(end && w.aboard !== null)) { t += DT; if (t > WEIGHT.stands) { const id = w.at === 0 ? 'high' : 'low'; for (const x2 of [w, car]) { x2.setShut(false, id); x2.send(id); } t = 0; } } else if (w.at === null) for (const x2 of [w, car]) x2.setShut(true);
          end = w.at === 1; return c;
        },
        reset() { for (const x2 of [w, car]) x2.load({ reached: [], shut: ['low', 'high'], at: 'low' }); t = 0; end = false; },
        say: () => null, there: (p) => p.y > high - 0.5 && w.aboard === null && r.hero.grounded,
      };
    },
  };
};

const STATIONS: Record<SixId, () => Station> = { cloud, lift, sledge, wheel, cable, weight };

// ------------------------------------------------------------------ the run
export class Six {
  readonly rides: Rides; readonly fight: Fight; readonly moves: Moves; readonly works: Works;
  time = 0; /** 0 clear to 1 black, for who draws */ black = 0; falls = 0; there = false;
  onTurn: ((by: number) => void) | null = null;
  /** two men on the lift's roof */ guards: boolean;
  aboard: () => boolean = () => false; carries: () => void = () => {};
  private ears: ((e: SixEvent) => void)[] = []; private back = 0;
  private constructor(readonly id: SixId, readonly place: Place, readonly station: Station, o: { level?: number; seed?: number | string; guards?: boolean }) {
    this.guards = o.guards ?? false; this.rides = new Rides(place.phys, station.specs);
    const hero = new Climber(place, station.spawn, station.facing); hero.umbrella = false;
    this.fight = new Fight({ place, hero, level: o.level ?? 4, seed: o.seed ?? id, nav: new Deck(this.rides.rides[0], 0, 0), aboard: () => this.aboard(), moved: () => { const by = this.rides.tick(hero); if (by) this.onTurn?.(by); this.carries(); } });
    const f = this.fight.fighter; hero.vital = { hp: 0, max: 0 }; Object.defineProperties(hero.vital, { hp: { get: () => f.hp, set: (v: number) => { f.hp = v; } }, max: { get: () => f.maxHp } });
    this.moves = new Moves(this.fight, { does: (x) => x === 'slide' }); this.fight.moves = this.moves; this.works = station.works(this);
  }
  static async open(id: SixId, o: { level?: number; seed?: number | string; guards?: boolean } = {}): Promise<Six> {
    const station = STATIONS[id](), phys = await Physics.create(), place = new Place(phys, { solids: station.solids, anchors: [], updrafts: [], labels: [], spawn: station.spawn });
    return new Six(id, place, station, o);
  }
  on(f: (e: SixEvent) => void): void { this.ears.push(f); }
  tell(e: SixEvent): void { for (const f of this.ears) f(e); }
  get hero(): Climber { return this.fight.hero as Climber; }
  tick(c: FightControls, look: Look): void {
    this.time += DT; const own = this.hero.dead ? without(c, true, () => true) : this.works.before(c);
    this.fight.tick(own, look); this.works.after?.();
    if (!this.there && !this.hero.dead && this.works.there(this.hero.pos)) { this.there = true; this.tell({ type: 'there' }); }
    this.rises();
  }
  private rises(): void {
    const { hero, fight, station } = this;
    if (!hero.dead && fight.fighter.alive) { this.black = Math.max(0, this.black - DT * 2.5); this.back = 0; return; }
    if (this.back === 0) { this.falls++; this.tell({ type: 'fell' }); }
    this.back += DT; this.black = clamp((this.back - 0.3) * 4, 0, 1); if (this.back < 1.6) return;
    this.works.reset?.(); fight.fighter.revive(); hero.revive(station.spawn, station.facing, fight.fighter.maxHp); fight.shield = false; this.there = false; this.back = 0; this.tell({ type: 'up' });
  }
}
