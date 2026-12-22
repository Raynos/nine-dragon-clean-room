// Does it topple, is it too thin, does its foot press too hard? Asked of what is really joined together, never of a name: two
// towers that share an owner are two towers, and a low house next door props nobody up. Every storey is asked in turn about all
// that stands on it, so a slim tower cannot hide on a wide podium. How the blocks are cut makes no difference: the foot is judged whole.
import type { Graph, State } from './graph';
import { Mode } from './graph';
import { EARTH, MATS, NEEDLE, SOCKET, TIP, WIND } from './materials';
import { corners, edges, hull, type P2 } from './shape';

export interface Tip { /** all that goes over */ ids: number[]; at: number; rule: 'tips' | 'slim' | 'ground'; why: string }
interface Lump { ids: number[]; top: number; /** its weight, and where that is */ w: number; wx: number; wz: number; /** the crowd on it, and the farthest any of it stands from the middle of the map's own x and z */ live: number; x0: number; x1: number; z0: number; z1: number; tall: number }

/** `building`: the build's own margins, and slimness and ground pressure too. Without it: only what would really go over, now */
export function steady(g: Graph, st: State, building = true, only?: ReadonlySet<string>): Tip[] {
  const { pieces: P } = g, out: Tip[] = [], n = P.length, root = new Int32Array(n).fill(-1), lumps = new Map<number, Lump>(), ups: (number[] | undefined)[] = [], extra = new Float32Array(n);
  const find = (i: number): number => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  for (let i = 0; i < n; i++) { const p = P[i]; if (!st.stands[i]) continue; if (p.kind !== 'bay') for (let c = i * 4; c < i * 4 + 4; c++) if (st.by[c] >= 0 && P[st.by[c]].kind === 'bay') extra[st.by[c]] += st.load[i] * st.share[c]; if (st.mode[i] !== Mode.Bears) continue; if (p.kind === 'bay') { for (const q of p.on) if (P[q].kind === 'bay') (ups[q] ??= []).push(i); } else { let live = 0; for (const q of p.on) if (st.stands[q]) live++; for (let c = 0; c < p.on.length; c++) if (st.stands[p.on[c]]) extra[p.on[c]] += st.load[i] * (p.share ? p.share[c] : 1 / live); } }
  const join = (a: number, b: number): void => { a = find(a); b = find(b); if (a === b) return; let x = lumps.get(a)!, y = lumps.get(b)!; if (x.ids.length < y.ids.length) { [a, b] = [b, a]; [x, y] = [y, x]; } for (const i of y.ids) x.ids.push(i); x.top = Math.max(x.top, y.top); x.w += y.w; x.wx += y.wx; x.wz += y.wz; x.live += y.live; x.x0 = Math.min(x.x0, y.x0); x.x1 = Math.max(x.x1, y.x1); x.z0 = Math.min(x.z0, y.z0); x.z1 = Math.max(x.z1, y.z1); lumps.delete(b); root[b] = a; };
  const asked = only && new Set([...only].flatMap((o) => [...stacks(g).get(o) ?? [o]]));
  for (const storey of g.storeys) {
    if (asked && !asked.has(P[storey[0]].owner)) continue;
    const here = storey.filter((i) => st.stands[i]); if (!here.length) continue;
    for (const i of here) { const p = P[i], w = p.dead + p.live + extra[i]; root[i] = i; const r = Math.hypot(p.hx, p.hz); lumps.set(i, { ids: [i], top: p.y + p.hy, w, wx: w * p.x, wz: w * p.z, live: p.live, x0: p.x - r, x1: p.x + r, z0: p.z - r, z1: p.z + r, tall: 0 }); }
    for (const i of here) { for (const q of P[i].side) if (q >= 0 && st.stands[q]) join(i, q); for (const q of ups[i] ?? []) join(i, q); }
    const feet = new Map<number, number[]>(); for (const i of here) if (st.mode[i] === Mode.Bears) { const r = find(i), l = feet.get(r); if (l) l.push(i); else feet.set(r, [i]); }
    // what is joined over its head stands on its other feet too: the second gate house under a room across a street, or the first
    // bays of a round house whose floors climb. (A low house next door helps nobody: the storeys over it are asked by themselves)
    for (const [r, foot] of feet) for (const q of lumps.get(r)!.ids) if (st.mode[q] === Mode.Bears && root[q] >= 0 && P[q].layer !== P[foot[0]].layer && (P[q].ground || P[q].on.some((o) => st.stands[o] && (root[o] < 0 || find(o) !== r)))) foot.push(q);
    for (const [r, foot] of feet) judge(lumps.get(r)!, foot);
  }
  return out;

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
    const top = find(foot[0]), pulled = g.pulls.filter((q) => root[q.on] >= 0 && find(q.on) === top && st.stands[g.frames[q.frame].ids[0]]);
    // most towers are far from going over. A sum that is worse than the truth, and takes no time, says so: the crowd stands where it
    // does most harm, and the wind blows on the whole of its outline, once for each house in it
    if (!building && !pulled.length) {
      const wideAll = Math.hypot(lump.x1 - lump.x0, lump.z1 - lump.z0), houses = asked?.size ?? stacks(g).get(a.owner)?.size ?? 1, blow = onEarth ? WIND * wideAll * tall * tall / 2 * houses : 0;
      if (sides.length && sides.every(({ nx, nz, at }) => { const out = Math.max(0, Math.max(lump.x0 * nx, lump.x1 * nx) + Math.max(lump.z0 * nz, lump.z1 * nz) - at); return lump.w * at - lump.wx * nx - lump.wz * nz - lump.live * (out + wideAll) >= blow; })) return;
    }
    const slices = new Map<string, number[]>(); if (onEarth) for (const i of lump.ids) { const k = `${P[i].owner}/${P[i].s}`, l = slices.get(k); if (l) l.push(i); else slices.set(k, [i]); }
    let area = 0; for (const i of foot) area += 4 * P[i].hx * P[i].hz;
    let worst: Tip | null = null, press = 0, bed = Infinity; for (const i of foot) if (earth(i)) bed = Math.min(bed, P[i].ground ? P[i].bed : EARTH.rock.bed);
    for (const { nx, nz, at } of sides) {
      let hold = 0, all = 0, full = 0; // tonne-metres about this side: with the crowd only where it does harm, and with it everywhere
      for (const i of lump.ids) { const p = P[i], arm = at - p.x * nx - p.z * nz, w = p.dead + extra[i]; all += w + p.live; full += (w + p.live) * arm; hold += w * arm + (arm < 0 ? p.live * arm : 0); }
      let push = 0; for (const l of slices.values()) { let lo = Infinity, hi = -Infinity; for (const i of l) for (const [x, z] of corners(P[i])) { const d = x * nz - z * nx; lo = Math.min(lo, d); hi = Math.max(hi, d); } const p = P[l[0]]; push += WIND * (hi - lo) * 2 * p.hy * (p.y - y0); }
      if (sunk && bed >= EARTH.rock.bed) hold += SOCKET * wide(-nz, nx) * sunk * sunk / 4;
      for (const q of pulled) push += Math.max(0, (q.x * nx + q.z * nz) * (q.y === undefined ? 1 : q.y - y0));
      const need = building ? TIP * push : push;
      if (hold < need - 1e-6 || hold < 0) worst ??= { ids: lump.ids.slice(), at: foot[0], rule: 'tips', why: push ? `a typhoon${pulled.length ? ' and what pulls on it' : ''} tips it over: ${push.toFixed(0)} tonne-metres against ${Math.max(0, hold).toFixed(0)}` : 'its weight is not over its own foot' };
      if (onEarth && building) { const b = wide(nx, nz), lever = (full - (sunk && bed >= EARTH.rock.bed ? 0 : push)) / all; press = Math.max(press, all / area / Math.max(.02, Math.min(1, 2 * lever / b))); }
    }
    if (worst) out.push(worst); else if (press > bed * 1.25) out.push({ ids: lump.ids.slice(), at: foot[0], rule: 'ground', why: `presses ${press.toFixed(0)} t/m² on its edge in a typhoon, over ${(bed * 1.25).toFixed(0)} for that ground` });
  }
}
const known = new WeakMap<Graph, Map<string, Set<string>>>();
/** the houses that stand on each other, by each of their names */
function stacks(g: Graph): Map<string, Set<string>> {
  let all = known.get(g); if (all) return all; all = new Map(); known.set(g, all); for (const [o, ids] of g.owners) { if (g.pieces[ids[0]].kind !== 'bay') continue; const mine = all.get(o) ?? new Set([o]); all.set(o, mine);
    for (const i of ids) for (const q of g.pieces[i].on) { const p = g.pieces[q]; if (p.kind !== 'bay' || mine.has(p.owner)) continue; for (const n of all.get(p.owner) ?? [p.owner]) mine.add(n); for (const n of mine) all.set(n, mine); } }
  return all;
}
/** what goes over by itself, for settle(). In the everyday wind and crowd of the build's own check: a blast changes no load.
 *  `only`: these houses, and all that stand on them or under them */
export const tips = (g: Graph, st: State, only?: ReadonlySet<string>): number[] => steady(g, st, false, only).flatMap((t) => t.ids);
