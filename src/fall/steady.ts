// Does it topple, is it too thin, does its foot press too hard? Asked of what is really joined together, never of a name: two
// towers that share an owner are two towers, and a low house next door props nobody up. Every storey is asked in turn about all
// that stands on it, so a slim tower cannot hide on a wide podium. How the blocks are cut makes no difference: the foot is judged whole.
import type { Graph, State } from './graph';
import { Mode, pulling } from './graph';
import { BOLTED, DECKS, EARTH, HELD, MATS, NEEDLE, SOCKET, TIP, WIND } from './materials';
import { corners, edges, hull, type P2 } from './shape';

export interface Tip { /** all that goes over */ ids: number[]; at: number; rule: 'tips' | 'slim' | 'ground' | 'bend'; why: string }
interface Lump { ids: number[]; top: number; /** its weight, and where that is */ w: number; wx: number; wz: number; /** the crowd on it */ live: number; /** one of those that are asked about */ asked: boolean }

/** `building`: the build's own margins, and slimness and ground pressure too. Without it: only what would really go over, now.
 *  `only`: ask no more than what has something of these owners in it */
export function steady(g: Graph, st: State, building = true, only?: ReadonlySet<string>): Tip[] {
  const { pieces: P } = g, out: Tip[] = [], n = P.length, root = new Int32Array(n).fill(-1), lumps = new Map<number, Lump>(), ups: (number[] | undefined)[] = [], extra = new Float32Array(n), blown: { q: number; by: number }[] = [];
  const find = (i: number): number => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  for (let i = 0; i < n; i++) { const p = P[i]; if (!st.stands[i]) continue; if (p.kind !== 'bay') for (let c = i * 4; c < i * 4 + 4; c++) if (st.by[c] >= 0 && P[st.by[c]].kind === 'bay') extra[st.by[c]] += st.load[i] * st.share[c]; if (st.mode[i] !== Mode.Bears) continue; if (p.kind === 'bay') { for (const q of p.on) if (P[q].kind === 'bay') (ups[q] ??= []).push(i); } else { let live = 0; for (const q of p.on) if (st.stands[q]) live++; for (let c = 0; c < p.on.length; c++) if (st.stands[p.on[c]]) extra[p.on[c]] += st.load[i] * (p.share ? p.share[c] : 1 / live); } }
  const join = (a: number, b: number): void => { a = find(a); b = find(b); if (a === b) return; let x = lumps.get(a)!, y = lumps.get(b)!; if (x.ids.length < y.ids.length) { [a, b] = [b, a]; [x, y] = [y, x]; } for (const i of y.ids) x.ids.push(i); x.top = Math.max(x.top, y.top); x.w += y.w; x.wx += y.wx; x.wz += y.wz; x.live += y.live; x.asked ||= y.asked; lumps.delete(b); root[b] = a; };
  for (const storey of g.storeys) {
    const here = storey.filter((i) => st.stands[i]); if (!here.length) continue;
    for (const i of here) { const p = P[i], w = p.dead + p.live + extra[i]; root[i] = i; lumps.set(i, { ids: [i], top: p.y + p.hy, w, wx: w * p.x, wz: w * p.z, live: p.live, asked: !only || only.has(p.owner) }); }
    for (const i of here) { for (const q of P[i].side) if (q >= 0 && st.stands[q]) join(i, q); for (const q of ups[i] ?? []) join(i, q); }
    const feet = new Map<number, number[]>(); for (const i of here) if (st.mode[i] === Mode.Bears) { const r = find(i), l = feet.get(r); if (l) l.push(i); else feet.set(r, [i]); }
    // what is joined over its head stands on its other feet too: the second gate house under a room across a street, or the first
    // bays of a round house whose floors climb. (A low house next door helps nobody: the storeys over it are asked by themselves)
    for (const [r, foot] of feet) for (const q of lumps.get(r)!.ids) if (st.mode[q] === Mode.Bears && root[q] >= 0 && P[q].layer !== P[foot[0]].layer && (P[q].ground || P[q].on.some((o) => st.stands[o] && (root[o] < 0 || find(o) !== r)))) foot.push(q);
    for (const [r, foot] of feet) { const l = lumps.get(r)!; gust(l, foot); if (l.asked) judge(l, foot); }
  }
  return [...out, ...turns(g, st, blown, building)];

  /** the wind on a house that stands on a deck: the house is tied down, so it is the deck that has to hold it */
  function gust(lump: Lump, foot: number[]): void {
    const feet = foot.flatMap((i) => P[i].on.filter((q) => P[q].zone && st.stands[q]).map((q) => ({ i, q }))); if (!feet.length) return;
    const storeys = new Map<string, number[]>(); for (const i of lump.ids) { const k = `${P[i].owner}/${P[i].s}`, l = storeys.get(k); if (l) l.push(i); else storeys.set(k, [i]); }
    for (const { q } of feet) { const { ax, az } = P[q].zone!; let by = 0; for (const l of storeys.values()) { let lo = Infinity, hi = -Infinity; for (const i of l) for (const [x, z] of corners(P[i])) { const d = x * az - z * ax; lo = Math.min(lo, d); hi = Math.max(hi, d); } by += WIND * (hi - lo) * 2 * P[l[0]].hy * Math.max(0, P[l[0]].y - P[q].y); } blown.push({ q, by: by / feet.length }); }
  }

  /** the outline of what of a foot really lies on something that stands. What sticks out holds nothing up */
  function sole(i: number): P2[] { const p = P[i]; if (p.ground || !p.grip) return corners(p); const pts: P2[] = []; for (let c = 0; c < p.on.length; c++) if (st.stands[p.on[c]]) { const h = p.grip[c]; if (!h) return corners(p); pts.push(...h.on); } return pts; }
  function judge(lump: Lump, foot: number[]): void {
    const a = P[foot[0]], y0 = a.y - a.hy, tall = lump.top - y0, sides = edges(hull(foot.flatMap(sole))), m = MATS[a.mat], earth = (i: number): boolean => P[i].ground || P[i].on.some((q) => P[q].kind === 'rock'), onEarth = foot.some(earth), seat = onEarth || foot.some((i) => P[i].on.some((q) => P[q].owner !== P[i].owner));
    const wide = (nx: number, nz: number): number => { let lo = Infinity, hi = -Infinity; for (const i of foot) for (const [x, z] of sole(i)) { const d = x * nx + z * nz; lo = Math.min(lo, d); hi = Math.max(hi, d); } return hi - lo; };
    const sunk = onEarth ? g.sunk.get(a.owner) ?? 0 : 0;
    if (building) {
      let thin = Infinity; if (tall > 2.5 * 3.5) for (const e of sides) thin = Math.min(thin, wide(e.nx, e.nz)); // (one or two storeys are never slim)
      const lim = (g.sunk.get(a.owner) ?? 0) >= tall * NEEDLE.sunk ? NEEDLE.slim : m.slim; if (tall / thin > lim) out.push({ ids: lump.ids.slice(), at: foot[0], rule: 'slim', why: `${tall.toFixed(0)} m tall on a foot ${thin.toFixed(1)} m wide: ${(tall / thin).toFixed(1)} to 1, over ${lim} to 1 for ${a.mat}${lim === m.slim && lim > 4 ? '. Sink its foot into rock to go to 20' : ''}` });
    }
    // inside one house the floors tie it together: only its weight must be over its foot. The full sum is for its seat
    if (!seat) { if (sides.some((e) => lump.wx * e.nx + lump.wz * e.nz > e.at * lump.w + 1e-6)) out.push({ ids: lump.ids.slice(), at: foot[0], rule: 'tips', why: 'its weight is not over its own foot' }); return; }
    const top = find(foot[0]), pulled = g.pulls.filter((q) => root[q.on] >= 0 && find(q.on) === top && pulling(g, st, q));
    // what pulls on it sideways, all of it together, must not drag it along either
    let sx = 0, sz = 0; for (const q of pulled) if (q.y !== undefined) { sx += q.x; sz += q.z; } if (Math.hypot(sx, sz) * (building ? HELD.spare : 1) > HELD.slides * (lump.w - lump.live)) { out.push({ ids: lump.ids.slice(), at: foot[0], rule: 'tips', why: `is pulled along with ${Math.hypot(sx, sz).toFixed(0)} t, and its weight holds ${(HELD.slides * (lump.w - lump.live)).toFixed(0)}` }); return; }
    const slices = new Map<string, number[]>(); if (onEarth) for (const i of lump.ids) { const k = `${P[i].owner}/${P[i].s}`, l = slices.get(k); if (l) l.push(i); else slices.set(k, [i]); }
    let area = 0; for (const i of foot) area += 4 * P[i].hx * P[i].hz;
    let worst: Tip | null = null, press = 0, bed = Infinity; for (const i of foot) if (earth(i)) bed = Math.min(bed, P[i].ground ? P[i].bed : EARTH.rock.bed);
    for (const { nx, nz, at } of sides) {
      let hold = 0, all = 0, full = 0; // tonne-metres about this side: with the crowd only where it does harm, and with it everywhere
      for (const i of lump.ids) { const p = P[i], arm = at - p.x * nx - p.z * nz, w = p.dead + extra[i]; all += w + p.live; full += (w + p.live) * arm; hold += w * arm + (arm < 0 ? p.live * arm : 0); }
      for (const i of foot) { const b = BOLTED[P[i].mat]; if (b) hold += b * Math.min(1, (P[i].ground ? P[i].bed : EARTH.soil.bed) / EARTH.soil.bed) * 4 * P[i].hx * P[i].hz * Math.max(0, at - P[i].x * nx - P[i].z * nz); }
      let push = 0; for (const l of slices.values()) { let lo = Infinity, hi = -Infinity; for (const i of l) for (const [x, z] of corners(P[i])) { const d = x * nz - z * nx; lo = Math.min(lo, d); hi = Math.max(hi, d); } const p = P[l[0]]; push += WIND * (hi - lo) * 2 * p.hy * (p.y - y0); }
      const grip = SOCKET * wide(-nz, nx) / 4; if (sunk && bed >= EARTH.rock.bed) hold += SOCKET * wide(-nz, nx) * sunk * sunk / 4;
      for (const q of pulled) push += Math.max(0, (q.x * nx + q.z * nz) * (q.y === undefined ? 1 : q.y - y0));
      const need = building ? TIP * push : push;
      if (hold < need - 1e-6 || hold < 0) worst ??= { ids: lump.ids.slice(), at: foot[0], rule: 'tips', why: push ? `a typhoon${pulled.length ? ' and what pulls on it' : ''} tips it over: ${push.toFixed(0)} tonne-metres against ${Math.max(0, hold).toFixed(0)}${building ? `, and it must hold ${TIP} times as much. ${bed >= EARTH.rock.bed && onEarth ? `Let its foot ${Math.ceil(Math.sqrt((need - hold) / grip + sunk * sunk) * 2) / 2} m into the rock (sunk), or make it wider` : 'Make it wider or lower'}` : ''}` : 'its weight is not over its own foot' };
      if (onEarth && building) { const b = wide(nx, nz), lever = (full - (sunk && bed >= EARTH.rock.bed ? 0 : push)) / all; press = Math.max(press, all / area / Math.max(.02, Math.min(1, 2 * lever / b))); }
    }
    if (worst) out.push(worst); else if (press > bed * 1.25) out.push({ ids: lump.ids.slice(), at: foot[0], rule: 'ground', why: `presses ${press.toFixed(0)} t/m² on its edge in a typhoon, over ${(bed * 1.25).toFixed(0)} for that ground` });
  }
}
/** decks, and what brings its load down on each */
const decked = new WeakMap<Graph, { decks: number[]; on: { i: number; q: number; c: number; end: boolean }[] }>();
function decksOf(g: Graph): { decks: number[]; on: { i: number; q: number; c: number; end: boolean }[] } {
  let all = decked.get(g); if (all) return all; all = { decks: [], on: [] }; decked.set(g, all); const P = g.pieces, at = (q: number, x: number, z: number): number => x * P[q].zone!.ax + z * P[q].zone!.az;
  for (const [i, p] of P.entries()) {
    if (p.zone) all.decks.push(i);
    p.on.forEach((q, c) => { if (!P[q].zone) return; const h = p.frame < 0 && p.grip?.[c]?.on; let x = p.x, z = p.z; if (h) { x = z = 0; for (const [a, b] of h) { x += a / h.length; z += b / h.length; } } all.on.push({ i, q, c: at(q, x, z), end: false }); });
    // the end of a deck, let into the side of another: where it touches
    if (p.kind === 'deck') p.side.forEach((q, s) => { if (q < 0 || P[q].owner === p.owner || !P[q].zone) return; const h = s % 2 ? p.hz : p.hx, a = p.yaw + (s % 2 ? -Math.PI / 2 : 0), v = s < 2 ? h : -h; all.on.push({ i, q, c: at(q, p.x + v * Math.cos(a), p.z - v * Math.sin(a)), end: true }); });
  }
  return all;
}
/**
 * Does a deck turn over sideways on its supports? What lies past the strip that holds it, on either side, against what lies
 * inside. Asked of each support for all that comes down there: one end of a bridge does not hold up the edge of the other.
 */
