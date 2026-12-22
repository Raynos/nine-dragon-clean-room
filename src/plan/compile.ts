// The plan, made into pieces that each name what holds them up, and refused with a reason when it would not stand.
import { ARCH, ARCHES, CONCRETE, EARTH, MATS, NEEDLE, POST, PUNCH, RAKE, ROCK, SPARE, STREET, type Mat } from '../fall/materials';
import { LIP, Mode, solve, type Graph, type Grip, type Piece } from '../fall/graph';
import { corners as cornersOf, edges, hull, nearest, overlap, within, type Foot, type P2 } from '../fall/shape';
import { steady } from '../fall/steady';
import type { Arch, Building, Hall, Piers, Plan, Rakers, Span } from './plan';

export type Rule = 'number' | 'name' | 'rest' | 'circle' | 'size' | 'cube' | 'street' | 'door' | 'lift' | 'end' | 'steep' | 'earth' | 'shared' | 'air' | 'reach' | 'load' | 'bend' | 'post' | 'tips' | 'slim' | 'ground' | 'arch' | 'lean' | 'hall';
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

interface Built { b: Building; m: Mat; base: number; storey: number; n: number; top: number; ni: number; nk: number; at: (i: number, k: number, s: number) => number; cells: Foot[] }
interface Laid { s: Span; ids: number[]; cuts: number[]; a: P2; ux: number; uz: number; len: number; deep: number; y: (t: number) => number; piers: { at: number; id: number; tall: number }[] }
interface Arched { a: Arch; ids: number[]; from: P2; ux: number; uz: number; len: number; y: (t: number) => number }
/** a hall: the blocks of its roof, and the solid rock round them */
interface Cut { h: Hall; ceiling: number; roof: number[]; rim: number[]; cells: Foot[]; area: number }
interface Plot { ni: number; nk: number; cells: Foot[]; wrap: boolean; spread: number }
const TALL = 3.5, BAY = 5, DECK = 5, ROOF = 8;
/** ground samples are at most this far apart, so that no gully hides between them */
const FEEL = 2.5;

