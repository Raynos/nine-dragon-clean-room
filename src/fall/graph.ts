// What stands, and what each piece carries. The build's check and the running game call the same functions on the same pieces:
// solve() for one look, settle() for a fall followed to its end. No three.js, no physics engine, no page.
//
// The rule. A piece stands
//   1. on the ground, or on pieces that stand under it;
//   2. or between two such, along one of its own axes, within its material's span (and a second row may lie across the first);
//   3. or out past one, as far as its material reaches.
// Side reach is carried upward and added up from the ground (`used`, 1 = all of it), so a stair of small steps is one big step.
// A deck is held only along the strip where its piers or walls are. What stands beside that strip has spent the way there too (`rim`),
// and so has the deck's own edge (`edge`).

import { LIP, SHELF } from './materials';
export { LIP };

export type Kind = 'bay' | 'deck' | 'post' | 'arch' | 'rock';
/** how much of a piece's foot lies on what is under it (m²), how far each of its corners is from there, and the outline of what does lie
 *  there. Left out only when it is all of it, to the last centimetre: whatever is rounded off here could be stacked fifty times */
export interface Grip { area: number; far: number[]; on: [x: number, z: number][] }
export interface Piece {
  id: string; kind: Kind; owner: string; mat: string;
  /** a box: its middle, half sizes, its turn about the upright, then its tilt along its own x */
  x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number; tilt: number;
  /** tonnes: itself, and the people on it */ dead: number; live: number;
  /** the most it can carry, its own weight included (t) */ max: number;
  span: number; over: number;
  /** stands on solid ground, which carries `bed` t/m² */ ground: boolean; bed: number;
  on: number[]; grip?: (Grip | null)[]; /** a frame's legs share their load out by leverage, not by contact */ share?: number[];
  /** its neighbours along its own x, z, -x, -z, or -1. A deck's end has the wall it is let into */ side: [number, number, number, number];
  /** a deck: the strip of it that is really held, across it. A place (x, z) is in it when x ax + z az lies between lo and hi */ zone?: { ax: number; az: number; lo: number; hi: number; /** a shelf: judged whole, not support by support */ whole?: boolean };
  /** what lies on a deck beside its middle, a street: tonne-metres across it */ off?: number;
  /** the share of its reach that a deck's own edges spend, past that strip */ edge?: number;
  /** by the number of what carries it: how far past the strip of that one it stands, as a share of that one's reach, and in metres */ rim?: Record<number, [u: number, m: number]>;
  /** what holds the earth it stands on: a wall, or bolts. Without them the ground goes */ ties?: number[];
  i: number; k: number; s: number; layer: number;
  /** an arch or a pair of leaning legs: they stand all together or not at all */ frame: number;
}
/** `ids` must all be there and `seats` must all stand. Lose any one and the whole frame comes down */
export interface Frame { owner: string; ids: number[]; seats: number[]; /** tonnes it can take in all */ max: number; /** metres its seats let it stick out, as a shelf does: that is reach too */ out?: number; /** as for a piece */ rim?: Record<number, [u: number, m: number]>; /** a mast on a deck: what the wind turns it with, from any side (tonne-metres) */ blow?: number }
export interface Graph {
  pieces: Piece[]; /** layers in the order in which each only rests on earlier ones */ layers: number[][]; frames: Frame[];
  /** what each piece, and each frame, breaks at (t): sized from the everyday load */ cap: Float32Array; frameCap: Float32Array;
  /** named heights: streets and lobbies */ levels: Map<string, number>; owners: Map<string, number[]>;
  /** who touches whom, for finding what a blast can change */ near: Map<string, Set<string>>;
  /** storeys of houses, highest first, and how deep each house is let into the rock: for tipping */ storeys: number[][]; sunk: Map<string, number>;
  /** cables and arches that pull or push sideways on a building, t, for as long as their frame stands */ pulls: { on: number; frame: number; /** instead of a frame: one piece */ by?: number; x: number; z: number; /** where. Without it x and z are tonne-metres: a load that hangs beside the wall */ y?: number }[];
  /** true when the plan was refused and this was made all the same, for a developer's blast test. Never published */ refused: boolean;
}

