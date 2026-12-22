// The plan, made into pieces that each name what holds them up, and refused with a reason when it would not stand.
import { EARTH, MATS, NEEDLE, POST, PUNCH, SPARE, STREET, type Mat } from '../fall/materials';
import { LIP, Mode, solve, type Graph, type Grip, type Piece } from '../fall/graph';
import { corners as cornersOf, edges, hull, nearest, overlap, within, type Foot, type P2 } from '../fall/shape';
import { steady } from '../fall/steady';
import type { Building, Plan, Span } from './plan';

export type Rule = 'number' | 'name' | 'rest' | 'circle' | 'size' | 'cube' | 'street' | 'door' | 'lift' | 'end' | 'steep' | 'earth' | 'shared' | 'air' | 'reach' | 'load' | 'bend' | 'post' | 'tips' | 'slim' | 'ground';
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
const TALL = 3.5, BAY = 5, DECK = 5;
/** ground samples are at most this far apart, so that no gully hides between them */
const FEEL = 2.5;

export function compile(plan: Plan, o: Options = {}): Made {
  const faults: Fault[] = [], bad = (what: string, rule: Rule, why: string): void => { faults.push({ what, rule, why }); };
  const pieces: Piece[] = [], raw: { ids: number[]; needs: Set<number> }[] = [], graph: Graph = { pieces, layers: [], frames: [], cap: new Float32Array(0), frameCap: new Float32Array(0), levels: new Map(), owners: new Map(), near: new Map(), storeys: [], sunk: new Map(), refused: false };
  if (!sound(plan, bad)) return { graph: { ...graph, refused: true }, faults };

  const built = new Map<string, Built>(), laid = new Map<string, Laid>(), rows: number[][] = [];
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
    const m = MATS[b.mat], [x0, z0, x1, z1] = b.foot, w = x1 - x0, d = z1 - z0, want = b.bay ?? BAY;
    if (!(w > 0 && d > 0)) return bad(b.id, 'size', 'its foot is the wrong way round');
    const ni = Math.max(1, Math.round(w / want)), nk = Math.max(1, Math.round(d / want)), hx = w / ni / 2, hz = d / nk / 2, yaw = (b.turn ?? 0) * Math.PI / 180, c = Math.cos(yaw), q = Math.sin(yaw), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const cells: Foot[] = []; for (let k = 0; k < nk; k++) for (let i = 0; i < ni; i++) { const u = (2 * i + 1) * hx - w / 2, v = (2 * k + 1) * hz - d / 2; cells.push({ x: mx + u * c + v * q, z: mz - u * q + v * c, hx, hz, yaw }); }
    if (Math.max(hx, hz) * 2 > m.bay + .01 || Math.min(hx, hz) * 2 < 1.5) return bad(b.id, 'size', `bays of ${(2 * hx).toFixed(1)} x ${(2 * hz).toFixed(1)} m: a ${b.mat} floor crosses 1.5 to ${m.bay} m by itself`);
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
    const at = new Map<number, number>(), key = (i: number, k: number, s: number): number => (s * 1000 + k) * 1000 + i, idx = (i: number, k: number, s: number): number => i < 0 || k < 0 || i >= ni || k >= nk ? -1 : at.get(key(i, k, s)) ?? -1;
    const gone = (i: number, k: number, s: number): boolean => (b.voids ?? []).some((v) => i >= v.bays[0] && i < v.bays[2] && k >= v.bays[1] && k < v.bays[3] && s >= v.from && s < v.to), roof = host && storeyOf(host.h, host.s);
    const area = 4 * hx * hz, spread = Math.min(w, d);
    for (let s = 0; s < n; s++) {
      const l = layer(), row = raw[l].ids;
      for (let k = 0; k < nk; k++) for (let i = 0; i < ni; i++) {
        if (gone(i, k, s)) continue;
        const f = cells[k * ni + i], solid = s === 0 && !host && air === null;
        const p = add({ id: `${b.id}/${s}/${i},${k}`, kind: 'bay', owner: b.id, mat: b.mat, layer: l, x: f.x, y: base + (s + .5) * storey, z: f.z, hx, hy: storey / 2, hz, yaw, tilt: 0, dead: m.dead * area, live: m.live * area, max: m.max * area, span: m.span, over: m.over, ground: solid, bed: solid ? bed(f.x, f.z, feel[k * ni + i] - base, spread) : 0, i, k, s });
        at.set(key(i, k, s), p);
        if (s > 0) { const q = idx(i, k, s - 1); if (q >= 0) rests(p, [{ q, grip: null }]); } else if (roof) rests(p, under(f, roof));
      }
      for (const p of row) { const { i, k } = pieces[p]; pieces[p].side = [idx(i + 1, k, s), idx(i, k + 1, s), idx(i - 1, k, s), idx(i, k - 1, s)]; }
      rows.push(row);
    }
    if (b.sunk) graph.sunk.set(b.id, b.sunk);
    built.set(b.id, { b, m, base, storey, n, top: base + n * storey, ni, nk, at: idx, cells });
  }
  /** the ground under a foot, felt closely enough that nothing hides between the samples */
  function under5(f: Foot): number[] { const c = Math.cos(f.yaw), q = Math.sin(f.yaw), nu = Math.ceil(2 * f.hx / FEEL), nv = Math.ceil(2 * f.hz / FEEL), out: number[] = []; for (let a = 0; a <= nu; a++) for (let e = 0; e <= nv; e++) { const u = f.hx * (2 * a / nu - 1), v = f.hz * (2 * e / nv - 1); out.push(plan.ground(f.x + u * c + v * q, f.z - u * q + v * c)); } return out; }

  // ---- spans: bridges, flyovers, tracks. Each is cut off at the walls of what it names, and must reach them
  const waiting = [...plan.spans]; for (let turn = 0; waiting.length && turn <= waiting.length;) { const s = waiting.shift()!, low = /^pier:(.+)$/.exec(s.piers?.on ?? '')?.[1]; if (low && !laid.has(low) && waiting.some((q) => q.id === low)) { waiting.push(s); turn++; continue; } turn = 0; lay(s); }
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
    const from = point(e0.t), y = (t: number): number => e0.y + (e1.y - e0.y) * t / len, l = layer(), ids: number[] = [], span = Math.min(m.span, m.thin * deep), tilt = Math.atan2(e1.y - e0.y, len), piers = pierLine(s, len, e0.t), foot = Math.min(1, len / 3);
    const held: [number, number][] = []; if (!e0.on.length) held.push([0, foot]); if (!e1.on.length) held.push([len - foot, len]); for (const t of piers) held.push([Math.max(0, t - (s.piers!.wide ?? 2) / 2), Math.min(len, t + (s.piers!.wide ?? 2) / 2)]);
    const cuts: number[] = [0]; for (const [p, q] of held.sort((p, q) => p[0] - q[0])) for (const t of [p, q]) { const last = cuts[cuts.length - 1]; if (t - last > .05) slice(cuts, last, t); } if (len - cuts[cuts.length - 1] > .05) slice(cuts, cuts[cuts.length - 1], len); else cuts[cuts.length - 1] = len;
    for (let i = 0; i + 1 < cuts.length; i++) { const t = (cuts[i] + cuts[i + 1]) / 2, step = cuts[i + 1] - cuts[i]; ids.push(add({ id: `${s.id}/${i}`, kind: 'deck', owner: s.id, mat: s.mat, layer: l, x: from[0] + ux * t, y: y(t) - deep / 2, z: from[1] + uz * t, hx: step / 2, hy: deep / 2, hz: s.wide / 2, yaw, tilt, dead: m.dead * step * s.wide, live: .5 * step * s.wide, max: m.max * Math.max(step, 3) * s.wide, span, over: Math.min(m.over, span / 4), ground: false, bed: 0, i, k: 0, s: 0 })); }
    ids.forEach((p, i) => { pieces[p].side = [ids[i + 1] ?? e1.on[0] ?? -1, -1, ids[i - 1] ?? e0.on[0] ?? -1, -1]; });
    for (const [p, e] of [[ids[0], e0], [ids[ids.length - 1], e1]] as const) if (e.on.length) raw[l].needs.add(pieces[e.on[0]].layer); else { pieces[p].ground = true; pieces[p].bed = e.bed; }
    const me: Laid = { s, ids, cuts, a: from, ux, uz, len, deep, y, piers: [] }; laid.set(s.id, me);
    if (s.piers) stand(me, piers, e0.t);
  }
  function slice(cuts: number[], a: number, b: number): void { const n = Math.max(1, Math.ceil((b - a) / DECK - .01)); for (let i = 1; i <= n; i++) cuts.push(a + (b - a) * i / n); }
  function pierLine(s: Span, len: number, cut: number): number[] { const r = s.piers; if (!r) return []; const at = r.at?.map((v) => v - cut) ?? []; if (r.every) for (let t = r.every; t < len - 1; t += r.every) at.push(t); return at; }
  /** how far along a ray a box begins, or null */
  function enters(f: Foot, [x, z]: P2, [dx, dz]: P2): number | null {
    const c = Math.cos(f.yaw), q = Math.sin(f.yaw), px = x - f.x, pz = z - f.z, o = [px * c - pz * q, px * q + pz * c], d = [dx * c - dz * q, dx * q + dz * c], h = [f.hx, f.hz]; let t0 = 0, t1 = Infinity;
    for (const i of [0, 1]) { if (Math.abs(d[i]) < 1e-9) { if (Math.abs(o[i]) > h[i]) return null; continue; } const a = (-h[i] - o[i]) / d[i], b = (h[i] - o[i]) / d[i]; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); }
    return t0 <= t1 ? t0 : null;
  }

  /** the piece of a deck at a place along it */
  function deckAt(d: Laid, t: number): number { let i = 0; while (i < d.ids.length - 1 && d.cuts[i + 1] < t) i++; return d.ids[i]; }
  function stand(d: Laid, at: number[], cut: number): void {
    const { s } = d, r = s.piers!, along = r.wide ?? 2, across = r.across ?? Math.max(along, s.wide / 2), mat = r.mat ?? 'concrete', m = MATS[mat];
    if (!(along >= .1 && across >= .1)) return bad(s.id, 'post', 'its piers have no width');
    if ((s.wide - across) / 2 > MATS[s.mat].over) bad(s.id, 'reach', `its deck hangs ${((s.wide - across) / 2).toFixed(1)} m past each side of its piers`);
    for (const t of at) {
      if (!(t > 0 && t < d.len)) { bad(s.id, 'post', `a pier at ${(t + cut).toFixed(1)} m is not under it`); continue; }
      const x = d.a[0] + d.ux * t, z = d.a[1] + d.uz * t, f: Foot = { x, z, hx: along / 2, hz: across / 2, yaw: Math.atan2(-d.uz, d.ux) }, deck = deckAt(d, t), top = d.y(t) - d.deep, name = `${s.id}/pier${d.piers.length}`;
      let foot = 0, on: { q: number; grip: Grip | null }[] = [], tall = 0; const ground = r.on === 'ground', host = hostOf(r.on);
      if (ground) foot = Math.min(...under5(f)); else if (host) { on = under(f, storeyOf(host.h, host.s)); foot = host.y; if (on.reduce((a, q) => a + (q.grip?.area ?? 4 * f.hx * f.hz), 0) < .9 * 4 * f.hx * f.hz) on = []; }
      else { const low = laid.get(/^pier:(.+)$/.exec(r.on)?.[1] ?? ''), v = low && low.piers.map((q) => ({ q, t: (x - low.a[0]) * low.ux + (z - low.a[1]) * low.uz })).find(({ q, t }) => { const px = low.a[0] + low.ux * q.at, pz = low.a[1] + low.uz * q.at; return Math.abs(t - q.at) < .6 && Math.hypot(px - x, pz - z) < .6; }); if (low && v) { on = [{ q: deckAt(low, v.q.at), grip: null }]; foot = low.y(v.q.at); tall = v.q.tall + low.deep; } }
      if (!ground && !on.length) { bad(s.id, 'rest', `${name} finds nothing under it on ${r.on}`); continue; }
      const h = top - foot; if (h < .3) { bad(s.id, 'post', `${name} has no height: the ground is at its deck`); continue; }
      tall += h; const thin = Math.min(along, across), ratio = tall / thin, area = along * across;
      if (ratio > POST.stop) bad(s.id, 'post', `${name} is ${tall.toFixed(0)} m long and ${thin.toFixed(1)} m thick: ${ratio.toFixed(0)} to 1, over ${POST.stop}`);
      const own = m === MATS.steel || m === MATS.truss ? .8 : 2.5, p = add({ id: name, kind: 'post', owner: s.id, mat, layer: layer(), x, y: foot + h / 2, z, hx: f.hx, hy: h / 2, hz: f.hz, yaw: f.yaw, tilt: 0, dead: own * area * h, live: 0, max: m.post * area * Math.min(1, (POST.stout / ratio) ** 2), span: 0, over: 0, ground, bed: ground ? bed(x, z, 0, thin) : 0, i: d.piers.length, k: 0, s: 0 });
      rests(p, on.map((q) => ({ q: q.q, grip: null }))); rests(deck, [{ q: p, grip: null }]); d.piers.push({ at: t, id: p, tall });
    }
  }

  // ---- streets: each lies on something all the way along
  for (const s of plan.streets) {
    const y = levelOf(s.id); if (y === null) { bad(s.id, 'rest', `lies on '${s.on}', which is not there`); continue; }
    graph.levels.set(s.id, y); const walk = along(s.line as unknown as number[][]);
    if (s.on === 'ground') { for (let i = 0; i < s.line.length; i++) { const [x, z, h] = s.line[i], g = plan.ground(x, z); if (h !== undefined && h > g + 1) { bad(s.id, 'air', `${(h - g).toFixed(1)} m over the ground at ${x}, ${z}`); break; } } let gap = 0; for (const { x, z, i, t } of walk) { const h = (j: number): number => s.line[j][2] ?? plan.ground(s.line[j][0], s.line[j][1]), v = h(i) + (t ? (h(i + 1) - h(i)) * t : 0) - plan.ground(x, z); gap = Math.max(gap, v); } if (gap > 1.5 && !faults.some((f) => f.what === s.id)) bad(s.id, 'air', `${gap.toFixed(1)} m over the ground between two of its points`); continue; }
    if (s.line.some((q) => q[2] !== undefined)) bad(s.id, 'street', 'says its own height. Only a street on the ground may');
    const host = hostOf(s.on), deck = s.on.startsWith('span:') ? laid.get(s.on.slice(5)) : undefined, carry = host ? storeyOf(host.h, host.s) : deck?.ids ?? [], got = new Map<number, number>(); let off = 0;
    for (const { x, z, dx, dz } of walk) for (const v of [-.5, -.17, .17, .5]) { const p: P2 = [x - dz * v * (s.wide - .2), z + dx * v * (s.wide - .2)], q = carry.find((r) => within(pieces[r], p, .3)); if (q === undefined) off++; else got.set(q, (got.get(q) ?? 0) + 1); }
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
    shared(); faces();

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
      if (st.mode[i] === Mode.Bears && p.on.length && p.kind === 'bay' && pieces[p.on[0]].owner !== p.owner) { const a = p.on.reduce((v, q, c) => st.stands[q] ? v + (p.grip?.[c]?.area ?? area) : v, 0), take = Math.min(MATS[p.mat].max, ...p.on.map((q) => MATS[pieces[q].mat].max)); if (load / a * by > take) once(p, 'load', `${p.id} stands on ${a.toFixed(1)} m² and crushes it: ${(load / a * by).toFixed(0)} t/m² with its spare, over ${take}`); }
      if (p.kind === 'post') for (const q of p.on) if (pieces[q].kind === 'bay' && Math.hypot(pieces[q].x - p.x, pieces[q].z - p.z) > .5) { const v = 2 * (2 * p.hx + 2 * p.hz + 2 * PUNCH.deep) * PUNCH.deep * PUNCH.shear; if (load > v) once(p, 'post', `${p.id} brings ${load.toFixed(0)} t down on the middle of a slab, which breaks at ${v.toFixed(0)}. Put it over a column`); }
    });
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
  /** two things in one place: each would seem to hold up what only one can */
  function shared(): void {
    const grid = new Map<number, number[]>(), S = 12, seen = new Set<string>();
    pieces.forEach((p, i) => {
      const r = Math.hypot(p.hx, p.hz), a0 = Math.floor((p.x - r) / S), a1 = Math.floor((p.x + r) / S), b0 = Math.floor((p.z - r) / S), b1 = Math.floor((p.z + r) / S), met = new Set<number>();
      for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const k = (a + 4096) * 8192 + b + 4096, l = grid.get(k); if (!l) { grid.set(k, [i]); continue; } for (const q of l) met.add(q); l.push(i); }
      for (const q of met) { const o2 = pieces[q]; if (o2.owner === p.owner && (p.kind === 'bay' || p.kind === o2.kind && p.kind !== 'post')) continue; if (Math.min(p.y + p.hy, o2.y + o2.hy) - Math.max(p.y - p.hy, o2.y - o2.hy) < .1) continue; const g = overlap(p, o2); if (!g || g.thin < LIP) continue; const key = [p.owner, o2.owner].sort().join('|'); if (!seen.has(key)) { seen.add(key); bad(p.owner, 'shared', `${p.id} is in the same place as ${o2.id}`); } }
    });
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
  for (const b of plan.buildings) if (b.spare !== undefined && !(b.spare >= 1)) say(b.id, 'size', 'spare strength under 1 falls by itself');
  return ok;
}
