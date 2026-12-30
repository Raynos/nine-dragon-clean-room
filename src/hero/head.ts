// The head: sculpted as a signed distance field from the face numbers, then
// skinned with a grid cast onto it. The grid has a row along each eye and
// along the lips that is cut open, so lids close over real eyeballs and the
// mouth opens onto teeth. Expression is a set of morph targets written as
// small displacement fields around the face's own landmarks, so one face rig
// fits every head the numbers can make, young to old.
//
// Head space: metres for a head of scale 1, origin at the head bone, +Z the
// face, +X the person's left.
import { growHair, isCut, rootsOf, streetLock } from './cuts';
import { Vector3 } from 'three/webgpu';
import { Geo, MAT, Skin } from './geo';
import type { Few } from '../faces/few';
import type { Body } from './body';
import type { Outfit } from './garments';
import type { BodyParams } from './params';
import { arc, earOf, sectors } from './pinna';
import { clamp, fbm, lerp, rng, ss } from './rng';

/** How high a brow stands, from its end by the nose (t 0) to its tail (1). It is lowest by the nose and highest past its middle: one that is highest by the nose and falls
 *  outward looks sad on everybody. `tilt`, -1 to 1, lifts the tail */
export const browLine = (y: number, tilt: number) => (t: number): number => y + 0.0036 * Math.sin(Math.PI * Math.pow(t, 1.5)) + tilt * 0.0028 * (t - 0.4) - 0.0024 * (1 - t) ** 2 - 0.0002 * t * t;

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
  /** 0 a full head of hair .. 1 thin with age: the scalp shows through. */
  thin: number;
}
/** as a body wears it: of a move, x, y and z of every point, or only of those that go somewhere */
export type HeadWorn = Omit<HeadBuild, 'morphs' | 'morphNormals'> & { morphs: readonly (Float32Array | Few)[]; morphNormals: readonly (Float32Array | Few)[] | null };
export interface HeadBuild { geo: Geo; morphs: Float32Array[]; morphNormals: Float32Array[] | null; marks: HeadMarks; verts: number;
  /** The lids' shade on the eyes, for the close tiers: black, with its strength in the colour's alpha. Draw it see-through. */
  shade: Geo | null }

const ZC = -0.004, YC = 0.08, CAP = 0.1;
const UVK = 3, Y0 = -0.142, Y1 = YC + CAP * Math.PI / 2 + 0.004;
export const uvU = (theta: number) => { const a = Math.abs(theta) / Math.PI; return 0.5 + 0.5 * Math.sign(theta) * (UVK * a) / (1 + (UVK - 1) * a); };
const uvV = (Y: number) => (Y - Y0) / (Y1 - Y0);
/** The angle round the head a face-texture column shows, and the height a row shows (rows above the crown line are arc). */
export const thetaOfU = (u: number) => { const w = Math.abs(2 * u - 1), a = w / (UVK - (UVK - 1) * w); return Math.sign(2 * u - 1) * a * Math.PI; };
export const heightOfV = (v: number) => Y0 + v * (Y1 - Y0);
/** The face texture coordinate of a point already on the skin: the same for every head. */
export const uvAtSkin = (x: number, y: number, z: number): [number, number] => [uvU(Math.atan2(x, z - ZC)), uvV(y)];

/** The sculpt, from the face numbers. */
function sculpt(p: BodyParams, ex: number, ey: number, ez: number, R: number, yM: number, zL: number, mw: number, courier = false) {
  const F = p.face, old = ss(45, 78, p.age), fat = F.fat + 0.25 * Math.max(0, p.build), jw = 1 + 0.085 * F.jawWidth, nl = F.noseLen, sexM = 1 - p.sex;
  const lipT = (1 + 0.28 * F.lips) * (1 - 0.3 * old);
  const lean = clamp(-fat, 0, 1), gauss = (dx: number, dy: number, dz: number) => Math.exp(-(dx * dx + dy * dy + dz * dz));
  return (x: number, y: number, z: number): number => {
    const ax = Math.abs(x);
    let d = ell(x, y, z, 0, 0.076, -0.006, 0.079, 0.088, 0.0985);                                   // cranium
    d = smin(d, ell(x, y, z, 0, 0.025, 0.03, 0.064 + 0.003 * fat, 0.06, 0.063), 0.026);
    // The mandible runs downhill from the ear. Its front is a broad mental
    // eminence with two corners, its back a much narrower angle under the masseter.
    const mandible = y + 0.32 * (z - 0.032);
    d = smin(d, ell(x, mandible, z, 0, -0.018, 0.032, (0.051 + 0.004 * fat) * jw, 0.039, 0.058), 0.021);
    d = smin(d, ell(x, y, z, 0, -0.043 - 0.0028 * F.chin, 0.061 + 0.002 * F.chin, 0.028 * jw, 0.0215 + 0.0016 * F.chin, 0.029), 0.018);
    d = smin(d, ell(ax, y, z, 0.043 * jw, -0.01, 0.008, 0.012, 0.028, 0.026), 0.016);
    const nk = 0.049 - 0.006 * p.sex + 0.004 * p.build + 0.003 * p.muscle;
    d = smin(d, cone(x, y, z, 0, -0.24, -0.036, 0, -0.022, -0.018, nk + 0.004, nk - 0.002), 0.022);             // neck
    // The pair of sternomastoid ridges angle in from behind the jaw
    // towards the collar bones. Keep the throat soft between them.
    if (y < -0.02 && y > -0.16) {
      const t = ss(-0.047, -0.136, y), angle = Math.atan2(ax, z + 0.024);
      const ridge = (angle - lerp(1.36, 0.41, t)) / 0.18;
      d -= (0.0025 + 0.0016 * p.muscle) * Math.exp(-ridge * ridge) * ss(-0.023, -0.062, y);
    }
    d = smin(d, sph(x, y, z, 0, -0.092, 0.026, 0.006 + 0.007 * sexM), 0.016);                         // larynx
    // the cheekbone: its front under the eye's outer half, and the arch that runs back from it to the ear, where a face is widest
    d = smin(d, ell(ax, y, z, 0.038 + 0.002 * F.cheek, 0.026, 0.055, 0.02, 0.023, 0.021 + 0.002 * F.cheek), 0.018);
    d = smin(d, cone(ax, y, z, 0.047, 0.029, 0.042, 0.059, 0.035, 0.009, 0.01 + 0.001 * F.cheek, 0.009), 0.02);
    d = smin(d, ell(ax, y, z, 0.031, 0.001 - 0.011 * old, 0.049, 0.022 + 0.005 * fat, 0.036 + 0.003 * old, 0.025 + 0.004 * fat), 0.024);
    d = smin(d, cone(ax, y, z, 0.006, 0.0755, 0.083 - 0.003 * p.sex, 0.047, 0.0725, 0.068, 0.0125 + 0.0025 * F.brow - 0.002 * p.sex, 0.011 + 0.002 * F.brow), 0.014); // brow ridge
    d = smin(d, ell(x, y, z, 0, yM + 0.002, 0.066, 0.033, 0.03, 0.031), 0.02);                            // muzzle
    // eye sockets, then the lids as a shell on the eyeball
    d = smax(d, -ell(ax, y, z, ex - 0.001, ey - 0.001, ez + 0.023, 0.023, 0.015, 0.0235), 0.012);
    d = smin(d, sph(ax, y, z, ex, ey, ez, R + 0.0013), 0.005);
    d = smin(d, sph(ax, y, z, ex, ey - 0.012 - 0.002 * old, ez + 0.006, 0.006 + 0.004 * old), 0.012); // under-eye
    // nose
    d = smin(d, cone(x, y, z, 0, 0.064, 0.085 + 0.003 * F.noseBridge, 0, 0.021 - 0.0035 * nl, 0.100 + 0.003 * nl + 0.002 * F.noseBridge, 0.006, 0.0085), 0.014);
    d = smin(d, ell(x, y, z, 0, 0.014 - 0.003 * nl, 0.1028 + 0.004 * nl, 0.0095, 0.0105, 0.0115), 0.009);
    d = smin(d, ell(ax, y, z, 0.0117 + 0.0023 * F.noseWidth, 0.01 - 0.003 * nl, 0.096, 0.0065, 0.0069, 0.0086), 0.0085);
    d = smax(d, -ell(ax, y - 0.18 * (ax - 0.007), z, 0.0075 + 0.001 * F.noseWidth, 0.0023 - 0.003 * nl, 0.1035, 0.0044, 0.0028, 0.0041), 0.0035);
    // lips
    d = smin(d, ell(x, y, z, 0, yM + 0.0046 * lipT, zL - 0.0085, mw * 0.95, 0.0046 * lipT, 0.0085), 0.005);
    d = smin(d, ell(x, y, z, 0, yM - 0.0058 * lipT, zL - 0.0105, mw * 0.82, 0.0058 * lipT, 0.009), 0.005);
    d = smax(d, -sph(x, y, z, 0, yM + 0.0125, zL + 0.004, 0.0048), 0.006);                             // philtrum
    // ---- planes: what a lit face is read by. Each moves the skin in (+) or out (-) by a millimetre or two, broadly,
    // and only on the front of the head.
    const front = ss(0, 0.03, z);
    if (front > 0) {
      let m = 0;
      // the hollow under the cheekbone, running down toward the corner of the mouth: deep on a lean face
      m += (0.0005 + 0.0011 * lean) * gauss((ax - 0.05 + 0.45 * (y + 0.004)) / 0.016, (y + 0.004) / 0.022, (z - 0.05) / 0.03);
      // the cheekbone's own edge over it
      m -= 0.0006 * (0.6 + 0.4 * F.cheek) * gauss((ax - 0.05) / 0.017, (y - 0.033) / 0.012, (z - 0.05) / 0.022);
      // the temple
      m += 0.0016 * gauss((ax - 0.067) / 0.011, (y - 0.066) / 0.016, (z - 0.036) / 0.024);
      // the groove between the lower lip and the chin
      m += 0.002 * gauss(x / 0.015, (y - (yM - 0.0165)) / 0.005, (z - (zL - 0.01)) / 0.02);
      // the fold from the wing of the nose down past the corner of the mouth: faint on the young
      { const px = ax - 0.0185, py = y - 0.006, bx = 0.0135, by = -0.03, t = clamp((px * bx + py * by) / (bx * bx + by * by), 0, 1), dd = Math.hypot(px - bx * t, py - by * t);
        m += (0.0007 + 0.0012 * old + 0.0004 * Math.max(0, fat)) * Math.exp(-Math.pow(dd / 0.0055, 2)) * ss(0.055, 0.075, z); }
      // the corner between the bridge of the nose and the eye
      m += 0.0016 * gauss((ax - (ex - 0.013)) / 0.007, (y - (ey + 0.004)) / 0.009, (z - (ez + 0.014)) / 0.02);
      // the crease behind the wing of the nose
      m += 0.0011 * gauss((ax - (0.0205 + 0.0028 * F.noseWidth)) / 0.004, (y - (0.013 - 0.004 * nl)) / 0.006, (z - 0.091) / 0.006);
      // under the jaw's edge, so that the jaw throws a line on the neck
      m += 0.0018 * (0.4 + 0.6 * lean) * gauss((ax - 0.028) / 0.022, (y + 0.058) / 0.008, (z - 0.03) / 0.03);
      if (courier) {
        // The Courier's narrow nose turns a little to his left. Define
        // the bridge and the alar rim in profile, down to the philtrum.
        const bridge = x - .0012;
        m -= .0015 * gauss(bridge / .0056, (y - .035) / .022, (z - .101) / .014);
        m += .0011 * gauss((ax - .0096) / .0048, (y - .027) / .016, (z - .102) / .012);
        m -= .0014 * gauss((ax - .012) / .0059, (y - .009) / .0047, (z - .103) / .009);
        m -= .0007 * gauss((ax - .0047) / .0025, (y + .006) / .0068, (z - .098) / .007);
        // A softer return below the lid, then a stronger cheek plane
        // over the hollow between the zygomatic arch and the jaw.
        m -= .0019 * gauss((ax - .035) / .016, (y - .034) / .009, (z - .078) / .016);
        m += .0014 * gauss((ax - .047) / .012, (y + .002) / .017, (z - .062) / .018);
        m -= .0017 * gauss((ax - .049) / .018, (y + .029) / .014, (z - .033) / .021);
        m += .00075 * gauss((ax - .021) / .006, (y - yM + .002) / .005, (z - .092) / .008);
      }
      d += front * m;
    }
    // Recess the skull under the concha. Without this seat the cheek
    // occupies the inner bowl and hides its folds, especially in profile.
    if (ax > 0.047 && Math.abs(y - 0.038) < 0.022 && Math.abs(z + 0.009) < 0.018) {
      d += 0.0066 * ss(0.047, 0.06, ax) * Math.exp(-(((y - 0.038) / 0.0119) ** 2 + ((z + 0.009) / 0.0098) ** 2));
    }
    return d;
  };
}

