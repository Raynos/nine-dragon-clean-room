// The wind on a bridge: does it tip its piers over? Every pier is asked about all that the wind pushes at that place, its own legs,
// the deck and the houses on it, against the weight that comes down there without a crowd. Both ways: across the line and along it.
//
// A deck may hold the head of a pier that cannot hold itself, but only by a sum of its own. Across the line it is a beam lying on
// its side, from one place that holds to the next: a short wide one can, 400 m of 8 m wide cannot. Along the line it props all its
// piers against the rock or the wall at its end. What a pier passes on is not lost: it pushes what it stands on, a deck lower down or a house.
import { BOLT, DECKS, EARTH, MATS, SPARE, TIE, TIP, WIND } from '../fall/materials';
import { solve, type Graph } from '../fall/graph';
import type { Rakers, Span } from './plan';

/** one pier, or a set of leaning legs, as the wind sees it. Pairs are [across the line, along it] */
export interface Stood {
  /** metres along the deck */ at: number; y0: number; y1: number;
  /** metres of it that face the wind that blows that way */ face: [number, number];
  /** half the width it stands on, that way */ arm: [number, number];
  /** m² of one side of its foot */ sole: [number, number];
  /** the piece, or the frame, that carries all of it */ piece?: number; frame?: number;
  /** what it stands on: the ground's strength under it (t/m²), or pieces */ bed: number; on: number[];
  /** t that each side of it may be pulled up with: bolts, or walls it is cast to */ tied: number;
  name: string;
}
export interface End { /** t it takes along the line, and across it; `free`: it holds nothing */ along: number; across: number; free: boolean }
export interface Line { s: Span; ids: readonly number[]; a: readonly [number, number]; ux: number; uz: number; len: number; deep: number; y: (t: number) => number; stood: Stood[]; ends: [End, End] }

/** how much of a row of legs the wind sees: those behind each other count once */
export function seen(legs: readonly number[], wide: number): number { let sum = 0, end = -Infinity; for (const v of [...legs].sort((a, b) => a - b)) { sum += Math.max(0, v + wide / 2 - Math.max(end, v - wide / 2)); end = Math.max(end, v + wide / 2); } return sum; }
/** t of the bays that stand right under this one, itself too: what a post cast to its walls would have to lift */
export function rooted(g: Pick<Graph, 'pieces'>, q: number): number { let sum = 0; for (let i: number | undefined = q; i !== undefined && g.pieces[i]?.kind === 'bay'; i = g.pieces[i].on[0]) sum += g.pieces[i].dead; return sum; }

/** what the wind does to a deck at one place, or over a length of it */
interface Push { t0: number; t1: number; /** t, and tonne-metres about the deck's own height */ f: number; m: number }

