// One structural graph for the build-time check AND the running game. No three.js, no Rapier, no DOM.
// A plan names what each thing rests on and never how high it floats. compile() turns it into pieces and bonds; solve()
// says what stands and how loaded it is. The build refuses a plan that does not stand; the game calls the same solve()
// after something is blown away, and drops exactly what it says no longer stands.

export interface Mat { /** tonnes per m² of floor, with walls, people and goods */ t: number; /** longest span between two supports, longest overhang past one (m) */ span: number; over: number; /** most a bay's column may be asked to carry (t) */ max: number }
export const MATS: Record<string, Mat> = {
  concrete: { t: 1.1, span: 15, over: 2.5, max: 2200 },
  steel: { t: 0.7, span: 30, over: 5, max: 3000 },
  brick: { t: 1.3, span: 5, over: 0, max: 260 },
  timber: { t: 0.4, span: 5, over: 1.5, max: 40 },
};
/** how much more than its everyday load a column is built for. Below about 1.5 one lost column takes the house with it */
export const SPARE = 1.6;

export type Rest = string; // 'ground' | 'roof:<building>' | 'pier:<span>'
export interface Void { bays: [i0: number, k0: number, i1: number, k1: number]; from: number; to: number; why: string }
export interface Building { id: string; foot: [x0: number, z0: number, x1: number, z1: number]; on: Rest; /** give storeys, or the street its roof meets; never a height */ storeys?: number; meets?: string; mat: string; bay?: number; storey?: number; voids?: Void[]; doors?: { street: string }[] }
/** `line`: x, z and, on the ground only, y. `on`: what carries it all along */
export interface Street { id: string; line: [x: number, z: number, y?: number][]; wide: number; on: Rest | `span:${string}` | 'ground' }
export interface Span { id: string; /** '<building>@<storey>' or 'street:<id>' */ from: string; to: string; axis: 'x' | 'z'; at: number; wide: number; mat: string; piers?: { every: number; on: Rest }; through?: string }
export interface Lift { id: string; in: string; bay: [number, number]; stops: string[] }
export interface Plan { ground: (x: number, z: number) => number; buildings: Building[]; streets: Street[]; spans: Span[]; lifts: Lift[] }

export type Kind = 'bay' | 'deck' | 'pier';
export interface Piece { id: string; kind: Kind; owner: string; layer: number; x: number; y: number; z: number; hx: number; hy: number; hz: number; t: number; max: number; span: number; over: number; ground: boolean; below: number[]; /** E, S, W, N */ side: [number, number, number, number]; i: number; k: number; s: number }
export interface Graph { pieces: Piece[]; /** layers in the order in which each only rests on earlier ones */ layers: number[][]; /** what a column may carry (t): sized from the everyday load */ cap: Float32Array; levels: Map<string, number>; owners: Map<string, number[]> }
export interface Fault { what: string; why: string }

const GRID = 5;