/** Rows of the grid, bottom to top. Y is height below the crown line and height plus arc above it. */
function rowsFor(q: number, yM: number, ey: number) {
  const out: { Y: number; slit?: 'mouth' | 'eye'; side?: 1 | -1 }[] = [];
  const seg = (a: number, b: number, n: number, pw = 1) => { const m = Math.max(2, Math.round(n * q)); for (let i = 0; i < m; i++) out.push({ Y: lerp(a, b, Math.pow(i / m, pw)) }); };
  seg(-0.138, -0.084, 5); seg(-0.084, -0.037, q > 0.9 ? 12 : q > 0.6 ? 10 : 7); seg(-0.037, yM, 6, 0.75);
  out.push({ Y: yM, slit: 'mouth', side: -1 }, { Y: yM, slit: 'mouth', side: 1 });
  { const m = Math.max(3, Math.round(6 * q)); for (let i = 1; i <= m; i++) out.push({ Y: lerp(yM, yM + 0.02, Math.pow(i / m, 1.5)) }); }
  seg(yM + 0.025, 0.034, 7); seg(0.034, ey, 6, 0.7);
  out.push({ Y: ey, slit: 'eye', side: -1 }, { Y: ey, slit: 'eye', side: 1 });
  { const m = Math.max(4, Math.round(9 * q)); for (let i = 1; i <= m; i++) out.push({ Y: lerp(ey, YC, Math.pow(i / m, 1.6)) }); }
  { const m = Math.max(4, Math.round(9 * q)); for (let i = 1; i <= m; i++) out.push({ Y: YC + CAP * (Math.PI / 2) * (i / m) }); }
  return out;
}

