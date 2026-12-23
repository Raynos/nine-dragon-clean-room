// K8 in a grey room: the inside of the heap (M7, steps 1 and 2). Two slabs come off it, one press together for each. Under them a
// passage goes down at 35 degrees, and from there it is a place of its own: a building on its side, twenty-four metres along it
// and back, 13.7 m down. The noodle shop, a stair that is a corridor now, theatre seats overhead. What pours dust goes. Where
// it forks he holds the block and hears which way the knocking is. At the bottom the red door stands shut in its frame, and
// there is no floor behind it.
import * as THREE from 'three/webgpu';
import type { Anchor, Vec } from '../../core/hook';
import { type BoxCol, turn } from '../../core/physics';
import type { Solid } from '../../core/place';
import { clamp } from '../../core/rng';
import { M } from '../../metrics';
import { Apart, type PieceSpec, type Rider, type SectionSpec } from '../apart';
import { ApartView, type Shows } from '../apart-view';
import type { Bout, Player, Scene, Yard } from '../bout';
import type { One } from '../crowd';
import { block } from '../grey';
import { Many } from '../hazard-view';
import { KitPad, type Buttons } from '../pad';
import { heroRides } from '../riders';
import type { Game, Offer } from '../room';
import { Sounds } from '../sounds';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): BoxCol => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });

/** the opening as the building check measured it (m, degrees): so wide, so high, so steep, so long before it is dark */
export const MOUTH = { wide: 2, high: 2.2, down: 35, long: 4, deep: 13.7, along: 24 } as const;
const A = (MOUTH.down * Math.PI) / 180, RUN = MOUTH.long * Math.cos(A), SINK = MOUTH.long * Math.sin(A);
/** the floor at the end of the passage, and where the first run begins */
export const IN = MOUTH.deep - SINK, X0 = RUN, X1 = X0 + MOUTH.along, W = 2;
const T = 0.3;

/** A fork: from `x` on, two lanes for six metres. `good`: the side (-1 or 1) the knocking comes from; the other one's floor goes */
export interface Fork { x: number; way: 1 | -1; y: number; z: number; good: 1 | -1 }
/** `z`: the middle of the run it is on. The way out is the first run, the way back the second, beside it and lower */
export const BACK = 4.6, LOW = 5.2;
export const FORKS: readonly Fork[] = [{ x: X0 + 9, way: 1, y: IN - 1.4, z: 0, good: 1 }, { x: X1 - 4, way: -1, y: LOW - 0.8, z: BACK, good: -1 }, { x: X1 - 14, way: -1, y: LOW - 3, z: BACK, good: 1 }];
const LANE = 6;

