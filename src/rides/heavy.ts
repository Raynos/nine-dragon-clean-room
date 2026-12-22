// Big doors and pumps that move (K30a), each in a grey room. All of them are rides (core/rides.ts): a leaf that drops or slides is a
// lift whose car is the leaf, a door on hinges is a car on a quarter of a circle, a pump is a train of one car. So all of them push
// him, and none ever closes on him. What is here: their ways and speeds, the crank with its ratchet, and the step a falling leaf
// makes him take: out from under it, to the side he was going to.
import type { Vec } from '../core/hook';
import type { RideSpec, Ride } from '../core/rides';
import type { Solid } from '../core/place';
import { clamp } from '../core/rng';
import { M } from '../metrics';
import { Asking } from '../play/ask';
import { aside } from './aside';
import { box, Run, slab, wall, without, type Common, type RunOptions, type Station } from './station';

const DT = M.tick;
// FOR WHOEVER BUILDS THE PLACE. He runs up a wall of 3.6 m, of 7 m and of 9 m, and over it. So at the gate, the pump hall and the
// iron door the way over the wall is yours to settle: either it leads somewhere on purpose, or something he can see stops him
// (an overhang, wire, a roof). Under open sky too. If neither is there he goes round the door, or out of the world. These three
// rooms have a ceiling, and that is all it is: a test room's answer. The storm doors stand in the open, with ground on both sides.
/** a ceiling, its underside at `y` */
const over = (y: number, z: number, hx: number, hz: number): Solid => wall(0, y + 0.3, z, hx, 0.3, hz);
export const HEAVY = ['gate', 'pumps', 'iron', 'storm'] as const;
export type HeavyId = (typeof HEAVY)[number];
export type HeavyEvent = { type: 'tooth'; n: number } | { type: 'wound' | 'starts' | 'shut' | 'bell' | 'whistle' | 'mind' };
export type HeavyRun = Run<HeavyId, HeavyEvent>;

// ------------------------------------------------------------------ the kinds
export interface LeafSpec { id: string; /** the middle of its foot when it is shut */ at: Vec; /** half its width, its height, half its thickness (m) */ half: number; tall: number; thick: number; /** where it goes to open, from there */ to: Vec; speed: number; yaw?: number; /** a way through it: middle, half width, height */ hole?: { x: number; half: number; tall: number } }
/** a leaf that goes up, down or sideways */
export function leaf(s: LeafSpec): RideSpec {
  const { at, to, half, tall, thick, hole } = s, open = { x: at.x + to.x, y: at.y + to.y, z: at.z + to.z }, l = hole ? (hole.x - hole.half + half) / 2 : 0, r = hole ? (half - hole.x - hole.half) / 2 : 0;
  const boxes = hole ? [box(-half + l, tall / 2, 0, l, tall / 2, thick), box(half - r, tall / 2, 0, r, tall / 2, thick), box(hole.x, (tall + hole.tall) / 2, 0, hole.half, (tall - hole.tall) / 2, thick)] : [box(0, tall / 2, 0, half, tall / 2, thick)];
  return { id: s.id, kind: 'lift', loop: false, yaw: s.yaw, corners: [{ ...at }, open], stops: [{ id: 'shut', at: { ...at } }, { id: 'open', at: open }], speed: s.speed, car: { boxes, doors: [], hx: half, hz: thick } };
}
/** a door on hinges at `at`, shut along +x and open along +z */
export function hinged(s: { id: string; at: Vec; wide: number; tall: number; thick: number; speed: number }): RideSpec {
  const { at, tall, thick } = s, w = s.wide / 2, p = (x: number, z: number): Vec => ({ x: at.x + x, y: at.y, z: at.z + z });
  return { id: s.id, kind: 'rail', loop: false, radius: w, corners: [p(-w, w), p(w, w), p(w, -w)], stops: [{ id: 'open', at: p(0, w) }, { id: 'shut', at: p(w, 0) }], speed: s.speed, car: { boxes: [box(0, tall / 2, 0, w, tall / 2, thick)], doors: [], hx: w, hz: thick } };
}

