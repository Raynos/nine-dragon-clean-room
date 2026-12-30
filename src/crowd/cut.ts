// Cuts a whole resident as ONE piece: body, clothes, head and the coat's skirt in one mesh, so that somebody near by costs one
// draw and not four. It is the hero kit's own body and tailoring (hero/, town/portrait.ts), with a second, shorter list of
// triangles over the same points for whoever is past ten metres. The skirt is no simulated cloth here: it is cut in its hanging shape and turns with the thighs under it.
// All of it is numbers, made in a worker (worker.ts). No drawing here.
import { isCut } from '../hero/cuts';
import { MeshoptSimplifier as fewer } from 'meshoptimizer/simplifier';
import { ClothGeo } from '../hero/cloth';
import { ClothSim } from '../hero/clothsim';
import { buildHand, buildLimb, makeBody } from '../hero/body';
import { gangPieces } from '../hero/gang';
import * as wear from '../hero/garments';
import { MAT, Geo } from '../hero/geo';
import { resolveParams, TIERS } from '../hero/params';
import { buildRig, type Rig } from '../hero/skeleton';
import { tradePieces } from '../hero/trades';
import { cut as clothes } from '../town/clothes';
import { dyed } from '../town/clothes';
import type { Figure } from '../town/clips';
import { LOOKS, type LookId, type LookSpec } from '../town/looks';
import { ornaments, portrait } from '../town/portrait';
import { tailor, type Order } from '../town/tailor';
import { farFigure } from './figure';
import { fingers, palm } from './knuckles';
import { herOwn, openCoat } from './her';
import { drawIn, looseTrousers, overSeam } from './loose';
import { INNER, plainClothes, tiedApron, type Plain } from './near';
import { hems, worn } from './seams';
import { keepFeeling } from './feeling';
import { complexion, skinDetails, stain } from './complexion';

/** who it is: town/tailor.ts's order, and which of the street's looks it is */
export interface Wanted extends Order { look: LookId; variation: number; /** how far the arms keep off the coat: 1 is the day street's, for wide robes */ arms?: number; /** loose trousers over their own (loose.ts): how loose */ loose?: number; /** how deep the skirt's pleats are, 1 as the hero's: a shirt has next to none */ pleats?: number; /** a shirt, blouse or singlet in place of the kit's coat, and an apron tied behind (near.ts) */ plain?: Plain; tied?: boolean; /** what hangs from the belt has the trousers' colour: a jacket and a skirt */ skirted?: boolean; /** the woman in the middle of the street, who has a tailor of her own (her.ts), and more triangles */ hers?: boolean }
/** how many triangles each may have: close by, past ten metres, and small in the picture (not in use until it is measured: body.ts, THIN) */
export const MOST = { hers: 26_000, near: 12_000, far: 6_000, small: 2_800 } as const;
/** one mesh. `idx` close by, `far` past ten metres, `small` under some 300 pixels. `dye`: vertex, coat, trim and legs, for every vertex that is dyed for whoever wears it */
export interface Cut { pos: Float32Array; nrm: Float32Array; uv: Float32Array; uv1: Float32Array; col: Float32Array; mat: Float32Array; bones: Uint16Array; weights: Float32Array; idx: Uint32Array; far: Uint32Array; small: Uint32Array; dye: Float32Array; /** the first vertex of the head with its hair, and the first one after it */ head: readonly [number, number] }
export interface Cast { key: string; body: Cut; face: ImageBitmap | null; figure: Figure | null; /** how closed its lids are at rest (hero/head.ts) */ lidClose: number; /** ms the worker took */ ms: number }

/** the bodies of a full street, 24 on a laptop: about as many of each look as walk there */
export const ROSTER: readonly LookId[] = [
  'porter', 'shop', 'granny', 'tiles', 'bun', 'skewer', 'child', 'shop', 'porter', 'child', 'granny', 'tiles', 'shop', 'porter', 'child', 'skewer',
  'shop', 'porter', 'tiles', 'shop', 'porter', 'bun', 'granny', 'skewer',
];
/** the first sixteen have faces drawn for them (portrait.ts); the rest are whoever their seed makes them */
export function wanted(slot: number): Wanted {
  const look = ROSTER[slot], role: LookSpec = LOOKS[look], variation = ROSTER.slice(0, slot).filter((l) => l === look).length, key = `${look} ${slot}`;
  if (slot < 16) return { key, look, tier: 'npc', ...portrait('desktop', slot), variation, ...(variation === 0 && { figure: [] }) };
  const seed = role.seed + 1000 * slot, age = look === 'child' ? role.age : role.age + ((slot * 7) % 11) - 5;
  const params = { sex: role.sex, age, ...(role.height ? { height: role.height } : {}), ...role.more };
  return { key, look, tier: 'npc', seed, variation, params, outfit: clothes(seed, age, { ...role, work: look }) };
}