/** every floor of it, in the order he meets them */
function floors(): PieceSpec[] {
  const out: PieceSpec[] = [], put = (id: string, x0: number, x1: number, y: number, z0: number, z1: number, more: Partial<PieceSpec> = { keeps: true }): void => { out.push({ id, box: box(Math.min(x0, x1), Math.max(x0, x1), y - T, y, z0, z1), ...more }); };
  // the way out: the shop, down two steps to the first fork, then the stair
  put('shop-0', X0 - 0.2, X0 + 3, IN, -W, W); put('shop-1', X0 + 3, X0 + 6, IN - 0.7, -W, W); put('shop-2', X0 + 6, X0 + 9, IN - 1.4, -W, W);
  put('stair-0', X0 + 15, X0 + 18, IN - 2, -W, W); put('stair-1', X0 + 18, X0 + 21, IN - 2.6, -W, W); put('stair-2', X0 + 21, X1, IN - 3.2, -W, W);
  // round the end, and one floor lower
  put('turn', X1 - 4, X1, LOW - 0.8, BACK - W, BACK + W);
  put('seats-0', X1 - 10, X1 - 12, LOW - 2.2, BACK - W, BACK + W); put('seats-1', X1 - 12, X1 - 14, LOW - 3, BACK - W, BACK + W);
  put('sill-0', X1 - 20, X1 - 22, LOW - 4.2, BACK - W, BACK + W); put('sill', X1 - 22, X1 - 27, 0, BACK - W, BACK + W);
  FORKS.forEach((f, i) => { for (const s of [-1, 1] as const) for (let k = 0; k < 3; k++) {
    const a = f.x + f.way * k * 2, z0 = f.z + (s < 0 ? -W : 0.15), z1 = f.z + (s < 0 ? -0.15 : W), good = s === f.good;
    // (the bad lane goes in the middle of it: he stands on it before he can know)
    put(`f${i}-${good ? 'good' : 'bad'}-${k}`, a, a + f.way * 2, f.y - (good ? 0.15 * k : 0), z0, z1, { keeps: good || k === 0 });
  } });
  return out;
}
/** (up to the ceiling: over a lower one he could climb, and stick there) */
const roof = (f: Fork): number => (f.z === 0 ? IN + 2.6 : LOW + 2.2);
/** walls, the lane between two forks, what sticks out into the corridor and what hangs down into it */
function walls(): BoxCol[] {
  const teeth = (x: number, y: number, side: 1 | -1): BoxCol => box(x, x + 0.35, y, y + 2.6, side > 0 ? 0.5 : -W, side > 0 ? W : -0.5);
  return [
    box(X0 - 0.4, X1 + 0.3, IN - 6, IN + 2.6, -W - 0.3, -W), box(X0 - 0.4, X1 - 3.2, IN - 6, IN + 2.6, W, W + 0.3), box(X1, X1 + 0.3, -1, IN + 2.6, -W, BACK + W),
    box(X1 - 27.3, X1 + 0.3, -1.5, LOW + 2.2, BACK + W, BACK + W + 0.3), box(X1 - 27.3, X1 - 3.2, -1.5, LOW + 2.2, W + 0.3, W + 0.6),
    // over him: the outer walls of the house, which are its roof now
    box(X0 + 0.6, X1 + 0.3, IN + 2.6, IN + 2.9, -W - 0.3, W + 0.3), box(X1 - 27.3, X1 - 3.4, LOW + 2.2, LOW + 2.5, W, BACK + W + 0.3),
    // the shop: its counter and its shelves stand out of the wall, at the height of a man
    box(X0 + 2, X0 + 2.5, IN + 0.9, IN + 2.6, -W, -0.4), box(X0 + 4.6, X0 + 5.1, IN - 0.7, IN + 0.2, 0.6, W),
    // the stair on its side: its steps are teeth, left and right
    teeth(X0 + 16, IN - 2, 1), teeth(X0 + 17.4, IN - 2, -1), teeth(X0 + 19.2, IN - 2.6, 1), teeth(X0 + 20.4, IN - 2.6, -1),
    // a lane between two ways
    ...FORKS.map((f) => box(Math.min(f.x + f.way * 0.6, f.x + f.way * LANE), Math.max(f.x + f.way * 0.6, f.x + f.way * LANE), f.y - 3, roof(f), f.z - 0.15, f.z + 0.15)),
    // the end of a bad one, down to the floor of the hole: out of there it is back the way he came, up on to the tile that stayed
    ...FORKS.map((f) => { const x = f.x + f.way * LANE, s = -f.good; return box(Math.min(x, x + f.way * 0.3), Math.max(x, x + f.way * 0.3), f.y - 2, roof(f), s < 0 ? f.z - W : f.z, s < 0 ? f.z : f.z + W); }),
    // what he lands on when it goes: a hand's height under the other lane, and out at its end
    ...FORKS.map((f) => { const s = -f.good; return box(Math.min(f.x + f.way * 2, f.x + f.way * (LANE + 0.4)), Math.max(f.x + f.way * 2, f.x + f.way * (LANE + 0.4)), f.y - 2, f.y - 1.7, s < 0 ? f.z - W : f.z, s < 0 ? f.z : f.z + W); }),
  ];
}
/** the red door: where it stands, and the drain behind it */
export const DOOR = V(X1 - 27, 0, BACK), DRAIN = { x: X1 - 29.6, y: -3, flow: 5 };

export function heap(): SectionSpec[] { return [{ id: 'heap', at: V(0, 0, 0), axis: 'x', tilt: 0, pieces: floors(), frame: walls() }]; }

