// What only she wears, the woman in the middle of the street: a coat that falls open and is torn at its hem, a layer of rags under
// the belt, two belts and a strap over the shoulder, boots with cuffs and buckles, and long hair, loose and wet. Cut once, in
// the worker, over the hero kit's own body; it moves with the bones, like everything else on a near person (cut.ts).
import { Matrix4, Quaternion, Vector3 } from 'three';
import { MAT, Skin, type Ring } from '../hero/geo';
import { coatRing, skirt, type Wardrobe } from '../hero/garments';
import { Rng } from '../core/rng';

type RGB = [number, number, number];
const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const HIDE = hex(0x6b4527), DARK = hex(0x3c2a1d), BRASS = hex(0xb08a4a), RAGS = [0x9a5c38, 0x7a7062, 0xa88458, 0x5e6468].map(hex), HAIR: RGB = [0.016, 0.014, 0.015], SLEEVE = hex(0x55555e);
const UP = new Vector3(0, 1, 0), ID = new Quaternion();
const flat = (c: RGB, by = 1) => (_r: Ring, _i: number, _a: number, o: number[]): void => { o[0] = c[0] * by; o[1] = c[1] * by; o[2] = c[2] * by; };

/** the open coat: the travelling coat's cut, which parts below the thigh and is torn along its hem */
export function openCoat(W: Wardrobe): void {
  skirt(Object.assign(Object.create(W) as Wardrobe, { courier: true }));
}

/** a strip of cloth or a strand of hair: along `path`, so wide across `side`, so thick, thinner towards its end */
export function strip(W: Wardrobe, path: Vector3[], side: Vector3, wide: (t: number) => number, thick: number, mat: number, col: RGB, skin: (p: Vector3, t: number, o: Skin) => void, n = 6): void {
  const g = W.gear, m = g.mark(), last = path.length - 1;
  let run = 0;
  const rings: Ring[] = path.map((c, i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(last, i + 1)], along = b.clone().sub(a).normalize(), x = side.clone().addScaledVector(along, -side.dot(along)).normalize(), z = new Vector3().crossVectors(x, along);
    if (i) run += c.distanceTo(path[i - 1]);
    const q = new Quaternion().setFromRotationMatrix(_m.makeBasis(x, along, z)), w = wide(i / last);
    return { c, q, rx: w, rz: Math.min(thick, w), v: run, s: i / last };
  });
  g.tube(rings, n, { mat, cap0: true, cap1: true, col: flat(col), skin: (r, _i, _a, p, o) => { o.clear(); skin(p, r.s!, o); } });
  g.smooth(m);
}
const _m = new Matrix4();

