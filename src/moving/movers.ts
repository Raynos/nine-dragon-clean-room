// Who moves in the city, and where each of them is at a time (./rows.ts says from where to where, ./lanes.ts how). Nothing here has a body: it can neither push nor stop anybody, and what flies gives way to him.
import { hash2 } from '../core/rng';
import { LINES, type Name } from './forms';
import { Lane, shuttle, type Leg, type V } from './lanes';
import type { Rows } from './rows';
import { LINE, type Passing } from './train-line';

/** What the shader is told of one thing, in this order, so many numbers: its place and size; how it is turned (about y, x, z) and the beat of what goes to and fro on it; its colour and its lights;
 *  its load (0 or 1), how long its rope or line is, how much it flaps, blows or steps, and the beat of its lights */
export const TOLD = 16; export type Pose = Float32Array;
export interface Air { /** m/s */ wind: number; /** 0 to 1: how much of the city's power there is */ power: number }
export interface Mover {
  /** what it is, or two things at one place */ readonly name: Name; /** m from the lens: farther off it is not drawn */ readonly reach: number; /** up to here its near form */ readonly near: number; /** how large it is about its middle */ readonly wide: number;
  /** where it always is, if it stays there; what it moves within otherwise */ readonly at: V; readonly round: number;
  put(t: number, out: Pose, air: Air): void; /** the pose it had in the last picture, and in which one that was */ was: Pose; seen: number;
}
const RAD = Math.PI / 180, TAU = 2 * Math.PI, leg: Leg = { s: 0, way: 0, laden: false, turned: 0 }, a: V = [0, 0, 0], b: V = [0, 0, 0], c: V = [0, 0, 0];
const tell = (o: Pose, x: number, y: number, z: number, size: number, yaw: number, pitch: number, roll: number, beat: number, hue: readonly [number, number, number], light: number, load: number, long: number, flaps: number, blink: number): void => { o[0] = x; o[1] = y; o[2] = z; o[3] = size; o[4] = yaw; o[5] = pitch; o[6] = roll; o[7] = beat; o[8] = hue[0]; o[9] = hue[1]; o[10] = hue[2]; o[11] = light; o[12] = load; o[13] = long; o[14] = flaps; o[15] = blink; };
const CLOTHS = [[.6, .56, .48], [.42, .07, .05], [.08, .22, .34], [.6, .46, .16], [.1, .32, .27], [.36, .3, .42], [.13, .14, .17]] as const, PLAIN = [1, 1, 1] as const, SHELLS = [[1, 1, 1], [1, .42, .1], [.16, .62, .55], [1, .78, .2], [.85, .12, .08]] as const, FURS = [[.34, .32, .32], [1.6, .85, .4], [2.1, 2, 1.8], [.75, .7, .66]] as const;
const middle = (p: readonly number[]): { at: V; round: number } => { const low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9]; p.forEach((v, i) => { const k = i % 3; low[k] = Math.min(low[k]!, v / 10); high[k] = Math.max(high[k]!, v / 10); }); return { at: [0, 1, 2].map((k) => (low[k]! + high[k]!) / 2) as V, round: Math.hypot(...[0, 1, 2].map((k) => (high[k]! - low[k]!) / 2)) }; };
/** the turn that keeps going the short way round from one to the other */ const turns = (from: number, to: number, k: number): number => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
/** m/s */ const FLIES = 7.5, HAULS = 1.3; /** s that a drone and a basket stand before they go again */ export const WAITS = 9, LOADS = 8;
/** a drone's trip */ export const trip = (lane: Lane): number => lane.long / FLIES + 4;

