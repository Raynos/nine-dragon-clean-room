// What the looks (index.ts) are sewn from, over what a body can wear already: rings of something long across the chest, a holster, a short cape, a knitted cap, a net, goggles, a chain. Each lies on
// the body's own surface and moves with it.
import { Vector3 } from 'three/webgpu';
import { band, overShoulder } from '../../hero/chest';
import { beltY, coatRing, dressRing, neckLine, type Outfit, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Ring, type Skin } from '../../hero/geo';
import { cord, laid, pad } from '../../hero/guard';
import { basis } from '../../hero/skeleton';

export const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
export const dim = (c: RGB, k: number): RGB => c.map((v) => v * k) as RGB;
export const INK: RGB = [0.014, 0.012, 0.012], HIDE = hex(0x4a3222), RUBBED = hex(0x9b7550), PITCH = hex(0x1d1b1b), STEEL = hex(0x9a9ea0), BRONZE = hex(0xa8793a), STRAW = hex(0xd9bf84), ASH = hex(0xb9b3a6);
export const base = { bracers: null, scarf: null, hat: null, sword: false, hook: false, held: null } as const satisfies Partial<Outfit>;
export const trunk = (W: Wardrobe) => (p: Vector3, o: Skin): void => { W.B.torsoSkin(p, o); };
export const paint = (c: RGB, k = 1) => (_r: Ring, _i: number, _a: number, o: number[]): void => { for (let j = 0; j < 3; j++) o[j] = c[j]! * k; };

