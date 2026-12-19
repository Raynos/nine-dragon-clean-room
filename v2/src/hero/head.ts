// The head: sculpted as a signed distance field from the face numbers, then
// skinned with a grid cast onto it. The grid has a row along each eye and
// along the lips that is cut open, so lids close over real eyeballs and the
// mouth opens onto teeth. Expression is a set of morph targets written as
// small displacement fields around the face's own landmarks, so one face rig
// fits every head the numbers can make, young to old.
//
// Head space: metres for a head of scale 1, origin at the head bone, +Z the
// face, +X the person's left.
import { Vector3 } from 'three/webgpu';
import { Geo, MAT, Skin } from './geo';
import type { Body } from './body';
import type { BodyParams } from './params';
import { clamp, fbm, lerp, ss } from './rng';

/** The morph targets, in the order the mesh carries them. Each is 0..1. */
export const MORPHS = ['wide', 'pucker', 'funnel', 'upperUp', 'lowerDown', 'press', 'fv', 'smileL', 'smileR', 'frownL', 'frownR',
  'browUpL', 'browUpR', 'browDownL', 'browDownR', 'browInnerUp', 'squintL', 'squintR', 'cheekPuff', 'swallow'] as const;
export type MorphName = typeof MORPHS[number];

const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
const sph = (x: number, y: number, z: number, cx: number, cy: number, cz: number, r: number) => Math.hypot(x - cx, y - cy, z - cz) - r;
function ell(x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number) {
  const px = (x - cx) / rx, py = (y - cy) / ry, pz = (z - cz) / rz;
  const k0 = Math.hypot(px, py, pz), k1 = Math.hypot(px / rx, py / ry, pz / rz);
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
}
/** A capsule whose radius runs from ra at a to rb at b. */
function cone(x: number, y: number, z: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, ra: number, rb: number) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - lerp(ra, rb, t);
}

/** What the rest of the build needs to know about a finished head. */
export interface HeadMarks {
  hk: number; origin: Vector3;
  /** Eye centre (left; mirror x for the right), eyeball radius; mouth line height, lip front, half width; brow height. Head space. */
  ex: number; ey: number; ez: number; R: number; yM: number; zL: number; mw: number; yBrow: number;
  /** Angle the lid bone turns to shut the eye, radians. */
  lidClose: number;
  /** Lid and lip edges as head-space points, inner corner to outer (left eye), left corner to right (lips). */
  lidUp: number[][]; lidLow: number[][]; lipLine: number[][];
  /** Head-space sculpt distance, and the face texture coordinate of a point on the front of the face. */
  sdf(x: number, y: number, z: number): number;
  uvOf(x: number, y: number): [number, number];
  /** The same for a point already on the skin. */
  uvAt(x: number, y: number, z: number): [number, number];
  /** Lowest hair-bearing height at an angle round the head. */
  hairline(theta: number): number;
}
export interface HeadBuild { geo: Geo; morphs: Float32Array[]; morphNormals: Float32Array[] | null; marks: HeadMarks; verts: number }

const ZC = -0.004, YC = 0.08, CAP = 0.1;
const UVK = 3, Y0 = -0.142, Y1 = YC + CAP * Math.PI / 2 + 0.004;
const uvU = (theta: number) => { const a = Math.abs(theta) / Math.PI; return 0.5 + 0.5 * Math.sign(theta) * (UVK * a) / (1 + (UVK - 1) * a); };
const uvV = (Y: number) => (Y - Y0) / (Y1 - Y0);
/** The angle round the head a face-texture column shows, and the height a row shows (rows above the crown line are arc). */
export const thetaOfU = (u: number) => { const w = Math.abs(2 * u - 1), a = w / (UVK - (UVK - 1) * w); return Math.sign(2 * u - 1) * a * Math.PI; };
export const heightOfV = (v: number) => Y0 + v * (Y1 - Y0);