export function herOwn(W: Wardrobe): void {
  const { B, gear: g } = W, M = B.rig.m, s = B.s, id = B.rig.id, yb = M.hipsY + 0.02 * s, rng = new Rng('her'), p = new Vector3();
  const hips = (at: Vector3, o: Skin): void => {
    // (as the skirt does: the pelvis at the belt, more and more of the nearer thigh below it)
    const low = Math.min(1, Math.max(0, (yb - 0.06 * s - at.y) / (0.22 * s))) * 0.8, left = Math.min(1, Math.max(0, at.x / (0.12 * s) * 0.5 + 0.5));
    o.add(id.hips, 1 - low); o.add(id.thighL, low * left); o.add(id.thighR, low * (1 - left));
  };
  const trunk = (at: Vector3, _t: number, o: Skin): void => B.torsoSkin(at, o);

  // rags: a second, shorter layer of strips over the coat, none as long as the next, each a little off its neighbour
  for (let i = 0; i < 15; i++) {
    const a = 0.75 + (i / 14) * (Math.PI * 2 - 1.5) + rng.range(-0.06, 0.06), long = rng.range(0.2, 0.46) * s, col = RAGS[i % 4 === 2 ? 0 : rng.int(0, 3)], path: Vector3[] = [], beat = rng.range(0, 6);
    for (let k = 0; k <= 6; k++) {
      const t = k / 6, y = yb + 0.01 * s - long * t, r = coatRing(B, Math.max(y, M.hipY - 0.02 * s), (0.026 + 0.1 * t * long / s + 0.008 * Math.sin(t * 7 + beat)) * s);
      path.push(g.ringPoint(r, a + 0.05 * Math.sin(t * 4 + beat), 0, new Vector3()).setY(y));
    }
    p.set(Math.cos(a), 0, -Math.sin(a));
    const wide = rng.range(0.036, 0.062) * s;
    strip(W, path, p.clone(), (t) => wide * (1 - 0.25 * t) * (t > 0.9 ? 0.45 : 1), 0.004 * s, MAT.wool, col, (at, _t, o) => hips(at, o));
  }

  // two belts, one at the waist and one slung over the hip, with their buckles and a loose end
  for (const [dy, tilt, high, col] of [[0.028, 0, 0.022, DARK], [-0.035, 0.045, 0.027, HIDE]] as const) {
    const m = g.mark(), rows: Ring[] = [];
    for (let k = 0; k <= 5; k++) { const y = yb + (dy + high * (k / 2.5 - 1)) * s; rows.push({ ...coatRing(B, y, (0.034 + (k === 0 || k === 5 ? -0.012 : 0)) * s), s: k }); }
    const base = g.tube(rows, 30, { mat: MAT.leather, col: flat(col as RGB), skin: (_r, _i, _a, at, o) => B.torsoSkin(at, o) });
    for (let v = base; v < g.verts; v++) g.pos[v * 3 + 1] += tilt * Math.sin(Math.atan2(g.pos[v * 3], g.pos[v * 3 + 2]) + 0.6) * s;
    g.smooth(m);
    // the buckle, and what is left of the strap
    const at = g.ringPoint(coatRing(B, yb + dy * s, 0.04 * s), 0.35, 0, new Vector3()); at.y += tilt * Math.sin(0.95) * s;
    const out = at.clone().setY(0).normalize(), across = new Vector3().crossVectors(UP, out).normalize();
    for (const [dx, h] of [[-0.026, 0.024], [0.026, 0.024]] as const) strip(W, [at.clone().addScaledVector(across, dx * s).addScaledVector(UP, -h * s), at.clone().addScaledVector(across, dx * s).addScaledVector(UP, h * s)], across, () => 0.0055 * s, 0.0055 * s, MAT.metal, BRASS, trunk);
    for (const h of [-0.024, 0.024]) strip(W, [at.clone().addScaledVector(across, -0.03 * s).addScaledVector(UP, h * s), at.clone().addScaledVector(across, 0.03 * s).addScaledVector(UP, h * s)], UP, () => 0.0055 * s, 0.0055 * s, MAT.metal, BRASS, trunk);
    const end = at.clone().addScaledVector(across, 0.05 * s), tail = [0, 1, 2, 3, 4].map((k) => end.clone().addScaledVector(UP, -(0.012 + k * 0.05) * s).addScaledVector(out, 0.006 * k * s));
    strip(W, tail, across, () => 0.017 * s, 0.004 * s, MAT.leather, col as RGB, (q, _t, o) => hips(q, o));
  }
  // a pouch on the hip that the lens sees (her right)
  {
    const c = g.ringPoint(coatRing(B, yb - 0.08 * s, 0.055 * s), -1.35, 0, new Vector3()), out = c.clone().setY(0).normalize(), m = g.mark();
    const q = new Quaternion().setFromRotationMatrix(_m.makeBasis(new Vector3().crossVectors(UP, out).normalize(), UP, out));
    const rows: Ring[] = [[-0.075, 0.03, 0.014], [-0.066, 0.056, 0.03], [0, 0.06, 0.036], [0.05, 0.058, 0.034], [0.062, 0.05, 0.02]].map(([y, x, z], k) => ({ c: c.clone().addScaledVector(UP, y * s), q, rx: x * s, rz: z * s, n: 3.5, v: y, s: k }));
    g.tube(rows, 14, { mat: MAT.leather, cap0: true, cap1: true, col: flat(HIDE), skin: (_r, _i, _a, at, o) => hips(at, o) });
    g.smooth(m);
  }

  // boots to under the knee: a turned cuff, and three straps round each
  for (const side of ['L', 'R'] as const) {
    const m = g.mark();
    for (const [from, to, grow, col] of [[1.12, 1.2, 0.03, HIDE], [1.33, 1.37, 0.022, HIDE], [1.5, 1.54, 0.022, HIDE], [1.7, 1.75, 0.024, HIDE]] as const) {
      const rows: Ring[] = [0, 1, 2, 3].map((k) => { const t = k / 3, st = from + (to - from) * t; return { ...B.limbRing('leg', side, st, (grow - (k === 0 || k === 3 ? 0.007 : 0)) * s), s: st }; });
      g.tube(rows, 14, { mat: MAT.leather, col: flat(col as RGB, from < 1.3 ? 0.8 : 1), skin: (r, _i, _a, _p, o) => B.limbSkin('leg', side, r.s!, o) });
    }
    g.smooth(m);
  }

  // the sleeves are rolled up under the elbow: a thick turned edge, and two creases pushed together over it
  for (const side of ['L', 'R'] as const) {
    const m = g.mark();
    for (const [from, to, grow, tone] of [[1.0, 1.05, 0.017, 0.9], [1.055, 1.1, 0.02, 1], [1.1, 1.2, 0.022, 1.25]] as const) {
      const rows: Ring[] = [0, 1, 2, 3, 4].map((k) => { const t = k / 4, st = from + (to - from) * t; return { ...B.limbRing('arm', side, st, (grow - (k === 0 || k === 4 ? 0.008 : 0)) * s), s: st }; });
      g.tube(rows, 14, { mat: MAT.cloth, col: flat(SLEEVE, tone), skin: (r, _i, _a, _p, o) => B.limbSkin('arm', side, r.s!, o), disp: (_r, i, a) => 0.002 * s * Math.sin(a * 3 + i + from * 40) });
    }
    g.smooth(m);
  }

  // hair: gathered high at the back, then loose and wet down to the shoulder blades; some of it has come out round the face
  const hk = M.hk, tie = new Vector3(0, M.headY + 0.1 * hk, -0.105 * hk);
  const falls = (at: Vector3, t: number, o: Skin): void => { if (t < 0.3) o.one(id.head); else { const k = Math.min(1, (t - 0.3) / 0.3); o.add(id.head, 1 - k); o.add(id.neck, k * (1 - k) * 1.2); o.add(id.chest, k); } };
  for (let i = 0; i < 38; i++) {
    const a = rng.range(-1, 1), long = rng.range(0.4, 0.56) * s, out = rng.range(0.4, 1), beat = rng.range(0, 6), path: Vector3[] = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8, y = tie.y + 0.035 * hk * Math.sin(Math.min(1, t * 4) * Math.PI) - long * t ** 1.15, back = B.torso(Math.min(y, M.shY - 0.02 * s)), wall = back.cz - back.b - (0.05 + 0.034 * out) * s;
      const z = y < M.shY + 0.05 * s ? Math.min(tie.z - 0.03 * hk, wall) : tie.z - 0.05 * hk * Math.sin(Math.min(1, t * 2.2) * 1.57) * out;
      path.push(new Vector3(a * (0.018 + 0.05 * Math.sin(Math.min(1, t * 1.6) * 1.57) - 0.02 * t) * s + 0.007 * Math.sin(t * 9 + beat) * s, y, z - 0.004 * Math.cos(t * 11 + beat) * s));
    }
    const fat = rng.range(0.006, 0.0115) * s;
    strip(W, path, new Vector3(1, 0, 0), (t) => fat * (t < 0.12 ? 0.75 : 1 - 0.85 * t ** 2.2), fat * 0.6, MAT.hair, HAIR, falls, 5);
  }
  for (let i = 0; i < 9; i++) {
    const left = i % 2 ? 1 : -1, long = rng.range(0.1, 0.2) * hk, beat = rng.range(0, 6), z = rng.range(-0.01, 0.075) * hk, path: Vector3[] = [];
    for (let k = 0; k <= 5; k++) { const t = k / 5; path.push(new Vector3(left * (0.072 + 0.012 * Math.sin(t * 3)) * hk, M.headY + (0.13 - 0.02 * i / 9) * hk - long * t, z + 0.02 * t * hk + 0.006 * Math.sin(t * 6 + beat) * hk)); }
    strip(W, path, new Vector3(0, 0, 1), (t) => 0.0042 * hk * (1 - 0.8 * t * t), 0.0026 * hk, MAT.hair, HAIR, (_a, _t, o) => { o.one(id.head); }, 4);
  }
  // the thong that ties it
  { const m = g.mark(); g.tube([-0.012, -0.006, 0.006, 0.012].map((y, k) => ({ c: tie.clone().addScaledVector(UP, y * hk), q: ID, rx: (k % 3 ? 0.027 : 0.021) * hk, rz: (k % 3 ? 0.027 : 0.021) * hk, v: y, s: k })), 9, { mat: MAT.leather, col: flat(HIDE), skin: (_r, _i, _a, _p, o) => { o.one(id.head); } }); g.smooth(m); }
}
