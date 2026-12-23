// Uncle Shing in person (mission 13): clothes after the show's own films and his cast picture, the face the game's own general one. Sixty, slim; a gold and
// brown jacket woven with clouds, a stand collar, five cloth toggles, a round pin, worn open over a black shirt that is tucked in, the cuffs turned back;
// dark trousers with a belt, brown laced shoes, dark beads on his right wrist. He fights nobody: seen from one to four metres.
import { Quaternion, Triangle, Vector3 } from 'three/webgpu';
import { beltY, coatRing, dressRing, neckLine, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, Skin, type Geo, type Ring } from '../../hero/geo';
import { cord } from '../../hero/guard';
import { clamp, lerp, ss } from '../../hero/rng';
import { basis, type Side } from '../../hero/skeleton';
import type { Boss } from './bodies';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const CLOTH = hex(0x6c5129), EDGE = hex(0x83642f), THREAD = hex(0xa5803f), WEAVE = hex(0x92703a), SHIRT = hex(0x17171a), DARK = hex(0x1e1d20), SHOE = hex(0x43291a), BELT = hex(0x2b1d15), BRONZE = hex(0x6b5330), BEAD = hex(0x241a16), HAIR = hex(0x6f6c69);
const V = (x = 0, y = 0, z = 0): Vector3 => new Vector3(x, y, z), PI = Math.PI, LEVEL = new Quaternion();
/** half of the opening (m): a hand at the collar, a little more at every button he has left open */
const gap = (W: Wardrobe, y: number): number => { const s = W.B.s, top = neckLine(W); return s * (0.026 + 0.03 * ss(0, 0.16 * s, top - y) + 0.022 * ss(0.2 * s, 0.75 * s, top - y)); };

/** one row of a tube, read at any place between its columns */
class Row {
  constructor(private readonly old: { pos: number[]; col: number[] }, private readonly from: number, private readonly nu: number) {}
  at(a: number, out: Vector3): Vector3 { const f = ((a / (PI * 2)) * this.nu + this.nu) % this.nu, j = Math.floor(f), P = this.old.pos, i = (this.from + j) * 3, k = f - j; return out.set(lerp(P[i], P[i + 3], k), lerp(P[i + 1], P[i + 4], k), lerp(P[i + 2], P[i + 5], k)); }
  /** the angle at which it is so far to the side, in front */
  edge(x: number): number { const p = V(); let lo = 0, hi = 1.2; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (this.at(m, p).x < x) lo = m; else hi = m; } return lo; }
}
export interface Jacket { /** its two front edges, from the hem up: his left, his right */ edges: [Vector3[], Vector3[]]; /** the vertices of trunk and sleeves */ trunk: [number, number][]; sleeves: [number, number]; hem: number }

