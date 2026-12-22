// The railway's line (row K28), as data: how it runs, how far it leans, where it is in the rock, what hangs over it and how
// fast a train may go there. The open valley is as the city's skeleton has it: dead straight for 404 m from tunnel to tunnel.
// Behind each wall it turns round inside the rock and comes out of the same tunnel. Nobody's look, and nothing of the city:
// the line is 214 m over a flat floor here, as high as it will be over the bottom of the valley.
import type { Vec } from '../core/hook';
import { clamp, lerp } from '../core/rng';

const G = 9.81;
export const LINE = {
  /** the rails' height, and the two tunnel mouths */
  high: 214, west: -203, east: 201,
  /** the turn behind a wall (m), and how much of what would hold him upright in it the roof leans: the rest he feels */
  bend: 85, lean: 0.75,
  /** m/s: over the valley, in the rock, and past the flats at the end of the ride */
  open: 21, rock: 15, last: 12,
  /** a train slows for a bend by so much (m/s2) */
  brake: 1.8,
  /** the flats it goes through the middle of: from the west tunnel to here. The skeleton's own are 50 m, two and a half seconds; the story wants a street of kitchens */
  flats: -64,
} as const;
/** what goes over the roof at the height of a head: every three seconds at full speed. The second is the signal gantry */
export const BEAMS_AT = [131, 68, 5, -58, -120, -182] as const;
/** a beam, over the roof (m): under it is for somebody low; nobody who stands or jumps goes by it */
export const BEAM = { low: 1.12, high: 1.72, half: 5.4, thick: 0.35 } as const;
/** from the side of the roof to what goes by (m): the rock, the low side of a bend (a hand's breadth), and the kitchens (an arm's length) */
export const GAP = { rock: 1.15, low: 0.24, flats: 0.95 } as const;
export const CEILING = { rock: 4.6, flats: 5.4 } as const;

export type Sort = 'rock' | 'open' | 'flats';
export interface Stretch {
  id: string; sort: Sort; from: number; to: number;
  /** which crossing, and which way the train goes over the valley: east is 1 */
  crossing?: number; way?: 1 | -1;
  /** the side the roof leans down to in a bend: 1 left, -1 right */
  low?: 1 | -1;
}
export interface Beam { s: number; x: number; gantry: boolean }
/** What a mission's data asks for: a train by what it does, never by whose mission it is. With no power it goes over once, downhill, in the dark */
export interface Asked { crossings: 1 | 2 | 3; power: boolean }
export interface Course extends Asked {
  points: Vec[]; length: number;
  stretches: readonly Stretch[]; beams: readonly Beam[];
  /** the middle of the train begins here at this speed, and stops there */
  start: number; begins: number; end: number;
  /** its left side up by so much (rad) */
  bank(s: number): number;
  /** how fast it may go there (m/s) */
  limit(s: number): number;
  /** the fall of the line: metres down for a metre along */
  fall(s: number): number;
}

/** walks the line a metre at a time; a turn comes on and goes off over `ease` metres, so that nothing jerks */
class Pen {
  readonly pts: Vec[] = []; readonly turn: number[] = [0]; readonly drop: number[] = [0];
  constructor(public x: number, public y: number, public z: number, public yaw: number) { this.pts.push({ x, y, z }); }
  get s(): number { return this.pts.length - 1; }
  /** `most`: the fall at its end; it comes on over the first metres */
  go(length: number, k: (u: number) => number = () => 0, most = 0): this {
    const n = Math.max(1, Math.round(length));
    for (let i = 0; i < n; i++) {
      const c = k(i + 0.5), a = this.yaw + c / 2, was = this.drop[this.drop.length - 1], fall = was + clamp(most - was, -0.002, 0.002);
      this.x += Math.sin(a); this.z += Math.cos(a); this.y -= fall; this.yaw += c;
      this.pts.push({ x: this.x, y: this.y, z: this.z }); this.turn.push(c); this.drop.push(fall);
    }
    return this;
  }
  /** through `angle` (rad) at this radius, + to its left */
  bend(angle: number, radius: number, ease: number, fall = 0): this {
    const n = Math.round(Math.abs(angle) * radius + ease), k = angle / (n - ease);
    return this.go(n, (u) => k * clamp(Math.min(u, n - u) / ease, 0, 1), fall);
  }
}
/** out of the tunnel's straight, round, and back on to its own line: how far it leads out first is found by trying */
function round(from: Pen, way: 1 | -1): void {
  const run = (lead: number, pen: Pen): Pen => pen.go(12).bend(-way * lead, LINE.bend, 30).bend(way * (Math.PI + lead), LINE.bend, 50);
  const off = (lead: number): number => run(lead, new Pen(0, 0, 0, 0)).x * way;
  let a = 0.6, b = 2;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (off(m) > 0 === off(a) > 0) a = m; else b = m; }
  run((a + b) / 2, from);
}