/** when the craft over the great arch goes off (the city's seconds); `Moving.greets` */ export const stage = { from: 0 };
/** a lit room behind a fan */ const BEHIND: V = [1.6, .95, .42];
export function movers(rows: Rows, phone: boolean, train: Passing | null = null): Mover[] {
  const out: Mover[] = [], far = phone ? .6 : 1, some = <T>(l: readonly T[]): readonly T[] => (phone ? l.filter((_, i) => i % 2 === 0) : l);
  const add = (name: Name, reach: number, near: number, wide: number, where: { at: V; round: number }, put: Mover['put']): void => { out.push({ name, reach: reach * far, near: near * far, wide, ...where, put, was: new Float32Array(TOLD), seen: -9 }); };

  // the cargo craft, the patrols and the birds go round and round
  const goesRound = (l: readonly number[][], name: Name, size: number, pace: number, reach: number, near: number, seed: number, sides: readonly number[][] = []): void => { l.forEach((row, i) => {
    const lane = new Lane(row, true), own = hash2(i, seed), way = own < .5 ? 1 : -1, hue = SHELLS[Math.floor(hash2(i, seed + 1) * 5)]!; add(name, reach, near, 7.4 * size, middle(row), (t, o, air) => {
      const s = (t * pace + own * lane.long) * way; lane.at(s - 8 * way, a); lane.at(s + 8 * way, b); lane.at(s + 16 * way, c); const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), next = Math.atan2(c[0] - b[0], c[2] - b[2]), climbs = Math.atan2(b[1] - a[1], 16); lane.at(s, a); const bend = Math.atan2(Math.sin(next - yaw), Math.cos(next - yaw));
      const by = sides[i], n = row.length / 3, q = ((s / lane.long * n) % n + n) % n, k0 = Math.floor(q), wall = (e: number): number => { if (!by) return 0; const u = by[(k0 % n) * 2 + e]! / 10, v = by[((k0 + 1) % n) * 2 + e]! / 10; return u && v ? u + (v - u) * (q - k0) : 0; };
      tell(o, a[0], a[1] + Math.sin(t * .5 + own * 9) * .25, a[2], size, yaw, -climbs * .5, -bend * .22 + Math.sin(t * .7 + own * 20) * .012, 0, hue, 1, wall(way > 0 ? 0 : 1), 1, wall(way > 0 ? 1 : 0), t * 1.1 + own); void air; });
  }); };
  goesRound(rows.crafts, 'barge', 1, 6, 480, 130, 11); goesRound(rows.barges, 'barge', .55, 4.6, 480, 100, 21, rows.sides); goesRound(rows.patrols, 'patrol', 1, 13, 480, 480, 31);

  // the one over the great arch goes round and round, and begins on a word (`stage`)
  for (const row of rows.arch) { const lane = new Lane(row, true); add('barge', 480, 200, 7.4, middle(row), (t, o) => { const s = (t - stage.from) * 5; lane.at(s - 8, a); lane.at(s + 8, b); lane.at(s + 16, c); const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), next = Math.atan2(c[0] - b[0], c[2] - b[2]), bend = Math.atan2(Math.sin(next - yaw), Math.cos(next - yaw)), climbs = Math.atan2(b[1] - a[1], 16); lane.at(s, a); tell(o, a[0], a[1] + Math.sin(t * .4) * .22, a[2], 1, yaw, -climbs * .5, -bend * .2 + Math.sin(t * .53) * .012, 0, SHELLS[2], 1, 0, 1, 0, t * 1.1); }); }

  // the large one goes from mooring to mooring, stands there while it is unloaded, and turns round on the spot before it goes back
  for (const [i, row] of rows.grand.entries()) { const lane = new Lane(row), by = rows.sides[rows.barges.length + i], n = row.length / 3, goes = lane.long / 1.25 + 4; add('barge', 480, 200, 7.4, middle(row), (t, o) => { shuttle(t, goes, 24, leg); const s = leg.s * lane.long; lane.at(Math.max(0, s - 4), a); lane.at(Math.min(lane.long, s + 4), b); const yaw = turns(Math.atan2(b[0] - a[0], b[2] - a[2]), Math.atan2(a[0] - b[0], a[2] - b[2]), leg.turned); lane.at(s, a); /* (how far the wall is on either side; while it turns its lamps light none) */ const q = leg.s * (n - 1), k0 = Math.min(n - 2, Math.floor(q)), back = leg.way === -1, wall = (e: number): number => { if (!by || !leg.way) return 0; const u = by[k0 * 2 + (back ? 1 - e : e)]! / 10, v = by[k0 * 2 + 2 + (back ? 1 - e : e)]! / 10; return u && v ? u + (v - u) * (q - k0) : 0; }; tell(o, a[0], a[1] + Math.sin(t * .4) * .22, a[2], 1, yaw, Math.sin(t * .31) * .008, Math.sin(t * .53) * .014, 0, SHELLS[1], 1, wall(0), 1, wall(1), t * 1.1); }); }

  // drones: they pick up, fly over, set down and come back for the next. Where one lands on a roof a plate stands there, and the parcel lies on it until it is fetched
  rows.drones.forEach(([padA, padB, ...p], i) => {
    const lane = new Lane(p), goes = trip(lane), own = hash2(i, 41) * 500, hue = SHELLS[Math.floor(hash2(i, 42) * 5)]!, last = p.length - 3;
    add('drone', 420, 60, 1.6, middle(p), (t, o) => {
      shuttle(t + own, goes, WAITS, leg); const { s, turned, laden, way } = leg; lane.at(s * lane.long, a); lane.at(Math.min(lane.long, s * lane.long + 2.5), b); lane.at(Math.max(0, s * lane.long - 2.5), c);
      const yaw = turns(Math.atan2(b[0] - c[0], b[2] - c[2]), Math.atan2(c[0] - b[0], c[2] - b[2]), turned), runs = way ? Math.min(1, Math.min(s, 1 - s) * lane.long / 8) : 0; tell(o, a[0] + Math.sin(t * 1.3 + own) * .07 * runs, a[1] + Math.sin(t * 1.7 + own * 3) * .1 * runs, a[2] + Math.cos(t * 1.1 + own) * .07 * runs, 1.45, yaw, .2 * runs, Math.sin(t * .9 + own) * .05 * runs, t * 31 + own, hue, 1, laden ? 1 : 0, 1, 1, t * .9 + own);
    });
    for (const [end, is] of [[0, padA], [last, padB]] as const) if (is) { const at: V = [p[end]! / 10, p[end + 1]! / 10 - .78, p[end + 2]! / 10], yaw = hash2(i, end + 43) * TAU; add('pad', 90, 90, 1.6, { at, round: 0 }, (t, o, air) => { shuttle(t + own, goes, WAITS, leg); /* (from the start it is gone with the drone; at the end it lies there until the drone comes with the next one) */ const lies = end === 0 ? leg.way === -1 || (leg.way === 0 && leg.s < .5 && !leg.laden) : leg.way === -1 || (leg.way === 0 && ((leg.s > .5 && !leg.laden) || leg.s < .5)); tell(o, ...at, 1, yaw, 0, 0, 0, PLAIN, air.power, lies ? 1 : 0, 1, 0, 0); }); }
  });

  // small ones that go along the streets over everybody's head and hand things in from door to door
  some(rows.couriers).forEach((row, i) => {
    const lane = new Lane(row), goes = lane.long / 3.1 + 2.5, own = hash2(i, 46) * 500, hue = SHELLS[Math.floor(hash2(i, 48) * 5)]!; add('drone', 160, 34, 1.2, middle(row), (t, o) => {
      shuttle(t + own, goes, 5 + hash2(i, 49) * 16, leg); const { s, turned, laden, way } = leg; lane.at(s * lane.long, a); lane.at(Math.min(lane.long, s * lane.long + 2), b); lane.at(Math.max(0, s * lane.long - 2), c); const runs = way ? Math.min(1, Math.min(s, 1 - s) * lane.long / 4) : 0;
      tell(o, a[0] + Math.sin(t * 1.1 + own) * .06, a[1] + Math.sin(t * 1.6 + own * 3) * .09, a[2], .64, turns(Math.atan2(b[0] - c[0], b[2] - c[2]), Math.atan2(c[0] - b[0], c[2] - b[2]), turned), .12 * runs, Math.sin(t * .8 + own) * .04, t * 31 + own, hue, 1, laden ? 1 : 0, 1, 1, t * .9 + own); });
  });

  // the train that passes, coach by coach; those that are in the rock are not drawn
  if (train) for (let i = 0; i < LINE.cars; i++) add('coach', 480 / far, 170, 9.6, { at: [0, LINE.floor, LINE.track.z], round: 230 }, (_t, o) => { const x = train.x + ((LINE.cars - 1) / 2 - i) * LINE.pitch, there = train.seen && x > LINE.track.from - 10; tell(o, x, LINE.floor, LINE.track.z, there ? 1 : 0, Math.PI / 2, 0, 0, 0, PLAIN, 1, 0, 1, 0, 0); });

  some(rows.flocks).forEach((row, i) => { const lane = new Lane(row, true), where = middle(row), way = hash2(i, 51) < .5 ? 1 : -1, many = phone ? 8 : 14; for (let k = 0; k < many; k++) { const u = hash2(k, i + 52), v = hash2(k, i + 53), w = hash2(k, i + 54); add('bird', 190, 190, .5, where, (t, o) => {
    const s = (t * 7.2 + hash2(i, 55) * lane.long - k * .85 + Math.sin(t * .31 + u * 9) * 1.6) * way; lane.at(s, a); lane.at(s + 5 * way, b); lane.at(s - 5 * way, c); const yaw = Math.atan2(b[0] - c[0], b[2] - c[2]), side = Math.sin(t * .43 + v * TAU) * 1.3 + (u - .5) * 2, up = Math.sin(t * .37 + w * TAU) * .8 + (v - .5) * 1.4, x = Math.cos(yaw), z = -Math.sin(yaw);
    // (they beat their wings, and now and then glide)
    const glides = Math.sin(t * .8 + u * TAU + i) > .55; tell(o, a[0] + x * side, a[1] + up, a[2] + z * side, .95 + u * .25, yaw, -(b[1] - c[1]) * .06, Math.cos(t * .43 + v * TAU) * .3, t * (34 + w * 6) + u * TAU, PLAIN, 0, 0, 1, glides ? .22 : 1, 0);
  }); } });

  // goods hoists: up full, down empty
  some(rows.hoists).forEach(([x, z, low, high, yaw, wall], i) => {
    const X = x! / 10, Z = z! / 10, L = low! / 10, H = high! / 10, turn = yaw! * RAD, own = hash2(i, 61) * 300, wheel = H + (wall ? .3 : .78), goes = (H - L) / HAULS + 2;
    add(wall ? 'boom' : 'mast', 150, 150, 2.6, { at: [X, H, Z], round: 0 }, (_t, o, air) => { tell(o, X, H, Z, 1, turn, 0, 0, 0, SHELLS[i % 5]!, air.power, 0, 1, 0, 0); });
    add('basket', 170, 170, (H - L) / 2 + 1.2, { at: [X, (H + L) / 2, Z], round: 0 }, (t, o) => { shuttle(t + own, goes, LOADS, leg); const y = L + (H - L) * leg.s, long = wheel - y, sway = Math.min(.05, .16 / Math.sqrt(long)), n = Math.sqrt(9.8 / Math.max(1, long)); tell(o, X + Math.sin(t * n + own) * sway * .5, y, Z + Math.cos(t * n * .97 + own) * sway * .5, 1, turn + Math.sin(t * .3 + own) * .5, Math.cos(t * n + own) * sway * .6, Math.sin(t * n + own) * sway * .6, 0, PLAIN, 0, leg.laden ? 1 : 0, long, 0, 0); });
  });

  some(rows.fans).forEach(([x, y, z, yaw, size, lit], i) => {
    const X = x! / 10, Y = y! / 10, Z = z! / 10, turn = yaw! * RAD, S = size! / 10, own = hash2(i, 71), pace = (own < .08 ? .12 : 2.2 + own * 7) * (hash2(i, 72) < .5 ? 1 : -1), where = { at: [X, Y, Z] as V, round: 0 };
    add('frame', 55, 55, S, where, (_t, o, air) => { tell(o, X, Y, Z, S, turn, 0, 0, 0, lit ? BEHIND : PLAIN, lit ? air.power : 0, 0, 1, 0, 0); }); add('blades', 85, 85, S, where, (t, o) => { tell(o, X, Y, Z, S, turn, 0, (t * pace + own * TAU) % TAU, 0, PLAIN, 0, 0, 1, 0, 0); });
  });
  rows.smokes.forEach(([x, y, z, , , grate]) => { if (grate) add('grate', 45, 45, .7, { at: [x! / 10, y! / 10, z! / 10], round: 0 }, (_t, o) => { tell(o, x! / 10, y! / 10, z! / 10, 1, 40 * RAD, 0, 0, 0, PLAIN, 0, 0, 1, 0, 0); }); });
  some(rows.washing).forEach(([x0, y0, z0, x1, y1, z1], i) => {
    const long = Math.hypot(x1! - x0!, y1! - y0!, z1! - z0!) / 10, name = long < 6.6 ? 'washing5' : long < 9.5 ? 'washing8' : 'washing11', at: V = [(x0! + x1!) / 20, (y0! + y1!) / 20, (z0! + z1!) / 20], yaw = Math.atan2(z0! - z1!, x1! - x0!), up = Math.atan2(y1! - y0!, Math.hypot(x1! - x0!, z1! - z0!)), own = hash2(i, 81) * 90, back = hash2(i, 82) < .5 ? 1 : 0, dye = CLOTHS[Math.floor(hash2(i, 83) * 7)]!;
    add(name, 75, 75, long / 2, { at, round: 0 }, (t, o, air) => { tell(o, ...at, 1, yaw + back * Math.PI, 0, back ? -up : up, t * 1.7 + own, dye, 0, 0, long / LINES[name], .1 + Math.min(.5, air.wind * .07), 0); });
  });
  some(rows.lamps).forEach(([x, y, z, cord], i) => { const X = x! / 10, Y = y! / 10, Z = z! / 10, L = cord! / 10, own = hash2(i, 91) * 90, n = Math.sqrt(9.8 / L); add('lamp', 80, 80, .5, { at: [X, Y - L, Z], round: 0 }, (t, o, air) => {
    const w = .022 + Math.min(.12, air.wind * .013), p = Math.sin(t * n + own) * w * (.6 + .4 * Math.sin(t * .23 + own)), r = Math.sin(t * n * .93 + own * 2) * w * .7; tell(o, X + Math.sin(r) * L, Y - Math.cos(p) * Math.cos(r) * L, Z - Math.sin(p) * L, 1, 0, p, r, 0, PLAIN, air.power, 0, L, 0, 0); }); });
  some(rows.beasts).forEach(([x0, y, z0, x1, z1, cat], i) => {
    const long = Math.hypot(x1! - x0!, z1! - z0!) / 10, own = hash2(i, 95) * 300, pace = cat ? 1.1 : 3.4, goes = long / pace + 1, waits = cat ? 9 + hash2(i, 96) * 14 : 3 + hash2(i, 96) * 8, yaw = Math.atan2(x1! - x0!, z1! - z0!), Y = y! / 100, hue = FURS[cat! > 1 ? cat! - 2 : Math.floor(hash2(i, 97) * 4)]!;
    /* (four cats of ten sit where they are, and look about them; so does one whose way has no length) */ if (cat && (long < .3 || cat < 2 && hash2(i, 98) < .4)) { add('sitting cat', 45, 14, .5, { at: [x0! / 10, Y, z0! / 10], round: 0 }, (t, o) => { tell(o, x0! / 10, Y, z0! / 10, 1.2, yaw + Math.sin(t * .11 + own) * .12, 0, 0, 0, hue, 0, 0, 1, 0, 0); }); return; }
    add(cat ? 'cat' : 'rat', cat ? 45 : 28, cat ? 14 : 45, .5, { at: [(x0! + x1!) / 20, Y, (z0! + z1!) / 20], round: long / 2 }, (t, o) => { shuttle(t + own, goes, waits, leg); const k = leg.s; tell(o, (x0! + (x1! - x0!) * k) / 10, Y, (z0! + (z1! - z0!) * k) / 10, cat ? 1.2 : 1, yaw + leg.turned * Math.PI, 0, 0, leg.s * long * (cat ? 11 : 30), hue, 0, 0, 1, leg.way ? 1 : 0, t * 1.4 + own); });
  });
  return out;
}

/** Whatever flies gives way to him: so far aside, once he is within `room` of it. It never comes closer than half of that */
export function yields(o: Pose, him: { x: number; y: number; z: number }, room: number): void { const x = o[0]! - him.x, y = o[1]! - him.y, z = o[2]! - him.z, d = Math.hypot(x, y, z); if (d >= room) return; const k = (room - d) * .5 / Math.max(.05, d); o[0]! += x * k; o[1]! += d < .05 ? room * .5 : y * k; o[2]! += z * k; }