/** The coat, cut open down the front and hung straight from the chest to the hip */
export function opened(W: Wardrobe, stuff: RGB = CLOTH, long = 0.065): Jacket {
  const { B, gear: g, cloth } = W, s = B.s, M = B.rig.m, coat = W.coat!, w = coat.nu + 1, end = g.verts, yb = beltY(B), p = V(), q = V(), r = V(), sk = new Skin();
  const old = { pos: g.pos.slice(), col: g.col.slice() }, collar = coat.base + coat.rows * w, cn = Math.round(B.q * 36), band = B.q >= 0.6 ? 9 : 0, placket = collar + band * (cn + 1), edges: [Vector3[], Vector3[]] = [[], []];
  // the coat's own front edge goes: everything that hangs together with its first point
  const gone = new Set<number>([placket]); for (let more = true; more;) { more = false; for (let i = 0; i < g.idx.length; i += 3) { const t = [g.idx[i], g.idx[i + 1], g.idx[i + 2]]; if (t.some((v) => gone.has(v)) && !t.every((v) => gone.has(v))) { t.forEach((v) => gone.add(v)); more = true; } } }
  // straight down: no waist in it
  const chest = coatRing(B, B.chestY - 0.02 * s), hip = M.hipY - 0.02 * s, straight = (y: number): Ring => { const c = coatRing(B, Math.max(y, hip)), k = ss(B.chestY, B.chestY - 0.1 * s, y), more = 0.01 * s * ss(yb + 0.02 * s, hip, y); return { ...c, c: V(0, y, c.c.z), rx: lerp(c.rx, Math.max(c.rx, chest.rx * 0.95), k) + more, rz: lerp(c.rz, Math.max(c.rz, chest.rz * 0.97), k) + more, rzb: lerp(c.rzb!, Math.max(c.rzb!, chest.rzb! * 0.9), k) + more }; };
  const cut = (base: number, nu: number, rows: number, hang: boolean, along: (i: number) => boolean): void => {
    const step = (PI * 2) / nu, k = Math.max(1, Math.round(0.36 / step)), ak = k * step;
    for (let i = 0; i < rows; i++) {
      const from = base + i * (nu + 1), row = new Row(old, from, nu), y = row.at(PI / 2, p).y, e = row.edge(gap(W, y));
      for (let j = 0; j <= nu; j++) {
        const a0 = j * step, side = a0 <= PI ? 1 : -1, a = side > 0 ? a0 : PI * 2 - a0; if (a > 1.35 && !(hang && y < B.chestY)) continue;
        const a1 = a < ak - 1e-6 ? e : a + (e - ak) * ss(1.35, ak, a), at = side > 0 ? a1 : PI * 2 - a1; row.at(at, p);
        if (hang && y < B.chestY) p.add(g.ringPoint(straight(y), at, 0, q)).sub(g.ringPoint(coatRing(B, y), at, 0, r));
        g.pos.splice((from + j) * 3, 3, p.x, p.y, p.z); if (a < 1.35 || y < B.chestY) { B.torsoSkin(p, sk.clear()); const v = from + j, sum = sk.w.reduce((x, t) => x + t, 0) || 1; for (let t = 0; t < 4; t++) { g.si[v * 4 + t] = sk.b[t]; g.sw[v * 4 + t] = sk.w[t] / sum; } }
        if (j === k && along(i)) edges[0].push(p.clone()); if (j === nu - k && along(i)) edges[1].push(p.clone());
      }
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < k; j++) for (const c of [j, nu - j]) gone.add(base + i * (nu + 1) + c);
  };
  cut(coat.base, coat.nu, coat.rows, true, (i) => i < coat.rows - 3); if (band) cut(collar, cn, band, false, (i) => i > 0 && i < 6);
  const kept: number[] = []; for (let i = 0; i < g.idx.length; i += 3) { const t = [g.idx[i], g.idx[i + 1], g.idx[i + 2]]; if (!t.some((v) => gone.has(v))) kept.push(...t); } g.idx.length = 0; for (const v of kept) g.idx.push(v);
  // below the belt it goes on: the first row is the coat's last
  const hem = M.hipY - long * s, n = Math.max(4, Math.round(9 * B.q)), step = (PI * 2) / coat.nu, k = Math.max(1, Math.round(0.36 / step)), cols = coat.nu - 2 * k, top = g.pos[(coat.base + k) * 3 + 1], m = g.mark(), low: [Vector3[], Vector3[]] = [[], []];
  g.grid(cols, n, (i, j) => {
    const y = lerp(top, hem, i / n), u = coat.base + k + j;
    if (i === 0) p.fromArray(g.pos, u * 3); else {
      const ring = straight(y), e = Math.asin(clamp(gap(W, y) / ring.rx, 0, 0.9)) * 1.0, a0 = (k + j) * step, side = a0 <= PI ? 1 : -1, a = side > 0 ? a0 : PI * 2 - a0, a1 = a + (e - k * step) * ss(1.35, k * step, a), at = side > 0 ? a1 : PI * 2 - a1;
      g.ringPoint(ring, at, 0.004 * s * Math.sin(at * 5 + 1) * (i / n) * ss(0.3, 0.8, a), p);
    }
    B.torsoSkin(p, sk.clear()); if (i && j === 0) low[0].push(p.clone()); if (i && j === cols) low[1].push(p.clone());
    const shade = 0.93 + 0.06 * Math.sin(j * 1.9); return g.vert(p, sk, (j / cols) * 1.05, y, MAT.cloth, [stuff[0] * shade, stuff[1] * shade, stuff[2] * shade, i === n ? 0.7 : 1]);
  }, true);
  // (one light over both, coat and what hangs from it)
  g.smooth(m);
  for (let j = 0; j <= cols; j++) for (let t = 0; t < 3; t++) g.nrm[(m.v + j) * 3 + t] = g.nrm[(coat.base + k + j) * 3 + t];
  // the loose cloth that hung there goes, and nobody has to reckon with it any more
  cloth.idx.length = 0; W.sheets.length = 0; W.sim.patches.length = 0;
  for (const x of [0, 1] as const) edges[x].unshift(...low[x].reverse());
  let sleeves = placket; while (gone.has(sleeves)) sleeves++;
  return { edges, trunk: [[coat.base, collar], [m.v, g.verts]], sleeves: [sleeves, end], hem };
}