export function blown(g: Graph, lines: readonly Line[], hostDeck: (owner: string) => string | null, bad: (what: string, rule: 'tips' | 'ground' | 'load', why: string) => void): void {
  if (!lines.some((l) => l.stood.length)) return;
  const P = g.pieces, still = solve({ ...g, pieces: P.map((p) => ({ ...p, live: 0 })) }, new Uint8Array(P.length)), pushes = new Map<string, [Push[], Push[]]>(lines.map((l) => [l.s.id, [[], []]])), index = new Map<number, string>(); for (const l of lines) for (const i of l.ids) index.set(i, l.s.id);
  // houses on decks, a storey at a time
  const rows = new Map<string, { l: Line; ids: number[] }>(), by = new Map(lines.map((l) => [l.s.id, l])), of = new Map<string, Line | null>();
  P.forEach((p, i) => { if (p.kind !== 'bay') return; let l = of.get(p.owner); if (l === undefined) of.set(p.owner, l = by.get(hostDeck(p.owner) ?? '') ?? null); if (!l) return; const k = `${p.owner}/${p.s}`, r = rows.get(k); if (r) r.ids.push(i); else rows.set(k, { l, ids: [i] }); });
  for (const { l, ids } of rows.values()) {
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity; for (const i of ids) { const p = P[i], c = Math.cos(p.yaw), s = Math.sin(p.yaw); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = p.x + a * p.hx * c + b * p.hz * s - l.a[0], z = p.z - a * p.hx * s + b * p.hz * c - l.a[1], u = x * l.ux + z * l.uz, v = z * l.ux - x * l.uz; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } }
    const p = P[ids[0]], mid = Math.max(0, Math.min(l.len, (u0 + u1) / 2)), up = p.y - l.y(mid); for (const [ax, w] of [u1 - u0, v1 - v0].entries()) { const f = WIND * w * 2 * p.hy; pushes.get(l.s.id)![ax].push({ t0: Math.max(0, u0), t1: Math.min(l.len, u1), f, m: f * up }); }
  }
  // the highest decks first: what their piers pass on comes down on those below
  for (const l of [...lines].reverse()) {
    if (!l.stood.length) continue; const name = l.s.id, mine = pushes.get(name)!, m = MATS[l.s.mat]; mine[0].push({ t0: 0, t1: l.len, f: WIND * l.deep * l.len, m: 0 }); mine[1].push({ t0: 0, t1: l.len, f: WIND * l.deep * l.s.wide, m: 0 });
    const sorted = [...l.stood].sort((a, b) => a.at - b.at), take = DECKS[l.s.mat](l.s.wide) * l.deep;
    for (const ax of [0, 1] as const) {
      // what each pier has to hold by itself
      const all = sorted.flatMap((v, i) => {
        const from = i ? (sorted[i - 1].at + v.at) / 2 : l.ends[0].free ? 0 : v.at / 2, to = i < sorted.length - 1 ? (sorted[i + 1].at + v.at) / 2 : l.ends[1].free ? l.len : (v.at + l.len) / 2, high = v.y1 - v.y0; let f = 0, m0 = 0;
        for (const p of mine[ax]) { const part = p.t1 - p.t0 < 1e-6 ? (p.t0 >= from && p.t0 < to ? 1 : 0) : Math.max(0, Math.min(p.t1, to) - Math.max(p.t0, from)) / (p.t1 - p.t0); f += p.f * part; m0 += p.m * part; }
        const own = WIND * v.face[ax] * high, weight = v.piece !== undefined ? still.load[v.piece] : still.frameLoad[v.frame!]; // (no weight: it does not stand at all, which is said elsewhere)
        return weight > 0 ? [{ v, high, weight, force: f + own, turn: own * high / 2 + f * (high + l.deep / 2) + m0, hold: (weight + 2 * v.tied) * v.arm[ax] }] : [];
      });
      // the deck takes what it can to its ends first: along the line to the one it is pushed against, across it as a beam, if it is short for its
      // width. Any way of sharing out the wind in which everything holds will do
      const prop = Math.max(l.ends[0].along, l.ends[1].along), most = ax ? prop : l.ends.some((e) => e.free) || l.len / l.s.wide > m.thin ? 0 : Math.min(take * (all.length > 1 ? 8 : 4) / l.len, 2 * Math.min(l.ends[0].across, l.ends[1].across));
      if (all.length && most > 0) {
        const part = Math.min(1, most / (TIP * all.reduce((a, q) => a + q.turn / q.high, 0)));
        if (all.every((q) => TIP * q.turn * (1 - part) <= q.hold + 1e-6)) for (const q of all) { q.force = Math.max(0, q.force - part * q.turn / q.high); q.turn *= 1 - part; }
      }
      /** t that the deck would have to hold each head with */
      const lack: { v: Stood; by: number; turn: number; hold: number }[] = [];
      for (const { v, high, weight, force: whole, turn, hold } of all) {
        const short = (TIP * turn - hold) / high; if (short > 1e-6) lack.push({ v, by: short, turn, hold });
        // what is left of it at the foot turns what it stands on. A pier that is held at its head brings no more down than it could hold itself,
        // and what the deck takes there goes to where the deck is held, not down the pier
        const down = Math.min(turn, short > 0 ? hold / TIP : Infinity), force = whole - Math.max(0, short) / TIP; pass(v, l, ax, force, down);
        if (v.on.length || !Number.isFinite(v.bed)) continue; // and the ground under the side that is pressed
        const press = v.sole[ax] ? (weight / 2 + down / (2 * v.arm[ax])) / v.sole[ax] : 0; if (press > v.bed * 1.25) bad(name, 'ground', `${v.name} presses ${press.toFixed(0)} t/m² on its edge in a typhoon, over ${(v.bed * 1.25).toFixed(0)} for that ground`);
        if (v.frame !== undefined && (weight / 2 + down / (2 * v.arm[ax])) * TIP > g.frames[v.frame].max / 2) bad(name, 'load', `the legs of ${v.name} on the side away from a typhoon carry ${(weight / 2 + down / (2 * v.arm[ax])).toFixed(0)} t, over ${(g.frames[v.frame].max / 2 / TIP).toFixed(0)}`);
      }
      if (!lack.length) continue; const worst = lack.reduce((a, b) => (b.by > a.by ? b : a)), what = `a typhoon tips ${worst.v.name} over ${ax ? 'along' : 'across'} the line: ${worst.turn.toFixed(0)} tonne-metres, and with ${TIP} times to spare its weight holds ${(worst.hold / TIP).toFixed(0)}`;
      if (ax) { const sum = lack.reduce((a, b) => a + b.by, 0); if (sum > prop) bad(name, 'tips', `${what}. The deck would have to prop its piers with ${sum.toFixed(0)} t, and its ends take ${prop.toFixed(0)}`); continue; }
      // from one place that holds to the next
      const weak = new Set(lack.map((q) => q.v)), holds = [...(l.ends[0].free ? [] : [{ at: 0, take: l.ends[0].across }]), ...sorted.filter((v) => !weak.has(v)).map((v) => ({ at: v.at, take: Infinity })), ...(l.ends[1].free ? [] : [{ at: l.len, take: l.ends[1].across }])];
      for (const q of lack) {
        const a = holds.filter((h) => h.at < q.v.at).pop(), b = holds.find((h) => h.at > q.v.at); if (!a || !b) { bad(name, 'tips', `${what}. Nothing at the end of the deck holds its head`); break; }
        const span = b.at - a.at, run = lack.filter((r) => r.v.at > a.at && r.v.at < b.at), sum = run.reduce((v, r) => v + r.by, 0), bend = sum * span / (run.length > 1 ? 8 : 4);
        if (span / l.s.wide > m.thin || bend > take || sum / 2 > Math.min(a.take, b.take)) { bad(name, 'tips', `${what}. ${span / l.s.wide > m.thin ? `The deck is too slender to hold its head: ${span.toFixed(0)} m long from one place that holds to the next, and ${l.s.wide} m wide` : bend > take ? `On its side the deck takes ${take.toFixed(0)} tonne-metres of the ${bend.toFixed(0)} it would have to` : `The ends of the deck would have to hold ${(sum / 2).toFixed(0)} t, and take ${Math.min(a.take, b.take).toFixed(0)}`}. Set its legs wider or make them heavier`); break; }
      }
    }
  }

  function pass(v: Stood, l: Line, ax: 0 | 1, force: number, turn: number): void {
    const q = v.on[0]; if (q === undefined) return; const deck = index.get(q), nx = ax ? l.ux : -l.uz, nz = ax ? l.uz : l.ux, x = l.a[0] + l.ux * v.at, z = l.a[1] + l.uz * v.at;
    if (deck) { const d = by.get(deck)!, t = Math.max(0, Math.min(d.len, (x - d.a[0]) * d.ux + (z - d.a[1]) * d.uz)), m = turn + force * (v.y0 - d.y(t)); for (const k of [0, 1] as const) { const part = Math.abs(k ? nx * d.ux + nz * d.uz : nz * d.ux - nx * d.uz); pushes.get(deck)![k].push({ t0: t, t1: t, f: force * part, m: m * part }); } return; }
    if (P[q].kind !== 'bay' || !(force > 0)) return; const y = v.y0 + turn / force; // both ways, for the wind blows from either side
    for (const e of [1, -1]) g.pulls.push({ on: q, ...(v.frame !== undefined ? { frame: v.frame } : { frame: -1, by: v.piece! }), x: nx * force * e, z: nz * force * e, y });
  }
}

