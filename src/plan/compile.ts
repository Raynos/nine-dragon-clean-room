// The plan, made into pieces that each name what holds them up, and refused with a reason when it would not stand.
import { ARCH, ARCHES, BANK, BOLT, CONCRETE, DECKS, EARTH, MATS, NEEDLE, PILLAR, POST, PUNCH, RAKE, ROCK, SPARE, STREET, TIE, type Earth, type Mat } from '../fall/materials';
import { above, LIP, Mode, solve, type Graph, type Grip, type Piece } from '../fall/graph';
import { corners as cornersOf, edges, hull, nearest, overlap, within, type Foot, type P2 } from '../fall/shape';
import { steady } from '../fall/steady';
import { blown, endOf, leaning, rooted, seen, type Bow, type End, type Stood } from './blown';
import { cliffs, type Host } from './cliff';
import type { Arch, Building, Hall, Piers, Plan, Rakers, Span, Spring } from './plan';
import { firm, sane } from './sane';

export type Rule = 'number' | 'name' | 'rest' | 'circle' | 'size' | 'cube' | 'street' | 'door' | 'lift' | 'end' | 'steep' | 'earth' | 'shared' | 'air' | 'reach' | 'load' | 'bend' | 'post' | 'tips' | 'slim' | 'ground' | 'arch' | 'lean' | 'hall' | 'shelf' | 'wall' | 'brow';
export interface Fault { what: string; rule: Rule; why: string }
export interface Made { graph: Graph; faults: Fault[] }
/** `keep`: a refused plan is made all the same, and a building may rest on 'air:<metres>', so that a developer's blast test can
 *  drop it. Its graph is marked `refused`, and forGame() will not take it */
export interface Options { keep?: boolean }

/** the only way into the game: a plan that stands, or an error that says why not */
export function forGame(plan: Plan): Graph {
  const { graph, faults } = compile(plan);
  if (faults.length || graph.refused) throw new Error(`the plan does not stand:\n${faults.map((f) => `${f.what}: ${f.why}`).join('\n')}`);
  return graph;
}

interface Built { b: Building; m: Mat; base: number; storey: number; n: number; /** storeys under its first, where its floors climb round */ low: number; top: number; ni: number; nk: number; at: (i: number, k: number, s: number) => number; cells: Foot[] }
interface Laid { s: Span; ids: number[]; cuts: number[]; a: P2; ux: number; uz: number; len: number; deep: number; y: (t: number) => number; piers: { at: number; id: number; tall: number; foot: Foot }[]; stood: Stood[]; ends: [End, End] }
interface Arched { a: Arch; ids: number[]; from: P2; ux: number; uz: number; len: number; y: (t: number) => number }
/** a hall: the blocks of its roof, and the solid rock round them */
interface Cut { h: Hall; ceiling: number; roof: number[]; rim: number[]; cells: Foot[]; area: number }
interface Plot { ni: number; nk: number; cells: Foot[]; wrap: boolean; spread: number }
const TALL = 3.5, BAY = 5, DECK = 5, ROOF = 8;
/** more bays than this in one house, or blocks in one hall, or piers under one deck, are a slip of the pen, and would take all the memory there is */
const MOST = { bays: 60000, piers: 400 };
/** a street on the ground may be filled up this far (m): along its middle, and at its edges on a slope */
const FILL = { middle: 1.5, edge: 2.5 };
/** ground samples are at most this far apart, so that no gully hides between them */
const FEEL = 2.5;

