// A man without a coat: trunk and shoulders in skin, with what lies under it (breast, belly, shoulder blades, spine), and what
// such a man wears instead: a singlet, a cloth over one shoulder. The coat's own cut (garments.ts), drawn in until it lies on him.
import { Vector3 } from 'three/webgpu';
import { BODY_TINT, buildLimb, stations, type Body } from './body';
import { MAT, Skin, type Geo, type Ring } from './geo';
import { beltY, coatRing, FULL, overlap, sleeveHead, type RGB, type Wardrobe } from './garments';
import { clamp, gauss, lerp, spl, ss } from './rng';
import { basis } from './skeleton';

/** how much a coat stands off him, from the hip up: taken away again. `extra`: what he wears instead */
export function trunkRing(B: Body, y: number, extra = 0): Ring {
  const s = B.s, yb = beltY(B), sh = B.rig.m.shY + 0.03 * s;
  return coatRing(B, y, extra - spl([[yb - 0.05 * s, 0.008], [yb, 0.009], [yb + 0.08 * s, 0.03], [B.chestY, 0.022], [sh, 0.017], [B.rig.m.neckY + 0.03 * s, 0.024]], y) * s, 1);
}

/** what stands out under his skin at x to his left and y up (m): `cut` 0 on a soft man, 1 on one with nothing over the muscle */
function relief(B: Body, x: number, y: number, front: boolean, cut: number): number {
  const s = B.s, ax = Math.abs(x) / s, h = (y - B.chestY) / s, strong = clamp(0.35 + 0.75 * B.p.muscle, 0, 1.1);
  if (front) {
    // the breast: full, with an edge below it that runs up towards the arm. Under it the belly in its three rows
    const low = -0.045 + 0.1 * Math.max(0, ax - 0.07), breast = gauss(ax, 0.082, 0.052) * ss(low - 0.012, low + 0.022, h) * ss(0.13, 0.03, h);
    const rows = gauss(ax, 0.036, 0.024) * ss(-0.25, -0.2, h) * ss(-0.05, -0.075, h) * (0.45 + 0.55 * Math.abs(Math.sin((h + 0.062) * Math.PI / 0.056)));
    const ribs = gauss(ax, 0.125, 0.03) * ss(-0.17, -0.12, h) * ss(-0.03, -0.06, h) * Math.max(0, Math.sin((h + ax * 0.5) * 150));
    const line = gauss(ax, 0, 0.011) * ss(-0.25, -0.2, h) * ss(0.12, 0.07, h), bone = gauss(h - 0.12 + ax * 0.1, 0.0, 0.011) * ss(0.012, 0.03, ax) * ss(0.16, 0.12, ax);
    return s * strong * ((0.0125 + 0.007 * cut) * breast + cut * (0.011 * rows + 0.0045 * ribs) - (0.003 + 0.007 * cut) * line + 0.006 * bone);
  }
  const blade = gauss(ax, 0.082, 0.04) * gauss(h, 0.045, 0.06), spine = gauss(ax, 0, 0.014) * ss(-0.24, -0.16, h) * ss(0.14, 0.08, h), side = gauss(ax, 0.045, 0.024) * ss(-0.26, -0.2, h) * ss(0, -0.07, h);
  return s * strong * ((0.0085 + 0.004 * cut) * blade - 0.009 * spine + 0.006 * side);
}