/** the black shirt in the opening, its own low collar, a row of hidden buttons, tucked in; and the belt */
export function shirt(W: Wardrobe, stuff: RGB = SHIRT, seam: RGB = stuff.map((c) => c * 2) as RGB, /** so much narrower at the collar (m): a pale one shows where it comes through the edge */ tuck = 0): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, top = neckLine(W), waist = M.hipY + 0.125 * s, low = waist - 0.02 * s, p = V(), sk = new Skin(), m = g.mark(), rows = 12, nu = 10;
  const ring = (y: number, off = 0): Ring => dressRing(W, y, (off - lerp(0.0125, 0.009, ss(0.12 * s, 0, top - y)) + 0.0065 * ss(waist + 0.05 * s, waist, y)) * s), wide = (y: number, r: Ring): number => Math.asin(clamp((gap(W, y) + (0.034 - tuck * ss(0.09 * s, 0.02 * s, top - y)) * s) / r.rx, 0, 0.95));
  g.grid(nu, rows + 2, (i, j) => {
    const over = Math.max(0, i - rows), y = lerp(low, top, Math.min(1, i / rows)), r = ring(y, over ? -0.004 : 0); r.c.y += [0, 0.006, 0.011][over] * s;
    g.ringPoint(r, (j / nu * 2 - 1) * wide(y, r), 0, p); B.torsoSkin(p, sk.clear()); const k = 0.95 + 0.14 * Math.sin(y * 34 / s + j * 0.7); return g.vert(p, sk, p.x, y, MAT.cloth, [stuff[0] * k, stuff[1] * k, stuff[2] * k, 1]);
  });
  g.smooth(m);
  const at = (y: number, x: number): Vector3 => { const r = ring(y, 0.0005); return g.ringPoint(r, Math.asin(clamp(x / r.rx, -1, 1)), 0, V()); };
  cord(g, Array.from({ length: 9 }, (_, i) => at(lerp(top - 0.004 * s, waist, i / 8), 0.011 * s)), 0.0014 * s, MAT.cloth, seam, (q, o) => { B.torsoSkin(q, o); }, 4);
  const b = g.mark(), belt = [[-0.017, 0.004], [-0.016, 0.0135], [0.016, 0.0135], [0.017, 0.004]].map(([d, e]): Ring => { const T = B.torso(waist + d * s); return { c: V(0, waist + d * s, T.cz), q: LEVEL, rx: T.w + e * s, rz: T.f + e * s, rzb: T.b + e * s, n: T.n, v: d }; });
  g.tube(belt, 22, { mat: MAT.leather, skin: (_r, _i, _a, q, o) => { B.torsoSkin(q, o); }, col: (_r, _i, _a, o) => { for (let j = 0; j < 3; j++) o[j] = BELT[j]; } }); g.smooth(b);
  const F = B.torso(waist), z = F.cz + F.f + 0.016 * s, f = (x: number, y: number): Vector3 => V(x * s, waist + y * s, z);
  cord(g, [f(-0.018, -0.018), f(0.018, -0.018), f(0.018, 0.018), f(-0.018, 0.018), f(-0.018, -0.018)], 0.0022 * s, MAT.metal, BRONZE, (q, o) => { B.torsoSkin(q, o); }, 5);
}