/** is what pulls there still there? */
export const pulling = (g: Graph, st: State, q: Graph['pulls'][0]): boolean => !!st.stands[q.by ?? g.frames[q.frame].ids[0]];
/** how a piece stands. The order matters: only the first two may hold up something beside them */
export const Mode = { None: 0, Bears: 1, Between: 2, Across: 3, Hangs: 4 } as const;
export interface State {
  stands: Uint8Array; /** how it stands */ mode: Uint8Array; /** tonnes on it, itself and all above */ load: Float32Array;
  /** how much of its reach is spent, 0 to 1, and in metres past the foot */ used: Float32Array; past: Float32Array;
  /** clear metres it crosses, when it lies between two others */ gap: Float32Array;
  /** who carries it sideways: up to four, and their shares */ by: Int32Array; share: Float32Array;
  /** pieces and frames with more on them than they can take */ over: number[]; overFrames: number[]; frameLoad: Float32Array;
}
const fresh = (g: Graph): State => { const n = g.pieces.length; return { stands: new Uint8Array(n), mode: new Uint8Array(n), load: new Float32Array(n), used: new Float32Array(n), past: new Float32Array(n), gap: new Float32Array(n), by: new Int32Array(n * 4).fill(-1), share: new Float32Array(n * 4), over: [], overFrames: [], frameLoad: new Float32Array(g.frames.length) }; };
export const copy = (s: State): State => ({ stands: s.stands.slice(), mode: s.mode.slice(), load: s.load.slice(), used: s.used.slice(), past: s.past.slice(), gap: s.gap.slice(), by: s.by.slice(), share: s.share.slice(), over: [...s.over], overFrames: [...s.overFrames], frameLoad: s.frameLoad.slice() });
/** a foot must be this much on what is under it. A sliver is no support */
export const HOLD = .25;
const EPS = 1e-4;

/** for each layer, the layers with something in them that rests on it or is let into it. Asked for once a graph is whole, so that no blast waits for it */
const rests = new WeakMap<Graph, Set<number>[]>();
export function above(g: Graph): Set<number>[] { let a = rests.get(g); if (!a) { a = g.layers.map(() => new Set()); rests.set(g, a); for (const p of g.pieces) for (const q of [...p.on, ...p.side]) if (q >= 0 && g.pieces[q].layer !== p.layer) a[g.pieces[q].layer].add(p.layer); } return a; }

/** One pass up, one pass down. `only`: just these layers, upwards, on top of `into`. What rests on them from other layers weighs on
 *  them as it did, and what lies under them is left alone: right as long as nothing at the border has changed (judge.ts looks) */