/** `keep`: a building on 'air:<metres>' is still refused, but is made all the same, so that the running game can drop it */
export function compile(plan: Plan, keep = false): { graph: Graph; faults: Fault[] } {
  const pieces: Piece[] = [], faults: Fault[] = [], raw: { ids: number[]; needs: Set<number> }[] = [];
  const bad = (what: string, why: string): void => { faults.push({ what, why }); };
  const built = new Map<string, { b: Building; base: number; storey: number; first: number; n: number; nx: number; nz: number; bay: number; at: (i: number, k: number, s: number) => number; top: number }>();
  const spans = new Map<string, { ids: number[]; piers: number[]; y: (v: number) => number }>();
  const layer = (needs: Iterable<number> = []): number => { raw.push({ ids: [], needs: new Set(needs) }); return raw.length - 1; };
  const add = (p: Omit<Piece, 'below' | 'side'>): number => { const n = pieces.length; pieces.push({ ...p, below: [], side: [-1, -1, -1, -1] }); raw[p.layer].ids.push(n); return n; };
  const lands = (p: Piece, on: number[]): void => { p.below = on; for (const q of on) raw[p.layer].needs.add(pieces[q].layer); };
  /** the pieces of `owner`'s roof under a rectangle */
  const roofUnder = (id: string, x: number, z: number, hx: number, hz: number): number[] => { const b = built.get(id); if (!b) return []; const out: number[] = []; for (let i = 0; i < b.nx; i++) for (let k = 0; k < b.nz; k++) { const q = b.at(i, k, b.n - 1); if (q >= 0 && Math.abs(pieces[q].x - x) < pieces[q].hx + hx - .1 && Math.abs(pieces[q].z - z) < pieces[q].hz + hz - .1) out.push(q); } return out; };
  const streetY = (id: string): number | null => {
    const s = plan.streets.find((q) => q.id === id); if (!s) return null;
    if (s.on === 'ground') { const ys = s.line.map(([x, z, y]) => y ?? plan.ground(x, z)); return ys.reduce((a, b) => a + b, 0) / ys.length; }
    if (s.on.startsWith('roof:')) return built.get(s.on.slice(5))?.top ?? null;
    if (s.on.startsWith('span:')) { const q = spans.get(s.on.slice(5)); return q ? q.y(.5) : null; }
    return null;
  };

  // ---- buildings, each after what it stands on
  const todo = [...plan.buildings], names = new Set(plan.buildings.map((q) => q.id));
  for (let waited = 0; todo.length && waited <= todo.length;) {
    const b = todo.shift()!, host = b.on.startsWith('roof:') ? b.on.slice(5) : null;
    if (host && !built.has(host)) { if (names.has(host)) { todo.push(b); waited++; continue; } bad(b.id, `stands on ${b.on}, which is not there`); continue; }
    waited = 0;
    const air = keep && b.on?.startsWith('air:') ? Number(b.on.slice(4)) : null;
    if (air !== null) bad(b.id, `rests on '${b.on}': that is no ground, roof or pier`);
    else if (b.on !== 'ground' && !host) { bad(b.id, `rests on '${b.on ?? ''}': that is no ground, roof or pier`); continue; }
    const m = MATS[b.mat], bay = b.bay ?? GRID, [x0, z0, x1, z1] = b.foot, nx = Math.round((x1 - x0) / bay), nz = Math.round((z1 - z0) / bay);
    let low = Infinity, high = -Infinity;
    if (!host) for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { const g = plan.ground(x0 + i * bay, z0 + k * bay); low = Math.min(low, g); high = Math.max(high, g); }
    const base = air ?? (host ? built.get(host)!.top : low);
    let n = b.storeys ?? 0, storey = b.storey ?? 3.5;
    if (b.meets) { // the roof is where that street is: the storeys are worked out from it
      const y = streetY(b.meets) ?? plan.streets.find((s) => s.id === b.meets)?.line[0][2] ?? null;
      if (y === null) { bad(b.id, `its roof should meet ${b.meets}, which has no height yet`); continue; }
      n = Math.round((y - base) / storey); if (n < 1) { bad(b.id, `no room under ${b.meets}`); continue; } storey = (y - base) / n;
      if (storey < 2.8 || storey > 6) bad(b.id, `storeys of ${storey.toFixed(1)} m to meet ${b.meets}`);
    }
    const at = new Map<number, number>(), key = (i: number, k: number, s: number): number => (s * 1000 + k) * 1000 + i;
    const gone = (i: number, k: number, s: number): boolean => (b.voids ?? []).some((v) => i >= v.bays[0] && i < v.bays[2] && k >= v.bays[1] && k < v.bays[3] && s >= v.from && s < v.to);
    const idx = (i: number, k: number, s: number): number => at.get(key(i, k, s)) ?? -1;
    for (let s = 0; s < n; s++) {
      const l = layer();
      for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
        if (gone(i, k, s)) continue;
        const x = x0 + (i + .5) * bay, z = z0 + (k + .5) * bay, y = base + (s + .5) * storey;
        const p = add({ id: `${b.id}/${s}/${i},${k}`, kind: 'bay', owner: b.id, layer: l, x, y, z, hx: bay / 2, hy: storey / 2, hz: bay / 2, t: m.t * bay * bay, max: m.max, span: m.span, over: m.over, ground: s === 0 && !host && air === null, i, k, s });
        at.set(key(i, k, s), p);
        if (s > 0) { const q = idx(i, k, s - 1); if (q >= 0) lands(pieces[p], [q]); } else if (host) lands(pieces[p], roofUnder(host, x, z, bay / 2, bay / 2));
      }
      for (const p of raw[l].ids) { const { i, k } = pieces[p]; pieces[p].side = [idx(i + 1, k, s), idx(i, k + 1, s), idx(i - 1, k, s), idx(i, k - 1, s)]; }
    }
    if (!host && high - low > n * storey) bad(b.id, 'buried in the hill');
    built.set(b.id, { b, base, storey, first: 0, n, nx, nz, bay, at: idx, top: base + n * storey });
  }
  for (const b of todo) bad(b.id, `stands on ${b.on}, and that stands on it`);

  // ---- spans: bridges, flyovers, tracks. Each names both its ends
  for (const s of plan.spans) {
    const m = MATS[s.mat], x = s.axis === 'x';
    const end = (e: string, first: boolean): { v: number; y: number; on: number[] } | null => {
      if (e.startsWith('street:')) { const q = plan.streets.find((r) => r.id === e.slice(7)); if (!q || q.on !== 'ground') { bad(s.id, `end ${e} is no street on the ground`); return null; } const [px, pz, y] = q.line.reduce((a, b) => Math.abs((x ? b[1] : b[0]) - s.at) < Math.abs((x ? a[1] : a[0]) - s.at) ? b : a); return { v: x ? px : pz, y: y ?? plan.ground(px, pz), on: [] }; }
      const [id, st] = e.split('@'), b = built.get(id); if (!b) { bad(s.id, `end ${e} is not there`); return null; }
      const roof = st === 'roof', f = roof ? b.n - 1 : Number(st), f0 = x ? b.b.foot[0] : b.b.foot[1], f1 = x ? b.b.foot[2] : b.b.foot[3], v = first ? f1 : f0;
      const across = Math.min((x ? b.nz : b.nx) - 1, Math.max(0, Math.floor((s.at - (x ? b.b.foot[1] : b.b.foot[0])) / b.bay))), rim = first ? (x ? b.nx : b.nz) - 1 : 0, q = x ? b.at(rim, across, f) : b.at(across, rim, f);
      if (q < 0) { bad(s.id, `end ${e} rests on a hole`); return null; }
      return { v, y: b.base + (roof ? b.n : f) * b.storey, on: [q] };
    };
    const a = end(s.from, true), z = end(s.to, false); if (!a || !z) continue;
    const len = z.v - a.v, n = Math.max(1, Math.round(len / GRID)), step = len / n, l = layer(), ids: number[] = [], piers: number[] = [], yAt = (t: number): number => a.y + (z.y - a.y) * t;
    if (len <= 0) { bad(s.id, 'its ends are the wrong way round'); continue; }
    if (Math.abs(z.y - a.y) / len > .4) bad(s.id, `too steep: ${(100 * Math.abs(z.y - a.y) / len).toFixed(0)}%`);
    for (let i = 0; i < n; i++) { const v = a.v + (i + .5) * step, y = yAt((i + .5) / n); ids.push(add({ id: `${s.id}/${i}`, kind: 'deck', owner: s.id, layer: l, x: x ? v : s.at, y: y - .5, z: x ? s.at : v, hx: x ? step / 2 : s.wide / 2, hy: .5, hz: x ? s.wide / 2 : step / 2, t: m.t * step * s.wide, max: m.max, span: m.span, over: m.over, ground: false, i, k: 0, s: 0 })); }
    ids.forEach((p, i) => { const f = ids[i + 1] ?? -1, g = ids[i - 1] ?? -1; pieces[p].side = x ? [f, -1, g, -1] : [-1, f, -1, g]; });
    // the ends sit on their hosts, and the host's layer comes first
    for (const [p, e] of [[ids[0], a], [ids[n - 1], z]] as const) if (e.on.length) lands(pieces[p], [...pieces[p].below, ...e.on]); else pieces[p].ground = true;
    if (s.piers) for (let i = Math.round(s.piers.every / step); i < n - 1; i += Math.round(s.piers.every / step)) {
      const d = pieces[ids[i]], on = s.piers.on; let foot = 0, rests: number[] = [], ground = false;
      if (on === 'ground') { foot = plan.ground(d.x, d.z); ground = true; } else if (on.startsWith('roof:')) { rests = roofUnder(on.slice(5), d.x, d.z, 1, 1); foot = built.get(on.slice(5))?.top ?? 0; } else if (on.startsWith('pier:')) { const q = spans.get(on.slice(5)); rests = (q?.ids ?? []).filter((r) => Math.abs(pieces[r].x - d.x) < pieces[r].hx + .5 && Math.abs(pieces[r].z - d.z) < pieces[r].hz + .5 && pieces[r].below.some((b) => pieces[b].kind === 'pier')); foot = rests.length ? pieces[rests[0]].y + .5 : 0; }
      if (!ground && !rests.length) { bad(s.id, `pier ${i} finds nothing on ${on}`); continue; }
      const top = d.y - .5, pl = layer(), p = add({ id: `${s.id}/pier${i}`, kind: 'pier', owner: s.id, layer: pl, x: d.x, y: (foot + top) / 2, z: d.z, hx: 1, hy: Math.max(.5, (top - foot) / 2), hz: 1, t: 2.5 * 4 * (top - foot) * .5, max: m.max, span: 0, over: 0, ground, i, k: 0, s: 0 });
      lands(pieces[p], rests); lands(d, [...d.below, p]); piers.push(p);
    }
    spans.set(s.id, { ids, piers, y: yAt });
  }

  // ---- an order in which everything comes after what it rests on. No such order: something holds itself up
  const done = new Uint8Array(raw.length), order: number[] = [];
  const visit = (l: number, on: Set<number>): void => { if (done[l]) return; if (on.has(l)) { const p = pieces[raw[l].ids[0]]; bad(p?.owner ?? '?', 'holds itself up in a circle'); return; } on.add(l); for (const q of raw[l].needs) if (q !== l) visit(q, on); on.delete(l); if (!done[l]) { done[l] = 1; order.push(l); } };
  for (let l = 0; l < raw.length; l++) visit(l, new Set());
  const rank = new Int32Array(raw.length); order.forEach((l, i) => { rank[l] = i; });
  for (const p of pieces) p.layer = rank[p.layer];
  const owners = new Map<string, number[]>(); pieces.forEach((p, i) => { const l = owners.get(p.owner); if (l) l.push(i); else owners.set(p.owner, [i]); });
  const graph: Graph = { pieces, layers: order.map((l) => raw[l].ids), cap: new Float32Array(pieces.length).fill(Infinity), levels: new Map(), owners };

  // ---- streets and lifts: named, and on something
  for (const s of plan.streets) { const y = streetY(s.id); if (y === null) bad(s.id, `lies on '${s.on}', which is not there`); else graph.levels.set(s.id, y); if (s.on !== 'ground' && s.line.some((q) => q[2] !== undefined)) bad(s.id, 'says its own height. Only a street on the ground may'); }
  for (const b of plan.buildings) for (const d of b.doors ?? []) { const y = graph.levels.get(d.street), h = built.get(b.id); if (y === undefined || !h) { bad(b.id, `door on ${d.street}, which is not there`); continue; } const s = (y - h.base) / h.storey; if (s < -.35 || s > h.n + .05) bad(b.id, `door on ${d.street} at ${y.toFixed(1)} m misses the building`); else graph.levels.set(`${b.id} lobby on ${d.street}`, y); }
  for (const l of plan.lifts) { const h = built.get(l.in); if (!h) { bad(l.id, `is in ${l.in}, which is not there`); continue; } for (const st of l.stops) { const y = graph.levels.get(st) ?? (/^\d+$/.test(st) ? h.base + Number(st) * h.storey : undefined); if (y === undefined || y < h.base - 1 || y > h.top + 1) bad(l.id, `stop ${st} is outside its shaft`); } for (let s = 0; s < h.n; s++) if (h.at(l.bay[0], l.bay[1], s) < 0) { bad(l.id, 'its shaft crosses a hole'); break; } }

  // ---- does it stand, and how big must the columns be?
  const st = solve(graph, new Uint8Array(pieces.length)), said = new Set<string>();
  pieces.forEach((p, i) => { if (!st.stands[i] && !said.has(p.owner + p.kind)) { said.add(p.owner + p.kind); bad(p.owner, `${p.id} has nothing within ${p.over} m under it and no two supports within ${p.span} m`); } });
  pieces.forEach((p, i) => { graph.cap[i] = Math.max(st.load[i] * SPARE, p.t * 2); if (st.load[i] > p.max && !said.has(p.owner + 'load')) { said.add(p.owner + 'load'); bad(p.owner, `${p.id} carries ${st.load[i].toFixed(0)} t, over ${p.max} t for its material`); } });
  return { graph, faults };
}