/** his trunk from the belt to the neck, and both arms from the round of the shoulder down */
export function bareChest(g: Geo, B: Body): void {
  const M = B.rig.m, s = B.s, tone = B.skinTone.map((v) => v * BODY_TINT) as RGB, cut = clamp(B.p.muscle - 0.7 * Math.max(0, B.p.build) - 0.012 * Math.max(0, B.p.age - 40), 0, 1);
  const low = beltY(B) - 0.04 * s, sh = M.shY + 0.03 * s, top = M.neckY + 0.034 * s, m0 = g.mark(), rings: Ring[] = [];
  for (let i = 0; i <= 19; i++) rings.push(trunkRing(B, lerp(low, sh, i / 19))); for (let i = 1; i <= 5; i++) rings.push(trunkRing(B, lerp(sh, top, i / 5)));
  const at = (r: Ring, a: number): number => relief(B, r.rx * Math.sin(a), r.s!, Math.cos(a) > 0, cut) * ss(0.05, 0.3, Math.abs(Math.cos(a))) * ss(top, sh, r.s!);
  g.tube(rings, 32, {
    mat: MAT.skin, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), disp: (r, _i, a) => at(r, a),
    col: (r, _i, a, o) => {
      const d = at(r, a) / s, x = r.rx * Math.sin(a) / s, h = (r.s! - B.chestY) / s, sun = 0.96 + 0.08 * ss(-0.05, 0.12, h), k = sun * (1 + clamp(d * 16, -0.22, 0.06) - 0.16 * cut * (Math.cos(a) > 0 ? gauss(h, -0.052 + 0.1 * Math.max(0, Math.abs(x) - 0.07), 0.012) * gauss(Math.abs(x), 0.08, 0.05) : 0)), navel = Math.cos(a) > 0 ? gauss(x, 0, 0.012) * gauss(h, -0.205, 0.012) : 0;
      for (let i = 0; i < 3; i++) o[i] = tone[i] * k * (1 - 0.55 * navel) * (i ? 1 - 0.05 * ss(0.05, 0.13, h) : 1); o[3] = clamp(1 + 60 * Math.min(0, d), 0.35, 1);
    },
  });
  g.smooth(m0);
  for (const sd of ['L', 'R'] as const) {
    const m = g.mark();
    // (one piece from the round of the shoulder to the forearm: a joint in it showed as a doll's)
    const back = sd === 'L' ? -1 : 1, meat = (t: number, a: number): number => s * clamp(0.4 + 0.7 * B.p.muscle, 0, 1.1) * (0.006 * gauss(t, 0.16, 0.15) * (0.6 + 0.4 * Math.abs(Math.sin(a))) + 0.0055 * gauss(t, 0.52, 0.2) * Math.cos(a) ** 2 - 0.004 * cut * gauss(t, 0.36, 0.05) * Math.abs(Math.sin(a + 0.4 * back)));
    g.tube([...sleeveHead(B, sd, 0), ...stations(FULL, 1.86, 15).map((k) => B.limbRing('arm', sd, k)), B.limbRing('arm', sd, 1.93, -0.0025 * s)], 14, { mat: MAT.skin, cap0: true, disp: (r, _i, a) => meat(r.s!, a) * ss(0, 0.12, r.s!), skin: (r, _i, _a, _p, o) => B.limbSkin('arm', sd, Math.max(0, r.s!), o), col: (_r, _i, _a, o) => { for (let i = 0; i < 3; i++) o[i] = tone[i]; } });
    g.smooth(m);
    buildLimb(g, B, 'arm', sd, 1.84, 2);
  }
}

/** a line over one shoulder, x to his left (m, for somebody of 1.75 m), from `from` in front to `to` behind, both heights over the belt; `lift` off his skin */
export function overShoulder(B: Body, x: number, from: number, to: number, lift: number, n: number): Vector3[] {
  const s = B.s, M = B.rig.m, yb = beltY(B), g = new Vector3(), pts: Vector3[] = [], x0 = x * s; let top = M.shY;
  for (let y = M.shY - 0.02 * s; y < M.neckY + 0.03 * s; y += 0.002 * s) { const r = trunkRing(B, y); if (r.rx + (r.wing ?? 0) > Math.abs(x0) * 1.03) top = y; }
  const at = (y: number, back: boolean): Vector3 => {
    const r = trunkRing(B, y, lift * s), a = overlap(r, 0, 0, x0), c = Math.cos(a), k = 2 / (r.n ?? 2), z = r.c.z + (back ? -(r.rzb ?? r.rz) : r.rz) * Math.pow(Math.abs(c), k);
    return g.set(x0, y, z).clone();
  };
  for (let i = 0; i < n; i++) pts.push(at(lerp(yb + from * s, top, (i / n) ** 0.7), false));
  const a = at(top, false), b = at(top, true); pts.push(a, a.clone().lerp(b, 0.5).add(new Vector3(0, lift * s * 0.7, 0)), b);
  for (let i = n - 1; i >= 0; i--) pts.push(at(lerp(yb + to * s, top, (i / n) ** 0.7), true));
  return pts;
}