/** The sculpt, from the face numbers. */
function sculpt(p: BodyParams, ex: number, ey: number, ez: number, R: number, yM: number, zL: number, mw: number) {
  const F = p.face, old = ss(45, 78, p.age), fat = F.fat + 0.25 * Math.max(0, p.build), jw = 1 + 0.085 * F.jawWidth, nl = F.noseLen, sexM = 1 - p.sex;
  const lipT = (1 + 0.28 * F.lips) * (1 - 0.3 * old);
  return (x: number, y: number, z: number): number => {
    const ax = Math.abs(x);
    let d = ell(x, y, z, 0, 0.076, -0.006, 0.079, 0.088, 0.0985);                                   // cranium
    d = smin(d, ell(x, y, z, 0, 0.024, 0.03, 0.0625 + 0.004 * fat, 0.06, 0.066), 0.026);                 // mid face
    d = smin(d, ell(x, y, z, 0, -0.03, 0.036, (0.039 + 0.004 * Math.max(0, fat)) * jw, 0.04, 0.054), 0.02);                      // jaw
    d = smin(d, sph(x, y, z, 0, -0.05 - 0.004 * F.chin, 0.073 + 0.004 * F.chin, 0.0175 + 0.002 * F.chin), 0.018); // chin
    d = smin(d, sph(ax, y, z, 0.037 * jw, -0.03, 0.01, 0.011), 0.02);                               // jaw angle
    const nk = 0.0555 - 0.006 * p.sex + 0.004 * p.build + 0.003 * p.muscle;
    d = smin(d, cone(x, y, z, 0, -0.24, -0.036, 0, -0.022, -0.018, nk + 0.004, nk - 0.002), 0.022);             // neck
    d = smin(d, sph(x, y, z, 0, -0.092, 0.026, 0.006 + 0.007 * sexM), 0.016);                         // larynx
    d = smin(d, sph(ax, y, z, 0.0455 + 0.002 * F.cheek, 0.026, 0.051, 0.0185 + 0.003 * F.cheek), 0.022);   // cheekbone
    d = smin(d, sph(ax, y, z, 0.034, -0.012 - 0.008 * old, 0.05, 0.013 + 0.009 * Math.max(-0.6, fat) + 0.005 * old), 0.024); // cheek, jowl
    d = smin(d, cone(ax, y, z, 0.006, 0.0755, 0.083 - 0.003 * p.sex, 0.047, 0.0725, 0.068, 0.0125 + 0.0025 * F.brow - 0.002 * p.sex, 0.011 + 0.002 * F.brow), 0.014); // brow ridge
    d = smin(d, ell(x, y, z, 0, yM + 0.002, 0.066, 0.033, 0.03, 0.031), 0.02);                            // muzzle
    // eye sockets, then the lids as a shell on the eyeball
    d = smax(d, -ell(ax, y, z, ex - 0.001, ey - 0.001, ez + 0.023, 0.023, 0.015, 0.0235), 0.012);
    d = smin(d, sph(ax, y, z, ex, ey, ez, R + 0.0013), 0.005);
    d = smin(d, sph(ax, y, z, ex, ey - 0.012 - 0.002 * old, ez + 0.006, 0.006 + 0.004 * old), 0.012); // under-eye
    // nose
    d = smin(d, cone(x, y, z, 0, 0.062, 0.083 + 0.004 * F.noseBridge, 0, 0.021 - 0.004 * nl, 0.103 + 0.004 * nl + 0.003 * F.noseBridge, 0.0058, 0.0078), 0.01);
    d = smin(d, sph(x, y, z, 0, 0.0135 - 0.005 * nl, 0.1075 + 0.005 * nl, 0.0098), 0.008);
    d = smin(d, sph(ax, y, z, 0.012 + 0.0028 * F.noseWidth, 0.01 - 0.004 * nl, 0.099, 0.0078), 0.007);
    d = smax(d, -sph(ax, y, z, 0.007 + 0.001 * F.noseWidth, 0.0025 - 0.004 * nl, 0.1035, 0.0038), 0.003); // nostril
    // lips
    d = smin(d, ell(x, y, z, 0, yM + 0.0046 * lipT, zL - 0.0085, mw * 0.95, 0.0046 * lipT, 0.0085), 0.005);
    d = smin(d, ell(x, y, z, 0, yM - 0.0058 * lipT, zL - 0.0105, mw * 0.82, 0.0058 * lipT, 0.009), 0.005);
    d = smax(d, -sph(x, y, z, 0, yM + 0.0125, zL + 0.004, 0.0048), 0.006);                             // philtrum
    // ears
    { const ex2 = ax - 0.005 * ss(0.012, -0.03, z); // the ear stands off the skull toward its back edge
      d = smin(d, ell(ex2, y, z, 0.0775, 0.04, -0.008, 0.0055, 0.029, 0.0155), 0.007);
      d = smax(d, -ell(ex2, y, z, 0.084, 0.039, -0.004, 0.005, 0.015, 0.0075), 0.005); }
    return d;
  };
}

/** Rows of the grid, bottom to top. Y is height below the crown line and height plus arc above it. */
function rowsFor(q: number, yM: number, ey: number) {
  const out: { Y: number; slit?: 'mouth' | 'eye'; side?: 1 | -1 }[] = [];
  const seg = (a: number, b: number, n: number, pw = 1) => { const m = Math.max(2, Math.round(n * q)); for (let i = 0; i < m; i++) out.push({ Y: lerp(a, b, Math.pow(i / m, pw)) }); };
  seg(-0.138, -0.078, 5); seg(-0.078, -0.037, 7); seg(-0.037, yM, 5, 0.75);
  out.push({ Y: yM, slit: 'mouth', side: -1 }, { Y: yM, slit: 'mouth', side: 1 });
  { const m = Math.max(3, Math.round(6 * q)); for (let i = 1; i <= m; i++) out.push({ Y: lerp(yM, yM + 0.02, Math.pow(i / m, 1.5)) }); }
  seg(yM + 0.025, 0.034, 6); seg(0.034, ey, 6, 0.7);
  out.push({ Y: ey, slit: 'eye', side: -1 }, { Y: ey, slit: 'eye', side: 1 });
  { const m = Math.max(4, Math.round(9 * q)); for (let i = 1; i <= m; i++) out.push({ Y: lerp(ey, YC, Math.pow(i / m, 1.6)) }); }
  { const m = Math.max(4, Math.round(9 * q)); for (let i = 1; i <= m; i++) out.push({ Y: YC + CAP * (Math.PI / 2) * (i / m) }); }
  return out;
}