function course(asked: Asked, pen: Pen, stretches: Stretch[], beams: Beam[], start: number, begins: number, end: number): Course {
  const { pts, turn, drop } = pen, at = (list: number[], s: number): number => { const i = clamp(s, 0, list.length - 1), k = Math.floor(i); return lerp(list[k], list[Math.min(k + 1, list.length - 1)], i - k); };
  // what slows it; it knows from far enough off
  const slow = stretches.map((c) => ({ from: c.from, to: c.to, v: c.low ? LINE.rock : c.sort === 'flats' && asked.power && c.crossing === asked.crossings ? LINE.last : LINE.open }));
  return {
    ...asked, points: pts, length: pts.length - 1, stretches, beams, start, begins, end,
    bank: (s) => { const c = at(turn, s), here = stretches.find((x) => s >= x.from && s < x.to); return here?.low && Math.sign(c) === here.low ? -Math.atan((LINE.lean * LINE.rock * LINE.rock * c) / G) : 0; },
    limit: (s) => Math.min(LINE.open, ...slow.map((c) => (s >= c.to ? Infinity : s >= c.from ? c.v : Math.sqrt(c.v * c.v + 2 * LINE.brake * (c.from - s))))),
    fall: (s) => at(drop, s),
  };
}
const OPEN = LINE.east - LINE.west, FLATS = LINE.flats - LINE.west;
/** over the valley, and what it passes there */
function cross(pen: Pen, list: Stretch[], beams: Beam[], crossing: number, way: 1 | -1, names: readonly [string, string], fall = 0): void {
  const s = pen.s, a = way < 0 ? OPEN - FLATS : FLATS, x0 = way < 0 ? LINE.east : LINE.west;
  pen.go(OPEN, undefined, fall);
  const first = way < 0 ? 0 : 1, sorts = ['open', 'flats'] as const;
  list.push({ id: names[first], sort: sorts[first], from: s, to: s + a, crossing, way }, { id: names[1 - first], sort: sorts[1 - first], from: s + a, to: s + OPEN, crossing, way });
  beams.push(...BEAMS_AT.map((x) => ({ s: s + Math.abs(x - x0), x, gantry: x === 68 })).sort((p, q) => p.s - q.s));
}