/** he is in the middle of a slide, or another move that has him: it takes him through by itself */
const busy = (r: HeavyRun): boolean => r.moves.arts.some((a) => a.busy);
/** sends a ride there and nowhere else */
const sends = (r: Ride, id: string): void => { r.setShut(true); r.setShut(false, id); r.send(id); };
/** as it was at the start */
const back = (r: Ride, id: string): void => r.load({ reached: [], shut: r.spec.stops.map((s) => s.id), at: id });

/** a crank with a ratchet that lifts a leaf: so much for each tooth, and what is won is kept */
export class Crank {
  readonly asking: Asking; private near = false; private lets = 0;
  constructor(readonly at: Vec, readonly leaf: Ride, readonly tooth: number, teeth: number, secs: number, private readonly hear: (n: number, done: boolean) => void) {
    this.asking = new Asking({ button: 'interact', how: 'wind', say: 'Wind', secs, times: teeth }); this.leaf.setShut(true);
    // (up to the last tooth he has won, and no further)
    this.leaf.spec.speed = () => clamp((this.asking.count * this.tooth - this.leaf.s) * 7, 0, 0.9);
  }
  get reached(): boolean { return this.near; }
  /** once a tick, with the hand of whoever is there */
  tick(p: Vec, held: boolean, hit: boolean): void {
    const near = Math.hypot(p.x - this.at.x, p.z - this.at.z) < 1.5 && Math.abs(p.y - this.at.y) < 1.2, { asking: a } = this;
    if (near !== this.near) { this.near = near; if (near && !a.done) a.start(a.count / a.times); else a.stop(); }
    this.lets = Math.max(0, this.lets - DT);
    const heard = a.tick({ held: () => held, hit: () => hit });
    if (heard === 'done') a.stop();
    if (heard === 'count' || heard === 'done') { if (this.leaf.at === 0) sends(this.leaf, 'open'); this.hear(a.count, heard === 'done'); }
  }
  reset(): void { this.near = false; Object.assign(this.asking, new Asking(this.asking.ask)); back(this.leaf, 'shut'); }
}

// ------------------------------------------------------------------ 1. a gate he winds up, and behind it a steel door as wide as the street
/** `hand`: what one turn lifts the gate (m); `falls`: how fast the steel comes down (m/s), whatever he does */
export const GATE = { half: 2, tall: 3, hand: 0.1, turns: 20, secs: 11, crank: { x: -2.9, y: 0, z: -0.8 }, steel: { z: 15, half: 7, tall: 5.4, thick: 0.22, falls: 0.16, after: 3 }, stays: 7 } as const;
const gate = (): Station<HeavyRun> => {
  const { half, tall, steel, crank } = GATE, side = 7;
  return {
    spawn: { x: 0, y: 0.05, z: -8 }, facing: 0,
    solids: [slab('floor', 0, 0, 6, 16, 26), wall(-(half + side) / 2, 3.5, 0, (side - half) / 2, 3.5, 0.3), wall((half + side) / 2, 3.5, 0, (side - half) / 2, 3.5, 0.3), wall(0, tall + 2, 0, half, 2, 0.3), wall(-side - 0.3, 3.5, 6, 0.3, 3.5, 20), wall(side + 0.3, 3.5, 6, 0.3, 3.5, 20), wall(0, 3.5, 26, side, 3.5, 0.3), wall(0, 3.5, -13, side, 3.5, 0.3), over(7, 6.5, side + 0.6, 19.8),
      wall(crank.x, 0.55, -0.42, 0.3, 0.55, 0.12)],
    specs: [leaf({ id: 'gate', at: { x: 0, y: 0, z: 0 }, half, tall, thick: 0.08, to: { x: 0, y: GATE.hand * GATE.turns, z: 0 }, speed: 0.9 }), leaf({ id: 'steel', at: { x: 0, y: 0, z: steel.z }, half: steel.half, tall: steel.tall, thick: steel.thick, to: { x: 0, y: steel.tall, z: 0 }, speed: steel.falls })],
    works: (r) => {
      const [bars, steelR] = r.rides.rides, wind = new Crank(crank, bars, GATE.hand, GATE.turns, GATE.secs, (n, done) => { r.tell({ type: 'tooth', n }); if (done) r.tell({ type: 'wound' }); }); let t = 0, was: number | null = 1, up = false, once = false;
      steelR.spec.speed = () => (up ? 1.4 : steel.falls); back(steelR, 'open');
      return {
        wind,
        before(c) {
          t += DT; const { hero } = r;
          if (steelR.at === 1 && t > steel.after) { up = false; sends(steelR, 'shut'); r.tell({ type: 'starts' }); }
          if (steelR.at === 0 && was !== 0) { t = 0; once = true; r.tell({ type: 'shut' }); }
          // (in this room it goes up again, for whoever wants to stand under it once more)
          if (steelR.at === 0 && t > GATE.stays) { up = true; sends(steelR, 'open'); } if (steelR.at === 1 && was !== 1) t = 0; was = steelR.at;
          if (!up && !busy(r) && aside(steelR, hero, true)) r.tell({ type: 'mind' });
          const { reached } = wind; wind.tick(hero.pos, c.isHeld('interact'), reached && c.consume('interact', 0.1)); const winds = reached && wind.asking.on && wind.asking.down.first > 0.5;
          return without(c, winds, (a) => reached && a === 'interact');
        },
        reset() { wind.reset(); back(steelR, 'open'); t = 0; was = 1; up = once = false; },
        say: () => null, there: () => once && wind.asking.done && steelR.at === 0,
      } as ReturnType<Station<HeavyRun>['works']> & { wind: Crank };
    },
  };
};