/** something long wound in rings over his right shoulder and under his left arm; `side` -1: the other way round */
export function wound(W: Wardrobe, r: number, rings: readonly number[], mat: number, col: RGB, lift = 0.02, side: 1 | -1 = 1): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m;
  rings.forEach((d, k) => {
    const pts: Vector3[] = [], n = 24, low = beltY(B) + 0.06 * s, high = M.shY + 0.008 * s;
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, y = low + (high - low) * (0.5 - 0.5 * side * Math.sin(a)); pts.push(g.ringPoint(coatRing(B, y), a, (lift + r + (k % 2) * r * 0.9) * s, new Vector3()).add(new Vector3(0, d * s, 0))); }
    cord(g, pts, r * s, mat, dim(col, k % 2 ? 0.82 : 1), trunk(W), 7);
  });
}
/** a leather holster on the belt, and what sticks out of it */
export function holster(W: Wardrobe, a: number, handle: RGB): void {
  const { B, gear: g } = W, s = B.s, on = laid(W).waist(a, beltY(B) - 0.05 * s, 0.03 * s), at = (x: number, y: number): Vector3 => on(x * s, y * s, 0.013 * s, new Vector3());
  pad(g, on, { w: 0.026 * s, h: 0.062 * s, n: 4, thick: 0.018 * s, mat: MAT.leather, col: HIDE, edge: RUBBED, skin: trunk(W), seg: 10, cut: (x, y) => [x * (1 + (y / s) * 4), y] });
  for (const x of [-0.011, 0.011]) cord(g, [at(x, 0.04), at(x * 1.3, 0.085), at(x * 1.9, 0.115)], 0.0075 * s, MAT.polish, handle, trunk(W), 6);
}
/** a short cape, its hem in another colour */
export function cape(W: Wardrobe, col: RGB, edge: RGB): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, top = neckLine(W) - 0.012 * s, low = M.shY - 0.15 * s, round = g.mark();
  // round the breast and the back from the collar down, and over each arm a piece that goes with it: their hems meet
  g.tube([[top, 0.004], [top - 0.004 * s, 0.015], [M.shY + 0.03 * s, 0.019], [M.shY - 0.05 * s, 0.021], [low + 0.022 * s, 0.024], [low + 0.02 * s, 0.026], [low, 0.027], [low + 0.006 * s, 0.013]].reverse().map(([y, e]) => ({ ...dressRing(W, y!, e! * s), s: y! })), 26, { mat: MAT.wool, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), col: (_r, i, a, o) => { const k = i < 1 ? 0.35 : 0.92 + 0.08 * Math.sin(a * 6), c = i === 1 || i === 2 ? edge : col; for (let j = 0; j < 3; j++) o[j] = c[j]! * k; } }); g.smooth(round);
  for (const sd of ['L', 'R'] as const) {
    const m = g.mark(), rows = [[-0.03, 0.012], [0.1, 0.02], [0.32, 0.023], [0.558, 0.026], [0.563, 0.0285], [0.61, 0.0295], [0.59, 0.016]] as const;
    g.tube(rows.map(([t, e]) => ({ ...B.limbRing('arm', sd, t, e * s), s: t })), 16, { mat: MAT.wool, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', sd, r.s!, o); }, disp: (r, i, a) => (i > 5 ? 0 : 0.0045 * s * Math.sin(a * 5 + 1) * Math.max(0, r.s! - 0.15) * 2), col: (_r, i, a, o) => { const k = i > 5 ? 0.35 : 0.9 + 0.12 * Math.sin(a * 5 + 1), c = i === 4 || i === 5 ? edge : col; for (let j = 0; j < 3; j++) o[j] = c[j]! * k; } }); g.smooth(m);
  }
}
/** a knitted cap, its brim turned up */
export function beanie(W: Wardrobe, col: RGB): void {
  const { B, gear: g } = W, M = B.rig.m, k = M.hk, y0 = M.headY, m = g.mark(), id = B.rig.id.head, q = basis(new Vector3(0, 1, -0.2).normalize(), new Vector3(0, 0, 1));
  const rows = [[0.074, 0.08, 0.1, 0.105], [0.076, 0.0905, 0.114, 0.118], [0.112, 0.0915, 0.114, 0.119], [0.114, 0.0875, 0.109, 0.114], [0.15, 0.0825, 0.102, 0.108], [0.183, 0.063, 0.079, 0.086], [0.203, 0.037, 0.046, 0.052], [0.211, 0.012, 0.014, 0.018]];
  g.tube(rows.map(([y, x, f, b]) => ({ c: new Vector3(0, y0 + y! * k, -0.012 * k), q, rx: x! * k, rz: f! * k, rzb: b! * k, v: y! })), 22, { mat: MAT.wool, cap1: true, skin: (_r, _i, _a, _p, o) => { o.one(id); }, disp: (_r, i, a) => (i && i < 6 ? 0.0011 * k * Math.cos(a * 22) : 0), col: (_r, i, a, o) => { const c = (i < 3 ? 0.82 : 1) * (0.9 + 0.12 * Math.cos(a * 22)); for (let j = 0; j < 3; j++) o[j] = col[j]! * c; } }); g.smooth(m);
}
const NET = hex(0x5f7f6c), FLOAT = hex(0xd9681f), ROPE = hex(0xb79a63);
/** a fishing net rolled up, from the left hip over the breast to the right shoulder and round. `floats`: where on it (0 to 2 pi) */
export function net(W: Wardrobe, floats: readonly number[]): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, low = beltY(B) + 0.06 * s, high = M.shY + 0.012 * s, skin = trunk(W);
  /** along the roll: 0 to 1 once round him, from the left hip up over the breast */
  const along = (a: number, off: number): Vector3 => g.ringPoint(coatRing(B, low + (high - low) * (0.5 - 0.5 * Math.sin(a))), a, off * s, new Vector3()), way = (a: number, off: number): Vector3 => along(a + 0.05, off).sub(along(a - 0.05, off)).normalize();
  const m = g.mark(), n = 26, rings: Ring[] = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2; return { c: along(a, 0.05), q: basis(way(a, 0.05), new Vector3(0, 1, 0)), rx: 0.036 * s, rz: 0.047 * s, v: i * 0.06 * s, s: a }; });
  // (its meshes: two sets of cords wound against each other, light over the dark between them)
  g.tube(rings, 14, { mat: MAT.wool, skin: (_r, _i, _a, p, o) => skin(p, o), disp: (r, _i, a) => 0.005 * s * Math.sin(a * 3 + r.s! * 9), col: (r, _i, a, o) => { const k = 0.42 + 0.75 * Math.max(Math.abs(Math.sin(a * 3.5 + r.s! * 13)), Math.abs(Math.sin(a * 3.5 - r.s! * 13))) ** 6; for (let j = 0; j < 3; j++) o[j] = NET[j]! * k; } }); g.smooth(m);
  for (const a of floats) { const c = along(a, 0.098), t = way(a, 0.098); cord(g, [-0.03, -0.024, 0, 0.024, 0.03].map((d) => c.clone().addScaledVector(t, d * s)), 0.024 * s, MAT.polish, FLOAT, skin, 8); }
  // three ties
  for (const a of [-0.65, 0.62, 2.7]) { const c = along(a, 0.05), q = basis(way(a, 0.05), new Vector3(0, 1, 0)), r = 0.045 * s; cord(g, Array.from({ length: 11 }, (_, i) => new Vector3(Math.sin((i / 10) * Math.PI * 2) * r * 0.86, 0, Math.cos((i / 10) * Math.PI * 2) * r * 1.1).applyQuaternion(q).add(c)), 0.005 * s, MAT.wool, ROPE, skin, 5); }
}
/** goggles pushed up on the forehead */
export function goggles(W: Wardrobe): void {
  const { B, gear: g } = W, M = B.rig.m, k = M.hk, y0 = M.headY, id = B.rig.id.head, on = (_p: Vector3, o: Skin): void => { o.one(id); }, m = g.mark(), tip = 0.24;
  // the strap: round the skull over the ears, higher in front
  const at = (a: number, off: number): Vector3 => new Vector3(Math.sin(a) * (0.083 + off) * k, y0 + (0.106 + 0.022 * Math.cos(a)) * k, (-0.008 + Math.cos(a) * (0.105 + off)) * k);
  const n = 28, rings: Ring[] = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2, c = at(a, 0.004), t = at(a + 0.01, 0.004).sub(at(a - 0.01, 0.004)); return { c, q: basis(t, new Vector3(0, 1, 0)), rx: 0.0035 * k, rz: 0.011 * k, n: 4, v: i }; });
  g.tube(rings, 6, { mat: MAT.leather, skin: (_r, _i, _a, p, o) => on(p, o), col: paint(HIDE) }); g.smooth(m);
  for (const x of [-1, 1]) {
    const c = at(x * 0.36, 0.012), out = new Vector3(Math.sin(x * 0.36), tip, Math.cos(x * 0.36)).normalize(), q = basis(out, new Vector3(0, 1, 0)), e = g.mark(), ring = (d: number, r: number): Ring => ({ c: c.clone().addScaledVector(out, d * k), q, rx: r * k, rz: r * k, v: d });
    g.tube([ring(-0.012, 0.0262), ring(0.009, 0.025), ring(0.013, 0.024), ring(0.014, 0.0192), ring(0.01, 0.0188)], 16, { mat: MAT.metal, skin: (_r, _i, _a, p, o) => on(p, o), col: paint(BRONZE) }); g.smooth(e);
    const glass = g.mark(); g.tube([ring(0.009, 0.019), ring(0.0112, 0.012), ring(0.012, 0.003)], 16, { mat: MAT.polish, cap1: true, skin: (_r, _i, _a, p, o) => on(p, o), col: paint(hex(0x2f5a63)) }); g.smooth(glass);
  }
}
/** an apron's straps where they go over the shoulders: what is painted on the coat ends there. `straight`: down his back beside each other and not crossed, so that something can stand between them */
export function straps(W: Wardrobe, straight = false): void {
  const { B, gear: g } = W, tall = (B.rig.m.shY - beltY(B)) / B.s, c = W.out.apron!.col;
  // the painted ones in front lie beside these and not under them: they go inside the coat, and with `straight` those on his back too
  const bib = beltY(B) + (0.74 * tall + 0.003) * B.s, sh = B.rig.m.shY;
  for (let v = 0; v < g.verts; v++) {
    const k = v * 3, y = g.pos[k + 1]!; if (g.col[v * 4] !== c[0] || g.col[v * 4 + 1] !== c[1] || y > sh + 0.08 * B.s || y < beltY(B) - 0.03 * B.s) continue;
    const front = g.pos[k + 2]! > coatRing(B, Math.min(sh, y)).c.z; if (front ? y > bib : straight) { g.pos[k]! *= 0.6; g.pos[k + 2]! *= 0.5; }
  }
  for (const x of [-1, 1]) {
    const pts = overShoulder(B, x * 0.079, tall * 0.7, straight ? 0 : tall * 0.8, straight ? 0.026 : 0.016, 5);
    // (in front they lie on the painted ones, which lean in towards the neck)
    for (let i = 0; i < 5; i++) { const u = Math.min(1, Math.max(0, (pts[i]!.y - beltY(B) - 0.74 * tall * B.s) / (0.26 * tall * B.s + 0.03 * B.s))); pts[i]!.x = x * (0.095 - 0.025 * u * u * (3 - 2 * u)) * B.s; }
    band(g, B, pts, 0.0205, 0.0055, 5, trunk(W), () => c);
  }
}
/** a heavy chain hung over his right shoulder and under the arm, `x` out from his middle (m) */
export function chain(W: Wardrobe, x: number, col: RGB): void {
  const { B, gear: g } = W, s = B.s, over = overShoulder(B, -x, 0.05, 0.05, 0.03, 9), low = beltY(B) + 0.045 * s, r = coatRing(B, low), way = [...over, ...[2.6, 2.1, 1.6, 1.1, 0.7].map((a) => g.ringPoint(r, -a, 0.03 * s, new Vector3()))], skin = trunk(W);
  way.push(way[0]!.clone());
  const long = way.map((c, i) => (i ? c.distanceTo(way[i - 1]!) : 0)), all = long.reduce((n, d) => n + d, 0), count = Math.round(all / (0.062 * s)), at = (d: number): Vector3 => { let i = 1; while (i < way.length - 1 && d > long[i]!) d -= long[i++]!; return way[i - 1]!.clone().lerp(way[i]!, Math.min(1, d / long[i]!)); };
  for (let k = 0; k < count; k++) {
    // each link a flat ring of wire, turned a quarter against the one before
    const d = (k / count) * all, c = at(d), t = at((d + 0.012 * s) % all).sub(at((d - 0.012 * s + all) % all)).normalize(), q = basis(t, new Vector3(c.x, 0, c.z).normalize()), side = new Vector3(k % 2 ? 0.8 : 0.6, 0, k % 2 ? 0.6 : -0.8).applyQuaternion(q);
    cord(g, Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return c.clone().addScaledVector(t, Math.cos(a) * 0.043 * s).addScaledVector(side, Math.sin(a) * 0.026 * s); }), 0.0098 * s, MAT.metal, dim(col, k % 2 ? 1 : 0.8), skin, 3);
  }
}
/** the coat's collar stays under his scarf, all round */
export function under(W: Wardrobe): void {
  const { gear: g } = W, top = W.B.rig.m.neckY - 0.012 * W.B.s; for (let v = 0; v < g.verts; v++) if (g.mat[v] === MAT.cloth && g.pos[v * 3 + 1]! > top) g.pos[v * 3 + 1] = top;
}
/** two brown straps over the shoulders, from the belt in front to the belt behind */
export function harness(W: Wardrobe): void {
  for (const x of [-0.092, 0.092]) band(W.gear, W.B, overShoulder(W.B, x, 0.055, 0.055, 0.026, 6), 0.019, 0.006, 6, trunk(W), () => HIDE);
}