/** all of one person, in one geometry */
function whole(rig: Rig, o: Wanted, head: Geo): Cut {
  const B = makeBody(rig, resolveParams(o.params, o.seed), o.hers ? 0.72 : TIERS.npc.q), g = new Geo(), W: wear.Wardrobe = { B, gear: g, cloth: new ClothGeo(), sim: new ClothSim(), sheets: [], out: o.outfit, resident: true };
  const joints = fingers(rig);
  for (const side of ['L', 'R'] as const) {
    buildHand(g, B, side, MAT.skin, null, joints, palm(rig, side, joints));
    buildLimb(g, B, 'arm', side, o.plain ? (o.plain.cut === 'singlet' ? 0 : Math.min(1.8, (o.plain.sleeve ?? 0.66) - 0.14)) : Math.min(1.8, o.outfit.coat.sleeve - 0.1), 2);
  }
  if (o.plain) {
    plainClothes(W, o.seed % 97, o.plain); wear.boots(W); ornaments(W, o.look, o.variation);
    if (o.outfit.hat) { const from = g.mark(); wear.hat(W); rightWay(g, from, B.q); }
    if (o.tied) tiedApron(W, o.plain.hem);
  } else {
  const legs = g.verts; wear.trousers(W); if (o.loose) looseTrousers(W, o.seed % 97, o.loose); if (!o.hers) { drawIn(W, legs); under(g, legs, o.outfit.coat.hem * B.s + 0.1 * B.s); } wear.boots(W); wear.coatUpper(W); wear.sleeves(W); wear.sashBelt(W); if (!o.hers && !o.outfit.coat.sash) overSeam(W); if (o.hers) { openCoat(W); herOwn(W); } else wear.skirt(W);
  if (o.outfit.hat) { const from = g.mark(); wear.hat(W); rightWay(g, from, B.q); }
  if (o.outfit.hood) wear.hood(W);
  if (o.outfit.scarf) wear.scarf(W);
  if (o.outfit.bracers) wear.bracers(W);
  if (!o.hers && !o.outfit.apron && !o.skirted) pockets(W);
  gangPieces(W); tradePieces(W); ornaments(W, o.look, o.variation);
  }
  const s = hung(W, o.pleats ?? 1, !!o.hers), n = [g.verts, head.verts, s.pos.length / 3], all = n[0] + n[1] + n[2];
  const out: Cut = { pos: new Float32Array(all * 3), nrm: new Float32Array(all * 3), uv: new Float32Array(all * 2), uv1: new Float32Array(all * 2), col: new Float32Array(all * 4), mat: new Float32Array(all), bones: new Uint16Array(all * 4), weights: new Float32Array(all * 4), idx: new Uint32Array(g.idx.length + head.idx.length + s.idx.length), far: new Uint32Array(0), small: new Uint32Array(0), dye: new Float32Array(0), head: [n[0], n[0] + n[1]] };
  let v = 0, i = 0;
  const put = (p: { pos: ArrayLike<number>; nrm: ArrayLike<number>; uv: ArrayLike<number>; uv1?: ArrayLike<number>; col: ArrayLike<number>; mat: ArrayLike<number>; si: ArrayLike<number>; sw: ArrayLike<number>; idx: ArrayLike<number> }): void => {
    out.pos.set(p.pos, v * 3); out.nrm.set(p.nrm, v * 3); out.uv.set(p.uv, v * 2); if (p.uv1) out.uv1.set(p.uv1, v * 2);
    out.col.set(p.col, v * 4); out.mat.set(p.mat, v); out.bones.set(p.si, v * 4); out.weights.set(p.sw, v * 4);
    for (let k = 0; k < p.idx.length; k++) out.idx[i++] = p.idx[k] + v;
    v += p.mat.length;
  };
  put(g); put(head); put(s);
  // (a head's own colours are never dyed, whatever they are)
  const dye: number[] = [];
  for (let k = 0; k < all; k++) if (k < n[0] || k >= n[0] + n[1]) { const d = dyed(out.col[k * 4], out.col[k * 4 + 1], out.col[k * 4 + 2]); if (d) dye.push(k, ...(o.skirted && k >= n[0] + n[1] ? [0, 0, Math.max(...d)] : d)); }
  out.dye = new Float32Array(dye);
  valleys(out, n[0], n[0] + n[1], o.plain ? 0.3 : 0.62);
  hems(out, n[0], n[0] + n[1], wear.beltY(B));
  // (a coat that has been worn: its colours, and what whoever has this body wears, alike)
  const id = rig.id, limbs = (['L', 'R'] as const).flatMap((q) => [[id['arm' + q], id['fore' + q]], [id['thigh' + q], id['shin' + q]]] as const), old = worn(out, n[0], n[0] + n[1], limbs, rig.m.H, o.seed % 97);
  for (let v = 0; v < all; v++) { const k = old(v); for (let e = 0; e < 3; e++) out.col[v * 4 + e] *= k; }
  for (let k = 0; k < out.dye.length; k += 4) { const w = old(out.dye[k]); for (let e = 1; e < 4; e++) out.dye[k + e] *= w; }
  return out;
}