export type Part = 'slabs' | 'in' | 'forks' | 'sill' | 'taken' | 'pulled' | 'out';
export class Heap implements Game, Shows {
  readonly goal = 'Find who is knocking'; readonly said: string[] = []; ended: Game['ended'] = null;
  readonly apart: Apart; readonly lamps = LAMPS; readonly people: One[] = []; readonly taps: { at: Vec; t: number }[] = [];
  part: Part = 'slabs'; offer: Offer | null = null; dusty = 0.35; t = 0;
  /** the slabs over the way in: how far each is off, 0 to 1 */ readonly slabs = [0, 0];
  /** she nods, and that is the moment: a third of a second round it counts */ nod = 0; private lifting = -1; misses = 0;
  /** 0 to 1: he stands still with the block held, and hears */ hears = 0;
  /** how often he took the lane that goes, and how often the drain had him */ wrong = 0; taken = 0;
  door = false; counter = false; private knockT = 0; private takenT = 0; private readonly gone = new Set<number>(); private riders: Rider[]; private readonly line: Anchor;
  constructor(readonly s: Scene, seed = 1) {
    const { fight } = s;
    this.apart = new Apart(fight.phys, heap(), seed); this.riders = [heroRides(fight)];
    this.leaf = fight.phys.platform([{ x: 0, y: 0, z: 0, hx: 0.08, hy: 1.1, hz: 0.75 }]);
    this.bodies = [0, 1].map(() => fight.phys.platform([SLAB]));
    this.sets();
    // his own line, made fast to the frame of the door
    this.line = { id: 'line', x: DOOR.x + 0.3, y: 2.3, z: DOOR.z, land: V(DOOR.x + 1.6, 0, DOOR.z) };
    s.moves = () => { this.riders = [heroRides(fight)]; this.apart.moves(this.riders); }; s.aboard = () => this.apart.moving;
    this.say('Dawn. Nobody has slept.');
  }
  private readonly bodies: ReturnType<Scene['fight']['phys']['platform']>[]; private readonly leaf: ReturnType<Scene['fight']['phys']['platform']>;
  private sets(): void {
    const { phys } = this.s.fight;
    this.slabs.forEach((u, i) => { const p = slabAt(i, u); phys.movePlatform(this.bodies[i], p.x, p.y, p.z, turn('z', p.lean)); });
    phys.movePlatform(this.leaf, DOOR.x, this.door ? -900 : 1.1, DOOR.z);
  }
  say(t: string): void { if (this.said.at(-1) !== t) this.said.push(t); }
  /** nobody hangs a light in here. There is only the lamp at the bottom, once he sees it */
  get light(): Vec | null { return this.part === 'sill' || this.part === 'out' ? V(DOOR.x + 1.3, -0.9, DOOR.z + 1.3) : null; }
  /** close behind him and level: there is no room for more in here, and the way lies ahead and not under his feet */
  get shot() { return this.part === 'slabs' ? undefined : { boom: 0.68, rise: -0.1, tilt: 0.06 }; }
  get listening(): boolean { return this.hears > 0.99; }
  /** the fork he stands before, if he does */
  get fork(): Fork | null { const h = this.s.hero.pos; return FORKS.find((f) => { const on = (h.x - f.x) * f.way; return on > -4.2 && on < 1.4 && Math.abs(h.z - f.z) < W + 0.3 && Math.abs(h.y - f.y) < 1.6; }) ?? null; }