/** the end of a deck: against rock or earth, or let into a wall */
export function endOf(g: Graph, s: Span, deep: number, on: readonly number[], bed: number, free: boolean): End {
  if (free) return { along: 0, across: 0, free }; if (!on.length) return { along: bed * s.wide * deep / SPARE, across: bed >= EARTH.rock.bed ? BOLT.leg : BOLT.leg * bed / EARTH.rock.bed, free };
  const p = g.pieces[on[0]], take = TIE * 4 * p.hx * p.hz * 3 / SPARE; return { along: take, across: take, free };
}
/** a set of leaning legs, seen as one pier as wide as its feet stand apart */
export function leaning(r: Rakers, l: Line, heads: readonly number[], y0: number, y1: number, frame: number, o: Pick<Stood, 'bed' | 'on' | 'tied'>): Stood {
  const u = r.legs.map((q) => (q.foot[0] - l.a[0]) * l.ux + (q.foot[1] - l.a[1]) * l.uz), v = r.legs.map((q) => (q.foot[1] - l.a[1]) * l.ux - (q.foot[0] - l.a[0]) * l.uz), half = (a: number[]): number => (Math.max(...a) - Math.min(...a) + r.wide) / 2;
  return { at: heads.reduce((a, b) => a + b, 0) / heads.length, y0, y1, face: [seen(u, r.wide), seen(v, r.wide)], arm: [half(v), half(u)], sole: [0, 0], frame, name: r.id, ...o };
}