function turns(g: Graph, st: State, blown: readonly { q: number; by: number }[], building: boolean): Tip[] {
  const { decks, on } = decksOf(g), P = g.pieces, out: Tip[] = [], more = building ? TIP : 1; if (!decks.length) return out;
  // tonne-metres that hold it, less those that turn it, about the hi side and the lo side; then what bends its edges
  const hold = new Map<number, [hi: number, lo: number, bend: number, bendLo: number]>();
  for (const i of decks) if (st.stands[i]) {
    const p = P[i], { ax, az, lo, hi } = p.zone!, c = p.x * ax + p.z * az; let b = 0; for (const [x, z] of corners(p)) b = Math.max(b, x * ax + z * az - c);
    const past = [Math.max(0, c + b - hi), Math.max(0, lo - c + b)].map((e) => e * e / (4 * b)), off = p.off ?? 0; hold.set(i, [p.dead * (hi - c) - off - p.live * past[0] * more, p.dead * (c - lo) + off - p.live * past[1] * more, (p.dead + p.live) * past[0], (p.dead + p.live) * past[1]]);
  }
  for (const { i, q, c, end } of on) {
    const h = hold.get(q); if (!h || !st.stands[i]) continue; const p = P[i], { lo, hi } = P[q].zone!; let w = 0;
    if (end) { for (let k = i * 4; k < i * 4 + 4; k++) if (st.by[k] === q) w += st.load[i] * st.share[k]; } else if (st.mode[i] === Mode.Bears) { let sum = 0, mine = 0; p.on.forEach((r, k) => { if (!st.stands[r]) return; const v = p.share ? p.share[k] : p.grip?.[k]?.area ?? 1; sum += v; if (r === q) mine = v; }); w = sum ? st.load[i] * mine / sum : 0; }
    if (!w) continue; const sure = p.dead + p.live > 0 ? p.dead / (p.dead + p.live) : 1, worse = sure + (1 - sure) * more;
    for (const [e, a] of [hi - c, c - lo].entries()) { h[e] += w * a * (a > 0 ? sure : worse); if (a < 0) h[e + 2] -= w * a; }
  }
  for (const { q, by } of blown) { const h = hold.get(q); if (h) { h[0] -= by * more; h[1] -= by * more; } }
  for (const v of g.pulls) { const h = hold.get(v.on); if (!h || v.y === undefined || !pulling(g, st, v)) continue; const { ax, az } = P[v.on].zone!, m = (v.x * ax + v.z * az) * (v.y - P[v.on].y) * more; if (m > 0) h[0] -= m; else h[1] += m; }
  for (const f of g.frames) if (f.blow && st.stands[f.ids[0]]) { const h = hold.get(f.seats[0]); if (h) { h[0] -= f.blow * more; h[1] -= f.blow * more; } }
  const props = new Map<string, { ids: number[]; hi: number; lo: number }>(), bring = (k: string, i: number, hi: number, lo: number): void => { const s = props.get(k); if (s) { s.ids.push(i); s.hi += hi; s.lo += lo; } else props.set(k, { ids: [i], hi, lo }); }, seen = new Set<number>();
  for (const [i, [hi, lo, bend, bendLo]] of hold) {
    const p = P[i]; if (building) { let l = 0; for (const [x, z] of corners(p)) l = Math.max(l, 2 * Math.abs((x - p.x) * p.zone!.az - (z - p.z) * p.zone!.ax)); const m = Math.max(bend, bendLo) / l, take = DECKS[p.mat](2 * p.hy); if (m > take) out.push({ ids: [i], at: i, rule: 'bend', why: `what stands past the strip that holds it bends its edge with ${m.toFixed(0)} tonne-metres a metre, over the ${take.toFixed(0)} of a ${p.mat} deck ${(2 * p.hy).toFixed(1)} m deep` }); }
    if (p.zone!.whole) { if (seen.has(i)) continue; seen.add(i); const row = [i]; for (const a of row) for (const q of P[a].side) if (q >= 0 && P[q].owner === p.owner && hold.has(q) && !seen.has(q)) { seen.add(q); row.push(q); } for (const q of row) bring(`${i}`, q, hold.get(q)![0], hold.get(q)![1]); continue; }
    if (st.mode[i] === Mode.Bears) { bring(`${i}`, i, hi, lo); continue; }
    for (let k = i * 4; k < i * 4 + 4; k++) if (st.by[k] >= 0) bring(P[st.by[k]].owner === p.owner ? `${st.by[k]}` : `${p.owner} in ${st.by[k]}`, i, hi * st.share[k], lo * st.share[k]);
  }
  for (const { ids, hi, lo } of props.values()) if (Math.min(hi, lo) < -1e-3) out.push({ ids, at: ids[0], rule: 'tips', why: `the deck turns over sideways on what holds it there: ${(-Math.min(hi, lo)).toFixed(0)} tonne-metres more than its weight can hold` });
  return out;
}
/** what goes over by itself, for settle(). In the everyday wind and crowd of the build's own check: a blast changes no load */
export const tips = (g: Graph, st: State, only?: ReadonlySet<string>): number[] => steady(g, st, false, only).flatMap((t) => t.ids);