// ------------------------------------------------------------------ 2. eleven pumps as big as buses, on rollers, out of the gate and into the fire
/** `every`: from one to the next (s). The last one stays behind the gate */
export const PUMP = { n: 11, half: 1.5, body: 0.86, long: 5, deck: 0.7, top: 2.2, pace: 1.2, every: 40, from: -44, to: 38, waits: -34, mouth: { z: 26, half: 1.62, tall: 3.9 }, gate: { z: -24, half: 4, tall: 5, falls: 0.55 } } as const;
const pumpCar = (): RideSpec['car'] => {
  const { half, long, deck, top } = PUMP, bow = 0.62, turn = (a: number) => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }), y = -deck / 2 + 0.06;
  // a skid with a pump on it, and room to stand beside it; and a bow, its edge a little off the middle, that puts whoever stands in the way to one side
  return { boxes: [box(0, y, -0.7, half, deck / 2 - 0.06, long - 0.7), box(0, top / 2, -0.6, PUMP.body, top / 2, long - 0.9), { ...box(0.73, y, long - 0.72, 0.98, deck / 2 - 0.06, 0.3), rot: turn(bow) }, { ...box(-0.55, y, long - 0.68, 1.12, deck / 2 - 0.06, 0.3), rot: turn(-bow * 0.8) }], doors: [], hx: half, hz: long, roof: top };
};
const pumps = (): Station<HeavyRun> => {
  const { n, deck, pace, from, to, waits, mouth, gate: g } = PUMP, at = (z: number): Vec => ({ x: 0, y: deck, z }), side = 11;
  return {
    spawn: { x: 6, y: 0.05, z: -12 }, facing: Math.PI, 
    solids: [slab('floor', 0, 0, 0, 16, 56), ...[-1, 1].flatMap((e) => [wall((e * (g.half + side)) / 2, 4.5, g.z, (side - g.half) / 2, 4.5, 0.5), wall(e * (g.half + 0.3), 2.6, g.z - 13, 0.3, 2.6, 12.5), wall(e * (side + 0.3), 4.5, 1, 0.3, 4.5, 26), wall((e * (mouth.half + side)) / 2, 4.5, mouth.z, (side - mouth.half) / 2, 4.5, 0.5), wall(e * (mouth.half + 0.4), 2.2, mouth.z + 9, 0.4, 2.2, 8.5)]),
      wall(0, g.tall + 2, g.z, g.half, 2, 0.5), wall(0, mouth.tall + 2.55, mouth.z, mouth.half, 2.55, 0.5),
      // (chains hang in the mouth of the fire: a pump goes through them, and he does not)
      wall(0, mouth.tall / 2, mouth.z, mouth.half, mouth.tall / 2, 0.12), wall(0, 2.6, g.z - 26, g.half, 2.6, 0.4), over(9, 1, side + 0.6, 26.4), over(5.2, g.z - 13, g.half + 0.6, 13.4), over(4.4, mouth.z + 9, mouth.half + 0.8, 9)],
    specs: [...Array.from({ length: n }, (_, i): RideSpec => ({ id: `pump ${i}`, kind: 'rail', loop: false, corners: [at(from), at(to)], stops: [{ id: 'in', at: at(from + 0.5) }, { id: 'waits', at: at(waits) }, { id: 'fire', at: at(to - 1) }], speed: pace, car: pumpCar() })),
      leaf({ id: 'gate', at: { x: 0, y: 0, z: g.z }, half: g.half, tall: g.tall, thick: 0.25, to: { x: 0, y: g.tall, z: 0 }, speed: g.falls })],
    works: (r) => {
      const all = r.rides.rides.slice(0, n), door = r.rides.rides[n]; let t = PUMP.every - 9, gone = 0, rode = false, falls = false;
      // (they stand far off and out of sight until it is their turn: one behind another in the tunnel, there would be no room for eleven)
      const away = (p: Ride): void => { back(p, 'in'); p.cars[0].pose = { ...p.cars[0].pose, y: -60 }; p.cars[0].prev = { ...p.cars[0].pose }; r.place.phys.movePlatform(p.cars[0].body, 0, -60, from); };
      all.forEach(away); back(door, 'open');
      return {
        before(c) {
          t += DT; const { hero } = r;
          if (gone < n && t >= PUMP.every) { t = 0; const p = all[gone++]; back(p, 'in'); sends(p, gone === n ? 'waits' : 'fire'); r.tell({ type: 'whistle' }); }
          if (r.rides.carrying && r.rides.carrying !== door) rode = true;
          // the bell, when the last but one is through and the last has stopped behind the gate
          const last = all[n - 1]; if (!falls && gone === n && last.at === 1 && all.every((p) => p === last || p.at !== null || p.cars[0].pose.z > g.z + PUMP.long + 2)) { falls = true; sends(door, 'shut'); r.tell({ type: 'bell' }); }
          if (!busy(r) && aside(door, hero, true)) r.tell({ type: 'mind' });
          return c;
        },
        reset() { all.forEach(away); back(door, 'open'); t = PUMP.every - 9; gone = 0; rode = falls = false; },
        say: () => null, there: (p) => rode && r.rides.carrying === null && r.hero.grounded && p.z > 8 && p.z < mouth.z,
      };
    },
  };
};

