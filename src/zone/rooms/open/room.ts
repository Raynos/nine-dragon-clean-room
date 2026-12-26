// A room at street level that is simply there: behind a front, in its true place, always open. One walks in through its opening; nothing is loaded, darkened or moved for it.
//
//   const made = makeRoom({ id: 'ring-below 3', kind: 'noodles', seed: 12, hole: { wide: 5.4, high: 2.6 }, wide: 5.8, deep: 3.3 });
//   s.at(foot, turn, () => { drawRoom(s, made); });                       // into the district's own shape: no draw of its own
//   solids.push(...inCity(made.solids, foot, turn));                      // floor, walls, ceiling, and whatever one walks round
//   cuts: inCity([made.cut], foot, turn)                                  // what has to be gone of the house: one box, from the wall's face to the room's back wall
//
// MEASURES. Metres. The origin is the lower middle of the hole, on the wall's face: x to the right as one sees it from the street, z out into the street. So a room lies at z below 0: first
// the front's wall (0.3 m), then the room. Turns are degrees, 0 looks out to the street. The same line of data always gives the same room.
//
// FROM AFAR it is the same room. The city's tiles draw less and less of what is small as one goes away (look/far/hand-over.ts), so there is no picture that a mesh would take the place of.
import type { BoxCol } from '../../../core/physics';
import { awning, hangSign, signBoard } from '../../../look/parts/parts';
import type { Lamp, Shape, V3 } from '../../../look/parts/shape';
import { dice } from '../../../look/stand/street';
import { LOOKS, sizeOf } from '../../../look/things/all';
import { Rough, BLACK, ENAMEL, STEEL, WOOD, between, can, dyed, hung, painted, pick, plain, turned, type Dice, type RGB } from '../../../look/things/make';
import { FINISHES, type Finish } from '../../../look/things/room';
import type { Look, Taste } from '../../../look/things/thing';
import { besides } from './near';
import { KINDS, servedPlan, type KindId } from './kinds';

/** m: the front's own wall; the room's walls behind their face; how high its ceiling hangs, if the house has the height; its floor over the street's */
export const FRONT = 0.3, WALL = 0.12, HIGH = 2.9, STEP = 0.02;
const HOOD = painted([0.05, 0.16, 0.13], { grime: 0.5 }), /** (enamel stood there as a white slab, so near to the bulbs) */ UNDER = painted([0.035, 0.05, 0.045], { grime: 0.8 });
/** m: he walks up what is lower (metrics.ts, stepHeight), and from a stool he stood on the counter */
const NO_STEP = 0.72;
/** m, inside: less than this and there is only a counter to the street */
export const LEAST_IN = 1.7;

export interface RoomLine {
  /** for its chance, and for whoever looks for it */ id: string; /** `card`: a room of a district's indoors.ts (card-room.ts) */ kind: KindId | 'card'; seed: number;
  /** the hole in the front, its foot at the street's floor */ hole: { wide: number; high: number };
  /** the room inside, m, and how far its middle lies to the right of the hole's */ wide: number; deep: number; high?: number; aside?: number; /** its plan the other way round than its chance has it: so that whoever keeps it is seen from where one comes */ flip?: boolean; /** one buys from outside, over a counter; nobody goes in */ served?: boolean; /** what hangs over its hole outside, if whoever gives the front has nothing there: a sign that stands out into the street, its foot so high (m), and a cloth */ outside?: { sign: number; cloth?: number };
}
/** `it`: a look by its name (src/look/things), or one of the room's own. `up`: hangs or stands so high. `thin`: he walks through or over it */
export interface Piece { it: Look; x: number; z: number; turn: number; up: number; thin: boolean; seed: number }
/** a place for somebody. `keeps` whoever's room it is */
export interface Stand { is: 'keeps' | 'cooks' | 'buys' | 'sits' | 'leans'; at: V3; turn: number; /** m, the seat's height */ seat?: number }
/** What one can do there. Asked AT the thing, never at the way in */
export interface Use { id: string; is: 'buy' | 'eat' | 'sit' | 'listen' | 'find' | 'heal' | 'pray' | 'play' | 'look'; at: V3; turn: number; word: string }
/** a box in the room's own metres: its middle and half its size, turned about the upright (degrees) */
export interface Box { at: V3; half: V3; turn?: number }
export interface Made { line: RoomLine; high: number; finish: Finish; pieces: readonly Piece[]; stands: readonly Stand[]; uses: readonly Use[]; lamps: readonly Hangs[]; /** what of the house has to go */ cut: Box; /** what is solid instead */ solids: readonly Box[]; /** and what of it stops light */ shade: readonly Box[]; front: Opening; cloth: RGB; /** a sign beside the hole (src/look/signs.ts) */ sign?: Sign; steams: readonly Steams[] }
export interface Sign { id: string; tall: boolean }
/** something cooks there. In the room's own metres; who draws the district makes one mesh of all its steam (look/parts/steam.ts) */
export interface Steams { at: V3; high: number; wide: number; thick: number }
/** a lamp from the ceiling. `none`: light that is only there, as walls throw it back */
export interface Hangs { at: V3; is: 'shade' | 'bulb' | 'tube' | 'lantern' | 'none'; colour: RGB; power: number; reach: number; /** degrees, for a tube */ turn?: number }
/** how the front stands open */ export type Opening = 'open' | 'leaves' | 'counter';