export function compile(plan: Plan, o: Options = {}): Made {
  const faults: Fault[] = [], bad = (what: string, rule: Rule, why: string): void => { faults.push({ what, rule, why }); };
  const pieces: Piece[] = [], raw: { ids: number[]; needs: Set<number> }[] = [], graph: Graph = { pieces, layers: [], frames: [], cap: new Float32Array(0), frameCap: new Float32Array(0), levels: new Map(), owners: new Map(), near: new Map(), storeys: [], sunk: new Map(), refused: false };
  if (!sound(plan, bad)) return { graph: { ...graph, refused: true }, faults };

  const built = new Map<string, Built>(), laid = new Map<string, Laid>(), rows: number[][] = [], pushes: { i: number; on: number; by: number }[] = [];
  const layer = (): number => raw.push({ ids: [], needs: new Set() }) - 1;
  const add = (p: Omit<Piece, 'on' | 'side' | 'frame'>): number => { const n = pieces.push({ ...p, on: [], side: [-1, -1, -1, -1], frame: -1 }) - 1; raw[p.layer].ids.push(n); return n; };
  const rests = (i: number, on: { q: number; grip: Grip | null }[]): void => { const p = pieces[i]; for (const { q, grip } of on) { p.on.push(q); if (grip || p.grip) (p.grip ??= p.on.slice(1).map(() => null))[p.on.length - 1] = grip; raw[p.layer].needs.add(pieces[q].layer); } };
  /** which of these pieces lie under a foot, and how much of it */
  const under = (f: Foot, ids: Iterable<number>): { q: number; grip: Grip | null }[] => { const out: { q: number; grip: Grip | null }[] = []; for (const q of ids) { const g = overlap(f, pieces[q]); if (g && g.area > .05) out.push({ q, grip: g.area > .98 * 4 * f.hx * f.hz ? null : { area: g.area, far: g.far } }); } return out; };
  const storeyOf = (h: Built, s: number): number[] => { const out: number[] = []; for (let k = 0; k < h.nk; k++) for (let i = 0; i < h.ni; i++) { const q = h.at(i, k, s); if (q >= 0) out.push(q); } return out; };
  const bed = (x: number, z: number, dug: number, wide: number): number => { // the weakest of what is under a foot, which spreads its load one in two as it goes down
    let top = -dug, least = Infinity; for (const l of plan.earth?.(x, z) ?? [{ is: 'rock' as const, deep: Infinity }]) { const low = top + l.deep; if (low > 0) { const d = Math.max(0, top); if (d > 2 * wide) break; least = Math.min(least, EARTH[l.is].bed * (1 + d / wide) ** 2); } top = low; } return least; };
  const isRock = (x: number, z: number): boolean => (plan.earth?.(x, z)[0].is ?? 'rock') === 'rock';

  // ---- streets on the ground: the only heights anybody writes
  const levelOf = (id: string): number | null => {
    const s = plan.streets.find((q) => q.id === id); if (!s) return null;
    if (s.on === 'ground') return s.line.reduce((a, [x, z, y]) => a + (y ?? plan.ground(x, z)), 0) / s.line.length;
    const r = hostOf(s.on); if (r) return r.y;
    if (s.on.startsWith('span:')) { const q = laid.get(s.on.slice(5)); return q ? q.y(q.len / 2) : null; }
    return null;
  };
  /** a roof or a floor of a building, and the storey under it */
  function hostOf(on: string): { h: Built; y: number; s: number } | null {
    const m = /^(roof|floor):([^@]+)(?:@(\d+))?$/.exec(on), h = m && built.get(m[2]); if (!m || !h) return null;
    const s = m[1] === 'roof' ? h.n : Number(m[3]); return s >= 1 && s <= h.n ? { h, y: h.base + s * h.storey, s: s - 1 } : null;
  }

  // ---- halls in the rock, the lowest first. What stands over one stands on its roof
  const cuts: Cut[] = [], halls = (plan.halls ?? []).filter((h) => h.foot || h.round).map((h) => ({ h, foot: h.foot ? { x: (h.foot[0] + h.foot[2]) / 2, z: (h.foot[1] + h.foot[3]) / 2, hx: (h.foot[2] - h.foot[0]) / 2, hz: (h.foot[3] - h.foot[1]) / 2, yaw: 0 } : { x: h.round!.mid[0], z: h.round!.mid[1], hx: h.round!.r, hz: h.round!.r, yaw: 0 } }));
  const dugIn = halls.length ? plan.buildings.flatMap((b) => { const g = b.on === 'ground' ? plotOf(b) : ''; return typeof g === 'string' ? [] : [{ cells: g.cells, base: Math.min(...g.cells.flatMap(under5)) }]; }) : [];
  for (const h of [...(plan.halls ?? [])].sort((a, b) => a.floor - b.floor)) dig(h);

  // ---- buildings, each after what it stands on
  const names = new Set(plan.buildings.map((q) => q.id)), todo = [...plan.buildings];
  for (let waited = 0; todo.length && waited <= todo.length;) {
    const b = todo.shift()!, on = /^(?:roof|floor):([^@]+)/.exec(b.on)?.[1];
    if (on && !built.has(on)) { if (names.has(on)) { todo.push(b); waited++; } else bad(b.id, 'rest', `stands on ${b.on}, which is not there`); continue; }
    waited = 0;
    const air = o.keep && b.on.startsWith('air:') ? Number(b.on.slice(4)) : null, host = on ? hostOf(b.on) : null;
    if (air !== null) bad(b.id, 'rest', `rests on '${b.on}': that is no ground, roof or floor`);
    else if (on && !host) { bad(b.id, 'rest', `stands on ${b.on}, which is not there`); continue; }
    else if (!on && b.on !== 'ground') { bad(b.id, 'rest', `rests on '${b.on}': that is no ground, roof or floor`); continue; }
    raise(b, host, air);
  }
  if (todo.length) bad(todo[0].id, 'circle', `holds itself up in a circle: ${todo.map((b) => `${b.id} on ${b.on}`).join(', ')}`);

  function raise(b: Building, host: { h: Built; y: number; s: number } | null, air: number | null): void {
    const m = MATS[b.mat], plot = plotOf(b); if (typeof plot === 'string') return bad(b.id, 'size', plot); const { ni, nk, cells, wrap, spread } = plot;
    const big = Math.max(...cells.map((f) => 2 * Math.max(f.hx, f.hz))), small = Math.min(...cells.map((f) => 2 * Math.min(f.hx, f.hz)));
    if (big > m.bay + .01 || small < 1.5) return bad(b.id, 'size', `bays from ${small.toFixed(1)} to ${big.toFixed(1)} m: a ${b.mat} floor crosses 1.5 to ${m.bay} m by itself`);
    let low = Infinity, high = -Infinity; const feel: number[] = [];
    if (!host && air === null) for (const f of cells) { const g = under5(f); low = Math.min(low, ...g); high = Math.max(high, ...g); feel.push(Math.min(...g)); }
    const base = air ?? host?.y ?? low; let n = b.storeys ?? 0, storey = b.storey ?? TALL;
    if (b.meets) { // the roof is where that street is: the storeys are worked out from it
      const st = plan.streets.find((s) => s.id === b.meets), y = levelOf(b.meets) ?? st?.line[0][2] ?? null;
      if (y === null) return bad(b.id, 'rest', `its roof should meet ${b.meets}, which has no height yet`);
      n = Math.round((y - base) / storey); if (n < 1) return bad(b.id, 'size', `no room under ${b.meets}`); storey = (y - base) / n;
    }
    if (!(n >= 1) || n !== Math.floor(n)) return bad(b.id, 'size', `${n} storeys`);
    if (storey < 2.8 || storey > 6) return bad(b.id, 'size', `storeys of ${storey.toFixed(2)} m: they are 2.8 to 6`);
    if (high - low > n * storey) bad(b.id, 'earth', 'buried in the hill');
    if (b.sunk && (host || cells.some((f) => !isRock(f.x, f.z)))) bad(b.id, 'earth', 'its foot is sunk into something that is not rock. Nothing else holds a pull');
    const at = new Map<number, number>(), key = (i: number, k: number, s: number): number => (s * 1000 + k) * 1000 + i, idx = (i: number, k: number, s: number): number => { if (wrap) i = (i + ni) % ni; return i < 0 || k < 0 || i >= ni || k >= nk ? -1 : at.get(key(i, k, s)) ?? -1; };
    const gone = (i: number, k: number, s: number): boolean => (b.voids ?? []).some((v) => i >= v.bays[0] && i < v.bays[2] && k >= v.bays[1] && k < v.bays[3] && s >= v.from && s < v.to), roof = host && storeyOf(host.h, host.s);
    for (let s = 0; s < n; s++) {
      const l = layer(), row = raw[l].ids;
      for (let k = 0; k < nk; k++) for (let i = 0; i < ni; i++) {
        if (gone(i, k, s)) continue;
        const f = cells[k * ni + i], { hx, hz, yaw } = f, area = 4 * hx * hz, earth = s === 0 && !host && air === null, roofed = earth ? rockUnder(f, base) : [], solid = earth && !roofed.length;
        const p = add({ id: `${b.id}/${s}/${i},${k}`, kind: 'bay', owner: b.id, mat: b.mat, layer: l, x: f.x, y: base + (s + .5) * storey, z: f.z, hx, hy: storey / 2, hz, yaw, tilt: 0, dead: m.dead * area, live: m.live * area, max: m.max * area, span: m.span, over: m.over, ground: solid, bed: solid ? bed(f.x, f.z, feel[k * ni + i] - base, spread) : 0, i, k, s });
        at.set(key(i, k, s), p);
        if (s > 0) { const q = idx(i, k, s - 1); if (q >= 0) rests(p, [{ q, grip: null }]); } else rests(p, roof ? under(f, roof) : roofed);
      }
      for (const p of row) { const { i, k } = pieces[p]; pieces[p].side = [idx(i + 1, k, s), idx(i, k + 1, s), idx(i - 1, k, s), idx(i, k - 1, s)]; }
      rows.push(row);
    }
    if (b.sunk) graph.sunk.set(b.id, b.sunk);
    built.set(b.id, { b, m, base, storey, n, top: base + n * storey, ni, nk, at: idx, cells });
  }
  /** a building's bays, or what is wrong with its outline */
  function plotOf(b: Building): Plot | string {
    const want = b.bay ?? BAY, cells: Foot[] = []; if (!b.foot === !b.ring) return 'it needs a foot or a ring, and only one of them';
    if (b.ring) {
      const { mid, in: r0, out: r1, around: ni } = b.ring; if (!(r0 >= 0 && r1 > r0 && ni >= 6 && ni === Math.floor(ni))) return 'its ring makes no sense';
      const nk = Math.max(1, Math.round((r1 - r0) / want)), hz = (r1 - r0) / nk / 2;
      for (let k = 0; k < nk; k++) for (let i = 0; i < ni; i++) { const r = r0 + (2 * k + 1) * hz, a = -2 * Math.PI * (i + .5) / ni; cells.push({ x: mid[0] + r * Math.cos(a), z: mid[1] + r * Math.sin(a), hx: Math.PI * r / ni, hz, yaw: Math.PI / 2 - a }); }
      return { ni, nk, cells, wrap: true, spread: r1 - r0 };
    }
    const [x0, z0, x1, z1] = b.foot!, w = x1 - x0, d = z1 - z0; if (!(w > 0 && d > 0)) return 'its foot is the wrong way round';
    const ni = Math.max(1, Math.round(w / want)), nk = Math.max(1, Math.round(d / want)), hx = w / ni / 2, hz = d / nk / 2, yaw = (b.turn ?? 0) * Math.PI / 180, c = Math.cos(yaw), q = Math.sin(yaw), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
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
    const ni = Math.max(1, Math.round(w / want)), nk = Math.max(1, Math.round(d / want)), hx = w / ni / 2, hz = d / nk / 2, l0 = layer(), l1 = layer(), at = new Map<string, number>(), me: Cut = { h, ceiling, roof: [], rim: [], cells: [], area: 4 * hx * hz };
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
    if (h.piers) props(h.piers, me, l0); cuts.push(me);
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
  const waiting = [...plan.spans], arched = new Map<string, Arched>(), pierRows = (s: Span): Piers[] => s.piers ? [s.piers].flat() : [];
  for (let turn = 0; waiting.length && turn <= waiting.length;) { const s = waiting.shift()!; if (pierRows(s).some((r) => { const low = /^pier:(.+)$/.exec(r.on)?.[1]; return low && !laid.has(low) && waiting.some((q) => q.id === low); })) { waiting.push(s); turn++; continue; } turn = 0; lay(s); }
  if (waiting.length) bad(waiting[0].id, 'circle', 'its piers stand on each other in a circle');

  function lay(s: Span): void {
    const m = MATS[s.mat], [a, z] = s.line, whole = Math.hypot(z[0] - a[0], z[1] - a[1]), deep = s.deep ?? 1; if (whole < 1) return bad(s.id, 'size', 'it has no length');
    const ux = (z[0] - a[0]) / whole, uz = (z[1] - a[1]) / whole, yaw = Math.atan2(-uz, ux), point = (t: number): P2 => [a[0] + ux * t, a[1] + uz * t];
    const end = (e: string, last: boolean): { t: number; y: number; on: number[]; bed: number } | null => {
      const p = last ? z : a;
      if (e.startsWith('street:')) {
        const q = plan.streets.find((r) => r.id === e.slice(7)); if (!q || q.on !== 'ground') { bad(s.id, 'end', `end ${e} is no street on the ground`); return null; }
        const c = nearest(q.line as unknown as number[][], p), h = (i: number): number => q.line[i][2] ?? plan.ground(q.line[i][0], q.line[i][1]); if (c.d > q.wide / 2 + .1) { bad(s.id, 'end', `ends ${(c.d - q.wide / 2).toFixed(2)} m short of ${e}`); return null; }
        return { t: last ? whole : 0, y: h(c.i) + (c.t ? (h(c.i + 1) - h(c.i)) * c.t : 0), on: [], bed: bed(c.x, c.z, 0, s.wide) };
      }
      const [id, st] = e.split('@'), h = built.get(id), f = st === 'roof' ? h?.n ?? 0 : Number(st); if (!h || !(f >= 0 && f <= h.n && f === Math.floor(f))) { bad(s.id, 'end', `end ${e} is not there`); return null; }
      // the first wall it meets on its way out from the middle
      let best = Infinity, q = -1; for (const r of storeyOf(h, Math.max(0, f - 1))) { const t = enters(pieces[r], point(whole / 2), last ? [ux, uz] : [-ux, -uz]); if (t !== null && t < best) { best = t; q = r; } }
      if (q < 0 || best > whole / 2 + .1) { bad(s.id, 'end', q < 0 ? `end ${e} meets no wall there` : `ends ${(best - whole / 2).toFixed(2)} m short of ${e}`); return null; }
      const t = last ? whole / 2 + best : whole / 2 - best, inside = [-.35, .35].filter((v) => { const [x, y] = point(t + (last ? .2 : -.2)); return storeyOf(h, Math.max(0, f - 1)).some((r) => within(pieces[r], [x - uz * v * s.wide, y + ux * v * s.wide], .05)); });
      if (inside.length < 2) { bad(s.id, 'end', `end ${e} hangs past the corner of the wall`); return null; }
      return { t, y: h.base + f * h.storey, on: [q], bed: 0 };
    };
    const e0 = end(s.from, false), e1 = end(s.to, true); if (!e0 || !e1) return;
    const len = e1.t - e0.t; if (len < .5) return bad(s.id, 'size', 'its ends meet');
    if (Math.abs(e1.y - e0.y) / len > .4) bad(s.id, 'steep', `too steep: ${(100 * Math.abs(e1.y - e0.y) / len).toFixed(0)}%`);
    // cut at the faces of its piers and at its footings on the ground, so that every gap is measured from what really holds it
    const from = point(e0.t), y = (t: number): number => e0.y + (e1.y - e0.y) * t / len, l = layer(), ids: number[] = [], span = Math.min(m.span, m.thin * deep), tilt = Math.atan2(e1.y - e0.y, len), foot = Math.min(1, len / 3), stood = pierRows(s).map((r) => ({ r, at: pierLine(r, len, e0.t) })), rake = (plan.rakers ?? []).filter((r) => r.under === s.id);
    const held: [number, number][] = []; if (!e0.on.length) held.push([0, foot]); if (!e1.on.length) held.push([len - foot, len]); for (const { t, w } of [...stood.flatMap(({ r, at }) => at.map((t) => ({ t, w: r.wide ?? 2 }))), ...rake.flatMap((r) => r.legs.map((g) => ({ t: g.head - e0.t, w: r.wide })))]) if (t > 0 && t < len) held.push([Math.max(0, t - w / 2), Math.min(len, t + w / 2)]);
    const cuts: number[] = [0]; for (const [p, q] of held.sort((p, q) => p[0] - q[0])) for (const t of [p, q]) { const last = cuts[cuts.length - 1]; if (t - last > .05) slice(cuts, last, t); } if (len - cuts[cuts.length - 1] > .05) slice(cuts, cuts[cuts.length - 1], len); else cuts[cuts.length - 1] = len;
    for (let i = 0; i + 1 < cuts.length; i++) { const t = (cuts[i] + cuts[i + 1]) / 2, step = cuts[i + 1] - cuts[i]; ids.push(add({ id: `${s.id}/${i}`, kind: 'deck', owner: s.id, mat: s.mat, layer: l, x: from[0] + ux * t, y: y(t) - deep / 2, z: from[1] + uz * t, hx: step / 2, hy: deep / 2, hz: s.wide / 2, yaw, tilt, dead: m.dead * step * s.wide, live: .5 * step * s.wide, max: m.max * Math.max(step, 3) * s.wide, span, over: Math.min(m.over, span / 4), ground: false, bed: 0, i, k: 0, s: 0 })); }
    ids.forEach((p, i) => { pieces[p].side = [ids[i + 1] ?? e1.on[0] ?? -1, -1, ids[i - 1] ?? e0.on[0] ?? -1, -1]; });
    for (const [p, e] of [[ids[0], e0], [ids[ids.length - 1], e1]] as const) if (e.on.length) raw[l].needs.add(pieces[e.on[0]].layer); else { pieces[p].ground = true; pieces[p].bed = e.bed; }
    const me: Laid = { s, ids, cuts, a: from, ux, uz, len, deep, y, piers: [] }; laid.set(s.id, me);
    for (const a of (plan.arches ?? []).filter((q) => q.under === s.id)) spring(a, me);
    for (const { r, at } of stood) stand(me, r, at, e0.t);
    for (const r of rake) lean(r, me, e0.t);
  }
  function slice(cuts: number[], a: number, b: number): void { const n = Math.max(1, Math.ceil((b - a) / DECK - .01)); for (let i = 1; i <= n; i++) cuts.push(a + (b - a) * i / n); }
  function pierLine(r: Piers, len: number, cut: number): number[] { const at = r.at?.map((v) => v - cut) ?? []; if (r.every) for (let t = r.every; t < len - 1; t += r.every) at.push(t); return at; }
  /** how far along a ray a box begins, or null */
  function enters(f: Foot, [x, z]: P2, [dx, dz]: P2): number | null {
    const c = Math.cos(f.yaw), q = Math.sin(f.yaw), px = x - f.x, pz = z - f.z, o = [px * c - pz * q, px * q + pz * c], d = [dx * c - dz * q, dx * q + dz * c], h = [f.hx, f.hz]; let t0 = 0, t1 = Infinity;
    for (const i of [0, 1]) { if (Math.abs(d[i]) < 1e-9) { if (Math.abs(o[i]) > h[i]) return null; continue; } const a = (-h[i] - o[i]) / d[i], b = (h[i] - o[i]) / d[i]; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); }
    return t0 <= t1 ? t0 : null;
  }

  /** the piece of a deck at a place along it */
  function deckAt(d: Laid, t: number): number { let i = 0; while (i < d.ids.length - 1 && d.cuts[i + 1] < t) i++; return d.ids[i]; }
  function stand(d: Laid, r: Piers, at: number[], cut: number): void {
    const { s } = d, along = r.wide ?? 2, across = r.across ?? Math.max(along, s.wide / 2), mat = r.mat ?? 'concrete', m = MATS[mat];
    if (!(along >= .1 && across >= .1)) return bad(s.id, 'post', 'its piers have no width');
    if ((s.wide - across) / 2 > MATS[s.mat].over) bad(s.id, 'reach', `its deck hangs ${((s.wide - across) / 2).toFixed(1)} m past each side of its piers`);
    for (const t of at) {
      if (!(t > 0 && t < d.len)) { bad(s.id, 'post', `a pier at ${(t + cut).toFixed(1)} m is not under it`); continue; }
      const x = d.a[0] + d.ux * t, z = d.a[1] + d.uz * t, f: Foot = { x, z, hx: along / 2, hz: across / 2, yaw: Math.atan2(-d.uz, d.ux) }, deck = deckAt(d, t), top = d.y(t) - d.deep, name = `${s.id}/pier${d.piers.length}`;
      let foot = 0, on: { q: number; grip: Grip | null }[] = [], tall = 0; let ground = r.on === 'ground'; const host = hostOf(r.on), arch = arched.get(/^arch:(.+)$/.exec(r.on)?.[1] ?? '');
      if (arch) { // on the arch where that is out of the ground, on the ground past its feet
        const v = (x - arch.from[0]) * arch.ux + (z - arch.from[1]) * arch.uz; ground = !(v > 0 && v < arch.len && arch.y(v) > plan.ground(x, z));
        if (!ground) { if (Math.abs((x - arch.from[0]) * arch.uz - (z - arch.from[1]) * arch.ux) > arch.a.wide / 2) { bad(s.id, 'rest', `${name} misses ${arch.a.id}`); continue; } on = [{ q: arch.ids[Math.min(arch.ids.length - 1, Math.floor(v / arch.len * arch.ids.length))], grip: null }]; foot = arch.y(v) + arch.a.deep / 2; }
      }
      if (ground) { foot = Math.min(...under5(f)); on = rockUnder(f, foot + .1).map(({ q }) => ({ q, grip: null })); if (on.length) ground = false; } else if (arch) { /* found above */ } else if (host) { on = under(f, storeyOf(host.h, host.s)); foot = host.y; if (on.reduce((a, q) => a + (q.grip?.area ?? 4 * f.hx * f.hz), 0) < .9 * 4 * f.hx * f.hz) on = []; }
      else { const low = laid.get(/^pier:(.+)$/.exec(r.on)?.[1] ?? ''), v = low && low.piers.map((q) => ({ q, t: (x - low.a[0]) * low.ux + (z - low.a[1]) * low.uz })).find(({ q, t }) => { const px = low.a[0] + low.ux * q.at, pz = low.a[1] + low.uz * q.at; return Math.abs(t - q.at) < .6 && Math.hypot(px - x, pz - z) < .6; }); if (low && v) { on = [{ q: deckAt(low, v.q.at), grip: null }]; foot = low.y(v.q.at); tall = v.q.tall + low.deep; } }
      if (!ground && !on.length) { bad(s.id, 'rest', `${name} finds nothing under it on ${r.on}`); continue; }
      const h = top - foot; if (h < .3) { bad(s.id, 'post', `${name} has no height: the ground is at its deck`); continue; }
      tall += h; const thin = Math.min(along, across), ratio = tall / thin, area = along * across;
      if (ratio > POST.stop) bad(s.id, 'post', `${name} is ${tall.toFixed(0)} m long and ${thin.toFixed(1)} m thick: ${ratio.toFixed(0)} to 1, over ${POST.stop}`);
      const own = m === MATS.steel || m === MATS.truss ? .8 : 2.5, p = add({ id: name, kind: 'post', owner: s.id, mat, layer: layer(), x, y: foot + h / 2, z, hx: f.hx, hy: h / 2, hz: f.hz, yaw: f.yaw, tilt: 0, dead: own * area * h, live: 0, max: m.post * area * Math.min(1, (POST.stout / ratio) ** 2), span: 0, over: 0, ground, bed: ground ? bed(x, z, 0, thin) : 0, i: d.piers.length, k: 0, s: 0 });
      rests(p, on.map((q) => ({ q: q.q, grip: null }))); rests(deck, [{ q: p, grip: null }]); d.piers.push({ at: t, id: p, tall });
    }
  }

  function weightOf(mat: string): number { return mat === 'steel' || mat === 'truss' ? .8 : CONCRETE; }
  // ---- arches: rock to rock, rising to just under the deck
  function spring(a: Arch, d: Laid): void {
    const m = MATS[a.mat], [p, q] = a.feet, whole = Math.hypot(q[0] - p[0], q[1] - p[1]), y0 = plan.ground(...p), y1 = plan.ground(...q); if (whole < 2) return bad(a.id, 'arch', 'its feet are in one place');
    for (const f of a.feet) if (!isRock(...f) || cuts.some((c) => c.cells.some((q) => within(q, f, a.deep)))) return bad(a.id, 'earth', `its foot at ${f[0].toFixed(0)}, ${f[1].toFixed(0)} is not on solid rock. Nothing else takes its push`);
    const ux = (q[0] - p[0]) / whole, uz = (q[1] - p[1]) / whole, mid = ((p[0] + q[0]) / 2 - d.a[0]) * d.ux + ((p[1] + q[1]) / 2 - d.a[1]) * d.uz; if (!(mid > 0 && mid < d.len)) return bad(a.id, 'arch', `is not under ${a.under}`);
    const rise = d.y(mid) - d.deep - (a.clear ?? .5) - a.deep / 2 - (y0 + y1) / 2, solid = a.solid ?? 1;
    if (rise / whole < ARCHES.flat) return bad(a.id, 'arch', `rises ${rise.toFixed(1)} m over ${whole.toFixed(0)}: flatter than 1 in ${1 / ARCHES.flat}`);
    if (whole / a.deep > ARCH[a.mat].thin) bad(a.id, 'arch', `is ${a.deep} m deep over ${whole.toFixed(0)}: ${(whole / a.deep).toFixed(0)} to 1, over ${ARCH[a.mat].thin} for ${a.mat}`);
    if (whole / a.wide > ARCHES.across) bad(a.id, 'arch', `is ${a.wide} m wide over ${whole.toFixed(0)}: it buckles sideways`);
    const y = (t: number): number => { const u = t / whole; return y0 + (y1 - y0) * u + 4 * rise * u * (1 - u); }, n = Math.max(4, Math.ceil(whole / 8)), yaw = Math.atan2(-uz, ux), l0 = layer(), l1 = layer(), seats: number[] = [], ids: number[] = [], thick = a.deep * a.wide * solid;
    for (const [f, h] of [[p, y0], [q, y1]] as const) seats.push(add({ id: `${a.id}/seat${seats.length}`, kind: 'post', owner: a.id, mat: 'concrete', layer: l0, x: f[0], y: h - 1.5, z: f[1], hx: a.deep / 2 + 1, hy: 1.5, hz: a.wide / 2 + 1, yaw, tilt: 0, dead: CONCRETE * (a.deep + 2) * (a.wide + 2) * 3, live: 0, max: Infinity, span: 0, over: 0, ground: true, bed: Infinity, i: seats.length, k: 0, s: 0 }));
    // at the foot it pushes along with load x length / 8 rise and down with half the load; what it can take is the weaker of itself and the rock
    const slant = Math.hypot(whole / rise / 8, .5), frame = graph.frames.push({ owner: a.id, ids, seats, max: Math.min(m.post * thick, SPARE * ARCHES.press * (a.deep + 2) * (a.wide * solid + 2)) / slant }) - 1;
    for (let i = 0; i < n; i++) {
      const t0 = whole * i / n, t1 = whole * (i + 1) / n, t = (t0 + t1) / 2, dy = y(t1) - y(t0), long = Math.hypot(t1 - t0, dy), u = t / whole;
      const g = add({ id: `${a.id}/${i}`, kind: 'arch', owner: a.id, mat: a.mat, layer: l1, x: p[0] + ux * t, y: (y(t0) + y(t1)) / 2, z: p[1] + uz * t, hx: long / 2, hy: a.deep / 2, hz: a.wide / 2, yaw, tilt: Math.atan2(dy, t1 - t0), dead: weightOf(a.mat) * thick * long, live: 0, max: Infinity, span: 0, over: 0, ground: false, bed: 0, i, k: 0, s: 0 });
      ids.push(g); pieces[g].frame = frame; pieces[g].share = [1 - u, u]; rests(g, seats.map((q) => ({ q, grip: null })));
    }
    arched.set(a.id, { a, ids, from: p, ux, uz, len: whole, y });
  }

  // ---- leaning legs: each pushes the deck along, so they come in sets whose pushes cancel, and the deck between them is part of it
  function lean(r: Rakers, d: Laid, cut: number): void {
    const m = MATS[r.mat], ids: number[] = [], seats: number[] = [], heads = r.legs.map((g) => g.head - cut), l0 = layer(), l1 = layer(), frame = graph.frames.push({ owner: r.id, ids, seats, max: Infinity }) - 1, area = r.wide ** 2; let sx = 0, sz = 0, sum = 0;
    for (const [i, g] of r.legs.entries()) {
      const t = heads[i], x = g.foot[0], z = g.foot[1]; if (!(t > 0 && t < d.len)) { bad(r.id, 'lean', `the head of leg ${i} is not under ${r.under}`); return; }
      const f: Foot = { x, z, hx: r.wide / 2, hz: r.wide / 2, yaw: 0 }, host = hostOf(r.on); let foot = 0, on: number[] = [];
      if (r.on === 'ground') { foot = Math.min(...under5(f)); on = rockUnder(f, foot + .1).map((q) => q.q); if (!on.length) on = [add({ id: `${r.id}/seat${i}`, kind: 'post', owner: r.id, mat: 'concrete', layer: l0, x, y: foot - 1, z, hx: r.wide / 2 + 1, hy: 1, hz: r.wide / 2 + 1, yaw: 0, tilt: 0, dead: CONCRETE * 2 * (r.wide + 2) ** 2, live: 0, max: Infinity, span: 0, over: 0, ground: true, bed: bed(x, z, 0, r.wide + 2), i, k: 0, s: 0 })]; }
      else if (host) { foot = host.y; on = under(f, storeyOf(host.h, host.s)).sort((a, b) => (b.grip?.area ?? 1e9) - (a.grip?.area ?? 1e9)).slice(0, 1).map((q) => q.q); }
      if (!on.length) { bad(r.id, 'rest', `leg ${i} finds nothing under it on ${r.on}`); return; }
      const dx = d.a[0] + d.ux * t - x, dz = d.a[1] + d.uz * t - z, run = Math.hypot(dx, dz), rise = d.y(t) - d.deep - foot, long = Math.hypot(run, rise); if (rise < 1) { bad(r.id, 'lean', `leg ${i} does not rise`); return; }
      if (run / rise > RAKE.lean) bad(r.id, 'lean', `leg ${i} leans ${(Math.atan2(run, rise) * 180 / Math.PI).toFixed(0)} degrees: 45 is the most`);
      if (long / r.wide > POST.stop) bad(r.id, 'post', `leg ${i} is ${long.toFixed(0)} m long and ${r.wide} m thick: over ${POST.stop} to 1`);
      if (r.on === 'ground' && run / rise > RAKE.grip && !isRock(x, z)) bad(r.id, 'earth', `the foot of leg ${i} slides: only rock holds that push`);
      sx += dx / rise; sz += dz / rise; sum += run / rise; for (const q of on) if (!seats.includes(q)) seats.push(q);
      const n = Math.max(1, Math.ceil(long / 6)), max = m.post * area * Math.min(1, (POST.stout * r.wide / long) ** 2) * rise / long; let last = -1;
      for (let j = 0; j < n; j++) { const u = (j + .5) / n; last = add({ id: `${r.id}/leg${i}/${j}`, kind: 'post', owner: r.id, mat: r.mat, layer: l1, x: x + dx * u, y: foot + rise * u, z: z + dz * u, hx: long / n / 2, hy: r.wide / 2, hz: r.wide / 2, yaw: Math.atan2(-dz, dx), tilt: Math.atan2(rise, run), dead: weightOf(r.mat) * area * long / n, live: 0, max, span: 0, over: 0, ground: false, bed: 0, i, k: j, s: 0 }); ids.push(last); pieces[last].frame = frame; pieces[last].share = on.map(() => 1 / on.length); rests(last, on.map((q) => ({ q, grip: null }))); }
      pushes.push({ i: last, on: on[0], by: run / rise }); rests(deckAt(d, t), [{ q: last, grip: null }]);
    }
    if (sum > 1e-6 && Math.hypot(sx, sz) > RAKE.even * sum) bad(r.id, 'lean', `its ${r.legs.length === 1 ? 'one leg leans' : 'legs lean'} with nothing leaning back: the push at the top goes nowhere`);
    const lo = Math.min(...heads), hi = Math.max(...heads); d.ids.forEach((q, i) => { if (d.cuts[i + 1] > lo && d.cuts[i] < hi) ids.push(q); });
  }

  // ---- streets: each lies on something all the way along
  for (const s of plan.streets) {
    const y = levelOf(s.id); if (y === null) { bad(s.id, 'rest', `lies on '${s.on}', which is not there`); continue; }
    graph.levels.set(s.id, y); const walk = along(s.line as unknown as number[][]);
    if (s.on === 'ground') { const h = (j: number): number => s.line[j][2] ?? plan.ground(s.line[j][0], s.line[j][1]), shut = pieces.find((q) => q.kind === 'bay' && walk.some(({ x, z, dx, dz, i, t }) => { const v = h(i) + (h(i + 1) - h(i)) * t; return q.y - q.hy < v + 2.2 && q.y + q.hy > v + .5 && [-.4, 0, .4].some((o) => within(q, [x - dz * o * s.wide, z + dx * o * s.wide])); })); if (shut) bad(s.id, 'street', `runs into ${shut.id}`); }
    if (s.on === 'ground') { for (let i = 0; i < s.line.length; i++) { const [x, z, h] = s.line[i], g = plan.ground(x, z); if (h !== undefined && h > g + 1) { bad(s.id, 'air', `${(h - g).toFixed(1)} m over the ground at ${x}, ${z}`); break; } } let gap = 0; for (const { x, z, i, t } of walk) { const h = (j: number): number => s.line[j][2] ?? plan.ground(s.line[j][0], s.line[j][1]), v = h(i) + (t ? (h(i + 1) - h(i)) * t : 0) - plan.ground(x, z); gap = Math.max(gap, v); } if (gap > 1.5 && !faults.some((f) => f.what === s.id)) bad(s.id, 'air', `${gap.toFixed(1)} m over the ground between two of its points`); continue; }
    if (s.line.some((q) => q[2] !== undefined)) bad(s.id, 'street', 'says its own height. Only a street on the ground may');
    const host = hostOf(s.on), deck = s.on.startsWith('span:') ? laid.get(s.on.slice(5)) : undefined, carry = host ? storeyOf(host.h, host.s) : deck?.ids ?? [], got = new Map<number, number>(); let off = 0;
    for (const { x, z, dx, dz } of walk) for (const v of [-.5, -.17, .17, .5]) { const p: P2 = [x - dz * v * (s.wide - .2), z + dx * v * (s.wide - .2)], q = carry.find((r) => within(pieces[r], p, .3)); if (q === undefined) off++; else got.set(q, (got.get(q) ?? 0) + 1); }
    const shut = pieces.find((q) => q.kind === 'bay' && q.y - q.hy > y - .5 && q.y - q.hy < y + 2.2 && walk.some(({ x, z, dx, dz }) => [-.4, 0, .4].some((v) => within(q, [x - dz * v * s.wide, z + dx * v * s.wide])))); if (shut) bad(s.id, 'street', `runs into ${shut.id}`);
    if (off) bad(s.id, 'air', `${Math.ceil(off / 4)} m of it lie beside ${s.on}, over nothing`);
    for (const [q, c] of got) { const area = Math.min(c * s.wide / 4, 4 * pieces[q].hx * pieces[q].hz); pieces[q].dead += (deck ? .5 : 1) * STREET.dead * area; if (!deck) pieces[q].live += STREET.live * area; }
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
  graph.refused = faults.length > 0;
  return { graph, faults };

  function finish(): void {
    // an order in which everything comes after what it rests on
    const done = new Uint8Array(raw.length), order: number[] = [];
    for (let l = 0; l < raw.length; l++) { const stack = [l]; while (stack.length) { const at = stack[stack.length - 1]; if (done[at] === 2) { stack.pop(); continue; } if (done[at] === 1) { done[at] = 2; order.push(at); stack.pop(); continue; } done[at] = 1; for (const q of raw[at].needs) if (q !== at) { if (done[q] === 1) { bad(pieces[raw[at].ids[0]]?.owner ?? '?', 'circle', 'holds itself up in a circle'); return; } if (!done[q]) stack.push(q); } } }
    const rank = new Int32Array(raw.length); order.forEach((l, i) => { rank[l] = i; }); graph.layers = order.map((l) => raw[l].ids);
    for (const p of pieces) p.layer = rank[p.layer];
    const n = pieces.length, { owners, near } = graph, meet = (a: string, b: string): void => { if (a !== b) { (near.get(a) ?? near.set(a, new Set()).get(a)!).add(b); (near.get(b) ?? near.set(b, new Set()).get(b)!).add(a); } };
    pieces.forEach((p, i) => { const l = owners.get(p.owner); if (l) l.push(i); else owners.set(p.owner, [i]); for (const q of p.on) meet(p.owner, pieces[q].owner); for (const q of p.side) if (q >= 0) meet(p.owner, pieces[q].owner); });
    for (const f of graph.frames) for (const i of [...f.ids, ...f.seats]) meet(f.owner, pieces[i].owner);
    graph.storeys = rows.filter((r) => r.length).sort((a, b) => (pieces[b[0]].y - pieces[b[0]].hy) - (pieces[a[0]].y - pieces[a[0]].hy));
    graph.cap = new Float32Array(n).fill(Infinity); graph.frameCap = new Float32Array(graph.frames.length).fill(Infinity);
    const out = pieces.find((p) => p.y - p.hy < -.01 || p.y + p.hy > 500.01); if (out) bad(out.owner, 'cube', `${out.id} is outside 0 to 500 m`);
    shared(); faces(); needles();

    // does it stand, and how big must everything be?
    const st = solve(graph, new Uint8Array(n)), said = new Set<string>(), once = (p: Piece, rule: Rule, why: string): void => { if (!said.has(p.owner + rule)) { said.add(p.owner + rule); bad(p.owner, rule, why); } };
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
      if (load * by > p.max) once(p, 'load', `${p.id} carries ${load.toFixed(0)} t. With ${by} times to spare that is over the ${p.max.toFixed(0)} t it can take`);
      if (p.ground && load / area > p.bed) once(p, 'ground', `${p.id} presses ${(load / area).toFixed(0)} t/m² on ground that takes ${p.bed.toFixed(0)}`);
      if (st.gap[i] > 0 && p.kind === 'bay') { const m = load / area * st.gap[i] ** 2 / 8; if (m > MATS[p.mat].bend) once(p, 'bend', `${p.id} carries ${(load / area).toFixed(0)} t/m² across ${st.gap[i].toFixed(0)} m: ${m.toFixed(0)} tonne-metres a metre, over ${MATS[p.mat].bend}`); }
      if (st.mode[i] === Mode.Bears && p.on.length && p.kind === 'bay' && pieces[p.on[0]].owner !== p.owner) { const a = p.on.reduce((v, q, c) => st.stands[q] ? v + (p.grip?.[c]?.area ?? area) : v, 0), take = Math.min(MATS[p.mat].max, ...p.on.map((q) => MATS[pieces[q].mat]?.max ?? EARTH.rock.bed)); if (load / a * by > take) once(p, 'load', `${p.id} stands on ${a.toFixed(1)} m² and crushes it: ${(load / a * by).toFixed(0)} t/m² with its spare, over ${take}`); }
      if (p.kind === 'post') for (const q of p.on) if (pieces[q].kind === 'bay' && !within(p, [pieces[q].x, pieces[q].z], .2)) { const v = 2 * (2 * p.hx + 2 * p.hz + 2 * PUNCH.deep) * PUNCH.deep * PUNCH.shear; if (load > v) once(p, 'post', `${p.id} brings ${load.toFixed(0)} t down on the middle of a slab, which breaks at ${v.toFixed(0)}. Put it over a column`); }
    });
    for (const { i, on, by } of pushes) { const p = pieces[on], v = st.load[i] * by * SPARE, take = RAKE.push * 4 * p.hx * p.hz; if (p.kind === 'bay' && v > take) once(pieces[i], 'lean', `${pieces[i].id} kicks ${p.id} outward with ${v.toFixed(0)} t, over the ${take.toFixed(0)} it takes`); }
    graph.frames.forEach((f, j) => { const w = st.frameLoad[j]; graph.frameCap[j] = Math.max(1, w * SPARE); if (w * SPARE > f.max) once(pieces[f.ids[0]], 'load', `carries ${w.toFixed(0)} t in all. With ${SPARE} times to spare that is over the ${f.max.toFixed(0)} t that it, and the rock at its feet, can take`); });
    for (const c of cuts) for (const i of c.roof) if (st.stands[i]) {
      const p = pieces[i], cover = 2 * p.hy, q = st.load[i] / c.area, foot = p.on.reduce((a, r) => a + 4 * pieces[r].hx * pieces[r].hz, 0), press = st.gap[i] > 0 ? 2 * (q * st.gap[i] ** 2 / (8 * .7 * cover)) / (.3 * cover) : foot ? st.load[i] / foot : 0; // (a flat arch in the rock, or the head of a pier)
      if (press > EARTH.rock.bed) once(p, 'hall', `${p.id} carries ${q.toFixed(0)} t/m²: its rock is pressed at ${press.toFixed(0)} t/m², over ${EARTH.rock.bed}`);
    }
    for (const c of cuts) for (const i of c.rim) if (st.load[i] / c.area > EARTH.rock.bed) once(pieces[i], 'hall', `the rock beside it is pressed at ${(st.load[i] / c.area).toFixed(0)} t/m², over ${EARTH.rock.bed}`);
    for (const t of steady(graph, st)) once(pieces[t.at], t.rule, `${pieces[t.at].id} and all above it: ${t.why}`);
  }

  /** each part of a storey that is joined within that storey: a tower of its own up to where it widens, whatever it is tied to over its head */
  function legs(h: Built, once: (p: Piece, rule: Rule, why: string) => void): void {
    let below = new Map<number, { thin: number; tall: number }>(); const lim = (h.b.sunk ?? 0) >= h.n * h.storey * NEEDLE.sunk ? NEEDLE.slim : h.m.slim;
    for (let s = 0; s < h.n; s++) {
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
  /** one stands on the other, or on another piece of the same arch: slanting boxes overlap a little there */
  function meets(p: Piece, i: number, q: Piece, j: number): boolean { return p.on.includes(j) || q.on.includes(i) || q.frame >= 0 && p.on.some((r) => pieces[r].frame === q.frame) || p.frame >= 0 && q.on.some((r) => pieces[r].frame === p.frame); }
  /** two things in one place: each would seem to hold up what only one can */
  function shared(): void {
    const grid = new Map<number, number[]>(), S = 12, seen = new Set<string>();
    pieces.forEach((p, i) => {
      const r = Math.hypot(p.hx, p.hz), a0 = Math.floor((p.x - r) / S), a1 = Math.floor((p.x + r) / S), b0 = Math.floor((p.z - r) / S), b1 = Math.floor((p.z + r) / S), c0 = Math.floor((p.y - p.hy) / S), c1 = Math.floor((p.y + p.hy) / S), met = new Set<number>();
      for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) for (let c = c0; c <= c1; c++) { const k = ((a + 4096) * 8192 + b + 4096) * 1024 + c + 512, l = grid.get(k); if (!l) { grid.set(k, [i]); continue; } for (const q of l) met.add(q); l.push(i); }
      for (const q of met) { const o2 = pieces[q]; if (Math.min(p.y + p.hy, o2.y + o2.hy) - Math.max(p.y - p.hy, o2.y - o2.hy) < .1 || o2.owner === p.owner && (p.frame >= 0 || o2.frame >= 0 || p.kind === 'bay' || p.kind === o2.kind && p.kind !== 'post') || p.kind === 'rock' && o2.kind === 'rock' || meets(p, i, o2, q)) continue; const g = overlap(p, o2); if (!g || g.thin < LIP) continue; const key = [p.owner, o2.owner].sort().join('|'); if (!seen.has(key)) { seen.add(key); bad(p.owner, 'shared', `${p.id} is in the same place as ${o2.id}`); } }
    });
  }
  /** rock breaks too: a foot on a pillar of it that is over 8 times as tall as it is wide is refused */
  function needles(): void {
    const done = new Set<string>(); for (const p of pieces) if (p.ground && p.kind !== 'rock' && !done.has(p.owner)) for (let a = 0; a < 4; a++) {
      const y = plan.ground(p.x, p.z), ux = Math.cos(a * Math.PI / 4), uz = Math.sin(a * Math.PI / 4), drop = (r: number): number => y - plan.ground(p.x + ux * r, p.z + uz * r); if (Math.min(drop(12), drop(-12)) < 16) continue;
      for (let w = 1; w <= 24; w++) { let tall = 0; for (let r = 0; r <= w; r += .5) tall = Math.max(tall, Math.min(drop(r), drop(r - w))); if (tall > 8 * w) { done.add(p.owner); bad(p.owner, 'earth', `stands on a pillar of rock ${w} m wide and ${tall.toFixed(0)} m tall`); break; } } if (done.has(p.owner)) break;
    }
  }
  /** soil and fill lie at their own slope. No wall is credited with holding them: a face steeper than that is refused, however it is cut */
  function faces(): void {
    if (!plan.earth) return; const done = new Set<string>();
    const look = (what: string, x: number, z: number): void => { if (done.has(what)) return; const y = plan.ground(x, z), top = plan.earth!(x, z)[0]; if (top.is === 'rock') return; for (const r of [8, 16]) for (let a = 0; a < 16; a++) { const drop = y - plan.ground(x + r * Math.cos(a * Math.PI / 8), z + r * Math.sin(a * Math.PI / 8)); if (Math.min(drop, top.deep) - 2 > r * Math.tan(EARTH[top.is].lean * Math.PI / 180)) { done.add(what); bad(what, 'earth', `beside a ${drop.toFixed(0)} m face of ${top.is}, steeper than the ${EARTH[top.is].lean} degrees it lies at`); return; } } };
    for (const p of pieces) if (p.ground) { const r = Math.max(p.hx, p.hz); for (let u = -r - 12; u <= r + 12; u += 4) for (let v = -r - 12; v <= r + 12; v += 4) look(p.owner, p.x + u, p.z + v); }
    for (const s of plan.streets) if (s.on === 'ground') for (const q of along(s.line as unknown as number[][])) for (let v = -s.wide / 2 - 4; v <= s.wide / 2 + 4; v += 4) look(s.id, q.x - q.dz * v, q.z + q.dx * v);
  }
}