/** The train with its power on: out of the east rock and over the valley, round inside the rock behind each wall and over again, as often as it is asked to, and down inside the last rock to its stop. */
export function powered(crossings: Asked['crossings'] = 3): Course {
  const pen = new Pen(LINE.east + 330, LINE.high, 0, -Math.PI / 2), list: Stretch[] = [], beams: Beam[] = [];
  const rock = (id: string, low: 1 | -1 | undefined, draw: () => void): void => { const from = pen.s; draw(); list.push({ id, sort: 'rock', from, to: pen.s, ...(low ? { low } : {}) }); };
  /** back to the tunnel's mouth on its own line. A turn is so many whole metres, and what is left over (a hand or two) is shared out over all of it since `from`: put right in one metre it would be a kink */
  const home = (x: number, from: number): void => {
    pen.go(Math.abs(x - pen.x)); const n = pen.s - from, dx = x - pen.x, dz = -pen.z;
    for (let i = 1; i <= n; i++) { const u = i / n, k = u * u * (3 - 2 * u), p = pen.pts[from + i]; p.x += dx * k; p.z += dz * k; }
    pen.x = x; pen.z = 0; pen.yaw = x < 0 ? Math.PI / 2 : -Math.PI / 2;
  };
  rock('the east rock', undefined, () => pen.go(330));
  for (let n = 1; n <= crossings; n++) {
    const way = n % 2 ? -1 : 1;
    cross(pen, list, beams, n, way, [`over the valley, ${n}`, `the flats, ${n}`]);
    // (round to the right behind the west wall, to the left behind the east one: the roof leans the other way each time)
    if (n < crossings) rock(way < 0 ? 'the west bend' : 'the east bend', way, () => { const from = pen.s; round(pen, way); home(way < 0 ? LINE.west : LINE.east, from); });
  }
  let end = 0;
  rock('down to its stop', undefined, () => { pen.go(50).bend(-0.7, 220, 40, 0.02).go(120, undefined, 0.02); end = pen.s; pen.go(110); });
  return course({ crossings, power: true }, pen, list, beams, 200, LINE.open, end);
}

/** The same train with no power: off its brake in the shed inside the east cliff, over once, and down the long bend inside the west rock to the gate. */
export function downhill(): Course {
  const shed = [50, 125] as const, pen = new Pen(LINE.east + shed[0] + shed[1], LINE.high + 11, 0, -Math.PI / 2), list: Stretch[] = [], beams: Beam[] = [];
  pen.go(shed[0]).go(shed[1], undefined, 0.12);
  list.push({ id: 'the shed', sort: 'rock', from: 0, to: pen.s });
  cross(pen, list, beams, 1, -1, ['over the dark', 'the candles'], 0.012);
  // (so far in before it turns that it stays in the rock all the way round: the bend is 85 m)
  const from = pen.s; pen.go(LINE.bend + 25, undefined, 0.03).bend(-3.6 * Math.PI, LINE.bend, 60, 0.03);
  list.push({ id: 'the long bend down', sort: 'rock', from, to: pen.s, low: -1 });
  const last = pen.s; pen.go(120); const end = pen.s; pen.go(110);
  list.push({ id: 'the gate', sort: 'rock', from: last, to: pen.s });
  return course({ crossings: 1, power: false }, pen, list, beams, 110, 0, end);
}

export const lineFor = (a: Asked): Course => (a.power ? powered(a.crossings) : downhill());

/** what is about somebody so far along the line: which stretch, and how near its sides and its roof are to a car's (m) */
export function about(c: Course, s: number): { stretch: Stretch; left: number; right: number; over: number } {
  const stretch = c.stretches.find((x) => s >= x.from && s < x.to) ?? (s < 0 ? c.stretches[0] : c.stretches[c.stretches.length - 1]);
  if (stretch.sort === 'open') return { stretch, left: Infinity, right: Infinity, over: Infinity };
  if (stretch.sort === 'flats') return { stretch, left: GAP.flats, right: GAP.flats, over: CEILING.flats };
  // (it closes in as the train leans: by the bend itself, not at a line)
  const most = Math.atan((LINE.lean * LINE.rock * LINE.rock) / (LINE.bend * G)), k = clamp(Math.abs(c.bank(s)) / most, 0, 1), low = lerp(GAP.rock, GAP.low, k * k);
  return { stretch, left: stretch.low === 1 ? low : GAP.rock, right: stretch.low === -1 ? low : GAP.rock, over: CEILING.rock };
}
/** seconds from the first metre to the last at the speeds it may go */
export function lasts(c: Course): number {
  let t = 0, v = c.begins;
  for (let s = c.start; s < c.end; s++) { v = Math.min(c.limit(s), Math.sqrt(v * v + 5), Math.sqrt(5 * (c.end - s) + 0.1)); t += 1 / Math.max(0.3, v); }
  return t;
}