  tick(c: Buttons): void {
    const DT = M.tick, { hero, fight } = this.s, h = hero.pos; this.t += DT; this.offer = null;
    this.apart.tick(this.riders);
    this.hears = c.isHeld('parry') && Math.hypot(hero.vel.x, hero.vel.z) < 0.3 && hero.grounded ? Math.min(1, this.hears + DT / 0.7) : Math.max(0, this.hears - DT / 0.25);
    this.knocks();
    // the lane that is no way: it holds one step, and pours dust under the next
    FORKS.forEach((f, i) => {
      const on = this.apart.on(h)?.id; if (!on?.startsWith(`f${i}-bad`) || this.gone.has(i) || on.endsWith('-0')) return;
      this.gone.add(i); this.wrong++; this.apart.warn(`f${i}-bad-1`); this.apart.warn(`f${i}-bad-2`); this.say('Dust. Back.');
    });
    switch (this.part) {
      case 'slabs': this.lifts(c); break;
      case 'in': if (h.x > X0 + 0.4 && h.y < IN + 0.6) { this.part = 'forks'; this.say('Tap. Tap. Tap.'); } break;
      case 'forks': if (h.x < DOOR.x + 4.6 && h.y < 0.6 && h.z > W) { this.part = 'sill'; this.say('Seven. Its light is still on the door.'); } break;
      case 'sill': this.stands(c); break;
      case 'taken': {
        // it takes his legs, and then his own line has him
        this.takenT += DT; hero.drive(-0.6, DRAIN.flow, -0.6);
        if (this.takenT > 0.9) { this.part = 'pulled'; hero.hookTo(this.line); }
        break;
      }
      case 'pulled': if (hero.st !== 'zip' && hero.grounded && h.y > -0.3) { this.part = 'sill'; this.say(this.taken > 1 ? 'The same again.' : 'There is no floor.'); } break;
      case 'out': this.ended = 'done';
    }
    if (h.y < -8) hero.teleport(this.line.land);
    if (fight.fighter.down) this.ended = 'failed';
  }
  /** Yun takes one end, he the other. She nods; both lift. Once, twice */
  private lifts(c: Buttons): void {
    const DT = M.tick, h = this.s.hero.pos, i = this.slabs.findIndex((u) => u < 1);
    this.people.length = 0;
    if (i < 0) { this.part = 'in'; this.say('There is a way down.'); return; }
    const p = slabAt(i, 0), near = Math.hypot(h.x - p.x, h.z - (p.z + 1.75)) < 1.3;
    this.people.push({ x: p.x, y: MOUTH.deep, z: p.z - 1.75, facing: 0, stance: this.lifting === i ? 'pole' : 'ready' });
    if (this.lifting === i) { this.slabs[i] = Math.min(1, this.slabs[i] + DT / 1.1); this.sets(); if (this.slabs[i] >= 1) { this.lifting = -1; this.nod = 0; } return; }
    if (!near) { this.nod = 0; return; }
    this.offer = { press: 'interact', text: 'Lift, with her' };
    // a breath, a nod, and again
    this.nod = (this.nod + DT) % 1.6;
    if (c.consume('interact')) { if (Math.abs(this.nod - NOD) <= 0.17) { this.lifting = i; this.say(i ? 'And again.' : 'Together.'); } else { this.misses++; this.nod = 0; this.say('With me.'); } }
  }
  /** three knocks, every two seconds. He always hears that they are there; which way they come only when he stands and listens */
  private knocks(): void {
    for (const k of this.taps) k.t += M.tick;
    while (this.taps[0] && this.taps[0].t > 1) this.taps.shift();
    if (this.part === 'slabs' || this.part === 'out' || (this.knockT -= M.tick) > 0) return;
    this.knockT = 2; const f = this.fork, at = this.part === 'sill' ? V(DOOR.x + 1.3, 0.4, DOOR.z + 1.3) : f ? V(f.x + f.way * 1.2, f.y + 1.2, f.z + f.good * 1) : null;
    this.heard?.(at, this.listening || this.part === 'sill');
    if (at && (this.listening || this.part === 'sill')) for (let i = 0; i < 3; i++) this.taps.push({ at, t: -0.25 * i });
  }
  /** for its sound: from where (null: from below, no more than that), and whether he hears it clearly */ heard?: (at: Vec | null, clear: boolean) => void;
  private stands(c: Buttons): void {
    const { hero } = this.s, h = hero.pos;
    // the drain: black, and fast
    if (h.x < DOOR.x - 0.3 && h.y < DRAIN.y + 1.2) { this.part = 'taken'; this.taken++; this.takenT = 0; Sounds.now?.play('slide', { volume: 1, pitch: 0.6 }); return; }
    if (!hero.grounded || h.x < DOOR.x) return;
    const at = flat(h, V(DOOR.x + 0.9, 0, DOOR.z)) < 1.1, lamp = flat(h, V(DOOR.x + 1.3, 0, DOOR.z + 1.3)) < 0.9;
    if (!this.counter && at) { this.offer = { press: 'interact', text: 'Take the counter' }; if (c.consume('interact')) { this.counter = true; this.say('611.'); } }
    else if (!this.door && at) { this.offer = { press: 'interact', text: 'Open the door' }; if (c.consume('interact')) { this.door = true; this.sets(); this.say('...'); Sounds.now?.play('door', { volume: 1, pitch: 0.7 }); } }
    else if (this.counter && lamp) { this.offer = { press: 'interact', text: 'Take the drone' }; if (c.consume('interact')) { this.part = 'out'; this.say('Up. They are counting.'); } }
  }
  get count(): string | undefined { return this.counter ? '611' : undefined; }
}
const NOD = 1.05, SLAB = { x: 0, y: 0, z: 0, hx: 1.05, hy: 0.14, hz: 1.35 };
/** a slab over the passage, and where it goes: up at the edge, and over on to the rubble before the opening */
const slabAt = (i: number, u: number): Vec & { lean: number } => { const x = 0.9 + 2.15 * i, k = u * u * (3 - 2 * u); return { x: x - k * (3.6 + 2.6 * i), y: MOUTH.deep + 0.16 + Math.sin(k * Math.PI) * 1.1 + 0.3 * i * k, z: 0, lean: Math.sin(k * Math.PI) * 0.5 }; };
const LAMPS = [{ section: 'heap', at: V(X0 + 5, IN + 2.5, 1.2) }, { section: 'heap', at: V(X0 + 18, IN + 2.5, 0) }, { section: 'heap', at: V(X1 - 11, LOW + 2.1, BACK) }];