export const named = (name: string): Look => { const l = LOOKS.find((q) => q.name === name); if (!l) throw new Error(`no thing is called ${name}`); return l; };
/** half of what it takes of the floor, along x and z, as it is turned */
export function halves(p: Pick<Piece, 'it' | 'turn'>): readonly [number, number] { const [w, d] = sizeOf(p.it), a = p.turn * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return [(w * c + d * s) / 2, (w * s + d * c) / 2]; }
const E = 0.015;
export const meets = (a: readonly [x: number, z: number, hx: number, hz: number], b: readonly [number, number, number, number]): boolean => Math.abs(a[0] - b[0]) < a[2] + b[2] - E && Math.abs(a[1] - b[1]) < a[3] + b[3] - E;

/** What a kind furnishes a room with. x from `L` to `R`, z from `F` (inside the front) back to `B`. A thing that finds no room is left out and says so, so that one plan serves many sizes */
export class Floor {
  readonly pieces: Piece[] = []; readonly stands: Stand[] = []; readonly uses: Use[] = []; readonly lamps: Hangs[] = []; readonly steams: Steams[] = [];
  readonly L: number; readonly R: number; readonly F = -FRONT; readonly B: number; front: Opening = 'open';
  /** nothing may stand here: the way in, and before whatever is used */ private readonly free: (readonly [number, number, number, number])[] = []; private n = 0;
  constructor(readonly W: number, readonly D: number, readonly H: number, /** the hole's width and where its middle lies */ readonly hole: number, door: number, readonly r: Dice, private readonly seed: number, served = false) { this.L = -W / 2; this.R = W / 2; this.B = -FRONT - D; const h = 0.42; if (hole < 1.6 && !served) this.way(Math.max(this.L, door - h), this.F - 0.78, Math.min(this.R, door + h), this.F); }
  /** it stays free: a way from one corner to the other */
  way(x0: number, z0: number, x1: number, z1: number): void { this.free.push([(x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2]); }
  sizeOf(name: string): readonly [number, number, number] { return sizeOf(named(name)); }
  private readonly used = { back: 0, left: 0, right: 0 };
  /** m of that wall that `row` and `next` have filled */ taken(wall: 'back' | 'left' | 'right'): number { return this.used[wall]; }
  /** the next free place along a side wall, from the street inwards, no farther than `to` */
  next(wall: 'left' | 'right', it: string | Look, to: number): boolean { const w = sizeOf(typeof it === 'string' ? named(it) : it)[0]; for (let a = Math.max(0.03, this.used[wall]); a + w <= to + E; a += 0.1) if (this.at(wall, it, wall === 'left' ? a + w / 2 : this.D - a - w / 2)) { this.used[wall] = a + w + 0.05; return true; } return false; }
  private fits(p: Piece): boolean {
    const [hx, hz] = halves(p); if (p.x - hx < this.L - E || p.x + hx > this.R + E || p.z - hz < this.B - E || p.z + hz > this.F + E || p.up + sizeOf(p.it)[2] > this.H + E) return false; if (p.thin || p.up) return true;
    const foot = [p.x, p.z, hx, hz] as const; return !this.free.some((q) => meets(foot, q)) && !this.pieces.some((q) => !q.thin && !q.up && meets(foot, [q.x, q.z, ...halves(q)]));
  }
  put(it: string | Look, x: number, z: number, turn = 0, o: { up?: number; thin?: boolean } = {}): boolean { const p: Piece = { it: typeof it === 'string' ? named(it) : it, x, z, turn, up: o.up ?? 0, thin: o.thin ?? false, seed: this.seed * 31 + this.n++ }; if (!this.fits(p)) return false; this.pieces.push(p); return true; }
  /** with its back to a wall; `along`: from the wall's left end to its middle, as one sees that wall from inside */
  at(wall: 'back' | 'left' | 'right', it: string | Look, along: number, up = 0, off = 0): boolean {
    const l = typeof it === 'string' ? named(it) : it, back = sizeOf(l)[1] / 2 + 0.01 + off, o = { up };
    return wall === 'back' ? this.put(l, this.L + along, this.B + back, 0, o) : wall === 'left' ? this.put(l, this.L + back, this.F - along, 90, o) : this.put(l, this.R - back, this.B + along, -90, o);
  }
  /** as many of these beside each other along that wall as there is space for between these two places; the last one is left out if it does not fit */
  row(wall: 'back' | 'left' | 'right', from: number, to: number, its: readonly (string | Look)[], gap = 0.04): void {
    let a = from; for (const it of its) { const w = sizeOf(typeof it === 'string' ? named(it) : it)[0]; if (a + w > to + E) continue; if (this.at(wall, it, a + w / 2)) { a += w + gap; this.used[wall] = Math.max(this.used[wall], a); } }
  }
  /** a small thing on top of something, or on the wall */
  on(it: string | Look, x: number, z: number, up: number, turn = 0): void { this.put(it, x, z, turn, { up }); }
  stand(is: Stand['is'], x: number, z: number, turn: number, seat?: number): void { this.stands.push({ is, at: [x, 0, z], turn, ...(seat !== undefined && { seat }) }); if (seat === undefined) this.way(x - 0.24, z - 0.24, x + 0.24, z + 0.24); }
  use(id: string, is: Use['is'], x: number, z: number, turn: number, word: string): void { this.uses.push({ id, is, at: [x, 0, z], turn, word }); }
  lamp(is: Hangs['is'], x: number, y: number, z: number, colour: RGB, power: number, o: { reach?: number; turn?: number } = {}): void { this.lamps.push({ at: [x, y, z], is, colour, power, reach: o.reach ?? 7, ...(o.turn !== undefined && { turn: o.turn }) }); }
  steam(x: number, y: number, z: number, wide: number, high = 1.1, thick = 0.5): void { this.steams.push({ at: [x, y, z], high, wide, thick }); }
  pick<T>(...of: readonly T[]): T { return pick(this.r, of); }
}

const flipped = <T extends { turn?: number }>(q: T): T => ({ ...q, ...(q.turn !== undefined && { turn: -q.turn }) }), side = ([x, y, z]: V3): V3 => [-x, y, z];
export function makeRoom(line: RoomLine): Made {
  const r = dice(line.seed * 131 + 7), high = line.high ?? HIGH, aside = line.aside ?? 0, kind = KINDS[line.kind as KindId], turnedRound = (r() < 0.5) !== !!line.flip, f = new Floor(line.wide, line.deep, high, line.hole.wide, turnedRound ? aside : -aside, r, line.seed, line.served || line.deep < LEAST_IN), taste: Taste = pick(r, kind.tastes), finish = Math.floor(r() * FINISHES[taste].length), cloth = pick(r, kind.cloths);
  if (line.served || line.deep < LEAST_IN) servedPlan(line.kind as KindId, f); else kind.plan(f, cloth); if (line.hole.wide < 1.6 && f.front === 'leaves') f.front = 'open';
  makesRoom(f);
  // (the same plan the other way round, every other time)
  const pieces = (turnedRound ? f.pieces.map((p) => ({ ...flipped(p), x: -p.x })) : f.pieces).map((p) => ({ ...p, x: p.x + aside })), move = ([x, y, z]: V3): V3 => { const q = turnedRound ? side([x, y, z]) : ([x, y, z] as V3); return [q[0] + aside, q[1], q[2]]; }, face = <T extends { at: V3; turn?: number }>(q: T): T => ({ ...(turnedRound ? flipped(q) : q), at: move(q.at) });
  return finished(line, { ...(kind.walls && { walls: kind.walls }), steams: f.steams.map(face), taste, finish, pieces, cloth, front: f.front, stands: f.stands.map(face), uses: f.uses.map(face), lamps: f.lamps.map(face) });
}
/** the hero's own place at what one does in here, m round it: nobody who only buys or looks on stands there */
const HIS = 0.62;
/** Whoever buys or leans where he will stand steps aside, to the nearest place that is free; in a room too tight for that they stay */
function makesRoom(f: Floor): void {
  const solid = f.pieces.filter((p) => !p.thin && !p.up).map((p) => [p.x, p.z, ...halves(p)] as const), taken = (x: number, z: number): boolean => f.uses.some((u) => Math.hypot(x - u.at[0], z - u.at[2]) < HIS);
  f.stands.forEach((p, i) => {
    if ((p.is !== 'buys' && p.is !== 'leans') || !taken(p.at[0], p.at[2])) return; let best: readonly [number, number] | null = null, far = 1.7;
    for (let x = f.L + 0.3; x <= f.R - 0.3; x += 0.1) for (let z = f.B + 0.3; z <= f.F - 0.3; z += 0.1) { const d = Math.hypot(x - p.at[0], z - p.at[2]); if (d < far && !taken(x, z) && !solid.some((q) => meets(q, [x, z, 0.24, 0.24])) && f.stands.every((o, k) => k === i || Math.hypot(x - o.at[0], z - o.at[2]) > 0.55)) { far = d; best = [x, z]; } }
    if (best) f.stands[i] = { ...p, at: [best[0], p.at[1], best[1]] };
  });
}
/** what is in a room, with its floor, walls and ceiling round it */
export function finished(line: RoomLine, o: Pick<Made, 'pieces' | 'cloth' | 'front' | 'stands' | 'uses' | 'lamps' | 'sign' | 'steams'> & { /** its own tiles or paper, over what the taste has */ walls?: Partial<Finish>; taste: Taste; /** which of that taste's */ finish: number }): Made {
  const { taste, finish: nth, walls, pieces, ...rest } = o, finishes = FINISHES[taste], finish = { ...finishes[nth % finishes.length]!, ...walls }, high = line.high ?? HIGH, aside = line.aside ?? 0;
  const W = line.wide, D = line.deep, mid = -FRONT - D / 2, T = WALL / 2, box = (x: number, y: number, z: number, hx: number, hy: number, hz: number): Box => ({ at: [x + aside, y, z], half: [hx, hy, hz] });
  const shell = [box(0, STEP - 0.1, mid, W / 2 + WALL, 0.1, D / 2 + WALL), box(0, high + T, mid, W / 2 + WALL, T, D / 2 + WALL), box(-W / 2 - T, high / 2, mid, T, high / 2, D / 2), box(W / 2 + T, high / 2, mid, T, high / 2, D / 2), box(0, high / 2, -FRONT - D - T, W / 2 + WALL, high / 2, T)];
  // (the front's own wall beside the hole and over it: whoever hollows the house takes that away as well)
  const h2 = line.hole.wide / 2, left = aside - W / 2 - WALL, right = aside + W / 2 + WALL, over = high + WALL - line.hole.high, F2 = FRONT / 2; for (const [a, b] of [[left, -h2], [h2, right]] as const) if (b - a > 0.02) shell.push({ at: [(a + b) / 2, (high + WALL) / 2, -F2], half: [(b - a) / 2, (high + WALL) / 2, F2] }); if (over > 0.02) shell.push({ at: [0, line.hole.high + over / 2, -F2], half: [h2, over / 2, F2] });
  return {
    line, high, finish, pieces, ...rest,
    cut: { at: [aside, (high + WALL) / 2, -(FRONT + D + WALL) / 2], half: [W / 2 + WALL, (high + WALL) / 2, (FRONT + D + WALL) / 2] },
    solids: [...shell, { at: [0, STEP - 0.1, -FRONT / 2], half: [line.hole.wide / 2, 0.1, FRONT / 2] }, ...pieces.filter((p) => !p.thin && !p.up).map((p): Box => { const [w, d, own] = sizeOf(p.it), /* (by walking he gets up nowhere: what he could step on, half a metre and less, is a little higher for his feet. From a jump he does) */ h = own > 0.15 && own < NO_STEP ? NO_STEP : own; return { at: [p.x, h / 2, p.z], half: [w / 2, h / 2, d / 2], turn: p.turn }; })],
    /* (a cloth over it stops the light of its two bulbs. A narrow tin does not: a box there cut it off at the wall in a hard, jagged line, 10 cm over the bulbs) */ shade: line.outside?.cloth ? [...shell, { at: [0, 2.84, 0.55], half: [line.hole.wide / 2 + 0.5, 0.08, 0.7] }] : shell,
  };
}
/** what of a room has to be solid where it stands, marked so that the cut through its house leaves it alone (city/cut.ts); and the same for its light */
export const solidIn = (m: Made, foot: V3, turn: number): (BoxCol & { inside: true; tone: 'wall' })[] => inCity(m.solids, foot, turn).map((b) => ({ ...b, tone: 'wall', inside: true }));
export const shadeIn = (m: Made, foot: V3, turn: number): { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number; inside: true }[] => inCity(m.shade, foot, turn).map(({ x, y, z, hx, hy, hz }) => ({ x, y, z, hx, hy, hz, yaw: turn * Math.PI / 180, inside: true }));
/** boxes of the room as they lie in the city (or in whatever `foot` is told in) */
export const inCity = (all: readonly Box[], foot: V3, turn: number): BoxCol[] => { const a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return all.map(({ at: [x, y, z], half: [hx, hy, hz], turn: own = 0 }) => { const t = (a + own * Math.PI / 180) / 2; return { x: foot[0] + c * x + s * z, y: foot[1] + y, z: foot[2] - s * x + c * z, hx, hy, hz, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; }); };

/** What burns in a room, as the light it throws: as many lamps as it has hang there, but not each is a light of its own. The chip asks every light near a dot, and with five a room there were 13 at each spot
 *  of the ring street (in the street without rooms: one or two). So: one for the whole room, in its middle, which ends little beyond the threshold; and one for the two bulbs before it, which ends before the
 *  next house. A lamp at one side only left the other half dark (the tea house) */
export function lightsOf(m: Made): Lamp[] {
  const { line: { aside = 0, deep, outside, kind } } = m, lamp = (at: V3, colour: RGB, power: number, reach: number): Lamp => ({ at, colour, power, reach, kind: 'room', inside: true });
  if (kind === 'card') return m.lamps.map((q) => lamp([q.at[0], q.at[1] - 0.12, q.at[2]], q.colour, q.power, q.reach));
  const all = m.lamps.reduce((n, q) => n + q.power, 0), mean = (of: (q: Hangs) => number): number => m.lamps.reduce((n, q) => n + of(q) * q.power, 0) / all, out: Lamp[] = [];
  if (all) out.push(lamp([aside, mean((q) => q.at[1]) - 0.12, -FRONT - Math.min(deep, 3.9) * 0.42], [mean((q) => q.colour[0]), mean((q) => q.colour[1]), mean((q) => q.colour[2])], all * 1.35, 5.2));
  if (outside) out.push({ .../* (lower and further out than its bulbs: where they hang it threw five times as much on the wall over the opening as on the paving, a glaring patch) */ lamp([0, 1.7, outside.cloth ? 0.8 : 1.1], [1, 0.62, 0.3], 36, 3.2), few: true }); return out;
}
/** what is left of a hanging lamp from afar: the spot that glows. Its shade, wire and round glass are small goods (near.ts); they were most of what a room's fixed part weighed */
const spot = (s: Shape, q: Hangs): void => { const [x, y, z] = q.at, glow = plain(q.colour, { glow: q.is === 'lantern' ? 0.3 : 0.85 }); if (q.is === 'tube') s.at([x, y, z], q.turn ?? 0, () => s.box([-0.58, 0.002, -0.01], [0.58, 0.022, 0.01], glow, { skip: 'x' })); else if (q.is === 'lantern') can(s, [x, y, z], 0.13, 0.26, glow, 6); else can(s, [x, y + 0.005, z], 0.026, 0.07, glow, 5); };
/** a lamp with its wire; the light itself hangs a little under it */
function hangs(s: Shape, q: Hangs, high: number, r: Dice): void {
  const [x, y, z] = q.at, glow = plain(q.colour, { glow: 0.85 });
  if (q.is === 'shade') { s.tube([[x, high, z], [x, y + 0.16, z]], 0.006, BLACK, 4); const c = painted(pick(r, [[0.3, 0.05, 0.03], [0.05, 0.17, 0.11], [0.06, 0.14, 0.22]] as RGB[]), { wet: 0.5 }); turned(s, [x, y, z], [[0.2, 0], [0.17, 0.05], [0.05, 0.13], [0.03, 0.17]], c, 16); turned(s, [x, y + 0.003, z], [[0.03, 0.13], [0.185, 0.002]], ENAMEL, 16); can(s, [x, y + 0.005, z], 0.036, 0.09, glow, 10); }
  else if (q.is === 'bulb') { s.tube([[x, high, z], [x, y + 0.09, z]], 0.005, BLACK, 4); can(s, [x, y + 0.05, z], 0.018, 0.05, BLACK, 8); turned(s, [x, y - 0.04, z], [[0, 0], [0.03, 0.012], [0.04, 0.04], [0.032, 0.07], [0.016, 0.1]], glow, 10); }
  else if (q.is === 'tube') s.at([x, y, z], q.turn ?? 0, () => { for (const k of [-0.45, 0.45]) s.tube([[k, 0.07, 0], [k, high - y, 0]], 0.004, BLACK, 4); s.box([-0.64, 0.03, -0.045], [0.64, 0.075, 0.045], STEEL, { bevel: 0.008 }); s.tube([[-0.6, 0.012, 0], [0.6, 0.012, 0]], 0.016, glow, 8, true); });
  else if (q.is === 'lantern') { s.tube([[x, high, z], [x, y + 0.2, z]], 0.005, BLACK, 4); turned(s, [x, y - 0.17, z], Array.from({ length: 9 }, (_, j) => [0.07 + 0.11 * Math.sin(j / 8 * Math.PI) ** 0.7, j / 8 * 0.36] as const), plain(q.colour, { glow: 0.3 }), 16); for (const k of [-0.19, 0.18]) can(s, [x, y + k, z], 0.075, 0.025, BLACK, 9); }
}
/** a cloth over a door and, under it, the 7 cm where it is worn thin */
const hemmed = (s: Shape, x: readonly [number, number], y: number, drop: number, z: number, paint: ReturnType<typeof dyed>, o: Parameters<typeof hung>[6], hem: ReturnType<typeof dyed>): void => { hung(s, x, y, drop, z, paint, o); hung(s, x, y - drop + 0.012, 0.082, z - 0.004, hem, o); };
/** what stands in the hole: posts, a beam, the worn sill; then folded boards, or a cloth under the beam. Nothing of it hangs lower than 2.1 m in the way in */
function frame(s: Shape, m: Made, r: Dice): void {
  const w = m.line.hole.wide / 2, bevel = w < 0.8 ? 0 : 0.01, h = m.line.hole.high, wood = pick(r, [WOOD, painted([0.06, 0.2, 0.14]), painted([0.06, 0.16, 0.22]), STEEL]);
  for (const k of [-1, 1]) s.box([k > 0 ? w - 0.09 : -w, 0, -0.2], [k > 0 ? w : -w + 0.09, h, -0.04], wood, { bevel, skip: 'y' }); s.box([-w, h - 0.14, -0.2], [w, h, -0.03], wood, { bevel }); s.box([-w, 0, -FRONT], [w, STEP, 0.02], { scan: 'paving-slabs', tint: [1.2, 1.15, 1.05], wet: 0.5, grime: 0.6 }, { bevel: 0.008, skip: 'y' });
  if (m.front === 'leaves') for (const k of [-1, 1]) for (let i = 0; i < 3; i++) s.at([k * (w - 0.13 - i * 0.055), STEP, -0.16], k * 90, () => { s.box([-0.02, 0, 0], [0.02, h - 0.2, 0.44], wood, { bevel: 0.006 }); });
  const n = Math.max(2, Math.round(m.line.hole.wide / 0.85)); if (m.line.hole.wide > 1.6 && r() < 0.65) for (let i = 0; i < n; i++) if (r() < 0.86) hemmed(s, [-w + 0.12 + (i * (w * 2 - 0.24)) / n + 0.015, -w + 0.12 + ((i + 1) * (w * 2 - 0.24)) / n - 0.015], h - 0.15, 0.25, -0.1, dyed(m.cloth), { folds: 2, deep: 0.012, seed: i, fine: 0.55 }, /* (its worn hem: the light behind comes through) */ dyed([m.cloth[0] * 1.25 + 0.012, m.cloth[1] * 1.25 + 0.01, m.cloth[2] * 1.25 + 0.006], { grime: 0.3 }));
}
/** Do a phone's streets have rooms? Not yet: until its memory is under the goal it keeps the painted fronts, and where the house was made hollow it is filled again (`plugIn`) */
export const ROOMS_ON_PHONE = false;
/** what stands in a room's place for whoever has none: the house, solid as it was. It lies in the room and has to stay there (`inside`), or it goes with all that the room cuts out (district.ts, `withRooms`) */
export const plugIn = (m: Made, foot: V3, turn: number): (BoxCol & { inside: true; tone: 'wall' })[] => inCity([m.cut], foot, turn).map((b) => ({ ...b, tone: 'wall', inside: true }));
/** m: on a phone what is thinner than this is left out, pipes and pots have fewer sides, edges are sharp and cloth lies flat (Rough in look/things/make.ts) */
const PLAINER = 0.03;
/** the same shape under a plainer hand: it writes into the same lists, so a phone has no mesh, picture or draw more */
const plainer = (s: Shape): Shape => Object.assign(Object.create(Rough.prototype) as Rough, s, { least: PLAINER, /* (its own place: see besides) */ m: (s as unknown as { m: { clone(): unknown } }).m.clone(), stack: [] });
/** No street runs wet indoors: from 0.02 on paving counts as damp ground, any other floor from 0.2 (the wet ground of src/look/scans/material.ts). A tile keeps a little shine */
const dry = (q: Finish['floor']): Finish['floor'] => ({ ...q, wet: /^paving|granite|block/.test(q.scan) ? 0 : Math.min(0.12, q.wet ?? 0) });
/** where the two bulbs before it hang. (Before the tin's edge: nearer to the wall their light only grazes it, and the coarse picture of what a lamp sees drew dark wedges there) */
export const bulbsOf = ({ line: { hole, outside } }: Made): V3[] => (outside ? [-0.26, 0.26].map((k): V3 => [hole.wide * k, 2.36, outside.cloth ? 0.5 : 0.9]) : []);
/** All of it, round the hole's lower middle: `s.at(foot, turn, () => drawRoom(s, made))`. Its lamps go into the shape's own list. `phone`: the same room, plainer; what is solid stays as it is */
export function drawRoom(own: Shape, m: Made, phone = false, /** where its furniture and goods go (near.ts); left out: with the rest */ near?: Shape): void {
  const s = phone ? plainer(own) : own;
  const { finish: f, high: h, line: { wide: W, deep: D, aside = 0, seed, hole } } = m, r = dice(seed * 17 + 3), L = aside - W / 2, R = aside + W / 2, F = -FRONT, B = -FRONT - D;
  const n = near ? phone ? plainer(besides(own, near)) : besides(own, near) : s;
  s.quad([L, STEP, F], [R, STEP, F], [R, STEP, B], [L, STEP, B], dry(f.floor)); s.quad([L, h, B], [R, h, B], [R, h, F], [L, h, F], f.ceiling);
  const wall = (at: V3, turn: number, long: number): void => s.at(at, turn, () => {
    s.quad([0, 0, 0], [long, 0, 0], [long, f.rise, 0], [0, f.rise, 0], f.low, { base: 0 }); s.quad([0, f.rise, 0], [long, f.rise, 0], [long, h, 0], [0, h, 0], f.wall, { v0: f.rise, top: 0 });
    s.box([0, f.rise - 0.025, 0], [long, f.rise + 0.025, 0.022], f.band, { skip: 'zxX' }); s.box([0, 0, 0], [long, 0.09, 0.016], f.band, { skip: 'zyxX' }); for (let i = 0; i < 2; i++) if (r() < 0.6) s.bill(Math.floor(r() * 12), [between(r, 0.2, Math.max(0.21, long - 0.7)), between(r, 1.3, 1.9), 0.012], 0.42);
  });
  wall([L, 0, B], 0, W); wall([L, 0, F], 90, D); wall([R, 0, B], -90, D);
  // the front's wall from inside, beside its hole and over it
  s.at([R, 0, F], 180, () => { const a = R - hole.wide / 2, b = R + hole.wide / 2; if (a > 0.02) s.quad([0, 0, 0], [a, 0, 0], [a, h, 0], [0, h, 0], f.wall); if (b < W - 0.02) s.quad([b, 0, 0], [W, 0, 0], [W, h, 0], [b, h, 0], f.wall); if (h > hole.high + 0.02) s.quad([a, hole.high, 0], [b, hole.high, 0], [b, h, 0], [a, h, 0], f.wall); });
  frame(s, m, r); if (m.sign) { const { id, tall } = m.sign, w = hole.wide / 2; if (tall) s.at([w + 0.42, hole.high - 0.1, 0.14], 0, () => { signBoard(s, id, { wide: 0.42, tall: 1.05, glow: 0.8 }); }); else s.at([0, hole.high + 0.24, 0.14], 0, () => { signBoard(s, id, { wide: 1.1, tall: 0.55, glow: 0.8 }); }); }
  const { outside } = m.line, name = m.line.kind === 'card' ? undefined : KINDS[m.line.kind].sign; if (outside) { const w = hole.wide / 2; const before = s.lamps.length; if (name) s.at([-w - 0.1, outside.sign, 0], 0, () => { if (name.text) hangSign(/* (each stroke with seven points at most: at 30 one sign was as heavy as the shop under it) */ plainer(s), name.text, { size: 0.62, colour: name.colour, power: 4, /* (the tube is 14 mm thick and over his head: with 8 sides one sign was 10,700 triangles) */ sides: 3 }); else if (name.board) { for (const y of [0.08, 0.6]) s.tube([[0, y, 0], [0, y, 0.3]], 0.022, STEEL, 6); s.at([0, 0, 0.72], -90, () => { signBoard(s, name.board!, { wide: 0.9, tall: 0.66, glow: 0.9, both: true, light: name.colour }); }); } }); /* (its sign glows by itself: as a light of its own it was asked by every dot of the street) */ s.lamps.length = before; if (outside.cloth) s.at([0, outside.cloth, 0.02], 0, () => { awning(s, { wide: hole.wide + 0.4, out: 1.15, drop: 0.42, tint: m.cloth.map((v) => Math.min(0.9, v * 1.7)) as unknown as RGB }); });
    // (two bulbs under it: what they throw on the paving is what one sees from the end of the street)
    if (!outside.cloth) for (const [z0, z1, y0, y1] of [[0.16, 0.5, 2.39, 2.47], [0.5, 0.84, 2.47, 2.39]] as const) s.quad([-w * 0.72, y0, z0], [-w * 0.72, y1, z1], [w * 0.72, y1, z1], [w * 0.72, y0, z0], HOOD);
    if (!outside.cloth) for (const [z0, z1, y0, y1] of [[0.16, 0.5, 2.38, 2.46], [0.5, 0.84, 2.46, 2.38]] as const) s.quad([w * 0.72, y0, z0], [w * 0.72, y1, z1], [-w * 0.72, y1, z1], [-w * 0.72, y0, z0], UNDER);
    for (const at of bulbsOf(m)) { const q: Hangs = { at, is: 'bulb', colour: [1, 0.62, 0.3], power: 30, reach: outside.cloth ? 8 : 4.2 }; hangs(n, q, outside.cloth ? outside.cloth - 0.16 : 2.95, r); if (n !== s) spot(s, q); } }
  for (const p of m.pieces) n.at([p.x, STEP + p.up, p.z], p.turn, () => { p.it.draw(n, dice(p.seed), sizeOf(p.it)); });
  for (const q of m.lamps) { hangs(n, q, h, r); if (n !== s) spot(s, q); } for (const l of lightsOf(m)) s.lamp(l);
}

/** What is wrong with it, in words: things in each other, a keeper or a use nobody gets to from the street. He is 0.35 m to each side */
export function faults(m: Made): string[] {
  const out: string[] = [], { line: { wide: W, deep: D, aside = 0, hole } } = m, solid = m.pieces.filter((p) => !p.thin && !p.up).map((p) => [p.x, p.z, ...halves(p)] as const), Q = 0.35, step = 0.1;
  const free = (x: number, z: number): boolean => (z > -FRONT - Q ? Math.abs(x) < hole.wide / 2 - Q : Math.abs(x - aside) < W / 2 - Q && z > -FRONT - D + Q) && !solid.some((p) => meets(p, [x, z, Q, Q])), seen = new Set<string>(), todo: [number, number][] = [];
  for (let i = -Math.floor(hole.wide / 2 / step); i <= hole.wide / 2 / step; i++) todo.push([i, 0]);
  for (let q = todo.pop(); q; q = todo.pop()) { const [i, k] = q, key = `${i} ${k}`; if (k > 0 || seen.has(key) || !free(i * step, k * step)) continue; seen.add(key); todo.push([i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]); }
  if (!seen.size && m.front !== 'counter') return ['one cannot get in']; const reach = m.front === 'counter' ? [[0, 0.45] as [number, number]] : [...seen].map((k) => k.split(' ').map((n) => Number(n) * step) as [number, number]), deepest = -Math.min(...reach.map((q) => q[1])) - FRONT;
  if (m.front !== 'counter' && deepest < Math.min(1.2, D * 0.36)) out.push(`one gets only ${deepest.toFixed(1)} m in`);
  for (const u of m.uses) if (!reach.some(([x, z]) => Math.hypot(x - u.at[0], z - u.at[2]) < 0.9)) out.push(`nobody gets to '${u.id}'`);
  for (const p of m.stands) if (m.front !== 'counter' && p.seat === undefined && (Math.abs(p.at[0] - aside) > W / 2 - 0.18 || p.at[2] < -FRONT - D + 0.18)) out.push(`whoever ${p.is} stands in a wall`);
  for (const p of m.stands) if (p.seat === undefined && solid.some((q) => meets(q, [p.at[0], p.at[2], 0.2, 0.2]))) out.push(`whoever ${p.is} stands in something`);
  if (m.front !== 'counter' && W >= 2.6 && D >= 2.9) for (const p of m.stands) if ((p.is === 'buys' || p.is === 'leans') && m.uses.some((u) => Math.hypot(p.at[0] - u.at[0], p.at[2] - u.at[2]) < HIS - 0.01)) out.push(`whoever ${p.is} is in his place at '${m.uses[0]!.id}'`);
  if (m.front === 'counter' && !m.pieces.some((p) => p.it.name === 'serving counter')) out.push('it has no counter'); if (!m.uses.length) out.push('nothing can be done in it'); if (!m.stands.some((p) => p.is === 'keeps' || p.is === 'cooks') && !(m.front === 'counter' && D <= 1.15)) out.push('nobody keeps it'); const least = m.front === 'counter' || W * D < 5.6 || W < 1.9 ? 2 : 3; if (m.stands.length < least) out.push(`places for ${m.stands.length} and not for ${least}`); return out;
}