export function solve(g: Graph, dead: Uint8Array, into?: State, only?: readonly number[]): State {
  const { pieces: P, layers } = g, st = into ?? fresh(g), { stands, mode, load, used, past, by, share } = st;
  st.over = []; st.overFrames = [];
  const order = only ?? layers.map((_, i) => i);
  for (const l of order) {
    const ids = layers[l], left: number[] = [];
    for (const i of ids) { stands[i] = 0; mode[i] = 0; used[i] = 0; past[i] = 0; st.gap[i] = 0; by.fill(-1, i * 4, i * 4 + 4); if (P[i].frame >= 0) st.frameLoad[P[i].frame] = 0; }
    for (const i of ids) if (!dead[i]) { if (bears(g, dead, st, i)) { stands[i] = 1; mode[i] = Mode.Bears; } else if (P[i].frame < 0) left.push(i); }
    if (!left.length) continue;
    // between two that bear, then across what lies between two, then out past one
    let rest = left.filter((i) => !between(g, dead, st, i, Mode.Bears)); const first = left.filter((i) => st.gap[i] > 0);
    for (const i of first) { stands[i] = 1; mode[i] = Mode.Between; }
    const second = rest.filter((i) => between(g, dead, st, i, Mode.Between)); rest = rest.filter((i) => !(st.gap[i] > 0));
    for (const i of second) { stands[i] = 1; mode[i] = Mode.Across; }
    const out = rest.filter((i) => hangs(g, dead, st, i)); for (const i of out) { stands[i] = 1; mode[i] = Mode.Hangs; }
  }
  for (const l of order) for (const i of layers[l]) load[i] = stands[i] ? P[i].dead + P[i].live : 0;
  const mine = only && new Set(only), down = mine ? [...new Set([...only, ...only.flatMap((l) => [...above(g)[l]])])].sort((a, b) => a - b) : order, takes = (q: number): boolean => !mine || mine.has(P[q].layer);
  for (let o = down.length - 1; o >= 0; o--) {
    const ids = layers[down[o]], asked = !mine || mine.has(down[o]), pass = (m: number): void => { for (const i of ids) if (mode[i] === m) for (let c = i * 4; c < i * 4 + 4; c++) if (by[c] >= 0 && takes(by[c])) load[by[c]] += load[i] * share[c]; };
    pass(Mode.Hangs); pass(Mode.Across); pass(Mode.Between);
    if (asked) for (const i of ids) if (stands[i] && load[i] > g.cap[i] + EPS) st.over.push(i); // also what lies between others or hangs out past one: it carries what stands on it
    for (const i of ids) if (mode[i] === Mode.Bears) {
      const p = P[i]; if (asked && p.frame >= 0) st.frameLoad[p.frame] += load[i];
      let sum = 0; for (let c = 0; c < p.on.length; c++) if (stands[p.on[c]]) sum += weight(p, c);
      if (sum) for (let c = 0; c < p.on.length; c++) if (stands[p.on[c]] && takes(p.on[c])) load[p.on[c]] += load[i] * weight(p, c) / sum;
    }
  }
  for (let f = 0; f < g.frames.length; f++) if (st.frameLoad[f] > g.frameCap[f] + EPS) st.overFrames.push(f);
  return st;
}
const weight = (p: Piece, c: number): number => p.share ? p.share[c] : p.grip?.[c]?.area ?? 1;

function bears(g: Graph, dead: Uint8Array, st: State, i: number): boolean {
  const p = g.pieces[i];
  if (p.frame >= 0) { const f = g.frames[p.frame]; if (f.ids.some((q) => dead[q]) || f.seats.some((q) => !st.stands[q])) return false; let u = 0, m = 0; for (const q of f.seats) { u = Math.max(u, st.used[q] + (f.rim?.[q]?.[0] ?? 0)); m = Math.max(m, st.past[q] + (f.rim?.[q]?.[1] ?? 0)); } if (!(u <= 1 + EPS)) return false; if (f.out) { u += f.out / SHELF; m += f.out; if (!(u <= 1 + EPS)) return false; } st.used[i] = u; st.past[i] = m; return true; }
  if (p.ground) return !p.ties || p.ties.every((q) => st.stands[q]);
  let any = false, whole = false, area = 0, u = 0, m = 0; const far = [Infinity, Infinity, Infinity, Infinity];
  for (let c = 0; c < p.on.length; c++) {
    const q = p.on[c]; if (!st.stands[q]) continue; any = true; u = Math.max(u, st.used[q] + (p.rim?.[q]?.[0] ?? 0)); m = Math.max(m, st.past[q] + (p.rim?.[q]?.[1] ?? 0));
    const h = p.grip?.[c]; if (!h) { whole = true; continue; } area += h.area; for (let e = 0; e < 4; e++) far[e] = Math.min(far[e], h.far[e]);
  }
  if (!any) return false;
  if (!whole) { // part of its foot is over nothing: that is reach too
    if (area < HOLD * 4 * p.hx * p.hz) return false;
    const lip = Math.max(...far); if (lip > 0) { u += lip / Math.max(p.over, LIP); m += lip; }
  }
  if (!(u + (p.edge ?? 0) <= 1 + EPS)) return false;
  st.used[i] = u; st.past[i] = m; return true;
}
const half = (p: Piece, s: number): number => s % 2 ? p.hz : p.hx;
/** the first piece along a side that stands in one of the ways up to `upTo`, and the clear metres to it from the middle of this one */
function reach(g: Graph, dead: Uint8Array, st: State, i: number, s: number, upTo: number, far: number): { q: number; d: number; u: number; m: number } | null {
  const P = g.pieces; let d = half(P[i], s), q = i;
  for (;;) { const r = P[q].side[s]; if (r < 0 || r === i || dead[r]) return null; if (P[r].layer !== P[i].layer) return st.stands[r] ? { q: r, d, u: st.used[r] + (P[q].rim?.[r]?.[0] ?? 0), m: st.past[r] + (P[q].rim?.[r]?.[1] ?? 0) } : null; if (st.mode[r] && st.mode[r] <= upTo) return { q: r, d, u: st.used[r], m: st.past[r] }; d += 2 * half(P[r], s); if (d > far) return null; q = r; }
}
function between(g: Graph, dead: Uint8Array, st: State, i: number, upTo: number): boolean {
  const p = g.pieces[i], found: { a: number; b: number; da: number; db: number; u: number; m: number }[] = [];
  for (const ax of [0, 1]) { const a = reach(g, dead, st, i, ax, upTo, p.span), b = a && reach(g, dead, st, i, ax + 2, upTo, p.span); if (a && b && a.d + b.d <= p.span + EPS && Math.max(a.u, b.u) + (p.edge ?? 0) <= 1 + EPS) found.push({ a: a.q, b: b.q, da: a.d, db: b.d, u: Math.max(a.u, b.u), m: Math.max(a.m, b.m) }); }
  if (!found.length) return false;
  let c = i * 4, gap = Infinity; const part = 1 / found.length;
  for (const f of found) { const w = f.da + f.db; st.by[c] = f.a; st.share[c++] = part * f.db / w; st.by[c] = f.b; st.share[c++] = part * f.da / w; gap = Math.min(gap, w); st.used[i] = Math.max(st.used[i], f.u); st.past[i] = Math.max(st.past[i], f.m); }
  st.gap[i] = gap; return true;
}
function hangs(g: Graph, dead: Uint8Array, st: State, i: number): boolean {
  const p = g.pieces[i]; let best = -1, u = 1 + EPS, m = 0; if (!(p.over > 0)) return false;
  for (let s = 0; s < 4; s++) { const r = reach(g, dead, st, i, s, Mode.Bears, p.over); if (!r) continue; const out = r.d + half(p, s), n = r.u + out / p.over; if (n + (p.edge ?? 0) <= 1 + EPS && n <= u) { best = r.q; u = n; m = r.m + out; } }
  if (best < 0) return false;
  st.by[i * 4] = best; st.share[i * 4] = 1; st.used[i] = u; st.past[i] = m; return true;
}