export function buildHead(B: Body, opts: { normals?: boolean; hair?: { col: [number, number, number]; style: 'bun' | 'short' | 'bald' | 'long' } } = {}): HeadBuild {
  const p = B.p, F = p.face, rig = B.rig, id = rig.id, hk = rig.m.hk, q = B.q;
  const origin = rig.restPos[id.head].clone();
  const eyeW = rig.restPos[id.eyeL].clone().sub(origin).multiplyScalar(1 / hk);
  const ex = eyeW.x, ey = eyeW.y, ez = eyeW.z, R = 0.0122;
  const old = ss(45, 78, p.age);
  const yM = -0.0185 - 0.002 * F.noseLen, zL = 0.0995, mw = 0.0235 * (1 + 0.1 * F.mouthWidth);
  const yBrow = ey + 0.0185 - 0.0015 * F.brow - 0.002 * old;
  const sdf = sculpt(p, ex, ey, ez, R, yM, zL, mw);
  const g = new Geo(), tone = B.skinTone;

  /** Cast onto the sculpt: sideways from the axis below the crown line, from a point above it. */
  const cast = (theta: number, Y: number, out: Vector3) => {
    const s = Math.sin(theta), c = Math.cos(theta);
    let oy = Y, dx = s, dy = 0, dz = c;
    if (Y > YC) { const ph = (Y - YC) / CAP; oy = YC; dx = s * Math.cos(ph); dy = Math.sin(ph); dz = c * Math.cos(ph); }
    let t = 0.2;
    for (let i = 0; i < 48; i++) { const d = sdf(dx * t, oy + dy * t, ZC + dz * t); if (d < 4e-5) break; t -= d * 0.9; if (t < 0.01) { t = 0.01; break; } }
    return out.set(dx * t, oy + dy * t, ZC + dz * t);
  };
  const grad = (x: number, y: number, z: number, out: Vector3) => {
    const e = 0.0008;
    return out.set(sdf(x + e, y, z) - sdf(x - e, y, z), sdf(x, y + e, z) - sdf(x, y - e, z), sdf(x, y, z + e) - sdf(x, y, z - e)).normalize();
  };

  // ---- columns: dense on the face, sparse behind
  const nu = Math.max(24, Math.round(72 * q / 2) * 2);
  const thetaOf = (j: number) => { const t = (2 * j) / nu - 1; return Math.PI * (0.42 * t + 0.58 * t * t * t); };
  const nearest = (theta: number) => { let b = 0, bd = 9; for (let j = 0; j <= nu; j++) { const d = Math.abs(thetaOf(j) - theta); if (d < bd) { bd = d; b = j; } } return b; };
  // eye and mouth corners fall on columns
  const rEye = Math.hypot(ex, ez + R - ZC), thE = Math.atan2(ex, ez + R - ZC), aE = (0.0138 * (1 + 0.1 * F.eyeSize)) / rEye;
  let jIn = nearest(thE - aE), jOut = nearest(thE + aE);
  if (jOut - jIn < 3) { jIn--; jOut++; }
  const thIn = thetaOf(jIn), thOut = thetaOf(jOut);
  let jM = nearest(Math.atan2(mw, zL - 0.012 - ZC));
  if (jM - nu / 2 < 2) jM = nu / 2 + 2;
  const mwCol = Math.sin(thetaOf(jM)) * (zL - 0.012 - ZC) / Math.cos(thetaOf(jM)); // the half width the grid really has
  const young = ss(22, 12, p.age);
  const hU = 0.0047 * (1 + 0.22 * F.eyeSize + 0.12 * young) * (1 - 0.2 * old), hL = 0.0052 * (1 + 0.12 * F.eyeSize + 0.06 * young), bandU = 0.017, bandL = 0.012;
  /** Eye opening at a column: 0..1 across the eye, or -1 outside it. */
  const eyeT = (j: number) => { const jj = j > nu / 2 ? j : nu - j; return jj > jIn && jj < jOut ? (thetaOf(jj) - thIn) / (thOut - thIn) : -1; };
  const lidU = (t: number) => hU * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.8);
  const lidL = (t: number) => hL * Math.pow(Math.sin(Math.PI * Math.pow(t, 1.15)), 0.9);
  const tiltAt = (theta: number, Y: number) => F.eyeTilt * 0.0022 * clamp((Math.abs(theta) - thE) / aE, -1.6, 1.6) * Math.exp(-Math.pow((Y - ey) / 0.02, 2));

  const rows = rowsFor(q, yM, ey), nr = rows.length, w = nu + 1;
  const base = g.verts, P = new Vector3(), N = new Vector3(), sk = new Skin();
  // per vertex, for the rig: which side of the lips, how far above the lid edge it started, the eye opening there
  const lipSide: number[] = [], lidW: number[] = [];
  const mouthRow = rows.findIndex((r) => r.slit === 'mouth'), eyeRow = rows.findIndex((r) => r.slit === 'eye');
  const jawPivot = rig.restPos[id.jaw].clone().sub(origin).multiplyScalar(1 / hk);
  const lipCol = [tone[0] * 0.84, tone[1] * 0.62, tone[2] * 0.6];
  const pos = (v: number, out: Vector3) => out.set(g.pos[v * 3], g.pos[v * 3 + 1], g.pos[v * 3 + 2]).sub(origin).multiplyScalar(1 / hk);

  const weights = (x: number, y: number, z: number, i: number, j: number, lid: number, out: Skin) => {
    out.clear();
    const inMouth = j > nu - jM && j < jM, side = i <= mouthRow ? -1 : 1;
    // between the corners the cut is clean: lower lip with the jaw, upper lip with the skull. Outside them the
    // cheek shares the turn, half and half at the corner itself.
    const soft = ss(yM + 0.014, yM - 0.014, y);
    const below = inMouth ? (side < 0 ? Math.max(soft, ss(yM - 0.02, yM, y)) : soft * ss(yM + 0.004, yM + 0.012, y) * 0) : soft;
    void mwCol;
    const nkw = ss(-0.04, -0.105, y + 0.035 * ss(0.02, 0.08, z));
    const wj = below * ss(-0.012, 0.045, z) * (1 - nkw);
    const chest = ss(-0.118, -0.14, y) * 0.6;
    out.add(id.jaw, wj).add(id.head, (1 - wj) * (1 - nkw)).add(id.neck, (1 - wj) * nkw * (1 - chest)).add(id.chest, (1 - wj) * nkw * chest);
    if (lid > 0) out.mix(x > 0 ? id.lidL : id.lidR, lid);
  };

  for (let i = 0; i < nr; i++) {
    const row = rows[i];
    for (let j = 0; j <= nu; j++) {
      const theta = thetaOf(j);
      let Y = row.Y, lid = 0;
      const et = eyeT(j);
      if (Y < YC) {
        const e0 = ey + tiltAt(theta, ey);
        Y += tiltAt(theta, Y);
        if (et >= 0) {
          const above = i > eyeRow || (i === eyeRow + 1), d = Y - e0;
          if (i >= eyeRow + 1 && d < bandU) { const u = lidU(et); Y = e0 + u + Math.max(0, d) * (bandU - u) / bandU; lid = ss(bandU * 0.8, 0, Math.max(0, d)) * ss(0, 0.22, et) * ss(1, 0.78, et); }
          else if (i <= eyeRow && -d < bandL) { const l = lidL(et); Y = e0 - l - Math.max(0, -d) * (bandL - l) / bandL; }
          void above;
        }
      }
      cast(theta, Y, P);
      const x = P.x, y = P.y, z = P.z;
      weights(x, y, z, i, j, lid, sk);
      // colour: lips by the sculpt's own lip shapes; a touch of blood in cheeks, nose and ears
      const lipD = Math.min(ell(x, y, z, 0, yM + 0.0046, zL - 0.0085, mw * 0.95, 0.0052, 0.0095), ell(x, y, z, 0, yM - 0.0058, zL - 0.0105, mw * 0.82, 0.0065, 0.01));
      const lipK = ss(0.0012, -0.0006, lipD) * (1 - 0.25 * old);
      const flush = 0.5 * Math.exp(-(Math.pow((Math.abs(x) - 0.042) / 0.02, 2) + Math.pow((y - 0.012) / 0.02, 2))) + 0.5 * Math.exp(-(x * x + Math.pow(y - 0.006, 2)) / 0.00025) + 0.6 * ss(0.07, 0.082, Math.abs(x)) * ss(-0.03, 0.0, z);
      const col = [lerp(tone[0], lipCol[0], lipK), lerp(tone[1] * (1 - 0.07 * flush), lipCol[1], lipK), lerp(tone[2] * (1 - 0.09 * flush), lipCol[2], lipK), 1];
      // cavity: how open the sculpt is in front of the skin
      grad(x, y, z, N);
      const ao = clamp(0.5 * (sdf(x + N.x * 0.006, y + N.y * 0.006, z + N.z * 0.006) / 0.006 + sdf(x + N.x * 0.018, y + N.y * 0.018, z + N.z * 0.018) / 0.018), 0, 1);
      col[3] = lerp(0.5, 1, Math.pow(ao, 0.8));
      const Yv = P.y > YC - 1e-6 && Y > YC ? Y : P.y;
      P.multiplyScalar(hk).add(origin);
      g.vert(P, sk, theta * 0.09 * hk, Y * hk, MAT.face, col, uvU(theta), uvV(Yv));
      lipSide.push(i <= mouthRow ? -1 : 1); lidW.push(lid);
    }
  }
  for (let i = 0; i < nr - 1; i++) {
    if (rows[i].slit && rows[i + 1].slit) continue; // the cut: no skin between the two copies
    for (let j = 0; j < nu; j++) { const a = base + i * w + j; g.quad(a, a + 1, a + w + 1, a + w, (j >= nu / 2) !== (i % 2 === 0)); }
  }
  const at = (i: number, j: number) => base + i * w + j;

  // ---- rims: the thickness of lids and lips, turned in from each cut edge
  const tmp = new Vector3(), tmp2 = new Vector3();
  const rim = (i: number, j0: number, j1: number, push: (hp: Vector3, out: Vector3) => void, col: number[], want: Vector3, steps = 1) => {
    let prev: number[] = []; for (let j = j0; j <= j1; j++) prev.push(at(i, j));
    for (let s = 1; s <= steps; s++) {
      const cur: number[] = [];
      for (let j = j0; j <= j1; j++) {
        const v = at(i, j);
        pos(v, tmp); push(tmp, tmp2); tmp2.multiplyScalar(s / steps);
        tmp.add(tmp2).multiplyScalar(hk).add(origin);
        sk.clear(); for (let k = 0; k < 4; k++) sk.add(g.si[v * 4 + k], g.sw[v * 4 + k]);
        const edge = j === j0 || j === j1;
        if (edge) pos(v, tmp).multiplyScalar(hk).add(origin);
        cur.push(g.vert(tmp, sk, g.uv[v * 2], g.uv[v * 2 + 1], MAT.face, col, 0.004, 0.004));
        lipSide.push(lipSide[v - base]); lidW.push(lidW[v - base]);
      }
      // wind so the strip faces `want`
      const a = cur[1] ?? cur[0], b = prev[1] ?? prev[0], c = prev[Math.min(2, prev.length - 1)];
      const A = pos(a, new Vector3()), Bp = pos(b, new Vector3()), C = pos(c, new Vector3());
      const flip = new Vector3().subVectors(C, Bp).cross(new Vector3().subVectors(A, Bp)).dot(want) < 0;
      for (let k = 0; k < cur.length - 1; k++) flip ? g.quad(prev[k], cur[k], cur[k + 1], prev[k + 1]) : g.quad(prev[k], prev[k + 1], cur[k + 1], cur[k]);
      prev = cur;
    }
  };
  const lash = [tone[0] * 0.16, tone[1] * 0.13, tone[2] * 0.12, 0.5], wet = [tone[0] * 0.8, tone[1] * 0.55, tone[2] * 0.52, 0.6], inner = [tone[0] * 0.5, tone[1] * 0.2, tone[2] * 0.2, 0.35];
  for (const sgn of [1, -1]) {
    const j0 = sgn > 0 ? jIn : nu - jOut, j1 = sgn > 0 ? jOut : nu - jIn;
    const toEye = (hp: Vector3, out: Vector3) => out.set(sgn * ex - hp.x, ey - hp.y, ez - hp.z).normalize().multiplyScalar(0.003);
    rim(eyeRow + 1, j0, j1, toEye, lash, new Vector3(0, -1, 0.3));
    rim(eyeRow, j0, j1, toEye, wet, new Vector3(0, 1, 0.3));
  }
  rim(mouthRow + 1, nu - jM, jM, (_hp, out) => out.set(0, 0.004, -0.012), inner, new Vector3(0, -1, 0.2), 2);
  rim(mouthRow, nu - jM, jM, (_hp, out) => out.set(0, -0.004, -0.012), inner, new Vector3(0, 1, 0.2), 2);
  g.smooth({ v: base, i: 0 });

  // ---- inside the mouth: a dark bowl, two rows of teeth, a tongue
  const mouthIn = g.mark();
  const mouthSkin = (y: number, out: Skin) => { const k = ss(yM + 0.004, yM - 0.004, y); out.clear().add(id.jaw, k).add(id.head, 1 - k); };
  const patch = (nuP: number, nvP: number, fn: (u: number, v: number, out: Vector3) => void, col: (u: number, v: number) => number[], skin: (y: number, out: Skin) => void, mat: number = MAT.face) => {
    const b0 = g.verts;
    for (let i = 0; i <= nvP; i++) for (let j = 0; j <= nuP; j++) {
      fn(j / nuP, i / nvP, P); skin(P.y, sk); P.multiplyScalar(hk).add(origin);
      g.vert(P, sk, j * 0.004, i * 0.004, mat, col(j / nuP, i / nvP), 0.004, 0.004); lipSide.push(0); lidW.push(0);
    }
    for (let i = 0; i < nvP; i++) for (let j = 0; j < nuP; j++) { const a = b0 + i * (nuP + 1) + j; g.quad(a, a + 1, a + nuP + 2, a + nuP + 1); }
  };
  patch(6, 5, (u, v, o) => { const a = (u - 0.5) * 2, b = (v - 0.5) * 2; o.set(a * mw * 1.15, yM + b * 0.024, zL - 0.028 - 0.03 * Math.sqrt(Math.max(0, 1 - 0.5 * (a * a + b * b)))); },
    (u, v) => { const k = 1 - 0.8 * Math.sqrt(Math.max(0, 1 - 2 * ((u - 0.5) * (u - 0.5) + (v - 0.5) * (v - 0.5)))); return [0.05 * k + 0.008, 0.01 * k + 0.003, 0.01 * k + 0.003, 0]; }, mouthSkin, MAT.sole);
  const tooth = (u: number) => { const k = (0.8 + 0.2 * Math.pow(Math.abs(Math.sin(u * Math.PI * 6)), 0.35)) * (1 - 0.5 * Math.pow(Math.abs(u - 0.5) * 2, 2)); return [0.36 * k, 0.33 * k, 0.27 * k, 0.1]; };
  const arcZ = (a: number) => zL - 0.0185 - 0.016 * a * a;
  patch(12, 2, (u, v, o) => { const a = (u - 0.5) * 2; o.set(a * mw * 0.86, yM + lerp(0.0005, 0.008, v), arcZ(a) + 0.0008 * (1 - v)); }, tooth, (_y, o) => o.one(id.head), MAT.sole);
  patch(12, 2, (u, v, o) => { const a = (u - 0.5) * 2; o.set(a * mw * 0.78, yM + lerp(-0.008, -0.002, v), arcZ(a) - 0.0022); }, tooth, (_y, o) => o.one(id.jaw), MAT.sole);
  patch(6, 4, (u, v, o) => { const a = (u - 0.5) * 2; o.set(a * mw * 0.62 * (1 - 0.3 * v * v), yM - 0.0055 - 0.003 * a * a - 0.004 * (1 - v), zL - 0.045 + 0.034 * v - 0.004 * a * a); },
    (_u, v) => [0.3 * (0.3 + 0.7 * v), 0.085 * (0.3 + 0.7 * v), 0.085 * (0.3 + 0.7 * v), 0.15 * v], (_y, o) => o.one(id.jaw), MAT.sole);
  g.smooth(mouthIn);

  // ---- eyeballs: the pole looks forward; rings set pupil, iris, the dark ring round it and the white
  for (const sd of ['L', 'R'] as const) {
    const m0 = g.mark(), bone = id['eye' + sd], c = rig.restPos[bone], rr = R * hk;
    const rings = [0, 0.09, 0.17, 0.2, 0.3, 0.42, 0.5, 0.535, 0.6, 0.8, 1.1, 1.5, 2.0], nuE = Math.max(10, Math.round(18 * q));
    const iris = [0.11 + 0.06 * (1 - p.skin), 0.05 + 0.04 * (1 - p.skin), 0.025];
    const ringCol = (a: number, k: number): number[] => {
      if (a <= 0.17) return [0.004, 0.004, 0.005, 1];
      if (a <= 0.5) { const t = (a - 0.2) / 0.3, s = 0.75 + 0.5 * ((k * 7919) % 5) / 5; return [iris[0] * (0.5 + t) * s, iris[1] * (0.5 + t) * s, iris[2] * (0.6 + t), 1]; }
      if (a <= 0.54) return [0.03, 0.02, 0.016, 1];
      const t = ss(0.6, 2, a); return [0.34 - 0.12 * t, 0.32 - 0.15 * t, 0.3 - 0.15 * t, 1];
    };
    sk.one(bone);
    const b0 = g.verts;
    rings.forEach((a) => {
      for (let k = 0; k <= nuE; k++) {
        const ph = (k / nuE) * Math.PI * 2, bulge = 1 + 0.045 * ss(0.56, 0.3, a); // the cornea stands proud of the ball
        P.set(Math.sin(a) * Math.cos(ph) * rr * bulge, Math.sin(a) * Math.sin(ph) * rr * bulge, Math.cos(a) * rr * bulge).add(c);
        g.vert(P, sk, 0, 0, MAT.eye, ringCol(a, k)); lipSide.push(0); lidW.push(0);
      }
    });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < nuE; k++) { const a = b0 + i * (nuE + 1) + k; g.quad(a, a + nuE + 1, a + nuE + 2, a + 1); }
    g.smooth(m0);
  }
  const headVerts = g.verts;

  // ---- hair: a shell cast over the scalp, thin at the hairline
  const style = opts.hair?.style ?? 'bald';
  const hairline = (theta: number) => {
    const a = Math.abs(theta), rec = 0.012 * ss(40, 70, p.age) * (1 - p.sex);
    // long hair on a girl or woman falls in a fringe over the brow
    const fringe = style === 'long' ? 0.03 * p.sex * (1 - 0.35 * ss(0.35, 0.75, a)) : 0;
    const front = 0.134 + rec - fringe - 0.01 * Math.cos(Math.min(a, 0.9) * 1.7) + 0.01 * ss(0.45, 0.85, a) * (1 - p.sex * 0.6);
    const side = lerp(front, 0.036, ss(0.95, 1.22, a));
    const overEar = lerp(side, 0.074, ss(1.24, 1.4, a));
    return lerp(overEar, style === 'long' ? -0.1 : -0.036, ss(1.75, 2.15, a));
  };
  if (opts.hair && style !== 'bald') {
    const m0 = g.mark(), hc = opts.hair.col, nuH = Math.max(20, Math.round(44 * q)), nvH = Math.max(8, Math.round(16 * q));
    const T = style === 'long' ? 0.012 : style === 'short' ? 0.0065 : 0.004, Ytop = YC + CAP * Math.PI / 2;
    sk.one(id.head);
    const hb = g.verts;
    for (let i = 0; i <= nvH; i++) for (let j = 0; j <= nuH; j++) {
      const theta = -Math.PI + (j / nuH) * Math.PI * 2, s = i / nvH;
      const low = hairline(theta) + 0.0025 * fbm(theta * 2.5, 1, 3, 2, 17);
      const Y = lerp(low, Ytop, Math.pow(s, 0.9));
      cast(theta, Y, P); grad(P.x, P.y, P.z, N);
      const clump = 0.8 + 0.3 * Math.abs(fbm(theta * 5, Y * 14, 5, 2, 23)) * 2 * ss(0.1, 0.5, s);
      let th = T * ss(0, 0.3, s) * clump + 0.0006;
      if (style === 'long' && Y < 0) th += 0.01 * ss(0, -0.06, Y);
      P.addScaledVector(N, th);
      if (style === 'bun') { const d = Math.hypot(P.x, P.y - 0.118, P.z + 0.088); if (d < 0.05) P.addScaledVector(tmp.set(P.x, P.y - 0.118, P.z + 0.088).normalize(), 0.03 * ss(0.05, 0.015, d)); }
      const k = 0.75 + 0.5 * clump * 0.5;
      P.multiplyScalar(hk).add(origin);
      g.vert(P, sk, theta * 0.09 * hk, Y * hk, MAT.hair, [hc[0] * k, hc[1] * k, hc[2] * k, lerp(0.5, 1, s)]); lipSide.push(0); lidW.push(0);
    }
    for (let i = 0; i < nvH; i++) for (let j = 0; j < nuH; j++) { const a = hb + i * (nuH + 1) + j; g.quad(a, a + 1, a + nuH + 2, a + nuH + 1); }
    g.smooth(m0);
  }

  // ---- expression: displacement fields about the landmarks
  const nV = g.verts, morphs = MORPHS.map(() => new Float32Array(nV * 3));
  const G = (d: number, s: number) => Math.exp(-(d * d) / (s * s));
  const hp = new Vector3(), dl = new Vector3();
  for (let v = base; v < headVerts; v++) {
    if (g.mat[v] !== MAT.face) continue;
    pos(v, hp);
    const x = hp.x, y = hp.y, z = hp.z, ax = Math.abs(x), sg = Math.sign(x) || 1;
    // past the corners the two copies of the cut row must move as one, or the cheek tears
    const ls = lipSide[v - base] * ss(mwCol * 0.99, mwCol * 0.7, ax);
    if (z < 0.0) continue;
    const front = ss(0.0, 0.03, z);
    const corner = G(ax - mw, 0.011) * G(y - yM, 0.013) * front, lip = G(x, 1.5 * mw) * G(y - yM, 0.016) * front;
    const mid = G(x, 0.9 * mw), up = ls > 0 ? G(y - yM, 0.012) * mid * front * ls : 0, lo = ls < 0 ? G(y - yM, 0.013) * mid * front * -ls : 0;
    const cheek = G(ax - 0.04, 0.02) * G(y - 0.012, 0.02) * front, brow = G(ax - 0.032, 0.028) * G(y - yBrow, 0.014) * front;
    const browIn = G(ax - 0.014, 0.014) * G(y - yBrow, 0.013) * front;
    const sq = lidW[v - base] > 0 ? 0 : G(ax - ex, 0.02) * G(y - (ey - 0.011), 0.011) * ss(ey + 0.002, ey - 0.003, y) * front;
    const set = (name: MorphName, dx: number, dy: number, dz: number) => { const m = morphs[MORPHS.indexOf(name)]; m[v * 3] = dx * hk; m[v * 3 + 1] = dy * hk; m[v * 3 + 2] = dz * hk; };
    set('wide', sg * 0.0045 * corner + x * 0.07 * lip, 0, -0.0035 * corner);
    set('pucker', -x * 0.34 * lip, ls * 0.0006 * lip, 0.0055 * lip * (1 - 0.5 * corner));
    set('funnel', -x * 0.16 * lip, ls * 0.002 * (up + lo), 0.0042 * lip);
    set('upperUp', 0, 0.0042 * up, 0.0006 * up);
    set('lowerDown', 0, -0.0046 * lo, 0.001 * lo);
    const pr = G(x, 1.1 * mw) * G(y - yM, 0.008) * front;
    set('press', 0, -ls * 0.0013 * pr, -0.0024 * pr);
    set('fv', 0, ls < 0 ? 0.0028 * lo : 0.0014 * up, ls < 0 ? -0.0042 * lo : 0);
    for (const [nm, s] of [['smileL', 1], ['smileR', -1]] as const) if (sg === s) set(nm, sg * 0.0058 * corner, 0.0052 * corner + 0.0026 * cheek, -0.003 * corner + 0.002 * cheek);
    for (const [nm, s] of [['frownL', 1], ['frownR', -1]] as const) if (sg === s) set(nm, sg * 0.001 * corner, -0.0046 * corner, 0);
    for (const [nm, s] of [['browUpL', 1], ['browUpR', -1]] as const) if (sg === s) set(nm, 0, 0.0056 * brow, -0.0006 * brow);
    for (const [nm, s] of [['browDownL', 1], ['browDownR', -1]] as const) if (sg === s) set(nm, -sg * 0.0026 * brow * ss(0.04, 0.012, ax), -0.0036 * brow, 0.0012 * brow);
    set('browInnerUp', 0, 0.0046 * browIn, 0);
    for (const [nm, s] of [['squintL', 1], ['squintR', -1]] as const) if (sg === s) set(nm, 0, 0.003 * sq + 0.0012 * cheek, 0.0008 * cheek);
    const puff = G(ax - 0.038, 0.022) * G(y + 0.012, 0.022) * front;
    set('cheekPuff', sg * 0.004 * puff, 0, 0.004 * puff);
    const sw = G(x, 0.02) * G(y + 0.09, 0.018);
    set('swallow', 0, 0.007 * sw, 0.001 * sw);
  }
  void dl;
  // normals for each shape: the difference a re-smoothed mesh makes
  let morphNormals: Float32Array[] | null = null;
  if (opts.normals !== false) {
    const rest = smoothNormals(g, base, headVerts, null);
    morphNormals = morphs.map((m) => { const n = smoothNormals(g, base, headVerts, m); for (let k = 0; k < n.length; k++) n[k] -= rest[k]; return n; });
  }

  const edge = (i: number, j0: number, j1: number) => { const out: number[][] = []; for (let j = j0; j <= j1; j++) { pos(at(i, j), hp); out.push([hp.x, hp.y, hp.z]); } return out; };
  const marks: HeadMarks = {
    hk, origin, ex, ey, ez, R, yM, zL, mw, yBrow,
    lidClose: Math.asin(clamp(hU / (R + 0.0013), 0, 0.95)) + Math.asin(clamp(hL / (R + 0.0013), 0, 0.95)) + 0.06,
    lidUp: edge(eyeRow + 1, jIn, jOut), lidLow: edge(eyeRow, jIn, jOut), lipLine: edge(mouthRow, nu - jM, jM),
    sdf,
    uvOf: (x, y) => { let z = 0.16; for (let i = 0; i < 40; i++) { const d = sdf(x, y, z); if (d < 5e-5) break; z -= d * 0.9; } return [uvU(Math.atan2(x, z - ZC)), uvV(y)]; },
    uvAt: (x, y, z) => [uvU(Math.atan2(x, z - ZC)), uvV(y)],
    hairline,
  };
  void jawPivot;
  return { geo: g, morphs, morphNormals, marks, verts: nV };
}