// ------------------------------------------------------------------ 3. one iron door, one person wide, that is shut on the water
export const IRON = { wide: 1.1, tall: 2.15, thick: 0.07, speed: 0.75, hinge: { x: -0.55, y: 0, z: 0 }, reach: 2.3 } as const;
const iron = (): Station<HeavyRun> => {
  const { wide, tall, thick, speed, hinge } = IRON, w = 5, d = wide / 2 + 0.02;
  return {
    spawn: { x: 1.2, y: 0.05, z: 7 }, facing: Math.PI,
    solids: [slab('floor', 0, 0, 0, 7, 12), ...[-1, 1].flatMap((e) => [wall((e * (d + w)) / 2, 1.8, -0.1, (w - d) / 2, 1.8, 0.16), wall(e * (w + 0.2), 1.8, 0, 0.2, 1.8, 11)]), wall(0, tall + 0.75, -0.1, d, 0.72, 0.16), wall(0, 1.8, 11, w, 1.8, 0.2), wall(0, 1.8, -7, w, 1.8, 0.2), over(3.6, 2, w + 0.4, 9.2)],
    specs: [hinged({ id: 'iron', at: hinge, wide, tall, thick, speed })],
    works: (r) => {
      const [door] = r.rides.rides; door.setShut(true); let was: number | null = 0;
      const near = (): boolean => door.at === 0 && r.hero.grounded && Math.hypot(r.hero.pos.x - hinge.x - wide / 2, r.hero.pos.z - hinge.z - 0.4) < IRON.reach;
      return {
        before(c) { if (near() && c.consume('interact')) { sends(door, 'shut'); r.tell({ type: 'starts' }); } if (door.at === 1 && was !== 1) r.tell({ type: 'shut' }); was = door.at; return c; },
        reset() { back(door, 'open'); was = 0; }, say: () => (near() ? { way: 'interact', say: 'Shut it' } : null), there: () => door.at === 1,
      };
    },
  };
};