export function yard(): Yard {
  const d = MOUTH.deep, w = MOUTH.wide / 2, slope: Solid = { x: RUN / 2 - T * 0.5 * Math.sin(A), y: d - SINK / 2 - (T / 2) * Math.cos(A), z: 0, hx: MOUTH.long / 2, hy: T / 2, hz: w, tone: 'floor', rot: turn('z', -A) };
  return {
    solids: [
      // the street side of the heap, level where the slabs lie, and the passage under them
      block(-7, 0, d - 1, d, -5, 5, 'floor'), block(0, RUN + 1, IN - 1, d, -5, -w), block(0, RUN + 1, IN - 1, d, w, 5), slope, block(RUN, RUN + 0.4, IN + MOUTH.high, d, -w, w),
      // the frame of the red door on its sill, and the drain
      block(DOOR.x - 0.2, DOOR.x + 0.2, -0.5, 4, BACK - W, BACK - 0.75), block(DOOR.x - 0.2, DOOR.x + 0.2, -0.5, 4, BACK + 0.75, BACK + W), block(DOOR.x - 0.2, DOOR.x + 0.2, 2.2, 4, BACK - 0.75, BACK + 0.75), block(DOOR.x - 0.25, DOOR.x + 0.25, -0.5, 0, BACK - 0.75, BACK + 0.75, 'floor'),
      block(DRAIN.x - 2.6, DOOR.x - 0.2, DRAIN.y - 1, DRAIN.y - 0.4, BACK - 14, BACK + 14, 'floor'), block(DRAIN.x - 3, DRAIN.x - 2.6, DRAIN.y - 1, 4, BACK - 14, BACK + 14),
    ],
    spawn: V(-4, d, 1.75), facing: Math.PI / 2,
  };
}