/** Two patch pockets low on a coat's front, each a piece of cloth of its own on the pleats that hang there: their edges are what one sees of them (seams.ts) */
function pockets({ B, cloth, sheets, sim }: wear.Wardrobe): void {
  const { slot, patch } = sheets[0] ?? {}; if (slot === undefined || patch === undefined) return;
  const { cols, rows, rest } = sim.patches[patch].spec, s = B.s, row0 = cloth.row0[slot], drop = Math.hypot(rest[0] - rest[(rows - 1) * cols * 3], rest[1] - rest[(rows - 1) * cols * 3 + 1], rest[2] - rest[(rows - 1) * cols * 3 + 2]), n = 6, tall = 0.15 * s, wide = 0.135 * s, from = 0.075 * s;
  // (a jacket that ends by the hips has no room for them)
  if (drop < from + tall + 0.06 * s) return;
  // (the outer side of its cloth, row by row, as it was laid)
  const outer: number[] = []; for (let v = 0; v < cloth.mat.length; v++) if (cloth.aSlope[v * 3 + 2] === 1 && cloth.aCloth[v * 4 + 1] >= row0 && cloth.aCloth[v * 4 + 1] <= row0 + rows - 1) outer.push(v);
  for (const t0 of [0.215, 0.795]) {
    const base = cloth.mat.length, girth = Math.hypot(rest[Math.round(t0 * (cols - 1)) * 3 + 3] - rest[Math.round(t0 * (cols - 1)) * 3], rest[Math.round(t0 * (cols - 1)) * 3 + 5] - rest[Math.round(t0 * (cols - 1)) * 3 + 2]);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const cu = t0 * (cols - 1) + (j / n - 0.5) * wide / (girth || 1), rv = (from + (i / n) * tall) / drop * (rows - 1); let at = outer[0], least = Infinity;
      for (const v of outer) { const d = (cloth.aCloth[v * 4] - cu) ** 2 + ((cloth.aCloth[v * 4 + 1] - row0 - rv) * 1.4) ** 2; if (d < least) { least = d; at = v; } }
      const edge = i === 0 || i === n || j === 0 || j === n, tone = i < 2 ? 0.82 : 0.93;
      cloth.pos.push(cloth.pos[at * 3], cloth.pos[at * 3 + 1], cloth.pos[at * 3 + 2]); cloth.aCloth.push(cu, rv + row0, cloth.aCloth[at * 4 + 2] + (edge ? 0.003 : 0.0065) * s, 0); cloth.aSlope.push(cloth.aSlope[at * 3], cloth.aSlope[at * 3 + 1], 1);
      cloth.uv.push(0, 0); cloth.col.push(cloth.col[at * 4] * tone, cloth.col[at * 4 + 1] * tone, cloth.col[at * 4 + 2] * tone, 1); cloth.mat.push(MAT.cloth);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = base + i * (n + 1) + j, b = a + 1, c = a + n + 2, d = a + n + 1; cloth.idx.push(a, d, c, a, c, b); }
  }
}