/** the edges have a welt, and on his right one sit the toggles that would close it */
function edged(W: Wardrobe, J: Jacket): void {
  const { B, gear: g } = W, s = B.s, skin = (p: Vector3, o: Skin): void => { B.torsoSkin(p, o); };
  for (const e of J.edges) cord(g, e, 0.0046 * s, MAT.cloth, EDGE, skin, 6);
  const right = J.edges[1], top = neckLine(W);
  for (const d of [0.03, 0.125, 0.22, 0.315, 0.41]) {
    const y = top - d * s; let i = 1; while (i < right.length - 1 && right[i].y < y) i++; const a = right[i - 1], b = right[i], at = a.clone().lerp(b, clamp((y - a.y) / (b.y - a.y || 1), 0, 1)), on = (x: number, up: number, z: number): Vector3 => at.clone().add(V(x * s, up * s, z * s));
    for (const up of [-0.0028, 0.0028]) cord(g, [on(-0.034, up * 0.4, -0.001), on(-0.016, up, 0.005), on(0.004, up, 0.0075), on(0.02, up * 0.6, 0.0065)], 0.0026 * s, MAT.silk, THREAD, skin, 5);
    cord(g, [on(0.018, 0, 0.006), on(0.022, 0, 0.007), on(0.028, 0, 0.007), on(0.032, 0, 0.006)], 0.0056 * s, MAT.silk, THREAD, skin, 7);
  }
}