/** a flat band along such a line */
export function band(g: Geo, B: Body, pts: readonly Vector3[], wide: number, thick: number, seg: number, skin: (p: Vector3, o: Skin) => void, col: (v: number, a: number) => RGB): void {
  const t = new Vector3(), out = new Vector3(), m = g.mark(), mid = pts.length / 2 - 0.5, middle = pts[0].clone().lerp(pts[pts.length - 1], 0.5), all = pts.reduce((n, p, i) => n + (i ? p.distanceTo(pts[i - 1]) : 0), 0); let v = 0;
  g.tube(pts.map((p, i): Ring => {
    t.copy(pts[Math.min(pts.length - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); if (i) v += p.distanceTo(pts[i - 1]);
    out.set(0, ss(2.2, 0, Math.abs(i - mid)), Math.sign(p.z - middle.z) * ss(0, 1.6, Math.abs(i - mid))).normalize();
    return { c: p, q: basis(t, out), rx: wide * B.s, rz: thick * B.s, n: 5, v, s: v / all };
  }), seg, { mat: MAT.cloth, cap0: true, cap1: true, skin: (_r, _i, _a, p, o) => skin(p, o), col: (r, _i, a, o) => { const c = col(r.s!, a); for (let i = 0; i < 3; i++) o[i] = c[i]; } });
  g.smooth(m);
}

/** a cotton singlet, cut like one: a round neck, deep arm holes, a hand's breadth of cloth over each shoulder; loose over the belt */
export function singlet(W: Wardrobe, col: RGB): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, yb = beltY(B), low = yb - 0.045 * s, arm = B.chestY + 0.005 * s, rows = 13, m = g.mark(), p = new Vector3(), sk = new Skin();
  const crest = (x: number): number => { let y = M.shY; for (let k = M.shY - 0.03 * s; k < M.neckY + 0.03 * s; k += 0.002 * s) { const r = trunkRing(B, k); if (r.rx + (r.wing ?? 0) > x * s * 1.02) y = k; } return y; };
  // the edge of the cloth, column by column from the middle to the side: [x, how far from its low place (0) to the top of the shoulder (1)]
  const cols: [number, number][] = [[0, 0], [0.022, 0.03], [0.042, 0.15], [0.054, 0.42], [0.06, 1], [0.076, 1], [0.092, 1], [0.108, 1], [0.114, 0.5], [0.124, 0.2], [0.138, 0.04], [0.156, 0]];
  const turn = trunkRing(B, arm), round = [...cols.map(([x, k]) => ({ a: overlap(turn, 0, 0, x * s), k, x })), ...[0.35, 0.7, 1].map((u) => ({ a: lerp(overlap(turn, 0, 0, 0.156 * s), Math.PI / 2, u), k: 0, x: 0.2 }))];
  const list = [...round.map((c) => ({ ...c, back: false })), ...[...round].reverse().slice(1).map((c) => ({ ...c, a: Math.PI - c.a, back: true }))];
  const all = [...list, ...[...list].reverse().slice(1).map((c) => ({ ...c, a: -c.a, x: -c.x }))], first = g.verts;
  all.forEach((c, i) => {
    const ax = Math.abs(c.x), mid = ax < 0.057, foot = mid ? B.chestY + (c.back ? 0.095 : 0.045) * s : arm, edge = c.k ? lerp(foot, crest(Math.min(0.108, Math.max(0.058, ax))) + 0.004 * s, c.k) : foot;
    for (let j = 0; j <= rows + 1; j++) {
      const hem = j > rows, y = lerp(low, edge, Math.min(1, j / rows)), h = (y - yb) / s, off = (hem ? 0.001 : 0.0055 + 0.014 * gauss(h, 0.05, 0.05) + 0.006 * ss(arm, M.shY + 0.02 * s, y)) * s, r = trunkRing(B, y, off);
      const a = y <= arm ? c.a : (c.back ? Math.PI * Math.sign(c.a || 1) : 0) + (c.back ? -1 : 1) * overlap(r, 0, 0, Math.min(ax, 0.156) * s) * Math.sign(c.x || 1);
      const crease = 0.0032 * s * Math.sin(a * 6 + 2 * Math.sin(h * 25)) * ss(0.17, 0, h) + 0.0022 * s * Math.sin(a * 4 + h * 60) * ss(0.02, 0.2, h);
      g.ringPoint(r, a, hem ? 0 : Math.max(0, relief(B, r.rx * Math.sin(a), y, !c.back, 0)) * ss(0.05, 0.3, Math.abs(Math.cos(a))) + crease, p);
      B.torsoSkin(p, sk.clear());
      const k = hem || (j === rows) ? 0.66 : 0.9 + 12 * crease / s - 0.17 * gauss(h, 0.24, 0.05) * Math.max(0, Math.cos(a)) - 0.1 * ss(0.06, 0, h);
      g.vert(p, sk, (i / all.length) * 1.1, y, MAT.cloth, [col[0] * k, col[1] * k * 0.99, col[2] * k * 0.97, hem ? 0.5 : 1]);
    }
  });
  const n = rows + 2; for (let i = 0; i + 1 < all.length; i++) for (let j = 0; j + 1 < n; j++) { const a = first + i * n + j, b = a + n; g.idx.push(a, b, b + 1, a, b + 1, a + 1); }
  g.smooth(m);
}