/** 'well' listens at every fork; 'deaf' never does and always tries the left lane first; 'idle' stands there */
export class Digger implements Player {
  readonly hand = new KitPad(); look = { yaw: -Math.PI / 2, pitch: -0.12 };
  private readonly lane = new Map<Fork, 1 | -1>(); private pressT = 0; tried = false;
  constructor(readonly g: Heap, readonly s: Scene, readonly how: string) {}
  private go(x: number, z: number, hard = 1): number { const h = this.s.hero.pos, d = Math.hypot(x - h.x, z - h.z); if (d > 0.5) this.look.yaw = Math.atan2(x - h.x, z - h.z) + Math.PI; return this.hand.to(h, x, z, this.look, hard); }
  think(): void {
    const { hand, g, how } = this, { hero } = this.s, h = hero.pos;
    hand.now += M.tick; this.pressT -= M.tick; hand.move.x = hand.move.y = 0;
    if (how === 'idle') return;
    const press = (): void => { if (this.pressT <= 0) { hand.tap('interact'); this.pressT = 0.6; } };
    if (g.part === 'slabs') {
      const i = g.slabs.findIndex((u) => u < 1); if (i < 0) return;
      if (this.go(slabAt(i, 0).x, 1.75) < 0.5) { hand.move.x = hand.move.y = 0; if (g.offer && Math.abs(g.nod - NOD) < 0.05) press(); }
      return;
    }
    // (back off the side of it, and in from the front)
    if (g.part === 'in') { if (h.y > MOUTH.deep - 0.3 && (Math.abs(h.z) > 0.5 || h.x > RUN)) this.go(h.x > -0.8 ? -1.4 : -1.2, h.x > -0.8 ? 1.75 : 0); else this.go(X0 + 1.5, 0); return; }
    if (g.part === 'taken' || g.part === 'pulled') return;
    if (g.part === 'sill') {
      if (!g.counter || (how === 'tries' && g.taken < 2)) { if (g.door) { this.go(DOOR.x - 2, BACK); return; } if (this.go(DOOR.x + 0.9, BACK) < 0.4) { hand.move.x = hand.move.y = 0; if (g.offer) press(); } return; }
      if (this.go(DOOR.x + 1.3, BACK + 1.2) < 0.4) { hand.move.x = hand.move.y = 0; if (g.offer) press(); }
      return;
    }
    const f = g.fork;
    if (f && !this.lane.has(f)) {
      if (how === 'deaf') this.lane.set(f, f.way > 0 ? -1 : 1);
      else {
        hand.press('parry'); const k = g.taps.find((q) => q.t > 0);
        if (g.listening && k) { this.lane.set(f, k.at.z > f.z ? 1 : -1); hand.release('parry'); }
        return;
      }
    }
    hand.release('parry');
    const to = this.next(); this.go(to.x, to.z);
    // up out of a hole, and over what lies in the way
    if (hero.st === 'hang' && this.pressT <= 0) { hand.tap('jump'); this.pressT = 0.5; }
    else if (hero.grounded && Math.hypot(hero.vel.x, hero.vel.z) < 0.6 && this.pressT <= 0) { hand.tap('jump'); this.pressT = 0.5; }
  }
  private next(): Vec {
    const h = this.s.hero.pos, out = h.y > LOW + 0.6 && h.z < W + 0.8, lane = FORKS.find((f) => { const on = (h.x - f.x) * f.way; return on > -1.6 && on < LANE && Math.abs(h.z - f.z) < W + 0.2 && h.y < f.y + 1.2 && h.y > f.y - 2.6; });
    if (lane) {
      const on = (h.x - lane.x) * lane.way, good = lane.z + lane.good * 1.05;
      if (h.y < lane.y - 0.8) this.lane.set(lane, lane.good);
      // out of the hole, back round the end of what parts the lanes, and into the other one
      if (this.g.wrong && this.lane.get(lane) === lane.good && Math.abs(h.z - good) > 0.6) return on > 0.1 ? V(lane.x - lane.way * 0.4, 0, h.z) : V(lane.x - lane.way * 0.3, 0, good);
    }
    if (lane) return V(h.x + lane.way * 2, 0, lane.z + (this.lane.get(lane) ?? lane.good) * 1.05);
    if (!out) return V(h.x > DOOR.x + 6 ? h.x - 2 : DOOR.x + 3, 0, BACK);
    // between the teeth of the stair, round the counter, and at the end down to the way back
    if (h.x > X1 - 2.6) return V(X1 - 1.8, 0, BACK);
    const at: [number, number][] = [[X0 + 1.4, 1.1], [X0 + 2.9, 1.1], [X0 + 4.2, -1.1], [X0 + 5.4, -1.1], [X0 + 8, 0], [X0 + 15.4, -1.1], [X0 + 16.6, -1.1], [X0 + 17.1, 1.1], [X0 + 18.6, 1.1], [X0 + 18.8, -1.1], [X0 + 19.8, -1.1], [X0 + 20.1, 1.1], [X0 + 21.6, 1.1], [X1 - 1.8, 0]];
    const n = at.find(([x]) => x > h.x + 0.25) ?? at[at.length - 1]; return V(n[0], 0, n[1]);
  }
}