/** Trousers end a hand's width above the coat's hem: what nobody can see there comes through the cloth at a step. (The points stay, their triangles go) */
function under(g: Geo, from: number, top: number): void {
  let n = 0;
  for (let i = 0; i < g.idx.length; i += 3) { const t = [g.idx[i], g.idx[i + 1], g.idx[i + 2]]; if (t.every((v) => v >= from && g.pos[v * 3 + 1] > top)) continue; for (const v of t) g.idx[n++] = v; }
  g.idx.length = n;
}

/** Shadow where cloth folds inward, and a little light on the ridges, painted into the colours: at ten metres a fold is seen by its shadow and
 * not by its slope. How deep a point lies is measured against the same shape smoothed out. The head (from `a` to `b`) has its own painted map. `much`: how dark, thin cotton less than a coat */
function valleys(c: Cut, a: number, b: number, much: number): void {
  const n = c.mat.length, one = new Int32Array(n), first = new Map<string, number>(), next: number[][] = [];
  // (points that lie on one another, along a seam, are one)
  for (let v = 0; v < n; v++) { const k = `${Math.round(c.pos[v * 3] * 2e3)} ${Math.round(c.pos[v * 3 + 1] * 2e3)} ${Math.round(c.pos[v * 3 + 2] * 2e3)}`; let i = first.get(k); if (i === undefined) { i = v; first.set(k, v); next[v] = []; } one[v] = i; }
  for (let t = 0; t < c.idx.length; t += 3) for (let k = 0; k < 3; k++) { const p = one[c.idx[t + k]], q = one[c.idx[t + ((k + 1) % 3)]]; if (p !== q) { next[p].push(q); next[q].push(p); } }
  let from = Float32Array.from(c.pos), to = Float32Array.from(c.pos);
  const deep = new Float32Array(n);
  for (let round = 1; round <= 14; round++) {
    for (let v = 0; v < n; v++) { const near = next[v]; if (!near?.length) continue; for (let k = 0; k < 3; k++) { let s = 0; for (const q of near) s += from[q * 3 + k]; to[v * 3 + k] = (from[v * 3 + k] + s / near.length) / 2; } }
    [from, to] = [to, from];
    // (small creases after three rounds, the big folds after fourteen)
    if (round === 3 || round === 14) for (let v = 0; v < n; v++) if (one[v] === v) deep[v] += ((from[v * 3] - c.pos[v * 3]) * c.nrm[v * 3] + (from[v * 3 + 1] - c.pos[v * 3 + 1]) * c.nrm[v * 3 + 1] + (from[v * 3 + 2] - c.pos[v * 3 + 2]) * c.nrm[v * 3 + 2]) / (round === 3 ? 0.004 : 0.009);
  }
  const shade = (v: number): number => { const d = deep[one[v]]; return d > 0 ? 1 - much * Math.min(1, d) : 1 + 0.1 * Math.min(1, -d); };
  for (let v = 0; v < n; v++) if ((v < a || v >= b) && c.mat[v] < 4) for (let k = 0; k < 3; k++) c.col[v * 4 + k] *= shade(v);
  for (let i = 0; i < c.dye.length; i += 4) { const s = shade(c.dye[i]); for (let k = 1; k < 4; k++) c.dye[i + k] *= s; }
}

/** The street's straw hat is wound the wrong way round (hero/garments.ts, hat): its two sheets show their dark inside. Turned over here: they come
 * first, so many rows of so many points each */
function rightWay(g: Geo, from: { v: number; i: number }, q: number): void {
  const fine = q >= 0.6 && q < 0.9, nu = Math.round((fine ? 47 : 56) * q), rows = Math.round((fine ? 10 : 12) * q);
  for (let i = from.i; i < from.i + 2 * nu * rows * 6; i += 3) { const b = g.idx[i + 1]; g.idx[i + 1] = g.idx[i + 2]; g.idx[i + 2] = b; }
  for (let v = from.v * 3; v < (from.v + 2 * (nu + 1) * (rows + 1)) * 3; v++) g.nrm[v] = -g.nrm[v];
}