/** a cloud as it is woven in silk: lines in a field two wide and one high, flat below, three curls above, a tail that blows away */
const CLOUD: readonly (readonly (readonly [number, number])[])[] = (() => {
  const arc = (x: number, y: number, r: number, from: number, to: number, n: number): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(from, to, i / n) * (PI / 180); return [x + r * Math.cos(a), y + r * Math.sin(a) * 0.86]; });
  const curl = (x: number, y: number, r: number, from: number, turn: number, n: number): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = (from + turn * (i / n)) * (PI / 180), k = r * (1 - 0.78 * (i / n)); return [x + k * Math.cos(a), y + k * Math.sin(a) * 0.86]; });
  return [
    [[-1, -0.3], [-0.78, -0.2], ...arc(-0.42, 0, 0.27, 205, 62, 4), ...arc(0.02, 0.2, 0.33, 165, 22, 5), ...arc(0.5, 0, 0.28, 95, -70, 5), [0.3, -0.3], [-0.1, -0.24], [-0.5, -0.36], [-0.86, -0.46]],
    curl(0.04, 0.16, 0.2, 200, -400, 8), curl(0.5, -0.02, 0.16, 180, -350, 6), curl(-0.4, -0.02, 0.15, 0, 350, 6),
  ];
})();
/** Thread on the finished cloth: every point is looked up on the triangles that are there, and takes their bones, so it bends with them and never sinks in */
class Loom {
  private readonly t = new Triangle(); private readonly hit = V(); private readonly bary = V();
  constructor(private readonly g: Geo, private readonly s: number) {}
  found(tris: readonly number[], from: Vector3, way: Vector3): { p: Vector3; n: Vector3; w: [number, number][] } | null {
    const { g, t, hit } = this, e1 = V(), e2 = V(), h = V(), q = V(), o = V(); let best = 1e9, at = -1;
    for (const i of tris) {
      t.a.fromArray(g.pos, g.idx[i] * 3); t.b.fromArray(g.pos, g.idx[i + 1] * 3); t.c.fromArray(g.pos, g.idx[i + 2] * 3); e1.subVectors(t.b, t.a); e2.subVectors(t.c, t.a); h.crossVectors(way, e2); const d = e1.dot(h); if (Math.abs(d) < 1e-12) continue;
      o.subVectors(from, t.a); const u = o.dot(h) / d; if (u < 0 || u > 1) continue; q.crossVectors(o, e1); const v = way.dot(q) / d; if (v < 0 || u + v > 1) continue; const l = e2.dot(q) / d; if (l > 0 && l < best) { best = l; at = i; this.bary.set(1 - u - v, u, v); hit.copy(from).addScaledVector(way, l); }
    }
    if (at < 0) return null; const n = V(), w = new Map<number, number>();
    [0, 1, 2].forEach((c) => { const v = g.idx[at + c], k = this.bary.getComponent(c); n.addScaledVector(q.fromArray(g.nrm, v * 3), k); for (let j = 0; j < 4; j++) w.set(g.si[v * 4 + j], (w.get(g.si[v * 4 + j]) ?? 0) + g.sw[v * 4 + j] * k); });
    if (n.dot(way) > 0) n.negate(); return { p: hit.clone(), n: n.normalize(), w: [...w].sort((a, b) => b[1] - a[1]).slice(0, 4) };
  }
  /** `ray`: where a point of the cloud's field is looked for */
  cloud(tris: readonly number[], ray: (x: number, y: number) => { from: Vector3; way: Vector3 }, half: number): void {
    const { g, s } = this, sk = new Skin(), T = V(), side = V(), p = V();
    for (const line of CLOUD) {
      const pts = line.map(([x, y]) => { const r = ray(x, y); return this.found(tris, r.from, r.way); }); let last = -1;
      pts.forEach((c, i) => {
        if (!c) { last = -1; return; } const a = pts[i - 1] ?? c, b = pts[i + 1] ?? c; T.subVectors(b.p, a.p); if (T.lengthSq() < 1e-10) { last = -1; return; }
        side.crossVectors(T.normalize(), c.n).normalize(); sk.clear(); for (const [bone, much] of c.w) sk.add(bone, much); const wide = half * s * (i === 0 || i === pts.length - 1 ? 0.35 : 1), at = g.verts;
        for (const k of [-1, 1]) { p.copy(c.p).addScaledVector(side, k * wide).addScaledVector(c.n, 0.0016 * s); const v = g.vert(p, sk, k * 0.01, i * 0.01, MAT.silk, [...WEAVE, 1]); g.setNormal(v, c.n); }
        // (seen from outside, whichever way the line runs)
        if (last >= 0 && c.p.distanceTo(pts[i - 1]!.p) < 0.05 * s) g.quad(last, last + 1, at + 1, at); last = at;
      });
    }
  }
}
function clouds(W: Wardrobe, J: Jacket): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, loom = new Loom(g, s), end = g.idx.length, tris = (ok: (v: number) => boolean): number[] => { const out: number[] = []; for (let i = 0; i < end; i += 3) if (ok(g.idx[i])) out.push(i); return out; };
  const near = (from: readonly number[], c: Vector3, r: number): number[] => from.filter((i) => { let d = 1e9; for (let k = 0; k < 3; k++) { const v = g.idx[i + k] * 3; d = Math.min(d, Math.hypot(g.pos[v] - c.x, g.pos[v + 1] - c.y, g.pos[v + 2] - c.z)); } return d < r; });
  const trunk = tris((v) => J.trunk.some(([a, b]) => v >= a && v < b)), top = M.shY - 0.045 * s, rows = 5;
  for (let i = 0; i < rows; i++) {
    const y0 = lerp(J.hem + 0.05 * s, top, i / (rows - 1)), ring = coatRing(B, Math.max(y0, M.hipY)), around = 6;
    for (let j = 0; j < around; j++) {
      const a0 = ((j + (i % 2 ? 0.75 : 0.28)) / around) * PI * 2 + 0.12 * Math.sin(i * 5 + j * 3), flip = (i + j) % 2 ? -1 : 1, size = (0.078 + 0.008 * Math.sin(i * 3 + j * 7)) * s, R = Math.hypot(ring.rx * Math.sin(a0), ring.rz * Math.cos(a0)), c = V(Math.sin(a0) * ring.rx, y0, ring.c.z + Math.cos(a0) * ring.rz);
      if (y0 > M.shY - 0.13 * s && Math.abs(Math.sin(a0)) > 0.8) continue;
      loom.cloud(near(trunk, c, 0.15 * s), (x, y) => { const a = a0 + (x * flip * size) / R, way = V(-Math.sin(a), 0, -Math.cos(a)); return { from: V(0, y0 + y * size, ring.c.z).addScaledVector(way, -0.6 * s), way }; }, 0.0019);
    }
  }
  for (const sd of ['L', 'R'] as const) {
    const arm = tris((v) => v >= J.sleeves[0] && v < J.sleeves[1] && g.pos[v * 3] * (sd === 'L' ? 1 : -1) > 0), ts = [0.22, 0.5, 0.78, 1.08, 1.28];
    ts.forEach((t, i) => {
      for (const j of [0, 1]) {
        const ring = B.limbRing('arm', sd, t, 0.012 * s), a0 = (j + (i % 2 ? 0.5 : 0)) * PI + 0.4, flip = (i + j) % 2 ? -1 : 1, size = 0.058 * s, up = V(0, 1, 0).applyQuaternion(ring.q), c = g.ringPoint(ring, a0, 0, V());
        loom.cloud(near(arm, c, 0.11 * s), (x, y) => { const a = a0 + (x * flip * size) / ring.rx, way = V(-Math.sin(a), 0, -Math.cos(a)).applyQuaternion(ring.q); return { from: ring.c.clone().addScaledVector(up, y * size * (up.y < 0 ? -1 : 1)).addScaledVector(way, -0.15 * s), way }; }, 0.0017);
      }
    });
  }
}