/** the house's own view, and what is only here: the slabs, the door, the seats overhead, the drone on its back */
class HeapView {
  private readonly house: ApartView; private readonly bits = new Many(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardNodeMaterial({ roughness: 0.8 }), 120, true);
  private readonly water: THREE.Mesh; private readonly lamp = new THREE.SpotLight(0xffd9a0, 30, 9, 0.5, 0.6);
  private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly p = new THREE.Vector3(); private readonly s = new THREE.Vector3(); private readonly e = new THREE.Euler();
  constructor(private readonly g: Heap, scene: THREE.Scene) {
    this.house = new ApartView(g, scene);
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 28).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x06090b, roughness: 0.12, metalness: 0.2 })); this.water.position.set(DRAIN.x - 0.2, DRAIN.y + 0.35, BACK);
    this.lamp.position.set(DOOR.x + 1.3, 0.3, DOOR.z + 1.3); this.lamp.target.position.set(DOOR.x, 1.2, DOOR.z); scene.add(this.bits.mesh, this.water, this.lamp, this.lamp.target);
    g.heard = (at, clear) => { const s = Sounds.now; for (let i = 0; i < 3; i++) setTimeout(() => s?.play('hit_metal', { pos: at ?? V(DOOR.x, 0, DOOR.z), volume: clear ? 1.4 : 0.35, pitch: clear ? 0.9 : 0.6 }), i * 250); };
  }
  private put(x: number, y: number, z: number, sx: number, sy: number, sz: number, c: THREE.Color, rx = 0, ry = 0, rz = 0): void { this.bits.add(this.m.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz)), this.s.set(sx, sy, sz)), c); }
  draw(dt: number, feet: Vec, eye: THREE.Camera): void {
    const { g } = this; this.bits.begin();
    g.slabs.forEach((u, i) => { const p = slabAt(i, u); this.put(p.x, p.y, p.z, 2 * SLAB.hx, 2 * SLAB.hy, 2 * SLAB.hz, GREY, 0, 0, p.lean); });
    // the door, brass under it
    if (g.door) this.put(DOOR.x + 0.72, 1.1, DOOR.z - 0.8, 1.45, 2.2, 0.09, RED); else this.put(DOOR.x, 1.1, DOOR.z, 0.12, 2.2, 1.5, RED);
    this.put(DOOR.x, 0.015, DOOR.z, 0.5, 0.04, 1.5, BRASS); if (!g.counter) this.put(DOOR.x + 0.32, 0.09, DOOR.z + 0.3, 0.1, 0.12, 0.1, STEEL);
    // rows of theatre seats, bolted to what was their floor
    for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) { const x = X1 - 5 - i * 1.7, z = BACK - 1.4 + k * 0.94; this.put(x, LOW + 1.85, z, 0.42, 0.12, 0.56, RED); this.put(x - 0.24, LOW + 1.62, z, 0.1, 0.56, 0.56, RED); }
    // drone seven, on its back, one broken blade that taps the bar
    const beat = g.taps.some((t) => t.t > 0 && t.t < 0.12) ? 0.5 : 0;
    if (g.part !== 'out') { this.put(DOOR.x + 1.3, 0.12, DOOR.z + 1.3, 0.34, 0.12, 0.34, STEEL, Math.PI); this.put(DOOR.x + 1.5, 0.26, DOOR.z + 1.1, 0.3, 0.02, 0.05, STEEL, 0, beat, 0.2); this.put(DOOR.x + 1.8, 0.05, DOOR.z + 1.0, 0.9, 0.05, 0.05, IRON); }
    this.bits.end(); this.lamp.visible = g.part !== 'out';
    this.house.draw(dt, feet, eye);
  }
}
const GREY = new THREE.Color(0.36, 0.34, 0.31), RED = new THREE.Color(0.32, 0.025, 0.02), BRASS = new THREE.Color(0.55, 0.36, 0.1), STEEL = new THREE.Color(0.5, 0.52, 0.55), IRON = new THREE.Color(0.08, 0.08, 0.09);

export const bouts: Bout<Heap>[] = [{
  id: 'heap', name: 'Inside the heap', row: 'K8', level: 8, yard,
  keys: '{interact} lifts when she nods. Where it forks, stand still and hold {parry}: he hears which way the knocking is.',
  begin: (s) => new Heap(s), bot: (g, s, how) => new Digger(g, s, how), view: (g, _s, scene: THREE.Scene) => new HeapView(g, scene),
}];