/** the layers that could change when these owners do: theirs, all that rests on them, and all that carries those */
export function touched(g: Graph, owners: Iterable<string>): number[] {
  const all = new Set(owners); for (const o of all) for (const q of g.near.get(o) ?? []) all.add(q);
  const out = new Set<number>(); for (const o of all) for (const i of g.owners.get(o) ?? []) out.add(g.pieces[i].layer);
  return [...out].sort((a, b) => a - b);
}

export interface Fall { state: State; /** every piece that is gone or down */ dead: Uint8Array; /** what went in each round, the blast's own losses first */ rounds: number[][] }
/**
 * A fall, followed to its end: what is crushed or left with nothing under it goes, and the rest is asked again, until nothing
 * more goes. Every round takes at least one piece, so it always ends, and it never stops early and calls that an answer.
 * `tips`: finds what would topple over its own foot (steady.ts). `only`: as for solve().
 */
export function settle(g: Graph, gone: Uint8Array, o: { tips?: (g: Graph, st: State) => number[]; from?: State; only?: readonly number[] } = {}): Fall {
  const dead = gone.slice(), rounds: number[][] = [[]]; let state = o.from ? copy(o.from) : undefined;
  dead.forEach((d, i) => { if (d) rounds[0].push(i); });
  for (;;) {
    state = solve(g, dead, state, state ? o.only : undefined);
    const go = new Set<number>(state.over);
    for (const f of state.overFrames) for (const i of g.frames[f].ids) go.add(i);
    for (const l of o.only ?? g.layers.keys()) for (const i of g.layers[l]) if (!state.stands[i] && !dead[i]) go.add(i);
    if (!go.size && o.tips) for (const i of o.tips(g, state)) go.add(i);
    const now = [...go].filter((i) => !dead[i]); if (!now.length) return { state, dead, rounds };
    for (const i of now) dead[i] = 1; rounds.push(now);
  }
}