export function compile(given: Plan, o: Options = {}): Made {
  const faults: Fault[] = [], bad = (what: string, rule: Rule, why: string): void => { faults.push({ what, rule, why }); };
  const pieces: Piece[] = [], raw: { ids: number[]; needs: Set<number> }[] = [], graph: Graph = { pieces, layers: [], frames: [], cap: new Float32Array(0), frameCap: new Float32Array(0), levels: new Map(), owners: new Map(), near: new Map(), storeys: [], sunk: new Map(), pulls: [], refused: false };
  if (!sane(given, bad)) return { graph: { ...graph, refused: true }, faults };
  const plan = firm(given, bad);

  const built = new Map<string, Built>(), laid = new Map<string, Laid>(), rows: { y: number; ids: number[] }[] = [], pushes: { i: number; on: number; by: number }[] = [], shoves: { frame: number; q: number; x: number; z: number; y: number; by: number }[] = [];
  const layer = (): number => raw.push({ ids: [], needs: new Set() }) - 1;
  const add = (p: Omit<Piece, 'on' | 'side' | 'frame'>): number => { const n = pieces.push({ ...p, on: [], side: [-1, -1, -1, -1], frame: -1 }) - 1; raw[p.layer].ids.push(n); return n; };
  const rests = (i: number, on: { q: number; grip: Grip | null }[]): void => { const p = pieces[i]; for (const { q, grip } of on) { p.on.push(q); if (grip || p.grip) (p.grip ??= p.on.slice(1).map(() => null))[p.on.length - 1] = grip; raw[p.layer].needs.add(pieces[q].layer); if (p.frame < 0) { const r = rimOf(p, q); if (r) (p.rim ??= {})[q] = r; } } };
  /** how far a foot stands past the strip that holds a deck, as a share of what that deck reaches, and in metres */
  function rimOf(f: Foot, q: number): [u: number, m: number] | null { const z = pieces[q].zone; if (!z) return null; let past = 0; for (const [x, y] of overlap(f, pieces[q])?.on ?? cornersOf(f)) { const c = x * z.ax + y * z.az; past = Math.max(past, c - z.hi, z.lo - c); } return past > 1e-6 ? [past / Math.max(MATS[pieces[q].mat].over, LIP), past] : null; }
  /** what the earth is at this very place, or null in the air or in a hall */
  const earthAt = (x: number, y: number, z: number): Earth | null => { let low = plan.ground(x, z); if (y > low + .01 || cuts.some((c) => y > c.h.floor && y < c.ceiling && c.cells.some((q) => within(q, [x, z])))) return null; const all = plan.earth?.(x, z); if (!all) return 'rock'; for (const l of all) { low -= l.deep; if (y >= low) return l.is; } return all[all.length - 1].is; };
  /** all that pulls or pushes sideways on one bay */
  const tugs = new Map<number, { t: number; who: Set<string> }>(), tug = (q: number, t: number, who: string): void => { const e = tugs.get(q) ?? tugs.set(q, { t: 0, who: new Set() }).get(q)!; e.t += t; e.who.add(who); };
  /** which of these pieces lie under a foot, and how much of it */
  const under = (f: Foot, ids: Iterable<number>): { q: number; grip: Grip | null }[] => { const out: { q: number; grip: Grip | null }[] = []; for (const q of ids) { const g = overlap(f, pieces[q]); if (g && g.area > .05) out.push({ q, grip: g.far.every((v) => v < 1e-6) && g.area > (1 - 1e-6) * 4 * f.hx * f.hz ? null : { area: g.area, far: g.far, on: g.on } }); } return out; };
  /** is all of a foot on these? A single leg may not have so much as a corner in the air */
  const whole = (f: Foot, got: { grip: Grip | null }[]): boolean => got.some((q) => !q.grip) || got.reduce((v, q) => v + q.grip!.area, 0) > .999 * 4 * f.hx * f.hz;
  const topOf = (q: number): number => pieces[q].y + pieces[q].hy;
  const storeyOf = (h: Built, s: number): number[] => { const out: number[] = []; for (let k = 0; k < h.nk; k++) for (let i = 0; i < h.ni; i++) { const q = h.at(i, k, s); if (q >= 0) out.push(q); } return out; };
  const bed = (x: number, z: number, dug: number, wide: number): number => { // the weakest of what is under a foot, which spreads its load one in two as it goes down
    let top = -dug, least = Infinity; for (const l of plan.earth?.(x, z) ?? [{ is: 'rock' as const, deep: Infinity }]) { const low = top + l.deep; if (low > 0) { const d = Math.max(0, top); if (d > 2 * wide) break; least = Math.min(least, EARTH[l.is].bed * (1 + d / wide) ** 2); } top = low; } return least; };
  const isRock = (x: number, z: number): boolean => (plan.earth?.(x, z)[0].is ?? 'rock') === 'rock';

  // ---- streets on the ground: the only heights anybody writes
  const levelOf = (id: string): number | null => {
    const s = plan.streets.find((q) => q.id === id); if (!s) return null;
    const pit = cuts.find((c) => `hall:${c.h.id}` === s.on); if (pit) return pit.h.floor;
    if (s.on === 'ground') return s.line.reduce((a, [x, z, y]) => a + (y ?? plan.ground(x, z)), 0) / s.line.length;
    return hostOf(s.on)?.y ?? null;
  };
  /** what a roof, a floor, a deck or a shelf offers to stand on */
  function hostOf(on: string): Host | null {
    if (on.includes(' + ')) { const all = on.split(' + ').map(hostOf); return all.some((h) => !h || Math.abs(h.y - all[0]!.y) > .1) ? null : { y: Math.max(...all.map((h) => h!.y)), ids: all.flatMap((h) => h!.ids), uneven: all.some((h) => h!.uneven) }; }
    const m = /^(roof|floor|span|shelf):([^@]+)(?:@(\d+))?$/.exec(on); if (!m) return null;
    if (m[1] === 'span') { const d = laid.get(m[2]); return d ? { y: d.y(d.len / 2), ids: d.ids, uneven: Math.abs(d.y(d.len) - d.y(0)) > .3 } : null; }
    if (m[1] === 'shelf') { const q = cliff.shelves.get(m[2]); return q ? { y: q.y, ids: q.ids, uneven: false } : null; }
    const h = built.get(m[2]); if (!h) return null; const s = m[1] === 'roof' ? h.n : Number(m[3]); return s >= 1 && s <= h.n ? { y: h.base + s * h.storey, ids: storeyOf(h, s - 1), uneven: h.low > 0 } : null;
  }
  const cliff = cliffs({
    plan, graph, pieces, bad, layer, add, rests, isRock, bed, hostOf, tug, rimOf, rockAt: (x, y, z) => earthAt(x, y, z) === 'rock',
    beneath: (on, f) => {
      const m = /^floor:([^@]+)@(\d+)$/.exec(on), h = m && built.get(m[1]), ids = m ? h && Number(m[2]) < h.n ? storeyOf(h, Number(m[2])) : null : hostOf(on)?.ids; if (!ids) return null;
      const got = under(f, ids); return { on: got, y: Math.min(...got.map((q) => pieces[q.q].y - pieces[q.q].hy)) };
    }, tie: (i, to) => { (pieces[i].ties ??= []).includes(to) || pieces[i].ties!.push(to); raw[home[i] ?? pieces[i].layer].needs.add(home[to] ?? pieces[to].layer); },
    footing: (on, f, who, wide = 2) => {
      if (on === 'ground') { const y = Math.min(...under5(f)), roof = rockUnder(f, y + .1); return { y, on: roof.length ? roof.map((q) => q.q) : [add({ id: `${who}/seat ${f.x.toFixed(1)},${f.z.toFixed(1)}`, kind: 'post', owner: who, mat: 'concrete', layer: layer(), x: f.x, y: y - 1, z: f.z, hx: f.hx + wide / 2, hy: 1, hz: f.hz + wide / 2, yaw: f.yaw, tilt: 0, dead: CONCRETE * 2 * (2 * f.hx + wide) * (2 * f.hz + wide), live: 0, max: Infinity, span: 0, over: 0, ground: true, bed: bed(f.x, f.z, 0, 2 * f.hx + wide), i: 0, k: 0, s: 0 })] }; }
      const h = hostOf(on), got = h ? under(f, h.ids) : []; if (!h || !whole(f, got)) return null; return { y: h.uneven ? Math.max(...got.map((q) => topOf(q.q))) : h.y, on: got.map((q) => q.q) };
    },
    grab: (end, to) => { const [id, st] = end.split('@'), h = built.get(id), f = st === 'roof' ? h?.n ?? 0 : Number(st); if (!h || !(f >= 0 && f <= h.n && f === Math.floor(f))) return null; let best = -1, d = Infinity; for (const q of storeyOf(h, Math.max(0, f - 1))) { const v = Math.hypot(pieces[q].x - to[0], pieces[q].z - to[1]); if (v < d) { d = v; best = q; } } return best < 0 ? null : { x: pieces[best].x, z: pieces[best].z, y: f ? topOf(best) : h.base, q: best }; },
    ceiling: (id, at) => { const c = cuts.find((q) => q.h.id === id), q = c?.roof.find((r) => within(pieces[r], at)); return c && q !== undefined ? { y: c.ceiling, q } : null; },
  });
  /** the layer each piece was made in, once they have been put in order */
  let home: number[] = [];
  for (const w of plan.walls ?? []) cliff.wall(w);

  const arched = new Map<string, Arched>(), bows: Bow[] = [], pierRows = (s: Span): Piers[] => s.piers ? [s.piers].flat() : [];
  // ---- halls in the rock, the lowest first. What stands over one stands on its roof
  const cuts: Cut[] = [], halls = (plan.halls ?? []).filter((h) => h.foot || h.round).map((h) => ({ h, foot: h.foot ? { x: (h.foot[0] + h.foot[2]) / 2, z: (h.foot[1] + h.foot[3]) / 2, hx: (h.foot[2] - h.foot[0]) / 2, hz: (h.foot[3] - h.foot[1]) / 2, yaw: 0 } : { x: h.round!.mid[0], z: h.round!.mid[1], hx: h.round!.r, hz: h.round!.r, yaw: 0 } }));
  const dugIn = halls.length ? plan.buildings.flatMap((b) => { const g = b.on === 'ground' ? plotOf(b) : ''; return typeof g === 'string' ? [] : [{ cells: g.cells, base: Math.min(...g.cells.flatMap(under5)) }]; }) : [];
  for (const h of [...(plan.halls ?? [])].sort((a, b) => a.floor - b.floor)) dig(h);

  // ---- buildings, shelves, masts and spans, each after what it stands on
  const waiting = new Map<string, { needs: string[]; make: () => void }>(), hold = (on: string): string[] => on.split(' + ').map((o) => holder(o)), holder = (on: string): string => /^(?:roof|floor|span|pier|shelf):([^@]+)/.exec(on)?.[1] ?? (/^arch:(.+)$/.exec(on) ? plan.arches?.find((a) => `arch:${a.id}` === on)?.under ?? '' : '');
  for (const b of plan.buildings) { const st = b.meets ? plan.streets.find((s) => s.id === b.meets) : undefined; waiting.set(b.id, { needs: [...hold(b.on), ...st ? hold(st.on).filter((q) => q !== b.id) : []], make: () => found(b) }); }
  for (const s of plan.shelves ?? []) waiting.set(s.id, { needs: hold(s.on ?? ''), make: () => cliff.shelf(s) });
  for (const m of plan.masts ?? []) waiting.set(m.id, { needs: hold(m.on), make: () => cliff.mast(m) });
  for (const s of plan.spans) waiting.set(s.id, { needs: [...[s.from, s.to].flatMap((e) => /^(shelf|span):/.test(e) ? hold(e) : e.split('@')[0]), ...pierRows(s).flatMap((r) => hold(r.on)), ...(plan.rakers ?? []).filter((r) => r.under === s.id).flatMap((r) => hold(r.on)), ...(plan.arches ?? []).filter((a) => a.under === s.id).flatMap((a) => a.feet.flatMap((f) => Array.isArray(f) ? '' : hold(f.on)))].filter((q) => q !== s.id), make: () => lay(s) });
  for (let moved = true; moved;) { moved = false; for (const [id, w] of waiting) if (!w.needs.some((q) => waiting.has(q))) { waiting.delete(id); w.make(); moved = true; } }
  if (waiting.size) bad([...waiting.keys()][0], 'circle', `holds itself up in a circle: ${[...waiting].map(([id, w]) => `${id} on ${w.needs.filter((q) => waiting.has(q)).join(' and ')}`).join(', ')}`);
  for (const c of plan.cables ?? []) cliff.cable(c); for (const h of plan.hung ?? []) cliff.hang(h); for (const p of plan.pods ?? []) cliff.pod(p); cliff.stout();

  function found(b: Building): void {
    const air = o.keep && b.on.startsWith('air:') ? Number(b.on.slice(4)) : null, host = hostOf(b.on), hall = cuts.find((c) => `hall:${c.h.id}` === b.on);
    if (air !== null) bad(b.id, 'rest', `rests on '${b.on}': that is no ground, roof or floor`);
    else if (!host && !hall && b.on !== 'ground') return bad(b.id, 'rest', hold(b.on)[0] || b.on.startsWith('hall:') ? `stands on ${b.on}, which is not there` : `rests on '${b.on}': that is no ground, roof or floor`);
    raise(b, host, air, hall);
  }
  function raise(b: Building, host: Host | null, air: number | null, hall?: Cut): void {
    const m = MATS[b.mat], plot = plotOf(b); if (typeof plot === 'string') return bad(b.id, 'size', plot); const { ni, nk, cells, wrap, spread } = plot;
    const big = Math.max(...cells.map((f) => 2 * Math.max(f.hx, f.hz))), small = Math.min(...cells.map((f) => 2 * Math.min(f.hx, f.hz)));
    if (big > m.bay + .01 || small < 1.5) return bad(b.id, 'size', `bays from ${small.toFixed(1)} to ${big.toFixed(1)} m: a ${b.mat} floor crosses 1.5 to ${m.bay} m by itself`);
    let low = Infinity, high = -Infinity; const feel: number[] = [];
    if (!host && air === null) for (const f of cells) { const g = hall ? [hall.h.floor] : under5(f); low = Math.min(low, ...g); high = Math.max(high, ...g); feel.push(Math.min(...g)); }
    const tops = host?.uneven ? cells.flatMap((f) => under(f, host.ids).map(({ q }) => topOf(q))) : []; if (tops.length && Math.max(...tops) - Math.min(...tops) > .4) return bad(b.id, 'rest', `stands on ${b.on}, which climbs ${(Math.max(...tops) - Math.min(...tops)).toFixed(1)} m under it`);
    const base = air ?? (tops.length ? Math.max(...tops) : host?.y) ?? low; let n = b.storeys ?? 0, storey = b.storey ?? TALL;
    if (b.meets) { // the roof is where that street is: the storeys are worked out from it
      const st = plan.streets.find((s) => s.id === b.meets), y = levelOf(b.meets) ?? st?.line[0][2] ?? null;
      if (y === null) return bad(b.id, 'rest', `its roof should meet ${b.meets}, which has no height yet`);
      n = Math.round((y - base) / storey); if (n < 1) return bad(b.id, 'size', `no room under ${b.meets}`); storey = (y - base) / n;
    }
    if (!(n >= 1) || n !== Math.floor(n)) return bad(b.id, 'size', `${n} storeys`);
    if (storey < 2.8 || storey > 6) return bad(b.id, 'size', `storeys of ${storey.toFixed(2)} m: they are 2.8 to 6`);
    const climb = b.ring?.climb ?? 0, turn = Math.round(climb / storey); if (climb && (climb < 0 || turn < 1 || Math.abs(climb - turn * storey) > .01 || climb / ni > storey / 2 || climb > .3 * 2 * Math.PI * b.ring!.in)) return bad(b.id, 'steep', `climbs ${climb} m a turn: whole storeys of ${storey.toFixed(2)}, and no steeper than 3 in 10 round its inside`);
    if (high - low > n * storey) bad(b.id, 'earth', 'buried in the hill');
    if (hall && (n * storey > hall.h.high - .2 || cells.some((f) => cornersOf(f).some((q) => !hall.cells.some((c) => within(c, q, .01)))))) return bad(b.id, 'hall', `does not fit in ${hall.h.id}`);
    if (b.sunk && (host || cells.some((f) => !isRock(f.x, f.z)))) bad(b.id, 'earth', 'its foot is sunk into something that is not rock. Nothing else holds a pull');
    const at = new Map<number, number>(), key = (i: number, k: number, s: number): number => (s * 1000 + k) * 1000 + i, idx = (i: number, k: number, s: number): number => { if (wrap && !turn) i = (i + ni) % ni; return i < 0 || k < 0 || i >= ni || k >= nk ? -1 : at.get(key(i, k, s)) ?? -1; };
    const gone = (i: number, k: number, s: number): boolean => (b.voids ?? []).some((v) => i >= v.bays[0] && i < v.bays[2] && k >= v.bays[1] && k < v.bays[3] && s >= v.from && s < v.to), roof = host?.ids ?? null;
    for (let s = -turn; s < n; s++) {
      const l = layer(), row = raw[l].ids;
      for (let k = 0; k < nk; k++) for (let i = 0; i < ni; i++) {
        // where its floors climb, more storeys stand under each bay than under the last, and the lowest is as tall as the step asks
        const up = climb * i / ni, first = -Math.floor(up / storey + 1e-9); if (s < first || gone(i, k, s)) continue; const more = s === first ? up + first * storey : 0, times = 1 + more / storey;
        const f = cells[k * ni + i], { hx, hz, yaw } = f, area = 4 * hx * hz, earth = s === first && !host && air === null, roofed = earth ? rockUnder(f, base) : [], solid = earth && !roofed.length;
        const p = add({ id: `${b.id}/${s}/${i},${k}`, kind: 'bay', owner: b.id, mat: b.mat, layer: l, x: f.x, y: base + up + (s + .5) * storey - more / 2, z: f.z, hx, hy: (storey + more) / 2, hz, yaw, tilt: 0, dead: m.dead * area * times, live: m.live * area, max: m.max * area, span: m.span, over: m.over, ground: solid, bed: solid ? bed(f.x, f.z, feel[k * ni + i] - base, spread) : 0, i, k, s });
        at.set(key(i, k, s), p);
        if (s > first) { const q = idx(i, k, s - 1); if (q >= 0) rests(p, [{ q, grip: null }]); } else rests(p, roof ? under(f, roof) : roofed);
      }
      for (const p of row) { const { i, k } = pieces[p]; pieces[p].side = [idx(i + 1, k, s), idx(i, k + 1, s), idx(i - 1, k, s), idx(i, k - 1, s)]; }
      rows.push({ y: base + s * storey, ids: row });
    }
    if (b.sunk) graph.sunk.set(b.id, b.sunk);
    built.set(b.id, { b, m, base, storey, n, low: turn, top: base + n * storey, ni, nk, at: idx, cells });
  }
  /** a building's bays, or what is wrong with its outline */
  function plotOf(b: Building): Plot | string {
    const want = b.bay ?? BAY, cells: Foot[] = []; if (!b.foot === !b.ring) return 'it needs a foot or a ring, and only one of them';
    if (b.ring) {
      const { mid, in: r0, out: r1, around: ni } = b.ring; if (!(r0 >= 0 && r1 > r0 && ni >= 6 && ni === Math.floor(ni))) return 'its ring makes no sense';
      const nk = Math.max(1, Math.round((r1 - r0) / want)); if (ni * nk * (b.storeys ?? 1) > MOST.bays) return `it has ${ni * nk} bays on ${b.storeys ?? 1} storeys: over ${MOST.bays} in all`; const hz = (r1 - r0) / nk / 2;
      for (let k = 0; k < nk; k++) for (let i = 0; i < ni; i++) { const r = r0 + (2 * k + 1) * hz, a = -2 * Math.PI * (i + .5) / ni; cells.push({ x: mid[0] + r * Math.cos(a), z: mid[1] + r * Math.sin(a), hx: Math.PI * r / ni, hz, yaw: Math.PI / 2 - a }); }
      return { ni, nk, cells, wrap: true, spread: r1 - r0 };
    }
    const [x0, z0, x1, z1] = b.foot!, w = x1 - x0, d = z1 - z0; if (!(w > 0 && d > 0)) return 'its foot is the wrong way round';
    const ni = Math.max(1, Math.round(w / want)), nk = Math.max(1, Math.round(d / want)); if (ni * nk * (b.storeys ?? 1) > MOST.bays) return `it has ${ni * nk} bays on ${b.storeys ?? 1} storeys: over ${MOST.bays} in all`; const hx = w / ni / 2, hz = d / nk / 2, yaw = (b.turn ?? 0) * Math.PI / 180, c = Math.cos(yaw), q = Math.sin(yaw), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    for (let k = 0; k < nk; k++) for (let i = 0; i < ni; i++) { const u = (2 * i + 1) * hx - w / 2, v = (2 * k + 1) * hz - d / 2; cells.push({ x: mx + u * c + v * q, z: mz - u * q + v * c, hx, hz, yaw }); }
    return { ni, nk, cells, wrap: false, spread: Math.min(w, d) };
  }

  /** the roof of the hall under a foot, if there is one: then the foot stands on that, not on solid ground */
  function rockUnder(f: Foot, y: number): { q: number; grip: Grip | null }[] {
    for (const c of [...cuts].reverse()) if (c.ceiling < y && c.roof.some((q) => overlap(f, pieces[q]))) return under(f, [...c.roof, ...c.rim]);
    return [];
  }
  /** a hall: its roof is pieces like any other, as thick as the rock over it, and spans no further than it is thick */
  function dig(h: Hall): void {
    if (!h.foot === !h.round) return bad(h.id, 'size', 'it needs a foot or a round, and only one of them');
    const box = h.foot ?? [h.round!.mid[0] - h.round!.r, h.round!.mid[1] - h.round!.r, h.round!.mid[0] + h.round!.r, h.round!.mid[1] + h.round!.r], w = box[2] - box[0], d = box[3] - box[1], want = h.bay ?? ROOF, ceiling = h.floor + h.high; if (!(w > 0 && d > 0 && h.high > 2)) return bad(h.id, 'size', 'it is no hall');
    const ni = Math.max(1, Math.round(w / want)), nk = Math.max(1, Math.round(d / want)); if (ni * nk > MOST.bays) return bad(h.id, 'size', `its roof is ${ni * nk} blocks`); const hx = w / ni / 2, hz = d / nk / 2, l0 = layer(), l1 = layer(), at = new Map<string, number>(), me: Cut = { h, ceiling, roof: [], rim: [], cells: [], area: 4 * hx * hz };
    if (Math.max(hx, hz) * 2 > 12) return bad(h.id, 'size', 'its roof is asked in blocks of 12 m or less');
    const open = (i: number, k: number): boolean => i >= 0 && k >= 0 && i < ni && k < nk && (!h.round || Math.hypot(box[0] + (2 * i + 1) * hx - h.round.mid[0], box[1] + (2 * k + 1) * hz - h.round.mid[1]) < h.round.r);
    for (const c of cuts) { // side by side: a wall of rock between them, half as wide as the wider
      if (c.ceiling <= h.floor || c.h.floor >= ceiling) continue; const apart = apartOf(h, c.h), need = Math.max(widthOf(h), widthOf(c.h)) / 2; if (apart < need) bad(h.id, 'hall', `only ${apart.toFixed(0)} m of rock between it and ${c.h.id}: ${need.toFixed(0)} are needed`); }
    for (let k = -1; k <= nk; k++) for (let i = -1; i <= ni; i++) {
      const inside = open(i, k); if (!inside && ![[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, b]) => open(i + a, k + b))) continue;
      const f: Foot = { x: box[0] + (2 * i + 1) * hx, z: box[1] + (2 * k + 1) * hz, hx, hz, yaw: 0 }, feel = under5(f); let top = Math.min(...feel), high = Math.max(...feel);
      for (const c of halls) if (c.h !== h && c.h.floor > ceiling && overlap(f, c.foot)) { top = Math.min(top, c.h.floor); high = Math.min(high, c.h.floor); }
      for (const b of dugIn) if (b.cells.some((q) => overlap(f, q))) top = Math.min(top, b.base);
      const cover = top - ceiling, where = `${f.x.toFixed(0)}, ${f.z.toFixed(0)}`;
      if (inside && cover < 2) return bad(h.id, 'hall', `only ${Math.max(0, cover).toFixed(1)} m of rock over it at ${where}`);
      if (!inside && cover < 2 && !h.mouths?.some(([x, z]) => Math.hypot(x - f.x, z - f.z) < 12)) return bad(h.id, 'hall', `its wall breaks out of the hill at ${where}`);
      const deep = Math.max(1, cover), p = add({ id: `${h.id}/${inside ? 'roof' : 'rock'}/${i},${k}`, kind: 'rock', owner: h.id, mat: 'rock', layer: l1, x: f.x, y: ceiling + deep / 2, z: f.z, hx, hy: deep / 2, hz, yaw: 0, tilt: 0, dead: inside ? ROCK * Math.max(deep, high - ceiling) * me.area : 0, live: 0, max: Infinity, span: inside ? cover : 0, over: 0, ground: !inside, bed: Infinity, i, k, s: 0 });
      at.set(`${i},${k}`, p); if (inside) { me.roof.push(p); me.cells.push(f); } else me.rim.push(p);
    }
    for (const p of me.roof) { const { i, k } = pieces[p]; pieces[p].side = [at.get(`${i + 1},${k}`) ?? -1, at.get(`${i},${k + 1}`) ?? -1, at.get(`${i - 1},${k}`) ?? -1, at.get(`${i},${k - 1}`) ?? -1]; }
    if (me.roof.some((p) => !isRock(pieces[p].x, pieces[p].z))) bad(h.id, 'earth', 'it is cut in something that is not rock');
    if (h.piers) props(h.piers, me, l0); if (h.ribs) ribs(h.ribs, me, box); cuts.push(me);
  }
  /** concrete arches across a hall, the short way, one under each row of its roof's blocks. Each stands or goes by itself */
  function ribs(r: NonNullable<Hall['ribs']>, { h, ceiling, roof }: Cut, [x0, z0, x1, z1]: number[]): void {
    const m = MATS[r.mat], w = x1 - x0, d = z1 - z0, short = w <= d, wide = Math.min(w, d), rise = Math.min(.35 * wide, h.high - r.deep - 2); if (h.round || h.piers || !m || !ARCH[r.mat] || !(r.wide > 0 && r.deep > 0)) return bad(h.id, 'hall', 'ribs go across a hall with a foot and no piers, and need a width, a depth and a material that arches');
    if (rise / wide < ARCHES.flat || wide / r.deep > ARCH[r.mat].thin) return bad(h.id, 'arch', `its ribs rise ${rise.toFixed(1)} m over ${wide.toFixed(0)} and are ${r.deep} m deep: too flat or too thin`);
    const rows = new Map<number, number[]>(); for (const p of roof) { const k = short ? pieces[p].k : pieces[p].i, l = rows.get(k); if (l) l.push(p); else rows.set(k, [p]); } const l0 = layer(), l1 = layer(), slant = Math.hypot(wide / rise / 8, .5), yaw = short ? 0 : -Math.PI / 2;
    for (const [k, row] of rows) {
      const q0 = pieces[row[0]], bare = 2 * (short ? q0.hz : q0.hx) - r.wide; if (bare / 2 > 2 * q0.hy) return bad(h.id, 'hall', `its roof is too thin to spread onto ribs ${r.wide} m wide`);
      const seats = [0, 1].map((e) => add({ id: `${h.id}/spring/${k},${e}`, kind: 'rock', owner: h.id, mat: 'rock', layer: l0, x: short ? (e ? x1 + 1 : x0 - 1) : q0.x, y: ceiling - rise - 1, z: short ? q0.z : e ? z1 + 1 : z0 - 1, hx: 1, hy: 1, hz: 1, yaw: 0, tilt: 0, dead: 0, live: 0, max: Infinity, span: 0, over: 0, ground: true, bed: Infinity, i: e, k, s: 0 })), ids: number[] = [], area = r.wide * r.deep;
      const frame = graph.frames.push({ owner: h.id, ids, seats, max: Math.min(m.post * area, SPARE * ARCHES.press * (r.deep + 1) * (r.wide + 1)) / slant }) - 1;
      for (const p of row) { const q = pieces[p], u = short ? (q.x - x0) / w : (q.z - z0) / d, high = 4 * rise * (.5 - u) ** 2 + r.deep, g = add({ id: `${h.id}/rib${k}/${ids.length}`, kind: 'arch', owner: h.id, mat: r.mat, layer: l1, x: q.x, y: ceiling - high / 2, z: q.z, hx: short ? q.hx : q.hz, hy: high / 2, hz: r.wide / 2, yaw, tilt: 0, dead: CONCRETE * r.wide * high * 2 * (short ? q.hx : q.hz), live: 0, max: Infinity, span: 0, over: 0, ground: false, bed: 0, i: ids.length, k, s: 0 }); ids.push(g); pieces[g].frame = frame; pieces[g].share = [1 - u, u]; rests(g, seats.map((v) => ({ q: v, grip: null }))); rests(p, [{ q: g, grip: null }]); }
    }
  }
  function props(r: NonNullable<Hall['piers']>, { h, roof }: Cut, l: number): void {
    const m = MATS[r.mat], every = r.every ?? 1, half = every >> 1; if (!m || !(r.wide > 0) || !(every >= 1)) return bad(h.id, 'post', 'its piers make no sense');
    if (h.high / r.wide > POST.stop) bad(h.id, 'post', `its piers are ${h.high} m tall and ${r.wide} m thick: ${(h.high / r.wide).toFixed(0)} to 1, over ${POST.stop}`);
    for (const p of roof) {
      const q = pieces[p], bare = 2 * Math.max(q.hx, q.hz) - r.wide; q.span -= Math.max(0, bare); if (q.i % every !== half || q.k % every !== half) continue; // (a block is wider than the pier under it: that much more is open)
      if (bare / 2 > 2 * q.hy) return bad(h.id, 'hall', `its roof is too thin to spread onto piers ${r.wide} m wide`);
      const f: Foot = { x: q.x, z: q.z, hx: r.wide / 2, hz: r.wide / 2, yaw: 0 }, on = rockUnder(f, h.floor), area = r.wide ** 2;
      const post = add({ id: `${h.id}/pier/${q.i},${q.k}`, kind: 'post', owner: h.id, mat: r.mat, layer: l, x: q.x, y: h.floor + h.high / 2, z: q.z, hx: r.wide / 2, hy: h.high / 2, hz: r.wide / 2, yaw: 0, tilt: 0, dead: CONCRETE * area * h.high, live: 0, max: m.post * area * Math.min(1, (POST.stout * r.wide / h.high) ** 2), span: 0, over: 0, ground: !on.length, bed: EARTH.rock.bed, i: q.i, k: q.k, s: 0 });
      rests(post, on.map((v) => ({ q: v.q, grip: null }))); rests(p, [{ q: post, grip: null }]);
    }
  }
  function widthOf(h: Hall): number { return h.round ? 2 * h.round.r : h.foot ? Math.min(h.foot[2] - h.foot[0], h.foot[3] - h.foot[1]) : 0; }
  /** metres from the wall of one hall to the wall of another, found by going to and fro between them */
  function apartOf(a: Hall, b: Hall): number {
    const near = (h: Hall, [x, z]: P2): P2 => { if (h.round) { const [mx, mz] = h.round.mid, d = Math.hypot(x - mx, z - mz) || 1, t = Math.min(1, h.round.r / d); return [mx + (x - mx) * t, mz + (z - mz) * t]; } const [x0, z0, x1, z1] = h.foot!; return [Math.max(x0, Math.min(x1, x)), Math.max(z0, Math.min(z1, z))]; };
    let p: P2 = a.round ? a.round.mid : [(a.foot![0] + a.foot![2]) / 2, (a.foot![1] + a.foot![3]) / 2], q = p; for (let i = 0; i < 80; i++) { q = near(b, p); p = near(a, q); } return Math.hypot(p[0] - q[0], p[1] - q[1]);
  }
  /** the ground under a foot, felt closely enough that nothing hides between the samples */
  function under5(f: Foot): number[] { const c = Math.cos(f.yaw), q = Math.sin(f.yaw), nu = Math.ceil(2 * f.hx / FEEL), nv = Math.ceil(2 * f.hz / FEEL), out: number[] = []; for (let a = 0; a <= nu; a++) for (let e = 0; e <= nv; e++) { const u = f.hx * (2 * a / nu - 1), v = f.hz * (2 * e / nv - 1); out.push(plan.ground(f.x + u * c + v * q, f.z - u * q + v * c)); } return out; }

  // ---- spans: bridges, flyovers, tracks. Each is cut off at the walls of what it names, and must reach them
  function lay(s: Span): void {
    const m = MATS[s.mat], [a, z] = s.line, whole = Math.hypot(z[0] - a[0], z[1] - a[1]), deep = s.deep ?? 1; if (whole < 1) return bad(s.id, 'size', 'it has no length');
    const ux = (z[0] - a[0]) / whole, uz = (z[1] - a[1]) / whole, yaw = Math.atan2(-uz, ux), point = (t: number): P2 => [a[0] + ux * t, a[1] + uz * t];
    /** how much of its width is really held at a place along it: from its middle outward for as long as there is something there */
    const across = (t: number, is: (p: P2) => boolean): [number, number] => { const [x, y] = point(t), at = (v: number): boolean => is([x - uz * v, y + ux * v]); if (!at(0)) return [0, 0]; const go = (d: number): number => { let v = 0; while (v < s.wide / 2 - .01 && at(d * Math.min(s.wide / 2 - .01, v + .25))) v = Math.min(s.wide / 2 - .01, v + .25); return v >= s.wide / 2 - .02 ? s.wide / 2 : v; }; return [-go(-1), go(1)]; };
    const end = (e: string, last: boolean): { t: number; y: number; on: number[]; bed: number; free?: boolean; strip: [number, number] } | null => {
      const p = last ? z : a;
      if (e.startsWith('street:')) {
        const q = plan.streets.find((r) => r.id === e.slice(7)); if (!q || q.on !== 'ground') { bad(s.id, 'end', `end ${e} is no street on the ground`); return null; }
        const c = nearest(q.line as unknown as number[][], p), h = (i: number): number => q.line[i][2] ?? plan.ground(q.line[i][0], q.line[i][1]); if (c.d > q.wide / 2 + .1) { bad(s.id, 'end', `ends ${(c.d - q.wide / 2).toFixed(2)} m short of ${e}`); return null; }
        // its last metre lies on the ground, just before the edge of a drop or just behind it
        const y = h(c.i) + (c.t ? (h(c.i + 1) - h(c.i)) * c.t : 0), t = last ? whole : 0, d = last ? 1 : -1, there = (p: P2): boolean => plan.ground(...p) >= y - FILL.middle, on = (a: number, b: number): [number, number] => { const l = across(t + d * a, there), r = across(t + d * b, there); return [Math.max(l[0], r[0]), Math.min(l[1], r[1])]; }, strips = [on(-.95, -.05), on(.05, .95)], strip = strips[0][1] - strips[0][0] > strips[1][1] - strips[1][0] ? strips[0] : strips[1];
        if (strip[1] - strip[0] < .5) { bad(s.id, 'end', `end ${e} starts from the air: there is no ground under it at ${p[0].toFixed(0)}, ${p[1].toFixed(0)}`); return null; }
        return { t, y, on: [], bed: bed(c.x, c.z, 0, s.wide), strip };
      }
      const [id, st] = e.split('@'), h = built.get(id), f = st === 'roof' ? h?.n ?? 0 : Number(st), shelf = /^(shelf|span):/.test(e) ? hostOf(e) : null, own = /^pier@(\d+(?:\.\d+)?)$/.exec(e); if (own) return { t: last ? whole : 0, y: Number(own[1]), on: [], bed: 0, free: true, strip: [-s.wide / 2, s.wide / 2] }; if (!shelf && (!h || !(f >= 0 && f <= h.n && f === Math.floor(f)))) { bad(s.id, 'end', `end ${e} is not there`); return null; }
      const walls = shelf?.ids ?? storeyOf(h!, Math.max(0, f - 1));
      // the first wall it meets on its way out from the middle
      let best = Infinity, q = -1; for (const r of walls) { const t = enters(pieces[r], point(whole / 2), last ? [ux, uz] : [-ux, -uz]); if (t !== null && t < best) { best = t; q = r; } }
      if (q < 0 || best > whole / 2 + .1) { bad(s.id, 'end', q < 0 ? `end ${e} meets no wall there` : `ends ${(best - whole / 2).toFixed(2)} m short of ${e}`); return null; }
      const t = last ? whole / 2 + best : whole / 2 - best, inside = [-.35, .35].filter((v) => { const [x, y] = point(t + (last ? .2 : -.2)); return walls.some((r) => within(pieces[r], [x - uz * v * s.wide, y + ux * v * s.wide], .05)); });
      if (inside.length < 2) { bad(s.id, 'end', `end ${e} hangs past the corner of the wall`); return null; }
      return { t, y: shelf || f ? topOf(q) : pieces[q].y - pieces[q].hy, on: [q], bed: 0, strip: across(t + (last ? .15 : -.15), (p) => walls.some((r) => within(pieces[r], p, .01))) };
    };
    const e0 = end(s.from, false), e1 = end(s.to, true); if (!e0 || !e1) return;
    const len = e1.t - e0.t; if (len < .5) return bad(s.id, 'size', 'its ends meet');
    if (Math.abs(e1.y - e0.y) / len > .4) bad(s.id, 'steep', `too steep: ${(100 * Math.abs(e1.y - e0.y) / len).toFixed(0)}%`);
    // cut at the faces of its piers and at its footings on the ground, so that every gap is measured from what really holds it
    const from = point(e0.t), y = (t: number): number => e0.y + (e1.y - e0.y) * t / len, l = layer(), ids: number[] = [], span = Math.min(m.span, m.thin * deep), tilt = Math.atan2(e1.y - e0.y, len), foot = Math.min(1, len / 3), stood = pierRows(s).map((r) => ({ r, at: r.every && len / r.every > MOST.piers ? [] : pierLine(r, len, e0.t) })), rake = (plan.rakers ?? []).filter((r) => r.under === s.id);
    if (pierRows(s).some((r) => r.every && len / r.every > MOST.piers)) return bad(s.id, 'size', `more than ${MOST.piers} piers`);
    const held: [number, number][] = []; if (!e0.on.length && !e0.free) held.push([0, foot]); if (!e1.on.length && !e1.free) held.push([len - foot, len]); for (const { t, w } of [...stood.flatMap(({ r, at }) => at.map((t) => ({ t, w: r.wide ?? 2 }))), ...rake.flatMap((r) => r.legs.map((g) => ({ t: g.head - e0.t, w: r.wide })))]) if (t > 0 && t < len) held.push([Math.max(0, t - w / 2), Math.min(len, t + w / 2)]);
    const cuts: number[] = [0]; for (const [p, q] of held.sort((p, q) => p[0] - q[0])) for (const t of [p, q]) { const last = cuts[cuts.length - 1]; if (t - last > .05) slice(cuts, last, t); } if (len - cuts[cuts.length - 1] > .05) slice(cuts, cuts[cuts.length - 1], len); else cuts[cuts.length - 1] = len;
    for (let i = 0; i + 1 < cuts.length; i++) { const t = (cuts[i] + cuts[i + 1]) / 2, step = cuts[i + 1] - cuts[i]; ids.push(add({ id: `${s.id}/${i}`, kind: 'deck', owner: s.id, mat: s.mat, layer: l, x: from[0] + ux * t, y: y(t) - deep / 2, z: from[1] + uz * t, hx: step / 2, hy: deep / 2, hz: s.wide / 2, yaw, tilt, dead: m.dead * step * s.wide, live: .5 * step * s.wide, max: m.max * s.wide * (held.some(([p, q]) => t > p && t < q) ? Math.max(step, Math.min(3, step + ((cuts[i] - (cuts[i - 1] ?? 0)) + ((cuts[i + 2] ?? len) - cuts[i + 1])) / 2)) : step), span, over: Math.min(m.over, span / 4), ground: false, bed: 0, i, k: 0, s: 0 })); }
    ids.forEach((p, i) => { pieces[p].side = [ids[i + 1] ?? e1.on[0] ?? -1, -1, ids[i - 1] ?? e0.on[0] ?? -1, -1]; });
    // the strip of it that is held: as wide as the narrower of what holds it before and after. What lies past that has only its own reach
    const props: { t0: number; t1: number; lo: number; hi: number }[] = [...(e0.free ? [] : [{ t0: 0, t1: e0.on.length ? 0 : foot, lo: e0.strip[0], hi: e0.strip[1] }]), ...stood.flatMap(({ r, at }) => at.filter((t) => t > 0 && t < len).map((t) => { const v = Math.min(s.wide, acrossOf(r, s)) / 2, w = (r.wide ?? 2) / 2; return { t0: t - w, t1: t + w, lo: -v, hi: v }; })), ...rake.flatMap((r) => r.legs.map((g) => ({ t0: g.head - e0.t - r.wide / 2, t1: g.head - e0.t + r.wide / 2, lo: -r.wide / 2, hi: r.wide / 2 }))), ...(e1.free ? [] : [{ t0: e1.on.length ? len : len - foot, t1: len, lo: e1.strip[0], hi: e1.strip[1] }])].sort((p, q) => p.t0 - q.t0), mid = -from[0] * uz + from[1] * ux; let worst = 0;
    ids.forEach((p, i) => { const t = (cuts[i] + cuts[i + 1]) / 2, at = props.filter((q) => t >= q.t0 && t <= q.t1), hold = at.length ? at : [props.filter((q) => q.t1 < t).pop(), props.find((q) => q.t0 > t)].filter((q) => q !== undefined), lo = Math.max(-s.wide / 2, ...hold.map((q) => q.lo)), hi = Math.min(s.wide / 2, ...hold.map((q) => q.hi)), past = Math.max(lo + s.wide / 2, s.wide / 2 - hi); worst = Math.max(worst, past); pieces[p].zone = { ax: -uz, az: ux, lo: mid + lo, hi: mid + hi }; if (past > 1e-6) pieces[p].edge = past / Math.max(m.over, LIP); });
    if (worst > m.over + 1e-6) bad(s.id, 'reach', `its deck hangs ${worst.toFixed(1)} m past the side of what holds it: ${s.mat} reaches ${m.over}`);
    for (const [p, e, t] of [[ids[0], e0, 0], [ids[ids.length - 1], e1, len]] as const) if (e.on.length) { const v = e.strip, x = from[0] + ux * t, z = from[1] + uz * t, r = rimOf({ x: x - uz * (v[0] + v[1]) / 2, z: z + ux * (v[0] + v[1]) / 2, hx: .01, hz: (v[1] - v[0]) / 2, yaw }, e.on[0]); if (r) (pieces[p].rim ??= {})[e.on[0]] = r; }
    for (const [p, e] of [[ids[0], e0], [ids[ids.length - 1], e1]] as const) if (e.on.length) raw[l].needs.add(pieces[e.on[0]].layer); else if (!e.free) { pieces[p].ground = true; pieces[p].bed = e.bed; }
    const me: Laid = { s, ids, cuts, a: from, ux, uz, len, deep, y, piers: [], stood: [], ends: [endOf(graph, s, deep, e0.on, e0.bed, !!e0.free), endOf(graph, s, deep, e1.on, e1.bed, !!e1.free)] }; laid.set(s.id, me);
    for (const a of (plan.arches ?? []).filter((q) => q.under === s.id)) spring(a, me);
    for (const { r, at } of stood) stand(me, r, at, e0.t);
    for (const r of rake) lean(r, me, e0.t);
    if (s.haunch) { // drawn under each length between two supports, and as heavy as it is drawn
      const { rise, wide = .7 * s.wide } = s.haunch, l2 = layer(); if (wide > s.wide) return bad(s.id, 'size', 'its haunch is wider than its deck');
      ids.forEach((p, i) => { const t = (cuts[i] + cuts[i + 1]) / 2, before = props.filter((q) => q.t1 <= t).pop(), after = props.find((q) => q.t0 >= t); if (!before || !after || props.some((q) => t > q.t0 && t < q.t1)) return; const u = 2 * (t - before.t1) / (after.t0 - before.t1) - 1, h = rise * u * u; if (h < .15) return; const q = pieces[p]; rests(add({ id: `${s.id}/haunch/${i}`, kind: 'arch', owner: s.id, mat: s.mat, layer: l2, x: q.x, y: y(t) - deep - h / 2, z: q.z, hx: q.hx, hy: h / 2, hz: wide / 2, yaw, tilt, dead: weightOf(s.mat) * h * wide * 2 * q.hx, live: 0, max: Infinity, span: 0, over: 0, ground: false, bed: 0, i, k: 0, s: 0 }), [{ q: p, grip: null }]); });
    }
  }
  function slice(cuts: number[], a: number, b: number): void { const n = Math.max(1, Math.ceil((b - a) / DECK - .01)); for (let i = 1; i <= n; i++) cuts.push(a + (b - a) * i / n); }
  function pierLine(r: Piers, len: number, cut: number): number[] { const at = r.at?.map((v) => v - cut) ?? []; if (r.every) for (let t = r.every; t < len - 1; t += r.every) at.push(t); return at; }
  /** how far along a ray a box begins, or null */
  function enters(f: Foot, [x, z]: P2, [dx, dz]: P2): number | null {
    const c = Math.cos(f.yaw), q = Math.sin(f.yaw), px = x - f.x, pz = z - f.z, o = [px * c - pz * q, px * q + pz * c], d = [dx * c - dz * q, dx * q + dz * c], h = [f.hx, f.hz]; let t0 = 0, t1 = Infinity;
    for (const i of [0, 1]) { if (Math.abs(d[i]) < 1e-9) { if (Math.abs(o[i]) > h[i]) return null; continue; } const a = (-h[i] - o[i]) / d[i], b = (h[i] - o[i]) / d[i]; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); }
    return t0 <= t1 ? t0 : null;
  }

  function acrossOf(r: Piers, s: Span): number { return r.across ?? Math.max(r.wide ?? 2, s.wide / 2); }
  /** the piece of a deck at a place along it */
  function deckAt(d: Laid, t: number): number { let i = 0; while (i < d.ids.length - 1 && d.cuts[i + 1] < t) i++; return d.ids[i]; }
  function stand(d: Laid, r: Piers, at: number[], cut: number): void {
    const { s } = d, along = r.wide ?? 2, across = acrossOf(r, s), mat = r.mat ?? 'concrete', m = MATS[mat];
    if (!(along >= .1 && across >= .1)) return bad(s.id, 'post', 'its piers have no width');
    for (const t of at) {
      if (!(t > 0 && t < d.len)) { bad(s.id, 'post', `a pier at ${(t + cut).toFixed(1)} m is not under it`); continue; }
      const x = d.a[0] + d.ux * t, z = d.a[1] + d.uz * t, f: Foot = { x, z, hx: along / 2, hz: across / 2, yaw: Math.atan2(-d.uz, d.ux) }, deck = deckAt(d, t), top = d.y(t) - d.deep, name = `${s.id}/pier${d.piers.length}`;
      let foot = 0, on: { q: number; grip: Grip | null }[] = [], tall = 0, aside = 0; let ground = r.on === 'ground'; const host = r.on.startsWith('pier:') ? null : hostOf(r.on), arch = arched.get(/^arch:(.+)$/.exec(r.on)?.[1] ?? '');
      if (arch) { // on the arch where that is out of the ground, on the ground past its feet
        const v = (x - arch.from[0]) * arch.ux + (z - arch.from[1]) * arch.uz; ground = !(v > 0 && v < arch.len && arch.y(v) > plan.ground(x, z));
        if (!ground) { if (cornersOf(f).some(([a, b]) => Math.abs((a - arch.from[0]) * arch.uz - (b - arch.from[1]) * arch.ux) > arch.a.wide / 2 + LIP)) { bad(s.id, 'rest', `${name} misses ${arch.a.id}`); continue; } on = [{ q: arch.ids[Math.min(arch.ids.length - 1, Math.floor(v / arch.len * arch.ids.length))], grip: null }]; foot = arch.y(v) + arch.a.deep / 2; }
      }
      if (ground) { foot = Math.min(...under5(f)); on = rockUnder(f, foot + .1).map(({ q }) => ({ q, grip: null })); if (on.length) ground = false; } else if (arch) { /* found above */ } else if (host && r.legs) { const feet = feetOf(f, r.legs.thick).map((q) => under(q, host.ids)); aside = feet.every((q, i) => whole(feetOf(f, r.legs!.thick)[i], q)) ? 0 : Infinity; on = [...new Map(feet.flat().map((q) => [q.q, q])).values()]; foot = host.uneven && on.length ? Math.max(...on.map((q) => topOf(q.q))) : host.y; }
      else if (host) { on = under(f, host.ids); foot = host.uneven && on.length ? Math.max(...on.map((q) => topOf(q.q))) : host.y; if (on.reduce((a, q) => a + (q.grip?.area ?? 4 * f.hx * f.hz), 0) < .9 * 4 * f.hx * f.hz) on = []; }
      else { const low = laid.get(/^pier:(.+)$/.exec(r.on)?.[1] ?? ''), v = low && low.piers.map((q) => ({ q, t: (x - low.a[0]) * low.ux + (z - low.a[1]) * low.uz })).find(({ q, t }) => { const px = low.a[0] + low.ux * q.at, pz = low.a[1] + low.uz * q.at; return Math.abs(t - q.at) < .6 && Math.hypot(px - x, pz - z) < .6; }); if (low && v) { // over the pier below: how far beside it, and how far past what that one's head spreads to through the deck. Both are steps out, and are added up
        const p = v.q.foot, d = Math.hypot(p.x - x, p.z - z), head = overlap(f, { ...p, hx: p.hx + low.deep, hz: p.hz + low.deep }); aside = d + (head ? Math.max(...head.far) : Infinity); if (aside < 1e-6) aside = 0; on = [{ q: deckAt(low, v.q.at), grip: aside ? { area: 4 * f.hx * f.hz, far: [aside, aside, aside, aside], on: cornersOf(f) } : null }]; foot = low.y(v.q.at); tall = v.q.tall + low.deep; } }
      if (!ground && !on.length) { bad(s.id, 'rest', `${name} finds nothing under it on ${r.on}`); continue; }
      if (r.legs) { if (aside > LIP) { bad(s.id, 'rest', `${name} does not stand square on ${r.on}`); continue; } trestle(d, r, { t, x, z, foot, on: on.map((q) => q.q), ground, tall, top, name, deck, along, across, m, mat }); continue; }
      const h = top - foot; if (h < .3) { bad(s.id, 'post', `${name} has no height: the ground is at its deck`); continue; }
      tall += h; const thin = Math.min(along, across), ratio = tall / thin, area = along * across;
      if (ratio > POST.stop) bad(s.id, 'post', `${name} is ${tall.toFixed(0)} m long and ${thin.toFixed(1)} m thick: ${ratio.toFixed(0)} to 1, over ${POST.stop}`);
      const own = m === MATS.steel || m === MATS.truss ? .8 : 2.5, p = add({ id: name, kind: 'post', owner: s.id, mat, layer: layer(), x, y: foot + h / 2, z, hx: f.hx, hy: h / 2, hz: f.hz, yaw: f.yaw, tilt: 0, dead: own * area * h, live: 0, max: m.post * area * Math.min(1, (POST.stout / ratio) ** 2), span: 0, over: 0, ground, bed: ground ? bed(x, z, 0, thin) : 0, i: d.piers.length, k: 0, s: 0 });
      rests(p, on); rests(deck, [{ q: p, grip: null }]); d.piers.push({ at: t, id: p, tall, foot: f });
      d.stood.push({ at: t, y0: foot, y1: top, face: [along, across], arm: [across / 2, along / 2], sole: [area / 2, area / 2], piece: p, bed: ground ? pieces[p].bed : Infinity, on: on.map((q) => q.q), tied: castTo(on.map((q) => q.q), m.post * area / 2), name });
    }
  }

  /** the feet of a pier's legs: at its corners, or two when it is as thin as they are */
  function feetOf(f: Foot, thick: number): Foot[] { const u = 2 * f.hx < 2 * thick ? [0] : [-1, 1], c = Math.cos(f.yaw), s = Math.sin(f.yaw); return u.flatMap((a) => [-1, 1].map((b) => { const x = a * (f.hx - thick / 2), z = b * (f.hz - thick / 2); return { x: f.x + x * c + z * s, z: f.z - x * s + z * c, hx: thick / 2, hz: thick / 2, yaw: f.yaw }; })); }
  /** a pier of two or four legs. The beams between them cut each leg into short lengths and make one wide post of them all */
  function trestle(d: Laid, r: Piers, a: { t: number; x: number; z: number; foot: number; on: number[]; ground: boolean; tall: number; top: number; name: string; deck: number; along: number; across: number; m: Mat; mat: string }): void {
    const { thick, every } = r.legs!, id = d.s.id, h = a.top - a.foot, tall = a.tall + h, two = a.along < 2 * thick; if (!(thick >= .3 && every > 0) || a.across < 2 * thick) return bad(id, 'post', `${a.name} has no room for its legs`); if (h < 2) return bad(id, 'post', `${a.name} is too low for legs: make it one block`);
    const n = Math.max(1, Math.round(h / every)), step = h / n, out = two ? [0] : [-1, 1], u0 = (a.along - thick) / 2, v0 = (a.across - thick) / 2, legs = out.flatMap((u) => [-1, 1].map((v) => [u * u0, v * v0])), at = (u: number, v: number): P2 => [a.x + d.ux * u - d.uz * v, a.z + d.uz * u + d.ux * v], yaw = Math.atan2(-d.uz, d.ux);
    // a leg by itself between two beams, and the whole as one post: legs that far apart are as stiff as a block 1.7 times as wide
    const ratio = Math.max(Math.min(step, h) / thick, tall / (1.73 * 2 * v0), two ? tall / thick : tall / (1.73 * 2 * u0)); if (ratio > POST.stop) return bad(id, 'post', `${a.name} is ${tall.toFixed(0)} m tall on legs ${thick} m thick with a beam every ${step.toFixed(0)} m: ${ratio.toFixed(0)} to 1, over ${POST.stop}`);
    const seats = new Set(a.on), l0 = layer(), l1 = layer(), own = weightOf(a.mat), box = (name: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, k: number): Omit<Piece, 'on' | 'side' | 'frame'> => ({ id: `${a.name}/${name}`, kind: 'post', owner: id, mat: a.mat, layer: l1, x, y, z, hx, hy, hz, yaw, tilt: 0, dead: 8 * hx * hy * hz * own, live: 0, max: Infinity, span: 0, over: 0, ground: false, bed: 0, i: d.piers.length, k, s: 0 });
    if (a.ground) for (const [i, [u, v]] of legs.entries()) { const [x, z] = at(u, v), w = thick / 2 + 1; seats.add(add({ ...box(`seat${i}`, x, a.foot - 1, z, two ? w : Math.min(w, a.along / 4 + .4), 1, w, i), mat: 'concrete', layer: l0, ground: true, bed: bed(x, z, 0, 2 * w) })); }
    const list = [...seats], frame = graph.frames.push({ owner: id, ids: [], seats: list, max: legs.length * a.m.post * thick * thick * Math.min(1, (POST.stout / ratio) ** 2) }) - 1, put = (p: Omit<Piece, 'on' | 'side' | 'frame'>): number => { const i = add(p); graph.frames[frame].ids.push(i); pieces[i].frame = frame; pieces[i].share = list.map(() => 1 / list.length); rests(i, list.map((q) => ({ q, grip: null }))); return i; }; let last = -1;
    for (const [i, [u, v]] of legs.entries()) for (let k = 0; k < n; k++) { const [x, z] = at(u, v); last = put(box(`leg${i}/${k}`, x, a.foot + (k + .5) * step, z, thick / 2, step / 2, thick / 2, k)); if (k === n - 1) rests(a.deck, [{ q: last, grip: null }]); }
    for (let k = 1; k <= n; k++) { const y = a.foot + k * step - .4; for (const u of out) put(box(`beam${k}/${u}`, ...((q: P2): [number, number, number] => [q[0], y, q[1]])(at(u * u0, 0)), .4, .4, v0 - thick / 2, k)); if (!two) for (const v of [-1, 1]) put(box(`side${k}/${v}`, ...((q: P2): [number, number, number] => [q[0], y, q[1]])(at(0, v * v0)), u0 - thick / 2, .4, .4, k)); }
    for (const q of a.on) { const r = rimOf({ x: a.x, z: a.z, hx: a.along / 2, hz: a.across / 2, yaw }, q); if (r) (graph.frames[frame].rim ??= {})[q] = r; }
    const legs_ = out.map((u) => u * u0), side = two ? thick / 2 + 1 : Math.min(thick / 2 + 1, a.along / 4 + .4), sole = 4 * side * (thick / 2 + 1) * out.length;
    d.stood.push({ at: a.t, y0: a.foot, y1: a.top, face: [seen(legs_, thick), 2 * thick], arm: [v0 + (a.ground ? thick / 2 + 1 : thick / 2), u0 * (two ? 0 : 1) + (a.ground ? side : thick / 2)], sole: [sole, two ? sole : 2 * sole / out.length], frame, bed: a.ground ? pieces[list[list.length - 1]].bed : Infinity, on: a.on, tied: castTo(a.on, a.m.post * out.length * thick * thick), name: a.name });
    d.piers.push({ at: a.t, id: last, tall, foot: { x: a.x, z: a.z, hx: a.along / 2, hz: a.across / 2, yaw } });
  }

  /** t that one side of a post may be pulled up with by what it stands on: the walls of a house under it, or a deck or an arch it is cast to. The ground gives nothing */
  function castTo(on: readonly number[], take: number): number { if (!on.length || pieces[on[0]].kind === 'rock') return 0; return Math.min(take / SPARE, pieces[on[0]].kind === 'bay' ? Math.max(...on.map((q) => rooted(graph, q))) : Infinity); }
  function weightOf(mat: string): number { return mat === 'steel' || mat === 'truss' ? .8 : CONCRETE; }
  // ---- arches: rock to rock, rising to just under the deck
  function spring(a: Arch, d: Laid): void {
    const at = (f: Spring): P2 => Array.isArray(f) ? [f[0], f[1]] : f.at, m = MATS[a.mat], p = at(a.feet[0]), q = at(a.feet[1]), whole = Math.hypot(q[0] - p[0], q[1] - p[1]); if (whole < 2) return bad(a.id, 'arch', 'its feet are in one place');
    const ux = (q[0] - p[0]) / whole, uz = (q[1] - p[1]) / whole, mid = ((p[0] + q[0]) / 2 - d.a[0]) * d.ux + ((p[1] + q[1]) / 2 - d.a[1]) * d.uz; if (!(mid > 0 && mid < d.len)) return bad(a.id, 'arch', `is not under ${a.under}`);
    const root = a.feet.map((f, e): { y: number; q: number } | null => { // rock takes its push: under it, or behind it in a cliff. A building takes it by its floors
      const [x, z] = at(f), o = e ? 1.5 : -1.5, where = `${x.toFixed(0)}, ${z.toFixed(0)}`;
      if (!Array.isArray(f)) { const h = hostOf(f.on), v = h?.ids.find((r) => pieces[r].kind === 'bay' && within(pieces[r], f.at, .3)); if (!h || v === undefined) { bad(a.id, 'rest', `springs from ${f.on}, which is not at ${where}`); return null; } return { y: h.uneven ? topOf(v) : h.y, q: v }; }
      const y = f[2] ?? plan.ground(x, z); if (!isRock(x, z) || !isRock(x + ux * o, z + uz * o) || f.length > 2 && plan.ground(x + ux * o, z + uz * o) < y - .5 || cuts.some((c) => c.ceiling < y && y < c.ceiling + 4 * a.deep && c.cells.some((r) => within(r, [x, z], a.deep)))) { bad(a.id, 'earth', `its foot at ${where} is not on solid rock. Nothing else takes its push`); return null; }
      return { y, q: -1 };
    }), [r0, r1] = root; if (!r0 || !r1) return; const y0 = r0.y, y1 = r1.y;
    const rise = d.y(mid) - d.deep - (a.clear ?? .5) - a.deep / 2 - (y0 + y1) / 2, solid = a.solid ?? 1;
    if (rise / whole < ARCHES.flat) return bad(a.id, 'arch', `rises ${rise.toFixed(1)} m over ${whole.toFixed(0)}: flatter than 1 in ${1 / ARCHES.flat}`);
    if (whole / a.deep > ARCH[a.mat].thin) bad(a.id, 'arch', `is ${a.deep} m deep over ${whole.toFixed(0)}: ${(whole / a.deep).toFixed(0)} to 1, over ${ARCH[a.mat].thin} for ${a.mat}`);
    if (whole / a.wide > ARCHES.across) bad(a.id, 'arch', `is ${a.wide} m wide over ${whole.toFixed(0)}: it buckles sideways`);
    const y = (t: number): number => { const u = t / whole; return y0 + (y1 - y0) * u + 4 * rise * u * (1 - u); }, n = Math.max(4, Math.ceil(whole / 8)), yaw = Math.atan2(-uz, ux), l0 = layer(), l1 = layer(), seats: number[] = [], ids: number[] = [], thick = a.deep * a.wide * solid;
    for (const [f, h, v] of [[p, y0, r0.q], [q, y1, r1.q]] as const) seats.push(v >= 0 ? v : add({ id: `${a.id}/seat${seats.length}`, kind: 'post', owner: a.id, mat: 'concrete', layer: l0, x: f[0], y: h - 1.5, z: f[1], hx: a.deep / 2 + 1, hy: 1.5, hz: a.wide / 2 + 1, yaw, tilt: 0, dead: CONCRETE * (a.deep + 2) * (a.wide + 2) * 3, live: 0, max: Infinity, span: 0, over: 0, ground: true, bed: Infinity, i: seats.length, k: 0, s: 0 }));
    // at the foot it pushes along with load x length / 8 rise and down with half the load; what it can take is the weaker of itself and the rock
    const slant = Math.hypot(whole / rise / 8, .5), frame = graph.frames.push({ owner: a.id, ids, seats, max: Math.min(m.post * thick, SPARE * ARCHES.press * (a.deep + 2) * (a.wide * solid + 2)) / slant }) - 1;
    for (let i = 0; i < n; i++) {
      const t0 = whole * i / n, t1 = whole * (i + 1) / n, t = (t0 + t1) / 2, dy = y(t1) - y(t0), long = Math.hypot(t1 - t0, dy), u = t / whole;
      const g = add({ id: `${a.id}/${i}`, kind: 'arch', owner: a.id, mat: a.mat, layer: l1, x: p[0] + ux * t, y: (y(t0) + y(t1)) / 2, z: p[1] + uz * t, hx: long / 2, hy: a.deep / 2, hz: a.wide / 2, yaw, tilt: Math.atan2(dy, t1 - t0), dead: weightOf(a.mat) * thick * long, live: 0, max: Infinity, span: 0, over: 0, ground: false, bed: 0, i, k: 0, s: 0 });
      ids.push(g); pieces[g].frame = frame; pieces[g].share = [1 - u, u]; rests(g, seats.map((q) => ({ q, grip: null })));
    }
    for (const [e, v] of [r0.q, r1.q].entries()) if (v >= 0) shoves.push({ frame, q: v, x: e ? ux : -ux, z: e ? uz : -uz, y: e ? y1 : y0, by: whole / rise / 8 });
    arched.set(a.id, { a, ids, from: p, ux, uz, len: whole, y }); bows.push({ id: a.id, a: p, ux, uz, len: whole, y, feet: [y0, y1], wide: a.wide, deep: a.deep, mat: a.mat, frame, slant, strong: graph.frames[frame].max * slant, seats });
  }

  // ---- leaning legs: each pushes the deck along, so they come in sets whose pushes cancel, and the deck between them is part of it
  function lean(r: Rakers, d: Laid, cut: number): void {
    const m = MATS[r.mat], ids: number[] = [], seats: number[] = [], heads = r.legs.map((g) => g.head - cut), l0 = layer(), l1 = layer(), frame = graph.frames.push({ owner: r.id, ids, seats, max: Infinity }) - 1, area = r.wide ** 2; let sx = 0, sz = 0, sum = 0, low = Infinity;
    if (r.wide < .3) return bad(r.id, 'post', 'its legs are ropes');
    if (r.legs.some((g, i) => r.legs.slice(0, i).some((q) => Math.hypot(q.foot[0] - g.foot[0], q.foot[1] - g.foot[1]) < r.wide && Math.abs(q.head - g.head) < r.wide))) return bad(r.id, 'shared', 'two of its legs are in one place');
    for (const [i, g] of r.legs.entries()) {
      const t = heads[i], x = g.foot[0], z = g.foot[1]; if (!(t > 0 && t < d.len)) { bad(r.id, 'lean', `the head of leg ${i} is not under ${r.under}`); return; }
      const f: Foot = { x, z, hx: r.wide / 2, hz: r.wide / 2, yaw: 0 }, host = hostOf(r.on); let foot = 0, on: number[] = [];
      if (r.on === 'ground') { foot = Math.min(...under5(f)); on = rockUnder(f, foot + .1).map((q) => q.q); if (!on.length) on = [add({ id: `${r.id}/seat${i}`, kind: 'post', owner: r.id, mat: 'concrete', layer: l0, x, y: foot - 1, z, hx: r.wide / 2 + 1, hy: 1, hz: r.wide / 2 + 1, yaw: 0, tilt: 0, dead: CONCRETE * 2 * (r.wide + 2) ** 2, live: 0, max: Infinity, span: 0, over: 0, ground: true, bed: bed(x, z, 0, r.wide + 2), i, k: 0, s: 0 })]; }
      else if (host) { foot = host.y; const got = under(f, host.ids); if (!whole(f, got)) got.length = 0; for (const { q } of got) { const e = rimOf(f, q); if (e) (graph.frames[frame].rim ??= {})[q] = e; } on = got.sort((a, b) => (b.grip?.area ?? 1e9) - (a.grip?.area ?? 1e9)).slice(0, 1).map((q) => q.q); }
      if (!on.length) { bad(r.id, 'rest', `leg ${i} finds nothing under it on ${r.on}`); return; }
      const dx = d.a[0] + d.ux * t - x, dz = d.a[1] + d.uz * t - z, run = Math.hypot(dx, dz), rise = d.y(t) - d.deep - foot, long = Math.hypot(run, rise); if (rise < 1) { bad(r.id, 'lean', `leg ${i} does not rise`); return; }
      if (run / rise > RAKE.lean) bad(r.id, 'lean', `leg ${i} leans ${(Math.atan2(run, rise) * 180 / Math.PI).toFixed(0)} degrees: 45 is the most`);
      if (long / r.wide > POST.stop) bad(r.id, 'post', `leg ${i} is ${long.toFixed(0)} m long and ${r.wide} m thick: over ${POST.stop} to 1`);
      if (r.on === 'ground' && run / rise > RAKE.grip && !isRock(x, z)) bad(r.id, 'earth', `the foot of leg ${i} slides: only rock holds that push`);
      sx += dx / rise; sz += dz / rise; sum += run / rise; for (const q of on) if (!seats.includes(q)) seats.push(q);
      const n = Math.max(1, Math.ceil(long / 6)), max = m.post * area * Math.min(1, (POST.stout * r.wide / long) ** 2) * rise / long; let last = -1;
      for (let j = 0; j < n; j++) { const u = (j + .5) / n; last = add({ id: `${r.id}/leg${i}/${j}`, kind: 'post', owner: r.id, mat: r.mat, layer: l1, x: x + dx * u, y: foot + rise * u, z: z + dz * u, hx: long / n / 2, hy: r.wide / 2, hz: r.wide / 2, yaw: Math.atan2(-dz, dx), tilt: Math.atan2(rise, run), dead: weightOf(r.mat) * area * long / n, live: 0, max, span: 0, over: 0, ground: false, bed: 0, i, k: j, s: 0 }); ids.push(last); pieces[last].frame = frame; pieces[last].share = on.map(() => 1 / on.length); rests(last, on.map((q) => ({ q, grip: null }))); }
      pushes.push({ i: last, on: on[0], by: run / rise }); rests(deckAt(d, t), [{ q: last, grip: null }]); low = Math.min(low, foot);
    }
    const rock = r.on === 'ground' && r.legs.every((g) => isRock(...g.foot)); d.stood.push(leaning(r, d, heads, low, Math.max(...heads.map((t) => d.y(t))) - d.deep, frame, { bed: Infinity, on: r.on === 'ground' ? [] : seats, tied: r.on === 'ground' ? (rock ? BOLT.leg * r.legs.length / 2 : 0) : castTo(seats, m.post * area * r.legs.length / 2) * Math.max(1, seats.length / 2) }));
    if (sum > 1e-6 && Math.hypot(sx, sz) > RAKE.even * sum) bad(r.id, 'lean', `its ${r.legs.length === 1 ? 'one leg leans' : 'legs lean'} with nothing leaning back: the push at the top goes nowhere`);
    const lo = Math.min(...heads), hi = Math.max(...heads); d.ids.forEach((q, i) => { if (d.cuts[i + 1] > lo && d.cuts[i] < hi) ids.push(q); });
  }

  // ---- streets: each lies on something all the way along
  const pods = new Set((plan.pods ?? []).map((p) => p.id));
  for (const s of plan.streets) {
    const y = levelOf(s.id); if (y === null) { bad(s.id, 'rest', `lies on '${s.on}', which is not there`); continue; }
    graph.levels.set(s.id, y); const walk = along(s.line as unknown as number[][]);
    if (s.on === 'ground') { const h = (j: number): number => s.line[j][2] ?? plan.ground(s.line[j][0], s.line[j][1]), shut = pieces.find((q) => (q.kind === 'bay' || pods.has(q.owner)) && walk.some(({ x, z, dx, dz, i, t }) => { const v = h(i) + (h(i + 1) - h(i)) * t; return q.y - q.hy < v + 2.2 && q.y + q.hy > v + .5 && [-.4, 0, .4].some((o) => within(q, [x - dz * o * s.wide, z + dx * o * s.wide])); })); if (shut) bad(s.id, 'street', `runs into ${shut.id}`); }
    if (s.on === 'ground') { for (let i = 0; i < s.line.length; i++) { const [x, z, h] = s.line[i], g = plan.ground(x, z); if (h !== undefined && h > g + 1) { bad(s.id, 'air', `${(h - g).toFixed(1)} m over the ground at ${x}, ${z}`); break; } } let gap = 0, edge = 0; for (const { x, z, dx, dz, i, t } of walk) { const h = (j: number): number => s.line[j][2] ?? plan.ground(s.line[j][0], s.line[j][1]), v = h(i) + (t ? (h(i + 1) - h(i)) * t : 0) - plan.ground(x, z); gap = Math.max(gap, v); for (let w = 0; w <= s.wide / 2; w += Math.min(2, Math.max(.5, s.wide / 2 - .1))) for (const o of [-w, w]) edge = Math.max(edge, v + plan.ground(x, z) - plan.ground(x - dz * Math.sign(o) * Math.min(w, s.wide / 2 - .1), z + dx * Math.sign(o) * Math.min(w, s.wide / 2 - .1))); } if (edge > FILL.edge && !faults.some((f) => f.what === s.id)) bad(s.id, 'air', `an edge of it is ${edge.toFixed(1)} m over the ground: it is ${s.wide} m wide, and the ground is not`); if (gap > FILL.middle && !faults.some((f) => f.what === s.id)) bad(s.id, 'air', `${gap.toFixed(1)} m over the ground between two of its points`); continue; }
    if (s.on.startsWith('hall:')) { const c = cuts.find((q) => `hall:${q.h.id}` === s.on)!; if (walk.some(({ x, z }) => !c.cells.some((q) => within(q, [x, z], .01)))) bad(s.id, 'air', `leaves ${c.h.id}`); const shut = pieces.find((q) => q.kind !== 'rock' && q.y - q.hy < y + 2.2 && q.y + q.hy > y + .5 && walk.some(({ x, z, dx, dz }) => [-.4, 0, .4].some((v) => within(q, [x - dz * v * s.wide, z + dx * v * s.wide])))); if (shut) bad(s.id, 'street', `runs into ${shut.id}`); continue; }
    if (s.line.some((q) => q[2] !== undefined)) bad(s.id, 'street', 'says its own height. Only a street on the ground may');
    const host = hostOf(s.on)!, carry = host.ids, deck = pieces[carry[0]]?.kind === 'deck', high = ([x, z]: P2): number => { const q = host.uneven ? carry.find((r) => within(pieces[r], [x, z], .3)) : undefined; return q === undefined ? y : topOf(q); }, got = new Map<number, number>(), aside = new Map<number, number>(); let off = 0;
    for (const { x, z, dx, dz } of walk) for (const v of [-.5, -.17, .17, .5]) { const p: P2 = [x - dz * v * (s.wide - .2), z + dx * v * (s.wide - .2)], q = carry.find((r) => within(pieces[r], p, .3)); if (q === undefined) off++; else { got.set(q, (got.get(q) ?? 0) + 1); const e = pieces[q].zone; if (e) aside.set(q, (aside.get(q) ?? 0) + (p[0] - pieces[q].x) * e.ax + (p[1] - pieces[q].z) * e.az); } }
    const shut = pieces.find((q) => (q.kind === 'bay' || pods.has(q.owner)) && q.y + q.hy > y && walk.some(({ x, z, dx, dz }) => ((v) => q.y - q.hy > v - .5 && q.y - q.hy < v + 2.2)(high([x, z])) && [-.4, 0, .4].some((v) => within(q, [x - dz * v * s.wide, z + dx * v * s.wide])))); if (shut) bad(s.id, 'street', `runs into ${shut.id}`);
    if (off) bad(s.id, 'air', `${Math.ceil(off / 4)} m of it lie beside ${s.on}, over nothing`);
    for (const [q, c] of got) { const area = Math.min(c * s.wide / 4, 4 * pieces[q].hx * pieces[q].hz); const paved = (deck ? .5 : 1) * STREET.dead * area; pieces[q].dead += paved; if (aside.has(q)) pieces[q].off = (pieces[q].off ?? 0) + paved * aside.get(q)! / c; if (!deck) pieces[q].live += STREET.live * area; }
  }
  function along(line: number[][]): { x: number; z: number; dx: number; dz: number; i: number; t: number }[] { const out: { x: number; z: number; dx: number; dz: number; i: number; t: number }[] = []; for (let i = 0; i + 1 < line.length; i++) { const [ax, az] = line[i], [bx, bz] = line[i + 1], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l)); if (l) for (let j = 0; j < n; j++) { const t = (j + .5) / n; out.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: (bx - ax) / l, dz: (bz - az) / l, i, t }); } } return out; }

  // ---- doors and lifts
  for (const b of plan.buildings) for (const d of b.doors ?? []) {
    const y = graph.levels.get(d.street), h = built.get(b.id), st = plan.streets.find((s) => s.id === d.street); if (!h) continue; if (y === undefined || !st) { bad(b.id, 'door', `door on ${d.street}, which is not there`); continue; }
    const s = (y - h.base) / h.storey; if (s < -.35 || s > h.n + .05) bad(b.id, 'door', `door on ${d.street} at ${y.toFixed(1)} m misses the building`);
    else if (!along(st.line as unknown as number[][]).some(({ x, z }) => h.cells.some((f) => within(f, [x, z], st.wide / 2 + 3)))) bad(b.id, 'door', `door on ${d.street}, which does not pass it`); else graph.levels.set(`${b.id} lobby on ${d.street}`, y);
  }
  for (const l of plan.lifts) {
    const h = built.get(l.in); if (!h) { bad(l.id, 'lift', `is in ${l.in}, which is not there`); continue; }
    for (const st of l.stops) { const y = graph.levels.get(st) ?? (/^\d+$/.test(st) ? h.base + Number(st) * h.storey : undefined); if (y === undefined || y < h.base - 1 || y > h.top + 1) bad(l.id, 'lift', `stop ${st} is outside its shaft`); }
    for (let s = 0; s < h.n; s++) if (h.at(l.bay[0], l.bay[1], s) < 0) { bad(l.id, 'lift', 'its shaft crosses a hole'); break; }
  }

  finish();
  graph.refused = faults.length > 0; if (graph.layers.length) above(graph);
  return { graph, faults };

  /** put the layers in an order in which everything comes after what it rests on */
  function sort(): boolean {
    const done = new Uint8Array(raw.length), order: number[] = [];
    for (let l = 0; l < raw.length; l++) { const stack = [l]; while (stack.length) { const at = stack[stack.length - 1]; if (done[at] === 2) { stack.pop(); continue; } if (done[at] === 1) { done[at] = 2; order.push(at); stack.pop(); continue; } done[at] = 1; for (const q of raw[at].needs) if (q !== at) { if (done[q] === 1) { bad(pieces[raw[at].ids[0]]?.owner ?? '?', 'circle', 'holds itself up in a circle'); return false; } if (!done[q]) stack.push(q); } } }
    const rank = new Int32Array(raw.length); order.forEach((l, i) => { rank[l] = i; }); graph.layers = order.map((l) => raw[l].ids);
    pieces.forEach((p, i) => { p.layer = rank[home[i]]; }); return true;
  }
  function finish(): void {
    home = pieces.map((p) => p.layer); faces(); if (!sort()) return;
    const n = pieces.length, { owners, near } = graph, meet = (a: string, b: string): void => { if (a !== b) { (near.get(a) ?? near.set(a, new Set()).get(a)!).add(b); (near.get(b) ?? near.set(b, new Set()).get(b)!).add(a); } };
    pieces.forEach((p, i) => { const l = owners.get(p.owner); if (l) l.push(i); else owners.set(p.owner, [i]); for (const q of p.on) meet(p.owner, pieces[q].owner); for (const q of p.side) if (q >= 0) meet(p.owner, pieces[q].owner); for (const q of p.ties ?? []) meet(p.owner, pieces[q].owner); });
    for (const f of graph.frames) for (const i of [...f.ids, ...f.seats]) meet(f.owner, pieces[i].owner);
    graph.storeys = rows.filter((r) => r.ids.length).sort((a, b) => b.y - a.y).map((r) => r.ids);
    graph.cap = new Float32Array(n).fill(Infinity); graph.frameCap = new Float32Array(graph.frames.length).fill(Infinity);
    const out = pieces.find((p) => p.y - p.hy < -.01 || p.y + p.hy > 500.01); if (out) bad(out.owner, 'cube', `${out.id} is outside 0 to 500 m`);
    shared(); needles(); strung();

    const sloping = banks();
    // does it stand, and how big must everything be?
    let st = solve(graph, new Uint8Array(n)); if (cliff.brow(st)) { if (!sort()) return; for (const p of pieces) for (const q of p.ties ?? []) meet(p.owner, pieces[q].owner); st = solve(graph, new Uint8Array(n)); }
    cliff.press(st); const said = new Set<string>(), once = (p: Piece, rule: Rule, why: string): void => { if (!said.has(p.owner + rule)) { said.add(p.owner + rule); bad(p.owner, rule, why); } };
    const far = Float32Array.from(st.past, (v, i) => st.stands[i] ? v : Infinity), worst = new Map<string, number>(); // how far out what does not stand would be
    for (const l of graph.layers) {
      const left = l.filter((i) => !st.stands[i]); if (!left.length) continue;
      for (const i of left) pieces[i].on.forEach((q, c) => { far[i] = Math.min(far[i], far[q] + Math.max(0, ...pieces[i].grip?.[c]?.far ?? [])); });
      for (let grew = true; grew;) { grew = false; for (const i of left) pieces[i].side.forEach((q, s) => { if (q < 0) return; const d = far[q] + 2 * (s % 2 ? pieces[i].hz : pieces[i].hx); if (d < far[i] - 1e-3) { far[i] = d; grew = true; } }); }
      for (const i of left) { const o = pieces[i].owner, w = worst.get(o); if (w === undefined || (far[i] > far[w] && far[i] < Infinity) || far[w] === Infinity) worst.set(o, i); }
    }
    for (const i of worst.values()) { const p = pieces[i]; if (far[i] < Infinity) once(p, 'reach', `${p.id} ends ${far[i].toFixed(1)} m past the last foot that holds it, and has no two supports within ${p.span.toFixed(0)} m. ${p.mat} reaches ${p.over} m in all, counted from the ground`); else once(p, 'air', `${p.id} has nothing under it`); }
    for (const b of built.values()) legs(b, once);
    const spare = new Map(plan.buildings.map((b) => [b.id, b.spare ?? SPARE]));
    pieces.forEach((p, i) => {
      const by = spare.get(p.owner) ?? SPARE, load = st.load[i], area = 4 * p.hx * p.hz; graph.cap[i] = Math.max(load * by, (p.dead + p.live) * 2); if (!st.stands[i]) return;
      if (load * by > p.max * (1 + 1e-6)) once(p, 'load', `${p.id} carries ${load.toFixed(0)} t. With ${by} times to spare that is over the ${p.max.toFixed(0)} t it can take`);
      if (p.ground && load / area > p.bed) once(p, 'ground', `${p.id} presses ${(load / area).toFixed(0)} t/m² on ground that takes ${p.bed.toFixed(0)}${sloping.has(i) ? ` so near the edge of a slope of ${sloping.get(i)} degrees. Set it back, hold the slope with a wall, or stand it on rock` : ''}`);
      if (st.gap[i] > 0 && p.kind === 'bay') { const m = load / area * st.gap[i] ** 2 / 8; if (m > MATS[p.mat].bend) once(p, 'bend', `${p.id} carries ${(load / area).toFixed(0)} t/m² across ${st.gap[i].toFixed(0)} m: ${m.toFixed(0)} tonne-metres a metre, over ${MATS[p.mat].bend}`); }
      if (st.gap[i] > 0 && p.kind === 'deck') { const m = load / area * st.gap[i] ** 2 / 8, take = DECKS[p.mat](2 * p.hy); if (m > take) once(p, 'bend', `${p.id} carries ${(load / area).toFixed(1)} t/m² across ${st.gap[i].toFixed(0)} m: ${m.toFixed(0)} tonne-metres a metre, over the ${take.toFixed(0)} of a ${p.mat} deck ${(2 * p.hy).toFixed(1)} m deep`); }
      if (st.mode[i] === Mode.Bears && p.on.length && p.kind === 'bay' && pieces[p.on[0]].owner !== p.owner) { const a = p.on.reduce((v, q, c) => st.stands[q] ? v + (p.grip?.[c]?.area ?? area) : v, 0), take = Math.min(MATS[p.mat].max, ...p.on.map((q) => MATS[pieces[q].mat]?.max ?? EARTH.rock.bed)); if (load / a * by > take) once(p, 'load', `${p.id} stands on ${a.toFixed(1)} m² and crushes it: ${(load / a * by).toFixed(0)} t/m² with its spare, over ${take}`); }
      if (p.kind === 'post') for (const q of p.on) if (pieces[q].kind === 'bay' && pieces[q].y < p.y && !within(p, [pieces[q].x, pieces[q].z], .2) && !onWall(p, pieces[q])) { const v = 2 * (2 * p.hx + 2 * p.hz + 2 * PUNCH.deep) * PUNCH.deep * PUNCH.shear; if (load > v) once(p, 'post', `${p.id} brings ${load.toFixed(0)} t down on the middle of a slab, which breaks at ${v.toFixed(0)}. Put it over a column`); }
    });
    // an arch that springs from a building shoves its floors outward: the bay it stands on and the two beside it take that
    for (const { frame, q, x, z, y, by } of shoves) { const p = pieces[q], v = st.frameLoad[frame] * by, take = 3 * TIE * 4 * p.hx * p.hz, c = Math.cos(p.yaw), e = Math.sin(p.yaw), along = Math.abs(x * c - z * e) > Math.abs(x * e + z * c) ? 1 : 0; for (const r of [q, p.side[along], p.side[along + 2]]) tug(r < 0 || pieces[r].owner !== p.owner ? q : r, v / 3, graph.frames[frame].owner); graph.pulls.push({ on: q, frame, x: x * v, z: z * v, y }); if (v * SPARE > take) once(pieces[graph.frames[frame].ids[0]], 'arch', `shoves ${p.id} outward with ${v.toFixed(0)} t. With ${SPARE} times to spare that is over the ${take.toFixed(0)} its floor takes`); }
    for (const { i, on, by } of pushes) { const p = pieces[on], v = st.load[i] * by * SPARE, take = TIE * 4 * p.hx * p.hz; if (p.kind === 'bay') tug(on, v / SPARE, pieces[i].owner); if (p.kind === 'bay' && v > take) once(pieces[i], 'lean', `${pieces[i].id} kicks ${p.id} outward with ${v.toFixed(0)} t, over the ${take.toFixed(0)} it takes`); }
    // ropes, leaning legs, arches and shelves: all that takes hold of one bay, added up
    for (const [q, { t, who }] of tugs) { const p = pieces[q], take = TIE * 4 * p.hx * p.hz; if (who.size && t * SPARE > take * (1 + 1e-6)) once(p, 'end', `${p.id} is pulled and pushed sideways with ${t.toFixed(0)} t in all, by ${[...who].slice(0, 4).join(', ')}${who.size > 4 ? ` and ${who.size - 4} more` : ''}: it holds ${(take / SPARE).toFixed(0)}`); }
    // posts on one slab, added up as well: each uses a part of what it can take before they go through it.
    const punched = new Map<number, { part: number; n: number }>(); pieces.forEach((p, i) => { if (p.kind !== 'post' || !st.stands[i] || rope(p)) return; const w = 2 * (p.frame >= 0 ? p.hz : p.hx), v = 2 * (w + 2 * p.hz + 2 * PUNCH.deep) * PUNCH.deep * PUNCH.shear; p.on.forEach((q, c) => { const b = pieces[q]; if (b.kind !== 'bay' || !st.stands[q] || b.y > p.y || p.frame < 0 && within(p, [b.x, b.z], .2) || onWall(p, b)) return; let sum = 0; p.on.forEach((r, j) => { if (st.stands[r]) sum += p.share ? p.share[j] : p.grip?.[j]?.area ?? 1; }); const e = punched.get(q) ?? punched.set(q, { part: 0, n: 0 }).get(q)!; e.part += st.load[i] * (p.share ? p.share[c] : p.grip?.[c]?.area ?? 1) / sum / v; e.n++; }); });
    for (const [q, { part, n }] of punched) if (part > 1 && n > 1) once(pieces[q], 'post', `${pieces[q].id}: the posts on the middle of this slab bring down ${part.toFixed(1)} times what breaks it, all together`);
    graph.frames.forEach((f, j) => { const w = st.frameLoad[j]; graph.frameCap[j] = Math.max(1, w * SPARE); if (w * SPARE > f.max) once(pieces[f.ids[0]], 'load', `carries ${w.toFixed(0)} t in all. With ${SPARE} times to spare that is over the ${f.max.toFixed(0)} t that it, and the rock at its feet, can take`); });
    for (const c of cuts) for (const i of c.roof) if (st.stands[i]) {
      const p = pieces[i], cover = 2 * p.hy, q = st.load[i] / c.area, foot = p.on.reduce((a, r) => a + 4 * pieces[r].hx * pieces[r].hz, 0), press = st.gap[i] > 0 ? 2 * (q * st.gap[i] ** 2 / (8 * .7 * cover)) / (.3 * cover) : foot ? st.load[i] / foot : 0; // (a flat arch in the rock, or the head of a pier)
      if (press > EARTH.rock.bed) once(p, 'hall', `${p.id} carries ${q.toFixed(0)} t/m²: its rock is pressed at ${press.toFixed(0)} t/m², over ${EARTH.rock.bed}`);
    }
    for (const c of cuts) for (const i of c.rim) if (st.load[i] / c.area > EARTH.rock.bed) once(pieces[i], 'hall', `the rock beside it is pressed at ${(st.load[i] / c.area).toFixed(0)} t/m², over ${EARTH.rock.bed}`);
    blown(graph, [...laid.values()], bows, deckUnder, (what, rule, why) => { if (!said.has(what + rule)) { said.add(what + rule); bad(what, rule, why); } });
    for (const t of steady(graph, st)) once(pieces[t.at], t.rule, `${pieces[t.at].id} and all above it: ${t.why}`);
  }

  /** the deck that a house stands on, or the house under it */
  function deckUnder(id: string): string | null { for (let b = plan.buildings.find((q) => q.id === id), n = 0; b && n < 200; n++) { const on = b.on.split(' + ')[0], d = /^span:(.+)$/.exec(on); if (d) return d[1]; const h = /^(?:roof:|floor:)?([^@]+)/.exec(on)?.[1]; b = plan.buildings.find((q) => q.id === h); } return null; }
  /** each part of a storey that is joined within that storey: a tower of its own up to where it widens, whatever it is tied to over its head */
  function legs(h: Built, once: (p: Piece, rule: Rule, why: string) => void): void {
    let below = new Map<number, { thin: number; tall: number }>(); const lim = (h.b.sunk ?? 0) >= h.n * h.storey * NEEDLE.sunk ? NEEDLE.slim : h.m.slim;
    for (let s = -h.low; s < h.n; s++) {
      const now = new Map<number, { thin: number; tall: number }>();
      for (const p of storeyOf(h, s)) {
        if (now.has(p)) continue; const part = [p], leg = { thin: Infinity, tall: h.storey }; now.set(p, leg); for (const q of part) for (const r of pieces[q].side) if (r >= 0 && !now.has(r)) { now.set(r, leg); part.push(r); }
        const pts = part.flatMap((q) => cornersOf(pieces[q])); for (const e of edges(hull(pts))) { const v = pts.map(([x, z]) => x * e.nx + z * e.nz); leg.thin = Math.min(leg.thin, Math.max(...v) - Math.min(...v)); }
        let under = 0; for (const q of part) for (const r of pieces[q].on) { const b = below.get(r); if (b && b.thin < 1.5 * leg.thin) under = Math.max(under, b.tall); } leg.tall += under;
        if (leg.tall > 10.5 && leg.tall / leg.thin > lim) return once(pieces[part[0]], 'slim', `at storey ${s} a part of it ${leg.thin.toFixed(1)} m wide has stood alone for ${leg.tall.toFixed(0)} m: over ${lim} to 1 for ${h.b.mat}`);
      }
      below = now;
    }
  }
  /** a post three quarters as thick as the bay it stands on, in a house of thick walls: it stands on the wall */
  function onWall(p: Piece, b: Piece): boolean { return b.mat === 'walled' && 2 * Math.min(p.hz, p.frame >= 0 ? p.hz : p.hx) > 1.5 * Math.min(b.hx, b.hz); }
  /** ropes and chains hold up nothing twice, and may hang down through a house */
  function rope(p: Piece): boolean { return p.frame >= 0 && p.hz < .1; }
  /** one stands on the other, or on another piece of the same arch: slanting boxes overlap a little there */
  function meets(p: Piece, i: number, q: Piece, j: number): boolean { return p.on.includes(j) || q.on.includes(i) || q.frame >= 0 && p.on.some((r) => pieces[r].frame === q.frame) || p.frame >= 0 && q.on.some((r) => pieces[r].frame === p.frame) || springs(p, i, q) || springs(q, j, p) || p.kind === 'deck' && q.kind === 'deck' && [[p, q], [q, p]].some(([a, b]) => a.side.some((r) => r >= 0 && pieces[r].owner === b.owner && a.owner !== b.owner)); }
  /** the first or last length of an arch, in the wall of the building it springs from */
  function springs(p: Piece, i: number, q: Piece): boolean { if (p.kind !== 'arch' || p.frame < 0) return false; const { ids, seats } = graph.frames[p.frame]; return (ids[0] === i || ids[ids.length - 1] === i) && seats.some((v) => pieces[v].owner === q.owner); }
  /** two things in one place: each would seem to hold up what only one can */
  function shared(): void {
    const grid = new Map<number, number[]>(), S = 12, seen = new Set<string>();
    pieces.forEach((p, i) => {
      const r = Math.hypot(p.hx, p.hz), a0 = Math.floor((p.x - r) / S), a1 = Math.floor((p.x + r) / S), b0 = Math.floor((p.z - r) / S), b1 = Math.floor((p.z + r) / S), c0 = Math.floor((p.y - p.hy) / S), c1 = Math.floor((p.y + p.hy) / S), met = new Set<number>();
      for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) for (let c = c0; c <= c1; c++) { const k = ((a + 4096) * 8192 + b + 4096) * 1024 + c + 512, l = grid.get(k); if (!l) { grid.set(k, [i]); continue; } for (const q of l) met.add(q); l.push(i); }
      for (const q of met) { const o2 = pieces[q]; if (rope(p) || rope(o2) || Math.min(p.y + p.hy, o2.y + o2.hy) - Math.max(p.y - p.hy, o2.y - o2.hy) < .1 || o2.owner === p.owner && (p.frame >= 0 || o2.frame >= 0 || p.kind === 'bay' || p.kind === o2.kind && p.kind !== 'post') || p.kind === 'rock' && o2.kind === 'rock' || meets(p, i, o2, q)) continue; const g = overlap(p, o2); if (!g || g.thin < Math.min(LIP, Math.min(p.hx, p.hz, o2.hx, o2.hz) / 2)) continue; const key = [p.owner, o2.owner].sort().join('|'); if (!seen.has(key)) { seen.add(key); bad(p.owner, 'shared', `${p.id} is in the same place as ${o2.id}`); } }
    });
  }
  /** on the floor of a hall: the ground over its head is none of its business */
  function inside(p: Piece): boolean { return cuts.some((c) => Math.abs(p.y - p.hy - c.h.floor) < .1 && c.cells.some((q) => within(q, [p.x, p.z]))); }
  /** rock breaks too: whatever stands on, or is let into, a pillar or a blade of it that is over 8 times as tall as it is thin is refused */
  function needles(): void {
    const done = new Set<string>(), halls_ = new Set((plan.halls ?? []).map((h) => h.id)), feel = [1, 2, 4, 7, 11, 16, 23, 31, 40];
    for (const p of pieces) if (p.ground && !(p.kind === 'rock' && halls_.has(p.owner)) && !done.has(p.owner) && !inside(p)) for (let a = 0; a < 8; a++) {
      const y = plan.ground(p.x, p.z), ux = Math.cos(a * Math.PI / 8), uz = Math.sin(a * Math.PI / 8), drop = (r: number): number => y - plan.ground(p.x + ux * r, p.z + uz * r); if (Math.min(Math.max(...feel.map(drop)), Math.max(...feel.map((r) => drop(-r)))) < PILLAR) continue;
      // how low the ground lies within so many metres, on either side; then the thinnest place for each height
      const low: number[][] = [[], []]; for (const [n, d] of [1, -1].entries()) { let most = 0; for (let r = 0; r <= 40; r += .25) low[n].push(most = Math.max(most, drop(d * r))); }
      for (let w = 2; w <= 160; w++) { let tall = 0; for (let i = Math.max(0, w - 160); i <= Math.min(160, w); i++) tall = Math.max(tall, Math.min(low[0][i], low[1][w - i])); if (tall > PILLAR * (w - 1) / 4) { // (felt every quarter of a metre: it may be that much thinner)
        done.add(p.owner); bad(p.owner, 'earth', `${p.kind === 'rock' ? 'is let into' : 'stands on'} a pillar of rock ${(w / 4).toFixed(1)} m wide and ${tall.toFixed(0)} m tall`); break; } } if (done.has(p.owner)) break;
    }
  }
  /** ropes and cables run through the air: past every piece but those they are tied to. (The rock they start in is asked in cliff.ts) */
  function strung(): void {
    const grid = new Map<number, number[]>(), S = 12, key = (a: number, b: number, c: number): number => ((a + 4096) * 8192 + b + 4096) * 1024 + c + 512, cells = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, f: (k: number) => void): void => { for (let a = Math.floor(x0 / S); a <= Math.floor(x1 / S); a++) for (let b = Math.floor(z0 / S); b <= Math.floor(z1 / S); b++) for (let c = Math.floor(y0 / S); c <= Math.floor(y1 / S); c++) f(key(a, b, c)); };
    const ropes = graph.frames.filter((f) => f.ids.length && pieces[f.ids[0]].kind === 'post' && rope(pieces[f.ids[0]])); if (!ropes.length) return;
    pieces.forEach((p, i) => { if (rope(p) || p.kind === 'rock' && p.ground) return; const r = Math.hypot(p.hx, p.hz), h = p.hy + (p.tilt ? p.hx * Math.abs(Math.sin(p.tilt)) : 0); cells(p.x - r, p.x + r, p.z - r, p.z + r, p.y - h, p.y + h, (k) => { const l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); }); });
    for (const f of ropes) {
      const ends = f.seats.map((q) => pieces[q]); let hit = -1;
      for (const i of f.ids) if (rope(pieces[i]) && hit < 0) {
        const p = pieces[i], up = p.hy > p.hx, l = up ? p.hy : p.hx, ct = Math.cos(p.tilt), d = up ? [0, 1, 0] : [Math.cos(p.yaw) * ct, Math.sin(p.tilt), -Math.sin(p.yaw) * ct], a = [p.x - d[0] * l, p.y - d[1] * l, p.z - d[2] * l], b = [p.x + d[0] * l, p.y + d[1] * l, p.z + d[2] * l], met = new Set<number>();
        cells(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2]), Math.min(a[1], b[1]), Math.max(a[1], b[1]), (k) => { for (const q of grid.get(k) ?? []) met.add(q); });
        for (const q of met) { const o2 = pieces[q]; if (o2.owner === p.owner || f.seats.includes(q) || o2.kind === 'arch' && ends.some((e) => e.kind === 'rock' && e.owner === o2.owner)) continue; // (a lamp in a hall hangs from its ribs as well)
          const got = through(o2, a, b); if (!got) continue;
          // it leaves from the middle of a bay: the wall of its own house, up to there, is where it is let in
          if (ends.some((e) => e.owner === o2.owner && got.every((t) => Math.hypot(a[0] + (b[0] - a[0]) * t - e.x, a[2] + (b[2] - a[2]) * t - e.z) <= Math.hypot(e.hx, e.hz) + .5))) continue; hit = q; break; }
      }
      if (hit >= 0) bad(f.owner, 'shared', `runs through ${pieces[hit].id}`);
    }
  }
  /** where a line from a to b goes into a box and where it comes out, as parts of the line, or null */
  function through(p: Piece, a: number[], b: number[]): [number, number] | null {
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw), ct = Math.cos(p.tilt), st = Math.sin(p.tilt), at = (v: number[]): number[] => { const x = v[0] - p.x, y = v[1] - p.y, z = v[2] - p.z, u = x * c - z * s, w = x * s + z * c; return [u * ct + y * st, -u * st + y * ct, w]; }, u = at(a), v = at(b), h = [p.hx, p.hy, p.hz]; let t0 = 0, t1 = 1;
    for (let i = 0; i < 3; i++) { const d = v[i] - u[i], e = h[i] - .02; if (e <= 0) return null; if (Math.abs(d) < 1e-9) { if (Math.abs(u[i]) >= e) return null; continue; } const p0 = (-e - u[i]) / d, p1 = (e - u[i]) / d; t0 = Math.max(t0, Math.min(p0, p1)); t1 = Math.min(t1, Math.max(p0, p1)); if (t0 >= t1) return null; }
    return [t0, t1];
  }
  /** loose ground near its own slope carries less than flat ground: written into each foot. (A step lower than its width is a small slope, not a cliff.) Returns those it matters for, and the slope in degrees */
  function banks(): Map<number, number> {
    const out = new Map<number, number>(); if (!plan.earth) return out; const walls = new Set((plan.walls ?? []).map((w) => w.id)), feet = pieces.map((p, i) => ({ p, i })).filter(({ p }) => p.ground && p.bed < EARTH.rock.bed && !walls.has(p.owner) && !inside(p)), wide = new Map<string, [number, number, number, number]>();
    for (const { p } of feet) { const r = Math.min(p.hx, p.hz), b = wide.get(p.owner) ?? [Infinity, -Infinity, Infinity, -Infinity]; wide.set(p.owner, [Math.min(b[0], p.x - r), Math.max(b[1], p.x + r), Math.min(b[2], p.z - r), Math.max(b[3], p.z + r)]); }
    for (const { p, i } of feet) {
      const b = wide.get(p.owner)!, broad = Math.min(BANK.wide, b[1] - b[0], b[3] - b[2]), far = BANK.feel * broad, y = p.y - p.hy - (graph.sunk.get(p.owner) ?? 0), c = Math.cos(p.yaw), s = Math.sin(p.yaw); let steep = 0;
      for (let a = 0; a < 16; a++) {
        const cx = Math.cos(a * Math.PI / 8), cz = Math.sin(a * Math.PI / 8), edge = Math.min(p.hx / Math.max(1e-6, Math.abs(cx * c - cz * s)), p.hz / Math.max(1e-6, Math.abs(cx * s + cz * c))); let most = 0, at = 0;
        for (let r = 1; r <= Math.max(3, far); r++) { const v = (y - plan.ground(p.x + cx * (edge + r), p.z + cz * (edge + r))) / Math.max(r, broad / 4); if (v > most) { most = v; at = r; } }
        if (most > Math.max(steep, .02) && !cliff.held(i, [p.x, p.z], [p.x + cx * (edge + at + 1.5), p.z + cz * (edge + at + 1.5)])) steep = most;
      }
      if (steep) { p.bed *= BANK.carries(steep); out.set(i, Math.round(Math.atan(steep) * 180 / Math.PI)); }
    }
    return out;
  }
  /** soil and fill lie at their own slope. A face steeper than that is refused, however it is cut, unless a wall stands in it: then what is on that ground needs the wall */
  function faces(): void {
    if (!plan.earth) return; const done = new Set<string>();
    const look = (what: string, p: number | null, x: number, z: number): void => { if (done.has(what)) return; const y = plan.ground(x, z), top = plan.earth!(x, z)[0]; if (top.is === 'rock') return; for (const r of [4, 8, 16]) for (let a = 0; a < 16; a++) { const drop = y - plan.ground(x + r * Math.cos(a * Math.PI / 8), z + r * Math.sin(a * Math.PI / 8)); if (Math.min(drop, top.deep) - 2 > r * Math.tan(EARTH[top.is].lean * Math.PI / 180) && !cliff.held(p, [x, z], [x + (r + 1.5) * Math.cos(a * Math.PI / 8), z + (r + 1.5) * Math.sin(a * Math.PI / 8)])) { done.add(what); bad(what, 'earth', `beside a ${drop.toFixed(0)} m face of ${top.is}, steeper than the ${EARTH[top.is].lean} degrees it lies at`); return; } } };
    const walls = new Set((plan.walls ?? []).map((w) => w.id)); for (const [n, p] of pieces.entries()) if (p.ground && !walls.has(p.owner) && !inside(p)) { const r = Math.max(p.hx, p.hz); for (let u = -r - 12; u <= r + 12; u += 4) for (let v = -r - 12; v <= r + 12; v += 4) look(p.owner, n, p.x + u, p.z + v); }
    for (const s of plan.streets) if (s.on === 'ground') for (const q of along(s.line as unknown as number[][])) for (let v = -s.wide / 2 - 4; v <= s.wide / 2 + 4; v += 4) look(s.id, null, q.x - q.dz * v, q.z + q.dx * v);
  }
}