/** the sleeve is pushed up: it stands in folds over the forearm, and the shirt's cuff looks out of it */
function pushed(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, end = W.out.coat.sleeve;
  const tube = (sd: Side, rows: readonly (readonly [number, number])[], col: RGB, wave: number): void => { const m = g.mark(), seed = sd === 'L' ? 1 : 4; g.tube(rows.map(([t, e]) => ({ ...B.limbRing('arm', sd, t, e * s), s: t })), 14, { mat: MAT.cloth, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', sd, r.s!, o); }, disp: (r, i, a) => (i && i < rows.length - 1 ? wave * s * Math.sin(a * 2 + r.s! * 40 + seed) : 0), col: (r, i, a, o) => { const k = (i === rows.length - 1 ? 0.45 : 0.94) + 0.08 * Math.sin(a * 2 + r.s! * 40 + seed); for (let j = 0; j < 3; j++) o[j] = col[j] * k; } }); g.smooth(m); };
  for (const sd of ['L', 'R'] as const) {
    tube(sd, [[end - 0.17, 0.012], [end - 0.15, 0.022], [end - 0.11, 0.0255], [end - 0.075, 0.021], [end - 0.045, 0.0265], [end - 0.005, 0.0255], [end + 0.012, 0.019], [end + 0.004, 0.009]], CLOTH, 0.0022);
    tube(sd, [[end - 0.03, 0.006], [end + 0.03, 0.0075], [end + 0.045, 0.006], [end + 0.04, 0.002]], SHIRT, 0.0006);
  }
}
/** dark wooden beads on his right wrist */
function beads(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, ring = B.limbRing('arm', 'R', 1.9, 0.0055 * s), n = 17, per = 4, rings: Ring[] = [], at = (u: number): Vector3 => g.ringPoint(ring, u * PI * 2, 0, V()), axis = V(0, 1, 0).applyQuaternion(ring.q), m = g.mark();
  for (let i = 0; i <= n * per; i++) { const u = i / (n * per), f = (i % per) / per, r = 0.0056 * s * Math.max(0.3, Math.sin(f * PI)); rings.push({ c: at(u), q: basis(at(u + 0.004).sub(at(u - 0.004)).normalize(), axis), rx: r, rz: r, v: u }); }
  g.tube(rings, 6, { mat: MAT.polish, skin: (_r, _i, _a, _p, o) => { B.limbSkin('arm', 'R', 1.9, o); }, col: (_r, _i, _a, o) => { for (let j = 0; j < 3; j++) o[j] = BEAD[j]; } }); g.smooth(m);
}

/** the round pin on his left breast, and the laces of his shoes */
function small(W: Wardrobe, J: Jacket): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, loom = new Loom(g, s), out: [number[], number[]] = [[], []];
  for (let i = 0; i < g.idx.length; i += 3) { const v = g.idx[i]; if (J.trunk.some(([a, b]) => v >= a && v < b)) out[0].push(i); else if (g.mat[v] !== MAT.cloth && g.pos[v * 3 + 1] < 0.16 * s) out[1].push(i); }
  const pin = loom.found(out[0], V(0.092 * s, M.shY - 0.095 * s, 0.6), V(0, 0, -1));
  if (pin) {
    const q = basis(pin.n, V(0, 1, 0)), m = g.mark(), on = (h: number, r: number): Ring => ({ c: pin.p.clone().addScaledVector(pin.n, h * s), q, rx: r * s, rz: r * s, v: h });
    g.tube([on(0, 0.0125), on(0.003, 0.0125), on(0.004, 0.0105), on(0.0028, 0.009), on(0.0032, 0.005)], 12, { mat: MAT.metal, cap1: true, skin: (_r, _i, _a, _p, o) => { for (const [b, k] of pin.w) o.add(b, k); }, col: (_r, i, _a, o) => { for (let j = 0; j < 3; j++) o[j] = BRONZE[j] * (i === 3 ? 0.45 : 1); } }); g.smooth(m);
  }
  for (const sd of ['L', 'R'] as const) {
    const id = B.rig.id, foot = B.rig.restPos[id[`foot${sd}`]], toe = B.rig.restPos[id[`toe${sd}`]], way = toe.clone().sub(foot).setY(0).normalize(), side = V(way.z, 0, -way.x);
    for (const f of [0.05, 0.066, 0.082, 0.098]) {
      const pts = [-0.018, -0.008, 0.008, 0.018].map((x) => loom.found(out[1], foot.clone().setY(0.4 * s).addScaledVector(way, f * s).addScaledVector(side, x * s), V(0, -1, 0))).filter((c) => !!c); if (pts.length < 4) continue;
      cord(g, pts.map((c) => c.p.clone().addScaledVector(c.n, 0.0012 * s)), 0.0017 * s, MAT.cloth, BELT, (_p, o) => { for (const [b, k] of pts[1].w) o.add(b, k); }, 4);
    }
  }
}

export const SHING_BODY: Boss = {
  seed: 1213, params: { sex: 0, age: 60, neck: 0.01, height: 1.7, build: -0.25, muscle: 0.2, shoulders: 0.84, skin: 0.4, legRatio: 0 },
  outfit: {
    coat: { col: CLOTH, trim: EDGE, hem: 0.89, flare: 0.004, sleeve: 1.4, pressed: true, sash: null, belt: null }, trousers: DARK, boots: { col: SHOE, top: 1.8, sole: 0.02, polished: true },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'short', grey: 0.6 }, held: null,
  },
  fittings: (W) => { const J = opened(W); clouds(W, J); shirt(W); edged(W, J); pushed(W); beads(W); small(W, J); },
};