/** Area-weighted normals of a vertex range, welded by rest position, with an optional offset on the positions. */
function smoothNormals(g: Geo, v0: number, v1: number, off: Float32Array | null): Float32Array {
  const P = g.pos, I = g.idx, n = g.verts, acc = new Float32Array(n * 3);
  const px = (v: number, k: number) => P[v * 3 + k] + (off ? off[v * 3 + k] : 0);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    if (a < v0 || a >= v1) continue;
    const ux = px(b, 0) - px(a, 0), uy = px(b, 1) - px(a, 1), uz = px(b, 2) - px(a, 2), vx = px(c, 0) - px(a, 0), vy = px(c, 1) - px(a, 1), vz = px(c, 2) - px(a, 2);
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) { acc[k * 3] += nx; acc[k * 3 + 1] += ny; acc[k * 3 + 2] += nz; }
  }
  const weld = new Map<string, number[]>();
  for (let v = v0; v < v1; v++) { const key = Math.round(P[v * 3] * 2e4) + ',' + Math.round(P[v * 3 + 1] * 2e4) + ',' + Math.round(P[v * 3 + 2] * 2e4); const l = weld.get(key); if (l) l.push(v); else weld.set(key, [v]); }
  for (const l of weld.values()) {
    let x = 0, y = 0, z = 0;
    for (const v of l) { x += acc[v * 3]; y += acc[v * 3 + 1]; z += acc[v * 3 + 2]; }
    const d = Math.hypot(x, y, z) || 1;
    for (const v of l) { acc[v * 3] = x / d; acc[v * 3 + 1] = y / d; acc[v * 3 + 2] = z / d; }
  }
  return acc;
}