// ------------------------------------------------------------------ 4. the storm doors across the street, and the small leaf in one of them
export const STORM = { half: 8, tall: 9, thick: 0.35, speed: 1.1, after: 5, small: { x: 3.4, half: 0.7, tall: 2.1, turn: 0.1, every: 0.55, after: 2.5 } } as const;
const storm = (): Station<HeavyRun> => {
  const { half: w, tall, thick, speed, small } = STORM, lap = 0.02, hx = w / 2 - lap, mid = w / 2, hole = { x: small.x - mid, half: small.half + 0.03, tall: small.tall }, tiny = leaf({ id: 'small', at: { x: small.x, y: 0, z: 0 }, half: small.half, tall: small.tall, thick: 0.09, to: { x: 0, y: small.tall - 0.06, z: 0 }, speed });
  // the small one goes across with the big one it is in, and then up
  const shut = { x: small.x, y: 0, z: 0 }, off = { x: small.x + w, y: 0, z: 0 }, up = { x: small.x, y: small.tall - 0.06, z: 0 };
  tiny.corners = [off, shut, up]; tiny.stops = [{ id: 'pocket', at: off }, { id: 'shut', at: shut }, { id: 'open', at: up }];
  return {
    spawn: { x: -1, y: 0.05, z: -9 }, facing: 0,
    solids: [slab('floor', 0, 0, 0, 30, 30), ...[-1, 1].flatMap((e) => [wall(e * (w + 4.5), 6, -5.6, 4.5, 6, 5), wall(e * (w + 4.5), 6, 5.6, 4.5, 6, 5), wall(e * (w + 9.2), 6, 0, 0.3, 6, 10.6)]), wall(0, tall + 1.4, 0, w, 1.35, 0.9)],
    specs: [leaf({ id: 'left', at: { x: -mid, y: 0, z: 0 }, half: hx, tall, thick, to: { x: -w, y: 0, z: 0 }, speed }), leaf({ id: 'right', at: { x: mid, y: 0, z: 0 }, half: hx, tall, thick, to: { x: w, y: 0, z: 0 }, speed, hole }), tiny],
    works: (r) => {
      const [a, b, c_] = r.rides.rides; let t = 0, turns = 0, was = false; for (const x of [a, b]) back(x, 'open'); back(c_, 'pocket');
      // (in step: the one that waits for him makes the others wait)
      const gone = (x: Ride): number => w - x.s, step = (own: () => number, others: () => number[]) => () => clamp(speed + 6 * (Math.min(...others()) - own()), 0, speed);
      a.spec.speed = step(() => gone(a), () => [gone(b)]); b.spec.speed = step(() => gone(b), () => [gone(a), Math.min(c_.s, w)]);
      const first = step(() => c_.s, () => [gone(b)]); c_.spec.speed = () => (c_.to === 2 ? clamp((turns * small.turn - (c_.s - w)) * 6, 0, 0.7) : first());
      return {
        before(c) {
          t += DT; const { hero } = r, shutNow = a.at === 0 && b.at === 0 && c_.at === 1;
          if (a.at === 1 && b.at === 1 && t > STORM.after) { sends(a, 'shut'); sends(b, 'shut'); sends(c_, 'shut'); r.tell({ type: 'starts' }); }
          if (shutNow && !was) { t = 0; was = true; r.tell({ type: 'shut' }); }
          // four of them at the crank, on the far side: a turn, and a turn
          if (was && t > small.after && turns * small.turn < small.tall) { if (c_.at === 1) sends(c_, 'open'); if (t > small.after + turns * small.every) { turns++; r.tell({ type: 'tooth', n: turns }); } }
          let made = false; if (!busy(r)) for (const x of [a, b]) if (x.at === null && aside(x, hero, false)) { made = true; break; } if (made) r.tell({ type: 'mind' });
          return c;
        },
        reset() { for (const x of [a, b]) back(x, 'open'); back(c_, 'pocket'); t = turns = 0; was = false; },
        say: () => null, there: (p) => was && c_.at === 2 && p.z > 2,
      };
    },
  };
};

const ROOMS: Record<HeavyId, () => Station<HeavyRun>> = { gate, pumps, iron, storm };
export const openHeavy = (id: HeavyId, o: RunOptions = {}): Promise<HeavyRun> => Run.on<HeavyId, HeavyEvent>(id, ROOMS[id](), o);
export const crankOf = (r: HeavyRun): Crank | null => (r.works as { wind?: Crank }).wind ?? null;
export type { Common };