/** numbers that are numbers, names used once, stuff that exists. Anything else could slip past a comparison */
function sound(plan: Plan, bad: (what: string, rule: Rule, why: string) => void): boolean {
  let ok = true; const say = (what: string, rule: Rule, why: string): void => { ok = false; bad(what, rule, why); }, ids = new Set<string>();
  const walk = (what: string, v: unknown, at: string): void => { if (typeof v === 'number') { if (!Number.isFinite(v)) say(what, 'number', `${at} is ${v}`); } else if (v && typeof v === 'object') for (const [k, q] of Object.entries(v)) walk(what, q, at ? `${at}.${k}` : k); };
  for (const [kind, list] of Object.entries(plan)) if (Array.isArray(list)) for (const t of list as { id: string; mat?: string; wide?: number }[]) {
    walk(t.id, t, ''); if (!t.id || /[@:/|]/.test(t.id)) say(t.id || '?', 'name', `the ${kind} need plain names`);
    const name = kind === 'streets' ? `street ${t.id}` : t.id; if (ids.has(name)) say(t.id, 'name', 'there are two of that name'); ids.add(name);
    if (t.mat !== undefined && (!MATS[t.mat] || kind === 'buildings' && !MATS[t.mat].bay)) say(t.id, 'size', `${t.mat} is nothing a ${kind.slice(0, -1)} is made of`);
    if (t.wide !== undefined && !(t.wide > 0)) say(t.id, 'size', 'it has no width');
  }
  for (const a of plan.arches ?? []) if (!(a.deep > 0) || !ARCH[a.mat] || a.solid !== undefined && !(a.solid > 0 && a.solid <= 1) || !plan.spans.some((s) => s.id === a.under)) say(a.id, 'arch', `needs a depth, a material that arches, and a span over it: '${a.under}'`);
  for (const r of plan.rakers ?? []) if (!r.legs.length || !plan.spans.some((s) => s.id === r.under)) say(r.id, 'lean', `needs legs, and a span over them: '${r.under}'`);
  for (const b of plan.buildings) if (b.spare !== undefined && !(b.spare >= 1)) say(b.id, 'size', 'spare strength under 1 falls by itself');
  return ok;
}