/** the skirt as it hangs at rest, with the pleats the simulated one gets in its shader (hero/cloth.ts), riding on hips and thighs */
function hung({ sim, cloth, sheets }: wear.Wardrobe, pleats: number, lined: boolean) {
  const n = cloth.mat.length, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), uv = Float32Array.from(cloth.uv);
  for (const { slot, patch } of sheets) {
    const p = sim.patches[patch], { cols, rows, rest, bone, ride } = p.spec, row0 = cloth.row0[slot];
    p.pos.set(rest); p.normals();
    // (how a pattern lies on it: evenly round and down. The simulated sheet's own goes by the width of each column, and leaps to and fro from one to the next)
    const mid = (rows >> 1) * cols * 3, last = (rows - 1) * cols * 3; let girth = 0, drop = 0; for (let c = 1; c < cols; c++) girth += Math.hypot(rest[mid + c * 3] - rest[mid + c * 3 - 3], rest[mid + c * 3 + 1] - rest[mid + c * 3 - 2], rest[mid + c * 3 + 2] - rest[mid + c * 3 - 1]); drop = Math.hypot(rest[last] - rest[0], rest[last + 1] - rest[1], rest[last + 2] - rest[2]);
    const at = (a: ArrayLike<number>, size: number, cu: number, rv: number, k: number): number => {
      const c = Math.min(cols - 2, Math.floor(cu)), r = Math.min(rows - 2, Math.floor(rv)), x = cu - c, y = rv - r, g = (i: number, j: number): number => a[(j * cols + i) * size + k];
      return (g(c, r) * (1 - x) + g(c + 1, r) * x) * (1 - y) + (g(c, r + 1) * (1 - x) + g(c + 1, r + 1) * x) * y;
    };
    for (let i = 0; i < n; i++) {
      const cu = cloth.aCloth[i * 4], rv = cloth.aCloth[i * 4 + 1] - row0;
      if (rv < 0 || rv > rows - 1) continue;
      uv[i * 2] = cu / (cols - 1) * girth; uv[i * 2 + 1] = -rv / (rows - 1) * drop;
      const side = cloth.aSlope[i * 3 + 2], su = cloth.aSlope[i * 3] * pleats, sv = cloth.aSlope[i * 3 + 1] * pleats, e = 0.02;
      // (flatter pleats, but never thinner cloth: its inside is dark, and would come through)
      const off = cloth.aCloth[i * 4 + 2] * pleats + (1 - pleats) * (0.022 + side * 0.003);
      const point = [0, 1, 2].map((k) => at(rest, 3, cu, rv, k)), N = unit([0, 1, 2].map((k) => at(p.nrm, 3, cu, rv, k)));
      const u = unit([0, 1, 2].map((k) => at(rest, 3, Math.min(cols - 1.001, cu + e), rv, k) - at(rest, 3, Math.max(0, cu - e), rv, k)));
      const d = unit([0, 1, 2].map((k) => at(rest, 3, cu, Math.min(rows - 1.001, rv + e), k) - at(rest, 3, cu, Math.max(0, rv - e), k)));
      const m = unit([0, 1, 2].map((k) => N[k] - u[k] * su - d[k] * sv));
      for (let k = 0; k < 3; k++) { pos[i * 3 + k] = point[k] + N[k] * off; nrm[i * 3 + k] = m[k] * side; }
      // (not quite all of the thigh's turn: cloth lags behind a leg, but the knee must not come through it)
      const w = (ride ?? []).map((r) => at(r.w, 1, cu, rv, 0) * 0.92), rest0 = Math.max(0.05, 1 - w.reduce((a, b) => a + b, 0)), sum = rest0 + w.reduce((a, b) => a + b, 0);
      si[i * 4] = bone; sw[i * 4] = rest0 / sum;
      (ride ?? []).forEach((r, k) => { si[i * 4 + k + 1] = r.bone; sw[i * 4 + k + 1] = w[k] / sum; });
    }
  }
  // (no lining but hers and a scarf's: thinned out, it comes through the cloth in dark specks, and the cloth's own inside is as dark)
  const idx: number[] = [], outer = (v: number): boolean => lined || cloth.mat[v] > 0.5 || cloth.aSlope[v * 3 + 2] > 0;
  for (let i = 0; i < cloth.idx.length; i += 3) if (outer(cloth.idx[i]) && outer(cloth.idx[i + 1]) && outer(cloth.idx[i + 2])) idx.push(cloth.idx[i], cloth.idx[i + 1], cloth.idx[i + 2]);
  return { pos, nrm, uv, col: cloth.col, mat: cloth.mat, si, sw, idx };
}
const unit = (v: number[]): number[] => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/** the same points with fewer triangles: where colours, folds and materials meet, the edge between them is kept longest */
function thin(idx: Uint32Array, pos: Float32Array, parts: readonly (readonly [ArrayLike<number>, size: number, weight: number])[], most: number, fixed: Uint8Array | null = null): Uint32Array {
  if (idx.length / 3 <= most) return idx;
  const n = pos.length / 3, wide = parts.reduce((a, [, size]) => a + size, 0), all = new Float32Array(n * wide);
  let at = 0;
  for (const [a, size] of parts) { for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) all[i * wide + at + k] = a[i * size + k]; at += size; }
  // (it stops a few triangles short or over: ask again for a little less)
  for (let want = most; ; want = Math.floor(want * 0.94)) {
    const [out] = fewer.simplifyWithAttributes(idx, pos, 3, all, wide, parts.flatMap(([, size, weight]) => Array<number>(size).fill(weight)), fixed, want * 3, 1, ['Prune']);
    if (out.length / 3 <= most || want < most / 2) return out;
  }
}