export function buildHead(B: Body, opts: { normals?: boolean; hair?: Outfit['hair'] & { openTop?: boolean }; courier?: boolean; street?: boolean } = {}): HeadBuild {
  const p = B.p, F = p.face, rig = B.rig, id = rig.id, hk = rig.m.hk, q = B.q;
  const origin = rig.restPos[id.head].clone();
  const eyeW = rig.restPos[id.eyeL].clone().sub(origin).multiplyScalar(1 / hk);
  const ex = eyeW.x, ey = eyeW.y, ez = eyeW.z, R = 0.01248;
  const old = ss(45, 78, p.age);
  const yM = -0.0185 - 0.002 * F.noseLen, zL = 0.0995, mw = 0.0235 * (1 + 0.1 * F.mouthWidth);
  const yBrow = ey + 0.0185 - 0.0015 * F.brow - 0.002 * old;
  const sdf = sculpt(p, ex, ey, ez, R, yM, zL, mw, opts.courier);
  const g = new Geo(), tone = B.skinTone;

  /** Cast onto the sculpt: sideways from the axis below the crown line, from a point above it. */
  const cast = (theta: number, Y: number, out: Vector3) => {
    const s = Math.sin(theta), c = Math.cos(theta);
    let oy = Y, dx = s, dy = 0, dz = c;
    if (Y > YC) { const ph = (Y - YC) / CAP; oy = YC; dx = s * Math.cos(ph); dy = Math.sin(ph); dz = c * Math.cos(ph); }
    // Below the lip, look up under the chin. A horizontal ray misses the
    // underside of the jaw and leaves one stair-stepped row to span it.
    if (Y < -0.037 && c > 0.12) {
      const slope = 0.78 * ss(0.12, 0.92, c) * ss(-0.037, -0.079, Y) * ss(-0.133, -0.087, Y);
      const r = 1 / Math.hypot(1, slope);
      oy += 0.058 * slope; dx *= r; dz *= r; dy = -slope * r;
    }
    let t = 0.2;
    for (let i = 0; i < 48; i++) { const d = sdf(dx * t, oy + dy * t, ZC + dz * t); if (d < 4e-5) break; t -= d * 0.9; if (t < 0.01) { t = 0.01; break; } }
    return out.set(dx * t, oy + dy * t, ZC + dz * t);
  };
  const grad = (x: number, y: number, z: number, out: Vector3) => {
    const e = 0.0008;
    return out.set(sdf(x + e, y, z) - sdf(x - e, y, z), sdf(x, y + e, z) - sdf(x, y - e, z), sdf(x, y, z + e) - sdf(x, y, z - e)).normalize();
  };

  // ---- columns: dense on the face, sparse behind
  const fine = q >= 0.6, street = !fine && !!opts.street && !!opts.hair;
  const nu = Math.max(28, Math.round((q >= 0.6 ? 98 : 72) * q / 2) * 2) + (street ? 2 : 0);
  // Keep the same number of columns, but spend more of a small mesh on
  // the eyes and lips. The cranium behind the ear needs far fewer.
  // Put the corners on the same anatomical landmarks at every resolution.
  // Rounding a corner to a coarse longitude could move it by a centimetre,
  // smear the lid into the temple and uncover the orb during a blink.
  const thE = Math.atan2(ex, ez + R - ZC), half = 0.0143 * (1 + 0.067 * F.eyeSize);
  const thIn = Math.atan2(ex - half, ez + 0.005 - ZC), thOut = Math.atan2(ex + half, ez + 0.0047 - ZC);
  const aE = 0.5 * (thOut - thIn);
  // The street worker pins the face, then fits everything into its
  // usual budget. Give the lip bow two shoulders either side of the
  // philtrum and put a vertex over the pole of each eye.
  const innerCols = street ? 4 : q < 0.6 ? 2 : Math.round(5.7 * q);
  const lidCols = street ? 6 : q < 0.6 ? (q < 0.4 ? 4 : 5) : Math.round(10 * q);
  const jIn = nu / 2 + innerCols, jOut = jIn + lidCols;
  const thetaOf = (j: number) => {
    const k = Math.abs(j - nu / 2), side = Math.sign(j - nu / 2);
    if (k <= innerCols) return side * thIn * (k / innerCols);
    if (k <= innerCols + lidCols) return side * lerp(thIn, thOut, (k - innerCols) / lidCols);
    const u = (k - innerCols - lidCols) / (nu - jOut);
    return side * lerp(thOut, Math.PI, u * (0.49 + 0.51 * u));
  };
  const nearest = (theta: number) => { let b = 0, bd = 9; for (let j = 0; j <= nu; j++) { const d = Math.abs(thetaOf(j) - theta); if (d < bd) { bd = d; b = j; } } return b; };
  let jM = nearest(Math.atan2(mw, zL - 0.012 - ZC));
  if (jM - nu / 2 < 2) jM = nu / 2 + 2;
  const mwCol = Math.sin(thetaOf(jM)) * (zL - 0.012 - ZC) / Math.cos(thetaOf(jM)); // the half width the grid really has
  const young = ss(22, 12, p.age);
  const hU = 0.00614 * (1 + 0.122 * F.eyeSize + 0.06 * young) * (1 - 0.13 * old), hL = 0.00442 * (1 + 0.072 * F.eyeSize), bandU = 0.017, bandL = 0.012;
  /** Eye opening at a column: 0..1 across the eye, or -1 outside it. */
  const eyeT = (j: number) => { const jj = j > nu / 2 ? j : nu - j; return jj > jIn && jj < jOut ? (thetaOf(jj) - thIn) / (thOut - thIn) : -1; };
  const lidU = (t: number) => hU * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.91)), 0.79);
  const lidL = (t: number) => hL * Math.pow(Math.sin(Math.PI * Math.pow(t, 1.13)), 0.84);
  const tiltAt = (theta: number, Y: number) => F.eyeTilt * 0.0022 * clamp((Math.abs(theta) - thE) / aE, -1.6, 1.6) * Math.exp(-Math.pow((Y - ey) / 0.02, 2));

  const rows = rowsFor(q, yM, ey), nr = rows.length, w = nu + 1;
  const base = g.verts, P = new Vector3(), N = new Vector3(), sk = new Skin();
  // per vertex, for the rig: which side of the lips, how far above the lid edge it started, the eye opening there
  const lipSide: number[] = [], lidW: number[] = [];
  const mouthRow = rows.findIndex((r) => r.slit === 'mouth'), eyeRow = rows.findIndex((r) => r.slit === 'eye');
  const jawPivot = rig.restPos[id.jaw].clone().sub(origin).multiplyScalar(1 / hk);
  const lipCol = [tone[0] * 0.82, tone[1] * 0.56, tone[2] * 0.56];
  const pos = (v: number, out: Vector3) => out.set(g.pos[v * 3], g.pos[v * 3 + 1], g.pos[v * 3 + 2]).sub(origin).multiplyScalar(1 / hk);

  const weights = (x: number, y: number, z: number, i: number, j: number, lid: number, out: Skin) => {
    out.clear();
    const inMouth = j > nu - jM && j < jM, side = i <= mouthRow ? -1 : 1;
    // between the corners the cut is clean: lower lip with the jaw, upper lip with the skull. Outside them the
    // cheek shares the turn, half and half at the corner itself.
    const soft = ss(yM + 0.014, yM - 0.014, y);
    const join = inMouth ? ss(mwCol, mwCol * 0.43, Math.abs(x)) : 0;
    const below = lerp(soft, side < 0 ? 1 : 0, join);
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
      // A shallow Cupid's bow on the seam, carried by both lips.
      if (Math.abs(Y - yM) < 0.014 && Math.abs(theta) < 0.32) {
        const u = Math.abs(theta) / 0.25;
        // At street resolution the first sample is already a quarter
        // of the way to the corner. Let the seam leave the centre flat.
        const bow = street ? .00058 * ss(0, .46, u) * ss(.94, .46, u) :
          .00095 * Math.exp(-Math.pow((u - .35) / .24, 2)) - .00028 * Math.cos(4 * u);
        Y += bow * ss(1.19, .84, u) * ss(.014, 0, Math.abs(Y - yM));
      }
      cast(theta, Y, P);
      // Blended skinning moves points along chords. Where a point follows
      // only part of the lid's arc, roll the fold out over the cornea so a
      // full blink never leaves the pupil shining through the skin.
      if (lid > 0) {
        const dx = Math.abs(P.x) - ex, dy = P.y - ey;
        const fold = 4 * lid * (1 - lid), clearance = R + 0.0015 + fold * 0.00145;
        P.z = Math.max(P.z, ez + Math.sqrt(Math.max(0, clearance * clearance - dx * dx - dy * dy)));
        // The small roll above the lashes continues towards each corner,
        // then meets the depression at the crease of the upper lid.
        const d = P.y - ey - lidU(et);
        P.z += ss(0, 0.26, et) * ss(1, 0.8, et) * (0.00056 * Math.exp(-Math.pow((d - 0.0015) / 0.0015, 2)) -
          0.00038 * F.lidFold * Math.exp(-Math.pow((d - 0.0045) / 0.0013, 2)));
      }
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
      const throat = ss(-0.037, -0.075, y) * ss(0.051, 0.026, z) * ss(-0.064, -0.022, z);
      col[3] = lerp(0.6, 1, Math.pow(ao, 0.8)) * (1 - 0.48 * throat);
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
  const lash = [tone[0] * 0.21, tone[1] * 0.145, tone[2] * 0.127, 0.53], wet = [tone[0] * 0.66, tone[1] * 0.42, tone[2] * 0.4, 0.5], inner = [tone[0] * 0.5, tone[1] * 0.2, tone[2] * 0.2, 0.35];
  for (const sgn of [1, -1]) {
    const j0 = sgn > 0 ? jIn : nu - jOut, j1 = sgn > 0 ? jOut : nu - jIn;
    const toEye = (hp: Vector3, out: Vector3) => out.set(sgn * ex - hp.x, ey - hp.y, ez - hp.z).normalize().multiplyScalar(0.003);
    // (thinner than it is deep: the upper edge turned in by its full depth hung over the iris like a tired lid)
    rim(eyeRow + 1, j0, j1, (hp, out) => toEye(hp, out).multiplyScalar(0.48), lash, new Vector3(0, -1, 0.3));
    // (the lower lid's edge is thin: seen from below, a thick one is a pale bar under the eye)
    rim(eyeRow, j0, j1, (hp, out) => toEye(hp, out).multiplyScalar(0.45), wet, new Vector3(0, 1, 0.3));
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
  patch(8, 5, (u, v, o) => { const a = (u - 0.5) * 2, b = (v - 0.5) * 2; o.set(a * mw * 1.47, yM + b * 0.022, zL - 0.025 - 0.013 * Math.sqrt(Math.max(0, 1 - 0.5 * (a * a + b * b)))); },
    (u, v) => { const k = 1 - 0.8 * Math.sqrt(Math.max(0, 1 - 2 * ((u - 0.5) * (u - 0.5) + (v - 0.5) * (v - 0.5)))); return [0.05 * k + 0.008, 0.01 * k + 0.003, 0.01 * k + 0.003, 0]; }, mouthSkin, MAT.sole);
  // Each incisor has its own curvature and a short rounded contact. The
  // upper teeth descend behind the lower lip at rest. A tongue and the
  // dark arch behind them close the mouth in a three-quarter view.
  for (const upper of [true, false]) {
    const teeth = 6, steps = q >= 0.6 ? 6 : 3;
    const flank = (u: number) => Math.pow(Math.abs(Math.cos(Math.PI * teeth * u)), 6);
    patch(teeth * steps, 3, (u, v, o) => {
      const a = 2 * u - 1, b = flank(u), edge = 0.00042 * b + 0.001 * a * a;
      const h = upper ? lerp(-0.0046 + edge, 0.008, v) : lerp(-0.011, -0.0038 - edge, v);
      o.set(a * mw * (upper ? 0.95 : 0.86), yM + h, zL - (upper ? 0.008 : 0.014) - 0.014 * a * a - 0.00062 * b + 0.0005 * Math.sin(Math.PI * v));
    }, (u, v) => {
      const a = 2 * u - 1, k = (upper ? 0.49 : 0.31) * (1 - 0.86 * a * a) * (1 - 0.32 * flank(u)) * (upper ? 1 - v * 0.61 : 0.4 + v * 0.6);
      return [k, k * 0.865, k * 0.716, 0.69];
    }, (_y, o) => o.one(upper ? id.head : id.jaw), MAT.sole);
  }
  patch(6, 4, (u, v, o) => { const a = (u - 0.5) * 2; o.set(a * mw * 0.62 * (1 - 0.3 * v * v), yM - 0.0055 - 0.003 * a * a - 0.004 * (1 - v), zL - 0.045 + 0.034 * v - 0.004 * a * a); },
    (_u, v) => [0.3 * (0.3 + 0.7 * v), 0.085 * (0.3 + 0.7 * v), 0.085 * (0.3 + 0.7 * v), 0.15 * v], (_y, o) => o.one(id.jaw), MAT.sole);
  g.smooth(mouthIn);

  // ---- eyeballs: the pole looks forward; rings set pupil, iris, the dark ring round it and the white
  for (const sd of ['L', 'R'] as const) {
    const bone = id['eye' + sd], c = rig.restPos[bone], rr = R * hk;
    const rings = [0, 0.098, 0.185, 0.203, 0.28, 0.36, 0.451, 0.484, 0.517, 0.578, 0.74, 1.04, 1.5, 2.0], nuE = Math.max(10, Math.round(20 * q));
    const iris = [0.13 + 0.06 * (1 - p.skin), 0.064 + 0.04 * (1 - p.skin), 0.031];
    const ringCol = (a: number, k: number): number[] => {
      if (a <= 0.185) return [0.001, 0.001, 0.002, 1];
      // a brown eye at night is nearly black, with a little colour toward its rim
      if (a <= 0.451) { const t = (a - 0.20) / 0.251, s = 0.68 + 0.7 * ((k * 7919) % 5) / 5; return [iris[0] * (0.4 + 0.42 * t) * s, iris[1] * (0.32 + 0.38 * t) * s, iris[2] * (0.32 + 0.58 * t), 1]; }
      if (a <= 0.517) return [0.022, 0.013, 0.011, 1];
      // The sclera sits behind the lash line. A warm edge near the
      // canthi keeps it distinct from the smaller corneal reflection.
      const t = ss(0.57, 1.26, a);
      return [0.334 - 0.174 * t, 0.30 - 0.19 * t, 0.273 - 0.178 * t, 1];
    };
    sk.one(bone);
    const b0 = g.verts;
    rings.forEach((a) => {
      // Differentiate the corneal bulge. A triangle average would tip
      // both sides of the iris each time the angular spacing changes.
      const t = clamp((.56 - a) / .26, 0, 1), bulge = 1 + .045 * ss(.56, .3, a);
      const normal = a + Math.atan2(.045 * 6 * t * (1 - t), .26 * bulge);
      const sin = Math.sin(a), cos = Math.cos(a), radius = rr * bulge;
      for (let k = 0; k <= nuE; k++) {
        const ph = (k / nuE) * Math.PI * 2, x = Math.cos(ph), y = Math.sin(ph);
        P.set(sin * x * radius, sin * y * radius, cos * radius).add(c);
        const v = g.vert(P, sk, 0, 0, MAT.eye, ringCol(a, k), sin * x, sin * y);
        g.nrm[3*v] = Math.sin(normal) * x; g.nrm[3*v+1] = Math.sin(normal) * y; g.nrm[3*v+2] = Math.cos(normal);
        lipSide.push(0); lidW.push(0);
      }
    });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < nuE; k++) { const a = b0 + i * (nuE + 1) + k; g.quad(a, a + nuE + 1, a + nuE + 2, a + 1); }
  }
  // ---- ears: a dished shell standing off the skull, open to the front and side. Rings run from the bowl out to the
  // rolled rim, over it, and back to the head behind. Height off the ear's own plane makes the rim, the groove inside
  // it, the inner ridge, the bowl, the flap over the canal and the lobe.
  {
    const G1 = (x: number) => Math.exp(-x * x);
    const rho = q >= 0.6 ? [0, 0.14, 0.27, 0.38, 0.47, 0.55, 0.63, 0.71, 0.79, 0.86, 0.92, 0.97, 1] : street ? arc : [0, 0.27, 0.47, 0.63, 0.79, 0.92, 1];
    const nphi = street ? sectors : Math.max(10, Math.round(22 * q));
    const earCol = [tone[0], tone[1] * 0.87, tone[2] * 0.84];
    for (const sgn of [1, -1]) {
      const al = 0.44, C = new Vector3(sgn * 0.0777, 0.039, -0.009), U = new Vector3(0, Math.cos(0.22), -Math.sin(0.22));
      const Fw = new Vector3(sgn * Math.sin(al), 0, -Math.cos(al)); Fw.addScaledVector(U, -Fw.dot(U)).normalize();
      const ear = street ? earOf(p, sgn) : null;
      const Nr = ear?.normal ?? new Vector3().crossVectors(Fw, U).multiplyScalar(sgn).normalize();
      const m0 = g.mark();
      const at2 = (r: number, phi: number, dh: number, out: Vector3) => {
        const cs = Math.cos(phi), sn = Math.sin(phi);
        const lobe = ss(-0.55, -0.95, sn), rx = (cs > 0 ? 0.0174 : 0.0135) * (1 + 0.09 * sn) * (1 - 0.13 * lobe), ry = sn > 0 ? 0.031 : 0.029;
        const x = cs * rx * r - 0.001, y = sn * ry * r;
        const helix = ss(-0.8, -0.4, sn) * (1 - ss(0.25, 0.7, -cs) * ss(0.65, 0.05, sn));
        const anti = ss(-0.55, 0.05, cs * 0.8 + sn * 0.35) * ss(-0.85, -0.35, sn);
        const trag = ss(0.5, 0.9, -cs) * G1((sn + 0.12) / 0.42);
        let h = 0.0048 * helix * G1((r - 0.9) / 0.1) - 0.0027 * helix * G1((r - 0.7) / 0.09) + 0.0036 * anti * G1((r - 0.5) / 0.11)
          - 0.0066 * ss(0.44, 0, r) + 0.0054 * trag * G1((r - 0.62) / 0.2);
        const canal = G1((x + 0.003) / 0.0036) * G1((y + 0.0023) / 0.0045);
        h = lerp(h, 0.0038 * G1((r - 0.83) / 0.21), lobe * ss(0.3, 0.7, r)) - 0.0028 * canal;
        out.copy(C).addScaledVector(Fw, x).addScaledVector(U, y).addScaledVector(Nr, h + dh);
        return h - 0.007 * canal;
      };
      sk.one(id.head);
      const rows: [number, number][] = [...rho.map((r): [number, number] => [r, 0]), ...((q >= 0.6 ? [[1.0, -0.0024], [0.93, -0.0042], [0.8, -0.0058], [0.64, -0.0075], [0.5, -1]] : [[1.0, -0.0024], [0.8, -0.0058], [0.5, -1]]) as [number, number][])];
      g.grid(nphi, rows.length - 1, (i, j) => {
        const [r, dh] = rows[i], phi = (j / nphi) * Math.PI * 2;
        const inset = dh < -0.5 ? -0.008 : dh;
        const h = ear ? ear.place(P, i, j, inset) : at2(r, phi, inset, P);
        // the last ring is the root behind the ear: sink it into the head
        if (dh < -0.5) for (let k = 0; k < 24 && sdf(P.x, P.y, P.z) > -0.0015; k++) P.addScaledVector(Nr, -0.001);
        const deep = ss(0.002, -0.009, h) * (i < rho.length ? 1 : 0), back = i >= rho.length ? 0.6 : 1;
        const col = [earCol[0] * back * (1 - 0.58 * deep), earCol[1] * back * (1 - 0.79 * deep), earCol[2] * back * (1 - 0.74 * deep), lerp(1, 0.24, deep)];
        const u = Math.cos(phi) * r * 0.017 * hk, v = Math.sin(phi) * r * 0.031 * hk;
        P.multiplyScalar(hk).add(origin);
        lipSide.push(0); lidW.push(0);
        return g.vert(P, sk, u, v, MAT.face, col, 0.004, 0.004);
      }, sgn > 0);
      g.smooth(m0);
    }
  }

  // ---- what grows on a face and what wets it: these are strips the hair shader cuts into single hairs (uv1 as for the
  // locks of the head), and they ride the skin they stand on.
  let cardNo = 0;
  const follow = new Set<number>();
  // Upper lashes and a wet lower rim catch the light at speaking distance.
  // Street heads go through a fixed triangle cut, so they can afford
  // one row of moving eyebrows. Fighters on the same tier skip the cut.
  if (fine || street) {
    const E = new Vector3(), o = new Vector3(), d1 = new Vector3(), s1 = new Vector3(), s2 = new Vector3(), up = new Vector3(0, 1, 0), nn = new Vector3();
    const like = (v: number) => { sk.clear(); for (let k = 0; k < 4; k++) sk.add(g.si[v * 4 + k], g.sw[v * 4 + k]); };
    const put = (pt: Vector3, mat: number, col: number[], u1: number, v1: number, n: Vector3) => { tmp.copy(pt).multiplyScalar(hk).add(origin); const v = g.vert(tmp, sk, 0, 0, mat, col, u1, v1); g.setNormal(v, n); lipSide.push(0); lidW.push(0); return v; };
    const lashCol = [0.019, 0.014, 0.011, 0.83 - 0.3 * old], tear = [tone[0] * 0.88, tone[1] * 0.62, tone[2] * 0.57, 0.92];
    for (const sgn of [1, -1]) {
      const j0 = sgn > 0 ? jIn : nu - jOut, j1 = sgn > 0 ? jOut : nu - jIn;
      // lashes: out from the upper lid, then curling up; none at the corners
      cardNo += 4;
      let prev: number[] = [];
      for (let j = j0; j <= j1; j++) {
        const e = at(eyeRow + 1, j), t = (j - j0) / (j1 - j0), tt = sgn > 0 ? t : 1 - t; // tt: inner corner to outer
        pos(e, E); like(e);
        o.set(E.x - sgn * ex, E.y - ey, E.z - ez).normalize();
        const L = 0.0036 * Math.pow(Math.sin(Math.PI * Math.pow(tt, 0.8)), 0.6) * (0.65 + 0.55 * tt) * (1 + 0.33 * p.sex);
        d1.copy(o).addScaledVector(up, -0.2).normalize(); d1.x += sgn * 0.35 * (tt - 0.35); d1.normalize();
        s1.copy(E).addScaledVector(d1, L * 0.5);
        s2.copy(o).multiplyScalar(0.5).addScaledVector(up, 0.9).normalize().multiplyScalar(L * 0.55).add(s1);
        E.addScaledVector(o, -0.0004);
        nn.set(0, 0.6, 0.8);
        const u1 = cardNo + 0.25 + 2.5 * t;
        const cur = [put(E, MAT.hair, lashCol, u1, 0, nn), put(s1, MAT.hair, lashCol, u1, 0.5, nn), put(s2, MAT.hair, lashCol, u1, 1, nn)];
        if (prev.length) for (let k = 0; k < 2; k++) g.quad(prev[k + 1], cur[k + 1], cur[k], prev[k]);
        prev = cur;
      }
      // the wet line where the lower lid meets the eye
      prev = [];
      for (let j = j0; j <= j1; j++) {
        const e = at(eyeRow, j);
        pos(e, E); like(e);
        o.set(sgn * ex - E.x, ey - E.y, ez - E.z).normalize();
        s1.copy(E).addScaledVector(o, 0.00035); s1.y += 0.00018;
        s2.set(E.x - sgn * ex, E.y - ey + 0.00041, E.z - ez).normalize().multiplyScalar(R + 0.00032); s2.x += sgn * ex; s2.y += ey; s2.z += ez;
        // A fine rim of warm skin, following the curve of the eyeball.
        // A shared upward normal would reflect a light along the entire lid.
        nn.set((E.x - sgn * ex) / R * 0.55, 0.31, 0.93).normalize();
        const cur = [put(s1, MAT.skin, tear, 0.004, 0.004, nn), put(s2, MAT.skin, tear, 0.004, 0.004, nn)];
        if (prev.length) g.quad(prev[0], cur[0], cur[1], prev[1]);
        prev = cur;
      }
    }
    // brows: three thin rows of hairs lying up and out along the ridge, each thick only in its middle, so that the skin
    // and the painted hairs under them show through at the head and the tail: a brow, not a stroke. They move with the
    // brow's own shapes.
    if (opts.hair) {
      const hc = opts.hair.col, heavy = 0.75 + 0.3 * F.brow + 0.3 * (1 - p.sex) - 0.25 * old, bc = [Math.min(0.072, hc[0] * 0.74) + tone[0] * 0.093, Math.min(0.059, hc[1] * 0.68) + tone[1] * 0.083, Math.min(0.049, hc[2] * 0.63) + tone[2] * 0.072], full = (0.46 - 0.14 * old) * (0.7 + 0.3 * Math.min(1, heavy));
      const browY = browLine(yBrow, F.browTilt);
      const onSkin = (x: number, y: number, lift: number, out: Vector3) => { let z = 0.16; for (let i = 0; i < 40; i++) { const dd = sdf(x, y, z); if (dd < 5e-5) break; z -= dd * 0.9; } grad(x, y, z, nn); return out.set(x, y, z).addScaledVector(nn, lift); };
      sk.one(id.head);
      for (const sgn of [1, -1]) for (let row = street ? 1 : 0; row < (street ? 2 : 3); row++) {
        cardNo += 5;
        const n = street ? 8 : 12, units = 3.4;
        let prev: number[] = [];
        for (let i = 0; i <= n; i++) {
          const t = i / n, x = 0.0105 + 0.041 * t, th = (0.0046 - 0.0027 * t) * (0.6 + 0.4 * heavy), y0 = browY(t) - th * 0.59 + row * th * 0.4;
          // hairs stand nearly upright by the nose and lie over toward the temple
          const ang = 1.2 - 1.35 * t + (row - 1) * 0.18, len = (0.0041 - 0.0018 * t) * (0.8 + 0.3 * heavy) * (row === 1 ? 1 : 0.82);
          // how many of the strands are there: most a third of the way along, few by the nose and at the tail, thinning to their tips
          const along = 0.3 + 0.7 * Math.sin(Math.PI * Math.pow(t, 0.55)) * (row === 1 ? 1 : 0.75);
          const u1 = cardNo + (sgn > 0 ? t : 1 - t) * units;
          const cur: number[] = [];
          for (let k = 0; k <= 2; k++) {
            const f = k / 2;
            onSkin(sgn * (x + Math.cos(ang) * len * f), y0 + Math.sin(ang) * len * f, 0.0003 + 0.0011 * f, E);
            const v = put(E, MAT.hair, [bc[0], bc[1], bc[2], full * along * (1 - 0.3 * f)], u1, f, nn); follow.add(v); cur.push(v);
          }
          if (prev.length) for (let k = 0; k < 2; k++) sgn > 0 ? g.quad(prev[k], cur[k], cur[k + 1], prev[k + 1]) : g.quad(prev[k + 1], cur[k + 1], cur[k], prev[k]);
          prev = cur;
        }
      }
    }
  }
  const headVerts = g.verts;

  // ---- hair: a shell cast over the scalp, thin at the hairline
  const style = opts.hair?.style ?? 'bald', own = isCut(opts.hair?.cut) && style !== 'bald' ? opts.hair.cut : null, cut = own ? undefined : opts.hair?.cut as 'parted' | 'brushed' | undefined;
  const G = (d: number, s: number) => Math.exp(-(d * d) / (s * s));
  const hairline = (theta: number) => {
    if (own) return rootsOf(own, theta);
    const a = Math.abs(theta), rec = 0.012 * ss(40, 70, p.age) * (1 - p.sex);
    // long hair on a girl or woman falls in a fringe over the brow
    const fringe = style === 'long' ? 0.03 * p.sex * (1 - 0.35 * ss(0.35, 0.75, a)) : 0;
    const part = 0.0031 * Math.sin(5.6 * theta - 0.83) + 0.0019 * Math.sin(10.4 * theta + 1.4);
    const front = 0.134 + rec - fringe - 0.01 * Math.cos(Math.min(a, 0.9) * 1.7) + 0.01 * ss(0.45, 0.85, a) * (1 - p.sex * 0.6)
      + (part - 0.0045 * G(theta + 0.08, 0.17)) * ss(1.04, 0.72, a);
    const sweep = cut === 'parted' && style === 'short' ? 0.0063 * G(theta - 0.22, 0.48) + 0.0046 * G(theta + 0.67, 0.17) - 0.003 * G(theta + 0.39, 0.081) : 0;
    const pulled = opts.courier ? .016 * G(theta + .48, .33) + .009 * G(theta - .56, .22) + .003 * Math.sin(theta * 11 + .67) : 0;
    const root = front - (cropped ? 0.008 : 0.004) * G(theta - 0.19, 0.35) - sweep - pulled;
    const temple = root - (cut ? 0.032 : 0.024) * ss(0.68, 1.03, a) + 0.0022 * Math.sin(theta * 7);
    const side = lerp(temple, opts.courier ? .046 : cut ? 0.052 : style === 'long' ? 0.048 : 0.061, ss(cut ? 1 : 0.94, 1.22, a));
    const overEar = lerp(side, cut ? 0.086 : 0.071, ss(1.24, 1.46, a));
    return lerp(overEar, style === 'long' ? -0.1 : cut ? -0.018 : style === 'bun' ? -0.009 : -0.021, ss(1.75, 2.15, a));
  };
  // How thin the hair has grown: an old man's lets the scalp show.
  const thin = ss(62, 80, p.age) * (1 - p.sex);
  const cropped = style === 'short' && !cut && thin <= 0.5;
  const gathered = style === 'bun' || cropped;
  const cards = q >= 0.5 && !!opts.hair && style !== 'bald';
  if (own && opts.hair) growHair({ g, sk, name: own, col: opts.hair.col, hk, origin, head: id.head, neck: id.neck, q, seed: Math.round(p.height * 1000) + Math.round(p.age) * 131 + Math.round(p.skin * 97) + 7, grey: opts.hair.grey ?? 0, under: !!opts.hair.under, openTop: street && opts.hair.openTop, skin: street ? tone : undefined, cast, card: 64, street });
  if (opts.hair && !own && style !== 'bald' && !(cards && thin > 0.5)) {
    const m0 = g.mark(), hc = opts.hair.col, nuH = Math.max(20, Math.round((gathered ? 58 : 44) * q)), nvH = Math.max(8, Math.round(16 * q));
    // under cards the shell is only an undercoat, so no scalp shows between locks
    const T = cards ? (style === 'bun' ? 0.0037 : 0.003) : style === 'long' ? 0.012 : style === 'short' ? 0.0065 : 0.004, Ytop = YC + CAP * Math.PI / 2;
    sk.one(id.head);
    const hb = g.verts;
    for (let i = 0; i <= nvH; i++) for (let j = 0; j <= nuH; j++) {
      const azimuth = -Math.PI + (j / nuH) * Math.PI * 2, s = i / nvH;
      const theta = gathered ? azimuth + 0.14 * Math.sin(azimuth * 3) : azimuth;
      const low = hairline(theta) + 0.0015 * fbm(theta * 3.8, 1, 3, 2, 17) + (cards ? 0.0008 * ss(2.4, 1.6, Math.abs(theta)) : 0);
      const Y = lerp(low, Ytop, Math.pow(s, 0.9));
      cast(theta, Y, P); grad(P.x, P.y, P.z, N);
      const ridge = Math.sin(19 * theta + 2.9 * Math.sin(Y * 22.3 + theta * 1.16));
      const clump = 0.77 + 0.21 * ridge + 0.54 * Math.abs(fbm(theta * 5, Y * 14, 5, 2, 23)) * ss(0.1, 0.5, s);
      let th = T * ss(0, 0.31, s) * clump + 0.0015;
      if (gathered) {
        th += 0.0049 * G(Math.abs(theta) - 1.34, 0.31) * ss(0.6, 0.16, s);
        if (cropped) th += (0.006 + 0.009 * G(theta - 0.32, 0.74)) * clump * ss(0, 0.36, s);
      } else if (cut) {
        const front = G(theta - 0.14, 0.97) * ss(0, 0.28, s) * ss(1, 0.65, s);
        th += (cut === 'parted' ? 0.0115 : 0.005) * clump * front;
        if (cut === 'parted') th += G(theta - 0.22, 0.66) * 0.005 * ss(0.11, 0.57, s) * ss(0.98, 0.74, s);
      }
      if (style === 'long' && Y < 0 && !cards) th += 0.01 * ss(0, -0.06, Y);
      P.addScaledVector(N, th);
      if (style === 'bun') {
        const d = Math.hypot(P.x, P.y - 0.109, P.z + 0.093);
        P.addScaledVector(N, (opts.courier ? 0.033 : 0.014) * ss(0.052, 0.019, d));
      }
      const k = (0.42 + clump * 0.62) * (cards ? 0.83 : 1) * lerp(0.44, 1, ss(0, 0.32, s));
      // The short fibres at the roots travel up from the hairline. The
      // second UV pair carries the distance from the edge in metres.
      const comb = (style === 'bun' ? Math.sin(theta) * 0.32 : cut === 'parted' ? (theta < -0.42 ? 0.22 : -0.32) : -0.17);
      let u = (theta + comb * ss(0, 0.72, s)) * 0.09 * hk;
      if (gathered) {
        // Project around the axis towards the knot. Strands reaching back
        // from the temples follow the same flow as the locks above them.
        const up = (P.y - 0.067) * (cropped ? 0.37 : 0.84) + (P.z + 0.006) * (cropped ? 0.93 : 0.54);
        u = (Math.atan2(P.x, up) + Math.sin(theta * 3 + Y * 12) * 0.035) * 0.108 * hk;
      }
      P.multiplyScalar(hk).add(origin);
      g.vert(P, sk, u, Y * hk, MAT.hair, [hc[0] * k, hc[1] * k, hc[2] * k, lerp(0.78, 1, s)], -1, Y - low); lipSide.push(0); lidW.push(0);
    }
    for (let i = 0; i < nvH; i++) for (let j = 0; j < nuH; j++) { const a = hb + i * (nuH + 1) + j; g.quad(a, a + 1, a + nuH + 2, a + nuH + 1); }
    g.smooth(m0);
    // A gathered bun has a visible return beneath the knot. Model the
    // coils around that fastening instead of inflating the whole scalp.
    // A man or a girl has a smaller one, tied without a pin: a mere bulge of the scalp ended in a corner like an anvil. (The courier's is under his hat)
    const pinned = p.sex > 0.5 && p.age > 29, size = pinned ? 1 : 0.68;
    if (style === 'bun' && !opts.courier) {
      const turns = q < 0.6 ? (pinned ? 10 : 7) : Math.round((pinned ? 24 : 18) * q), loops = q < 0.6 ? (pinned ? 6 : 3) : Math.round((pinned ? 13 : 9) * q);
      const knot = g.mark(), spin = 0.27 * Math.sin(2.35 * p.age);
      g.grid(turns, loops, (i,j) => {
        const a = j / turns * Math.PI * 2;
        const b = -Math.PI / 2 + i / loops * Math.PI;
        const coil = Math.sin(4 * a + 2.2 * b + spin);
        const r = Math.cos(b) * (0.034 + 0.0026 * coil) * size;
        P.set(r * Math.sin(a), 0.122 + size * (0.034 * Math.sin(b) + 0.005 * Math.sin(a) * Math.cos(b)), -0.114 + r * Math.cos(a) + 0.004 * Math.sin(b));
        P.multiplyScalar(hk).add(origin);
        const shade = (0.91 + 0.17 * coil) * (0.62 + 0.38 * ss(-1, 0.14, b));
        return g.vert(P, sk, (b + 0.46 * Math.sin(a)) * 0.044, a * 0.033, MAT.hair, [hc[0] * shade, hc[1] * shade, hc[2] * shade, 0.85], -1, 0.025);
      });
      g.smooth(knot);
      // Two bronze tips of the pin. The shaft crosses inside the coil.
      if (pinned) {
      const pin = g.mark();
      const rings = q < 0.6 ? [[-0.043,0.0001],[-0.039,0.0021],[0.041,0.0024],[0.049,0.0002]]
        : [[-0.044,0.0001],[-0.04,0.0022],[0.032,0.0023],[0.034,0.0038],[0.036,0.0024],[0.041,0.0025],[0.044,0.0047],[0.049,0.0037],[0.051,0.0002]];
      const facets = q < 0.6 ? 4 : 7;
      g.grid(facets, rings.length-1,(i,j)=>{
        const [x,radius] = rings[i], a = j/facets*Math.PI*2;
        P.set(x, 0.12 + 0.31*x + Math.cos(a)*radius, -0.111 + Math.sin(a)*radius).multiplyScalar(hk).add(origin);
        return g.vert(P,sk,x,a*radius,MAT.metal,[0.53,0.28,0.081,0.94]);
      });
      g.smooth(pin);
      }
    }
  }
  // ---- hair as locks: cards laid like roof tiles from the nape up, each a strip that follows the way the hair is
  // combed, lifts off the scalp and hangs when it is long. The shader cuts every card into strands of uneven length
  // (uv1: the card's number plus the place across it, and the place along it), so the hairline is ragged, not drawn.
  if (opts.hair && !own && style !== 'bald') {
    const hc = opts.hair.col, r = rng(Math.round(p.height * 1000) + Math.round(p.age) * 131 + Math.round(p.skin * 97) + 7);
    const Ytop = YC + CAP * Math.PI / 2, na = q >= 0.6 ? 2 : 1;
    const BUN = new Vector3(0, 0.109, -0.093), WHORL = new Vector3(0.012, 0.178, -0.05);
    const d = new Vector3(), n = new Vector3(), side = new Vector3(), tk = new Vector3(), pk = new Vector3(), vn = new Vector3();
    // Reserve 1..63 for lashes and brows. Their strips are continuous.
    cardNo = 64;
    sk.one(id.head);
    interface Lock { len: number; width: number; nseg: number; grav: number; lift0: number; lift1: number; flow: (pt: Vector3, out: Vector3, t: number) => void; shade: number; /** how full its strands are, 0 to 1 */ body?: number; swell?: number; silver?: number }
    const lock = (theta: number, Y: number, o: Lock) => {
      cast(theta, Y, P); grad(P.x, P.y, P.z, n);
      const pts: Vector3[] = [], nrm: Vector3[] = [], pt = P.clone().addScaledVector(n, -0.0006);
      for (let k = 0; k <= o.nseg; k++) {
        pts.push(pt.clone()); nrm.push(n.clone());
        if (k === o.nseg) break;
        o.flow(pt, d, k / o.nseg); d.addScaledVector(n, -d.dot(n)).normalize();
        const gk = o.grav * ss(0.1, 0.55, (k + 0.5) / o.nseg);
        d.multiplyScalar(1 - gk); d.y -= gk; d.normalize();
        pt.addScaledVector(d, o.len / o.nseg);
        const t = (k + 1) / o.nseg;
        const want = o.lift0 + o.lift1 * t + (o.swell ?? 0) * Math.sin(Math.PI * t);
        const dd = Math.min(sdf(pt.x, pt.y, pt.z), style === 'long' ? ell(Math.abs(pt.x), pt.y, pt.z, 0.083, 0.039, -0.014, 0.011, 0.034, 0.02) : 1);
        grad(pt.x, pt.y, pt.z, n);
        // out of the head always; back down onto it while the lock is still lying on the scalp
        pt.addScaledVector(n, dd < want ? Math.min(0.009, want - dd) : (want - dd) * 0.75 * (1 - gk));
        if (style !== 'long') pt.x = clamp(pt.x, -0.089, 0.089);
      }
      cardNo++;
      const b0 = g.verts, w = na + 1, tone = o.shade;
      for (let k = 0; k <= o.nseg; k++) {
        const t = k / o.nseg;
        tk.subVectors(pts[Math.min(o.nseg, k + 1)], pts[Math.max(0, k - 1)]).normalize();
        side.crossVectors(tk, nrm[k]).normalize();
        const spread = opts.courier ? .16 + .8 * ss(0, .39, t) : .48 + .48 * ss(0, .33, t);
        const wk = o.width * (street ? streetLock(t) : spread * (1 - .94 * ss(.45, 1, t)));
        const full = (o.body ?? 1) * (street ? ss(0, .47, t) : 1);
        for (let a = 0; a <= na; a++) {
          const x = a / na - 0.5;
          pk.copy(pts[k]).addScaledVector(side, x * wk).addScaledVector(nrm[k], (0.25 - x * x) * wk * 0.5);
          // Crop the short cuts behind the ear. Neither the silhouette nor
          // its dished cartilage is part of the head's distance field.
          if (cut) {
            const inset = ss(0.08, 0.064, pk.y) * ss(0.019, 0.011, pk.z) * ss(-0.049, -0.031, pk.z);
            pk.x *= 1 - inset * 0.24;
          }
          vn.copy(nrm[k]).addScaledVector(side, x * 0.66).normalize();
          pk.multiplyScalar(hk).add(origin);
          // darker at the root, where one lock shades the next
          const c = tone * lerp(0.35, 1.13, ss(0, 0.62, t)), grey = (o.silver ?? 0) * c * (0.31 + x * 0.4);
          const v = g.vert(pk, sk, cardNo * 0.37 + x * wk * hk, t * o.len * hk, MAT.hair, [hc[0] * c + grey, hc[1] * c + grey, hc[2] * c + grey * 1.07, full], cardNo + 0.03 + 0.94 * (x + 0.5), t);
          g.setNormal(v, vn); lipSide.push(0); lidW.push(0);
        }
      }
      for (let k = 0; k < o.nseg; k++) for (let a = 0; a < na; a++) { const v = b0 + k * w + a; g.quad(v, v + 1, v + w + 1, v + w); }
    };
    const old = thin > 0.5;
    const rowsH = Math.max(5, Math.round((gathered ? 10 : 13) * q)), per = (old ? 30 : 34) * q;
    for (let i = 0; cards && i < rowsH; i++) {
      const s0 = i / rowsH, count = Math.max(old ? 8 : 4, Math.round(per * (1 - 0.82 * s0)));
      for (let j = 0; j < count; j++) {
        const theta = -Math.PI + ((j + (i % 2) * 0.5 + (r() - 0.5) * 0.7) / count) * Math.PI * 2, a = Math.abs(theta);
        const s = Math.min(0.97, s0 + (r() - 0.2) * (0.8 / rowsH)), low = hairline(theta) + (i === 0 ? (r() - 0.5) * 0.006 : 0.002);
        const Y = lerp(low, Ytop, Math.pow(Math.max(0, s), 0.9));
        cast(theta, Y, P);
        const px0 = P.x, py0 = P.y, pz0 = P.z, sgn = Math.sign(px0) || 1, shade = 0.72 + 0.5 * r();
        const spacing = (2 * Math.PI * Math.max(0.02, Math.hypot(px0, pz0 - ZC))) / count;
        const width = Math.min(0.03, Math.max(0.01, spacing * 1.9));
        if (style === 'bun') {
          const dist = Math.hypot(px0 - BUN.x, py0 - BUN.y, pz0 - BUN.z);
          if (dist < 0.03 || (s < 0.25 && a > 1.03 && a < 1.76)) continue;
          lock(theta, Y, { len: clamp(dist * 0.82, 0.029, 0.093) * (0.85 + 0.3 * r()),
            width: width * (0.13 + 0.24 * r()), nseg: q >= 0.9 ? 5 : 3, grav: 0,
            lift0: 0.0016, lift1: 0.003 + 0.0017 * r(), shade: 0.77 * shade, body: 0.74,
            flow: (pt, out) => { out.subVectors(BUN, pt); } });
        } else if (style === 'long') {
          // a fringe to the brow in front; the rest falls from a parting to the jaw
          const fringe = a < 1.0 && py0 > 0.085 && pz0 > 0.02 && s < 0.5;
          if (fringe && cut === 'parted') {
            const side = px0 < -.021 ? -1 : 1;
            lock(theta, Y, {
              len: Math.min(.049 + .013 * r(), Math.max(.019, (py0 - yBrow - .002) * 1.22)), width: width * .91, nseg: 6, grav: .32, lift0: .0015, lift1: .004, swell: .004, shade,
              flow: (_pt, out, t) => out.set(side * (.92 - .53 * t), -.43 - .65 * t, .15 - .52 * t),
            });
          } else if (fringe) lock(theta, Y, { len: clamp((py0 - (yBrow + 0.001 + 0.016 * r() * r())) * (1.05 + 0.3 * r()), 0.02, 0.08), width: width * 0.8, nseg: 5, grav: 0.75, lift0: 0.002, lift1: 0.004 + 0.003 * r(), shade,
            flow: (pt, out) => { out.set(0.25 * Math.sign(pt.x) * ss(0.02, 0.06, Math.abs(pt.x)), -1, 0.55); } });
          else lock(theta, Y, { len: (py0 + 0.07 + 0.02 * r()) * 1.02 + 0.03 * ss(0.12, 0.17, py0), width, nseg: q >= 0.9 ? 7 : 5, grav: 0.8, lift0: 0.0025, lift1: 0.006 + 0.004 * r(), shade,
            flow: (pt, out) => { const top = ss(0.13, 0.17, pt.y); out.set(Math.sign(pt.x || sgn) * (0.9 * top + 0.08), -1, -0.12 * top); } });
        } else if (cut) {
          const top = ss(0.07, 0.135, py0), brow = ss(-0.02, 0.055, pz0), part = theta < -0.45 ? -1 : 1;
          const length = (0.013 + 0.012 * r()) + top * (0.022 + 0.018 * brow + 0.013 * r());
          const silver = cut === 'brushed' ? 0.073 * ss(0.055, 0.073, Math.abs(px0)) * Math.pow(r(), 2) : 0;
          const w = width * (0.66 + top * 0.24);
          lock(theta, Y, { len: length, width: w, nseg: q >= 0.6 ? 4 : 3, grav: 0.06, lift0: 0.0014, lift1: 0.002 + top * 0.004, shade, silver,
            swell: (cut === 'parted' ? 0.015 : 0.006) * top * (0.56 + 0.44 * brow),
            flow: (pt, out, t) => {
              if (cut === 'brushed') out.set(0.06 * Math.sign(pt.x) - 0.15 * top, -0.36 + 0.94 * top * brow, -1);
              else out.set(part * (brow * top * 0.89 + 0.075), -0.88 + 1.21 * top * (1 - t), -0.71 + top * (0.59 + 0.73 * brow));
            } });
        } else if (old || (p.age > 43 && !p.sex)) {
          // combed straight back, what is left of it
          // thin on top, still a fringe of it round the sides and the back
          const top = ss(0.25, 0.6, s) * ss(2.3, 1.2, a);
          if (r() < 0.22 * top) continue;
          // (longer over the crown, where one lock must lie over the next: a bent head shows the crown first)
          lock(theta, Y, { len: 0.034 + 0.026 * r() + 0.012 * (1 - top) + 0.022 * ss(0.5, 0.9, s), width: width * (0.9 + 0.25 * (1 - top)), nseg: 3, grav: 0, lift0: 0.0008, lift1: 0.0015 + 0.003 * r(), shade: 0.84 + 0.28 * r(), body: lerp(0.95, 0.66, top),
            flow: (pt, out) => { out.set(0.04 * Math.sign(pt.x), -0.45 - 0.4 * ss(0.035, 0.07, Math.abs(pt.x)), -1); } });
        } else {
          // short: grows out from the crown, swept to one side over the brow
          if ((s < 0.18 && a < 1.84) || (s < 0.36 && a < 0.8)) continue;
          lock(theta, Y, { len: 0.021 + 0.015 * r(), width: width * (0.12 + 0.15 * r()), nseg: 3, grav: 0.1,
            lift0: 0.0031, lift1: 0.004 + 0.004 * r(), shade: 0.88 * shade, body: 0.8,
            flow: (pt, out) => { out.subVectors(pt, WHORL); out.x += 0.6 * out.length() * ss(0.02, 0.07, pt.z); } });
        }
      }
    }
    // Keep a few separate temple wisps even on the small heads. On
    // foreground cuts the longer tufts follow the sweep across the part.
    const wisps = fine ? Math.round((cut ? 16 : 27) * q) : street ? 20 : q < .4 ? 11 : 8;
    for (let i = 0; i < wisps; i++) {
      const a = (i + r() * 0.56) / wisps, theta = -1.195 + 2.39 * a;
      const side = theta < -0.42 ? -1 : 1;
      const temple = ss(0.65, 1.06, Math.abs(theta));
      const stray = (cropped || cut === 'parted') && temple < 0.7;
      if (opts.courier && (temple > .24 || Math.abs(theta) > .18 && Math.abs(theta) < .86)) {
        // A few damp locks have slipped free of the knot beneath the hat.
        // Reuse the small root cards, sweeps and sideburns share this budget.
        const crest = G(theta + .41, .25) + .47 * G(theta - .57, .16), dir = Math.sign(theta);
        lock(theta, hairline(theta) + .003 + .006 * r(), {
          len: .025 + .024 * crest + .017 * temple + .006 * r(),
          width: .0068 + .0062 * r(), nseg: 4, grav: .15, lift0: .0019, lift1: .0016 + .003 * r(),
          swell: .0027 + .002 * crest, shade: .82 + .47 * r(), body: .95,
          flow: (_pt, out, t) => out.set(dir * (.76 * (1 - temple) - .61 * t), -.69 - t, .23 - temple * .28),
        });
        continue;
      }
      const pull = style === 'bun' || cut === 'brushed';
      const start = street ? (pull ? -.0015 : .012) : (pull ? -.006 : .009);
      lock(theta, hairline(theta) + start + r() * .004, {
        len: (stray ? 0.033 : 0.018) + r() * 0.014, width: street ? .00085 + .0016 * r() : (fine ? .002 : .006) + .005 * r(),
        nseg: q < 0.6 ? 2 : 4, grav: pull ? 0 : 0.23, lift0: 0.002, lift1: 0.0025 + r() * 0.003,
        swell: stray ? 0.011 : 0.003, shade: 0.78 + 0.53 * r(), body: 0.86,
        flow: (pt, out, t) => pull ? out.subVectors(BUN, pt) : out.set(side * ((1 - temple) * 0.84 + 0.09), -0.17 - t - 0.28 * temple, 0.43 - 0.72 * temple),
      });
    }
    // The front grows from a narrow off-centre part. A few groups of locks
    // break clear of the forehead. Short silver hairs frame the older cut.
    if (cut && q >= 0.6) {
      const count = Math.round((cut === 'parted' ? 44 : 30) * q);
      for (let i = 0; i < count; i++) {
        const parted = cut === 'parted', curtain = parted && style === 'long';
        // A few broad locks sit under the finer strays. Cluster the roots
        // into runs that share a bend and lie at different depths over the
        // temple. Keep the long side of the part clear of the eyebrows.
        const u = i / count, bunch = Math.floor(u * 9), loose = Math.sin(bunch * 7.47);
        const theta = parted ? -0.835 + (bunch + (u * 9 - bunch) * 0.78) * 0.166 : (i % 2 ? 1 : -1) * (0.9 + 0.45 * r());
        const Y = hairline(theta) + (parted ? 0.007 + loose * 0.004 + r() * 0.008 : 0.004 + r() * 0.03);
        const side = theta < -0.42 ? -1 : 1;
        lock(theta, Y, {
          len: curtain ? 0.031 + r() * 0.014 : parted ? 0.042 + r() * 0.016 - loose * 0.0035 : 0.025 + 0.015 * r(),
          width: curtain ? 0.003 + 0.0045 * r() : parted ? 0.0086 + 0.0085 * r() : 0.002 + 0.004 * r(), nseg: parted ? 7 : 4,
          grav: curtain ? 0.145 : parted ? 0.26 : 0, lift0: 0.001, lift1: parted ? 0.006 + 0.003 * r() : 0.002,
          swell: curtain ? 0.008 + r() * 0.004 : parted ? 0.014 + r() * 0.004 + loose * 0.003 : 0.004,
          shade: 0.7 + 0.62 * r(), body: (parted && !curtain ? 0.83 : 0.59) + 0.34 * r(), silver: parted ? 0 : 0.086 * Math.pow(r(), 2),
          flow: (_p, v, t) => { if (parted) v.set(side * (0.97 - 0.39 * t + loose * 0.19), 0.29 - (1.24 - loose * 0.24) * t, 0.53); else v.set(side * 0.12, 0.54, -1); },
        });
      }
      for (let i = 0; i < Math.round(86 * q); i++) {
        const theta = -1.21 + r() * 2.42, parted = cut === 'parted';
        const a = theta < -0.42 ? -1 : 1, side = ss(0.7, 1.04, Math.abs(theta));
        lock(theta, hairline(theta) - 0.004 + 0.01 * r(), {
          len: 0.012 + 0.019 * r(), width: (parted ? 0.0024 : 0.001) + 0.002 * r(), nseg: 4,
          grav: 0.05, lift0: 0.0008, lift1: 0.0013 + 0.003 * r(), swell: 0.002 + 0.003 * r(),
          shade: 0.74 + 0.74 * r(), body: 0.81, silver: parted ? 0 : side * 0.18 * r(),
          flow: (_p, v, t) => v.set(a * 0.68, (parted ? 0.24 - t * 1.07 : 0.72) - 0.87 * side, (parted ? 0.74 : -1) - side),
        });
      }
    }
    // loose ends: a few thin locks that leave the mass, at the nape and the temples
    if (gathered && q >= 0.6) {
      // Fine roots turning into the swept hair across the temple.
      const count = Math.floor(28 * q);
      for (let i = 0; i < count; i++) {
        const sx = i % 2 ? -1 : 1, angle = sx * r() * 1.11;
        lock(angle, hairline(angle) + 0.006 * r() - 0.005, {
          len: 0.013 + r() * 0.019, width: 0.0012 + 0.0017 * r(), nseg: 2, grav: 0,
          lift0: 0.002, lift1: 0.0021, shade: 0.54 + r() * 0.48, body: 0.73,
          flow: (pt, out) => out.subVectors(cropped ? WHORL : BUN, pt),
        });
      }
    }
    const loose = !cards ? 0 : Math.round((style === 'bun' ? 10 : style === 'long' ? 10 : cut ? 0 : 6) * q);
    for (let i = 0; i < loose; i++) {
      const back = r() < 0.6, theta = back ? (r() < 0.5 ? -1 : 1) * (2.2 + r() * 0.9) : (r() < 0.5 ? -1 : 1) * (0.9 + r() * 0.5);
      lock(theta, hairline(theta) + 0.004 + 0.01 * r(), { len: 0.02 + 0.03 * r(), width: 0.0013 + 0.0018 * r(), nseg: 3, grav: 0.7, lift0: 0.0015, lift1: 0.004 + 0.006 * r(), shade: 0.8 + 0.4 * r(),
        flow: (pt, out) => { out.set(0.2 * Math.sign(pt.x), -1, back ? -0.3 : 0.25); } });
    }
  }

  // ---- expression: displacement fields about the landmarks
  const nV = g.verts, morphs = MORPHS.map(() => new Float32Array(nV * 3));
  const hp = new Vector3(), dl = new Vector3();
  for (let v = base; v < headVerts; v++) {
    if (g.mat[v] !== MAT.face && !follow.has(v)) continue;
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

  // ---- the shade the lids throw on the eye: a dark veil just off the ball, deepest under the upper lid and in the corners.
  // Its own mesh, because it is the one thing here that is seen through.
  let shade: Geo | null = null;
  if (fine) {
    shade = new Geo();
    const U = new Vector3(), L = new Vector3(), c = new Vector3(), a = new Vector3(), b = new Vector3(), ny = 5;
    for (const sgn of [1, -1]) {
      const j0 = sgn > 0 ? jIn : nu - jOut, j1 = sgn > 0 ? jOut : nu - jIn, b0 = shade.verts, w = j1 - j0 + 1;
      c.set(sgn * ex, ey, ez);
      for (let k = 0; k <= ny; k++) for (let j = j0; j <= j1; j++) {
        const t = k / ny, sx = (j - j0) / (j1 - j0), e = at(eyeRow + 1, j);
        pos(e, U); pos(at(eyeRow, j), L);
        a.subVectors(U, c).normalize(); b.subVectors(L, c).normalize();
        P.copy(a).lerp(b, t).normalize().multiplyScalar(R * 1.075).add(c).multiplyScalar(hk).add(origin);
        // the top of the veil comes down with the lid
        sk.clear(); for (let m = 0; m < 4; m++) sk.add(g.si[e * 4 + m], g.sw[e * 4 + m] * (rig.names[g.si[e * 4 + m]].startsWith('lid') ? Math.pow(1 - t, 1.5) : 1));
        sk.add(id.head, 1e-3 + t);
        const corner = Math.pow(Math.abs(2 * sx - 1), 3);
        shade.vert(P, sk, 0, 0, MAT.eye, [0.038, 0.015, 0.013, Math.min(0.80, 0.65 * Math.pow(1 - t, 2.22) + 0.16 * Math.pow(t, 4) + 0.43 * corner)]);
      }
      for (let k = 0; k < ny; k++) for (let j = 0; j < w - 1; j++) { const v = b0 + k * w + j; shade.quad(v, v + w, v + w + 1, v + 1); }
    }
    shade.smooth();
  }

  const edge = (i: number, j0: number, j1: number) => { const out: number[][] = []; for (let j = j0; j <= j1; j++) { pos(at(i, j), hp); out.push([hp.x, hp.y, hp.z]); } return out; };
  const marks: HeadMarks = {
    hk, origin, ex, ey, ez, R, yM, zL, mw, yBrow,
    lidClose: Math.asin(clamp(hU / (R + 0.0013), 0, 0.95)) + Math.asin(clamp(hL / (R + 0.0013), 0, 0.95)) + 0.06,
    lidUp: edge(eyeRow + 1, jIn, jOut), lidLow: edge(eyeRow, jIn, jOut), lipLine: edge(mouthRow, nu - jM, jM),
    sdf,
    uvOf: (x, y) => {
      // A brush can extend past the jaw. Stop at the meridian on a miss:
      // marching on into empty space would wrap that paint round the skull
      // and make the worker's interpolated UVs jump at the silhouette.
      let z = 0.16;
      for (let i = 0; i < 40 && z > ZC; i++) {
        const d = sdf(x, y, z);
        if (d < 5e-5) break;
        z -= d * 0.9;
      }
      return [uvU(Math.atan2(x, Math.max(0, z - ZC))), uvV(y)];
    },
    uvAt: uvAtSkin,
    hairline, thin,
  };
  void jawPivot;
  return { geo: g, morphs, morphNormals, marks, verts: nV, shade };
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