export interface State { stands: Uint8Array; /** tonnes on each piece, its own weight and all above */ load: Float32Array; over: number[]; }
/**
 * What stands, and what each piece carries. One pass up (who has a support), one pass down (where the weight goes): no
 * iterations, so the cost is known. A piece stands on a piece that stands; or between two such along x or along z within its
 * material's span; or out past one by its overhang.
 */
export function solve(g: Graph, dead: Uint8Array, into?: State, only?: readonly number[]): State {
  const { pieces, layers, cap } = g, n = pieces.length, st = into ?? { stands: new Uint8Array(n), load: new Float32Array(n), over: [] };
  const { stands, load } = st; st.over = [];
  const order = only ?? layers.map((_, i) => i), bears = bearing.length >= n ? bearing : (bearing = new Uint8Array(n));
  for (const l of order) {
    const ids = layers[l];
    for (const i of ids) { const p = pieces[i]; stands[i] = 0; let b = 0; if (!dead[i]) { if (p.ground) b = 1; else for (const q of p.below) if (stands[q]) { b = 1; break; } } bears[i] = b; }
    for (const i of ids) { if (dead[i]) continue; stands[i] = bears[i] || carried(g, dead, bears, i) ? 1 : 0; }
  }
  for (const l of order) for (const i of layers[l]) load[i] = stands[i] ? pieces[i].t : 0;
  for (let o = order.length - 1; o >= 0; o--) {
    const ids = layers[order[o]];
    for (const i of ids) if (stands[i] && !bears[i]) { carried(g, dead, bears, i); const w = load[i]; for (let c = 0; c < found.n; c++) load[found.at[c]] += w * found.share[c]; }
    for (const i of ids) if (bears[i] && stands[i]) {
      if (load[i] > cap[i]) st.over.push(i);
      const p = pieces[i]; let k = 0; for (const q of p.below) if (stands[q]) k++;
      if (k) for (const q of p.below) if (stands[q]) load[q] += load[i] / k;
    }
  }
  return st;
}
let bearing = new Uint8Array(0);
const found = { n: 0, at: [0, 0, 0, 0], share: [0, 0, 0, 0] };
/** the supports a piece hangs between: along its better axis both, else the nearest within its overhang */
function carried(g: Graph, dead: Uint8Array, bears: Uint8Array, i: number): boolean {
  const { pieces } = g, me = pieces[i], reach = [0, 0, 0, 0], at = [-1, -1, -1, -1];
  for (let s = 0; s < 4; s++) { let d = 0, q = i; for (;;) { const p = pieces[q], r = p.side[s]; if (r < 0 || dead[r]) { d = Infinity; break; } const o = pieces[r]; d += s % 2 ? p.hz + o.hz : p.hx + o.hx; if (bears[r]) { at[s] = r; break; } if (d > me.span) { d = Infinity; break; } q = r; } reach[s] = d; }
  found.n = 0;
  const gap = [reach[0] + reach[2], reach[1] + reach[3]]; // support to support, middles of the bays that bear
  const fits = [gap[0] - 2 * me.hx <= me.span, gap[1] - 2 * me.hz <= me.span];
  for (const a of [0, 1]) if (fits[a]) { const part = fits[0] && fits[1] ? .5 : 1; found.at[found.n] = at[a]; found.share[found.n++] = part * reach[a + 2] / gap[a]; found.at[found.n] = at[a + 2]; found.share[found.n++] = part * reach[a] / gap[a]; }
  if (found.n) return true;
  let best = -1; for (let s = 0; s < 4; s++) if (reach[s] < Infinity && (best < 0 || reach[s] < reach[best])) best = s;
  // (from the edge of what bears to the middle of this one)
  if (best >= 0 && reach[best] - (best % 2 ? me.hz : me.hx) <= me.over) { found.n = 1; found.at[0] = at[best]; found.share[0] = 1; return true; }
  return false;
}

/** the layers that could change when these owners do: theirs, all that rests on them, and all that carries those */
export function touched(g: Graph, owners: Iterable<string>): number[] {
  const near = new Set(owners);
  for (let grew = true; grew;) { grew = false; for (const p of g.pieces) for (const q of p.below) { const o = g.pieces[q].owner; if (near.has(o) !== near.has(p.owner)) { near.add(o); near.add(p.owner); grew = true; } } }
  const out = new Set<number>(); for (const o of near) for (const i of g.owners.get(o) ?? []) out.add(g.pieces[i].layer);
  return [...out].sort((a, b) => a - b);
}