export async function make(o: Wanted): Promise<Cast> {
  const p = resolveParams(o.params, o.seed), tile = complexion(p.age, p.sex, o.variation), atlas = tile < 0 ? null : skinDetails();
  await fewer.ready;
  const from = performance.now(), m = tailor(o, { street: true }), rig = buildRig(p, o.outfit.boots.sole, false);
  const body = whole(rig, o, Object.assign(new Geo(), m.head.geo)), { figure } = m, mats = body.mat.map((v) => v * 0.1);
  const how = [[body.nrm, 3, 0.3], [body.col, 4, 0.5], [mats, 1, 2]] as const, all = body.idx;
  // The near mesh includes all the locks, cuffs and seams. On a heavy
  // coat that used to cost three quarters of an iris at close range.
  // Pin the aperture and the skin around the openings before reducing.
  const fixed = new Uint8Array(body.mat.length);
  for (let v = body.head[0]; v < body.head[1]; ++v) {
    const mat = body.mat[v], u = body.uv1[2 * v], h = body.uv1[2 * v + 1];
    if (mat === MAT.eye && body.nrm[v * 3 + 2] > .49) fixed[v] = 1;
    if (mat === MAT.face && h > .28 && h < .56 && Math.abs(u - .5) < .22) fixed[v] = 1;
  }
  body.idx = thin(all, body.pos, how, o.hers ? MOST.hers : MOST.near, fixed);
  /* (single locks go whole: thinned out they are torn, and the mass under them is all that is seen from there) */ const locks = isCut(o.outfit.hair.cut), stays = (v: number): boolean => body.uv1[v * 2] !== INNER && !(locks && body.mat[v] === MAT.hair && body.uv1[v * 2] >= 64);
  // (what one sees of an eye is never thinned: its iris goes first, and what is left is a pale smear between the lids)
  const seen = (v: number): boolean => body.mat[v] === MAT.eye && body.nrm[v * 3 + 2] > 0.6, part = (from: Uint32Array, eye: boolean): Uint32Array => from.filter((_, i) => { const t = i - (i % 3), sees = seen(from[t]) && seen(from[t + 1]) && seen(from[t + 2]); return stays(from[t]) && sees === eye; });
  const eyes = part(all, true), rest = part(all, false), coarse = (from: Uint32Array, most: number): Uint32Array => thin(from, body.pos, how, most - eyes.length / 3), join = (from: Uint32Array): Uint32Array => { const to = new Uint32Array(from.length + eyes.length); to.set(from); to.set(eyes, from.length); return to; };
  const far = coarse(rest, MOST.far); body.far = join(far); body.small = join(coarse(far, MOST.small));
  if (figure) {
    // (how it moves stays the tailor's; its shape is cut for far off)
    Object.assign(figure, farFigure(rig, o));
  }
  const map = await atlas;
  if (map && m.face) m.face = stain(map, tile, m.face, m.head.marks, body, true);
  keepFeeling(body, m.head.morphs);
  return { key: o.key, body, face: m.face, figure, lidClose: m.head.marks.lidClose ?? 0.8, ms: performance.now() - from };
}
