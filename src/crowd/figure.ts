// The same person far off: drawn from the start for some six hundred triangles, and not what is left of a whole one. (What is thinned from
// twenty thousand to a few hundred has a splinter for a strap, trousers that come through the coat and half a neck.) One smooth shape for each
// thing that is seen from afar: shirt or coat, sleeves with arms and hands in them, legs from under the hem, shoes, neck, head, hair, hat.
import { greyTone } from '../hero/grey-hair';
import { Quaternion, Vector3 } from 'three';
import { makeBody } from '../hero/body';
import { ClothGeo } from '../hero/cloth';
import { ClothSim } from '../hero/clothsim';
import { beltY, coatRing, neckLine, type Wardrobe } from '../hero/garments';
import { Geo, MAT, Skin, type Ring } from '../hero/geo';
import { resolveParams } from '../hero/params';
import type { Rig } from '../hero/skeleton';
import { partsOf, reduced } from '../town/tailor';
import type { Wanted } from './cut';
import { shirtRing } from './near';

type RGB = readonly number[];
type Paint = (r: Ring, i: number, a: number, to: number[]) => void;
type Weigh = (r: Ring, i: number, a: number, p: Vector3, to: Skin) => void;
const ID = new Quaternion(), mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const paint = (c: RGB, k = 1): Paint => (_r, _i, _a, to) => { to[0] = c[0] * k; to[1] = c[1] * k; to[2] = c[2] * k; };
const one = (bone: number): Weigh => (_r, _i, _a, _p, to) => { to.one(bone); };

export function farFigure(rig: Rig, o: Wanted): ReturnType<typeof partsOf> {
  const B = makeBody(rig, resolveParams(o.params, o.seed), 0.5), g = new Geo(), out = o.outfit, W: Wardrobe = { B, gear: g, cloth: new ClothGeo(), sim: new ClothSim(), sheets: [], out }, M = rig.m, s = B.s, id = rig.id;
  const { coat } = out, { plain } = o, singlet = plain?.cut === 'singlet', yb = beltY(B), hem = plain ? yb - (plain.hem ?? 0.2) * s : coat.hem * s, tone = B.skinTone.map((c) => c * 0.8), top = neckLine(W);
  const trunk: Weigh = (_r, _i, _a, p, to) => B.torsoSkin(p, to);

  // shirt or coat, whole, from the hem to the neck
  const hip = M.hipY - 0.02 * s, at = (y: number): Ring => {
    if (plain) return shirtRing(W, hem, y);
    if (y >= hip) return coatRing(B, y, 0.012 * s);
    const r = coatRing(B, hip, 0.012 * s), k = ((hip - y) / Math.max(0.01, hip - hem)) * coat.flare * s;
    return { ...r, c: new Vector3(0, y, r.c.z), rx: r.rx + k, rz: r.rz + k, rzb: r.rzb! + k, v: y };
  };
  const apron = o.tied ? [0.6, 0.57, 0.5] : out.apron?.col, ys = [hem, hem + 0.028 * s, ...(hem < hip - 0.2 * s ? [mix(hem, hip, 0.5)] : []), Math.max(hip, hem + 0.06 * s), yb, B.chestY, M.shY - 0.03 * s, M.shY + 0.03 * s, top];
  g.tube(ys.map(at), 12, {
    mat: MAT.cloth, skin: trunk,
    col: (r, i, a, to) => { const c: RGB = apron && Math.cos(a) > 0.45 && r.c.y < B.chestY + 0.02 ? apron : o.skirted && r.c.y < yb - 0.01 * s ? out.trousers : i === 0 && !plain ? coat.trim : coat.col, k = i === 0 ? 0.8 : 1; to[0] = c[0] * k; to[1] = c[1] * k; to[2] = c[2] * k; },
  });
  if (coat.belt && !plain) g.tube([-0.03, 0.03].map((y) => coatRing(B, yb + y * s, 0.024 * s)), 10, { mat: MAT.leather, skin: trunk, col: paint(coat.belt) });
  // (under a short shirt the trousers' seat shows)
  if (hem > B.crotchY + 0.02 * s) g.tube([B.crotchY - 0.03 * s, hem + 0.03 * s].map((y): Ring => { const t = B.torso(Math.max(y, B.crotchY)); return { c: new Vector3(0, y, t.cz), q: ID, rx: t.w + 0.014 * s, rz: t.f + 0.014 * s, rzb: t.b + 0.014 * s, v: y }; }), 9, { mat: MAT.cloth, skin: trunk, cap0: true, col: paint(out.trousers) });
  // (and dark from below)
  const mouth = at(hem + 0.03 * s), dark = [0.02, 0.02, 0.022], middle = g.vert(mouth.c, new Skin().one(id.hips), 0, 0, MAT.cloth, dark), from = g.verts;
  for (let i = 0; i <= 10; i++) { const p = g.ringPoint(mouth, (i / 10) * Math.PI * 2, -0.01 * s, new Vector3()), sk = new Skin(); B.torsoSkin(p, sk); g.vert(p, sk, 0, 0, MAT.cloth, dark); }
  for (let i = 0; i < 10; i++) g.tri(middle, from + i + 1, from + i);

  for (const side of ['L', 'R'] as const) {
    const limb = (kind: 'arm' | 'leg'): Weigh => (r, _i, _a, _p, to) => B.limbSkin(kind, side, Math.max(0, r.s!), to), arm = (t: number, grow: number): Ring => ({ ...B.limbRing('arm', side, t, grow * s), s: t });
    const end = singlet ? 0 : plain ? plain.sleeve ?? 0.66 : Math.min(1.85, coat.sleeve), wide = plain ? 0.026 : 0.016;
    if (!singlet) g.tube([arm(-0.1, -0.03), arm(0.02, 0.008), ...(end > 1.1 ? [arm(0.55, wide * 0.8), arm(1, wide)] : [arm(end * 0.55, wide * 0.7)]), arm(end, wide)], 7, { mat: MAT.cloth, skin: limb('arm'), cap0: true, col: paint(coat.sleeves ?? coat.col, 0.97) });
    const bare = singlet ? [-0.24, 0, 0.5, 1, 1.45, 1.95] : end > 1.1 ? [end - 0.08, 1.97] : [end - 0.06, 1, 1.45, 1.95];
    g.tube(bare.map((t) => arm(t, t < -0.1 ? -0.012 : 0)), 6, { mat: MAT.skin, skin: limb('arm'), cap0: singlet, col: paint(tone) });
    // a hand, half closed
    const h = rig.restPos[id['hand' + side]], down = h.clone().sub(rig.restPos[id['fore' + side]]).normalize(), { q } = arm(1.95, 0);
    g.tube([[-0.01, 0.024, 0.02], [0.05, 0.036, 0.021], [0.1, 0.034, 0.024], [0.14, 0.016, 0.014]].map(([d, x, z]): Ring => ({ c: h.clone().addScaledVector(down, d * s), q, rx: x * s, rz: z * s, v: d })), 6, { mat: MAT.skin, skin: one(id['hand' + side]), cap1: true, col: paint(tone) });
    // a leg from under the hem, so that it can never come through it
    const thigh = rig.restPos[id['thigh' + side]].y, knee = rig.restPos[id['shin' + side]].y, start = Math.max(0.05, Math.min(0.92, (thigh - hem - 0.05 * s) / (thigh - knee))), foot = plain?.legs ?? (plain?.cut === 'blouse' ? 1.74 : 1.92);
    const leg = (t: number): Ring => { const r = B.limbRing('leg', side, t, 0.012 * s), w = plain ? mix(0.08, 0.075, t / 2) * s : 0; return { ...r, rx: Math.max(r.rx, w), rz: Math.max(r.rz, w * 1.05), s: t }; };
    if (foot > start) g.tube([start, ...[0.7, 1.02, 1.45].filter((t) => t > start + 0.1 && t < foot - 0.1), foot].map(leg), 8, { mat: MAT.cloth, skin: limb('leg'), col: (r, i, a, to) => paint(out.trousers, i === 0 ? 0.6 : 1)(r, i, a, to) });
    if (foot < 1.8) g.tube([Math.max(foot, start) - 0.03, ...[0.7, 1.02, 1.45].filter((t) => t > foot + 0.05), 1.96].map((t): Ring => ({ ...B.limbRing('leg', side, t, 0), s: t })), 6, { mat: MAT.skin, skin: limb('leg'), col: paint(tone) });
    // a shoe
    const a = rig.restPos[id['foot' + side]], sole = (y: number, x: number, back: number, ahead: number): Ring => ({ c: new Vector3(a.x, y, a.z + ((ahead - back) / 2) * s), q: ID, rx: x * s, rz: ((ahead + back) / 2) * s, n: 2.6, v: y });
    g.tube([sole(0.005 * s, 0.044, 0.07, 0.185), sole(0.055 * s, 0.042, 0.068, 0.165), sole(0.09 * s, 0.038, 0.06, 0.07), sole(a.y + 0.03 * s, 0.036, 0.045, 0.045)], 8, { mat: MAT.leather, skin: one(id['foot' + side]), cap1: true, col: paint(out.boots.col) });
  }

  // neck, head, nose
  const k = M.hk, tip = M.H + M.sole, z = rig.restPos[id.head].z + 0.01, neck = rig.restPos[id.neck], ring = (y: number, x: number, d: number, ahead: number): Ring => ({ c: new Vector3(0, tip - y * k, z + ahead * k), q: ID, rx: x * k, rz: d * k, v: y }), head = one(id.head);
  g.tube([{ ...ring(0, 0.056, 0.056, 0), c: new Vector3(0, neck.y - 0.05 * s, neck.z) }, ring(0.185, 0.05, 0.052, -0.012)], 7, { mat: MAT.skin, skin: (_r, i, _a, _p, to) => { to.one(i ? id.head : id.neck); }, col: paint(tone, 0.85) });
  g.tube([ring(0.232, 0.026, 0.024, 0.052), ring(0.205, 0.052, 0.062, 0.026), ring(0.155, 0.068, 0.083, 0.01), ring(0.1, 0.072, 0.09, 0.004), ring(0.045, 0.062, 0.078, 0), ring(0.008, 0.03, 0.04, -0.004)], 9, { mat: MAT.skin, skin: head, cap0: true, cap1: true, col: paint(tone) });
  g.tube([ring(0.15, 0.013, 0.02, 0.09), ring(0.112, 0.008, 0.008, 0.09)], 4, { mat: MAT.skin, skin: head, cap0: true, col: paint(tone, 0.95) });
  // (a face is told from the back of a head by its eyes, brows and mouth: a few flat marks, a hair's breadth off the skin)
  const onFace = (x: number, y: number): Vector3 => { const b = y < 0.155 ? mix(0.09, 0.083, (y - 0.1) / 0.055) : mix(0.083, 0.062, (y - 0.155) / 0.05), a = y < 0.155 ? mix(0.072, 0.068, (y - 0.1) / 0.055) : mix(0.068, 0.052, (y - 0.155) / 0.05), c = y < 0.155 ? mix(0.004, 0.01, (y - 0.1) / 0.055) : mix(0.01, 0.026, (y - 0.155) / 0.05); return new Vector3(x * k, tip - y * k, z + (c + b * Math.sqrt(1 - (x / a) ** 2) + 0.003) * k); };
  const mark = (x: number, y: number, w: number, h: number, c: RGB, slant = 0): void => { const sk = new Skin().one(id.head), v = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => g.vert(onFace(x + i * w, y + j * h + i * slant), sk, 0, 0, MAT.skin, [c[0], c[1], c[2]])); g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); };
  const deep = tone.map((c, i) => c * [0.3, 0.23, 0.22][i]), brow = (out.hair.style === 'bald' ? tone : out.hair.col).map((c) => c * 0.6);
  // (an eye is dark in the middle and skin at its rim: a shadow from far off, and no pair of dark glasses from near)
  const eye = (x: number, y: number, w: number, h: number): void => {
    const sk = new Skin().one(id.head), at = (i: number, j: number, c: readonly number[]): number => g.vert(onFace(x + i * w, y + j * h), sk, 0, 0, MAT.skin, [c[0], c[1], c[2]]), rim = tone.map((c, i) => c * [0.86, 0.8, 0.78][i]);
    const mid = at(0, 0, deep), v = [[-1, 0.1], [-0.5, 0.9], [0.5, 0.9], [1, 0.1], [0.5, -1], [-0.5, -1]].map(([i, j]) => at(i, j, rim)); for (let i = 0; i < 6; i++) g.tri(mid, v[i], v[(i + 1) % 6]);
  };
  for (const e of [-1, 1]) { eye(e * 0.031, 0.115, 0.024, 0.0165); mark(e * 0.032, 0.0975, 0.02, 0.0045, brow, -e * 0.002); }
  mark(0, 0.16, 0.017, 0.006, tone.map((c, i) => c * [0.5, 0.4, 0.38][i]));
  // (in two halves, or its middle lies inside the round of the chin)
  for (const e of [-1, 1]) mark(e * 0.0125, 0.186, 0.0125, 0.006, tone.map((c, i) => c * [0.42, 0.22, 0.2][i]));
  const { hair, hat, scarf, cap } = out;
  if (hair.style !== 'bald') {
    // (lower at the nape than over the brow)
    const low = hair.style === 'long' ? 0.27 : 0.165, c = greyTone(hair.col).map((v) => v * 0.8) as typeof hair.col, n = 10, m = 4;
    g.grid(n, m, (i, j) => {
      const a = (j / n) * Math.PI * 2, y0 = mix(low, 0.052, Math.max(0, Math.cos(a)) ** 0.7), y = mix(y0, -0.006, i / m), r = i === m ? 0.02 : i === m - 1 ? 0.06 : 0.078;
      return g.vert(new Vector3(Math.sin(a) * r * k, tip - y * k, z + (Math.cos(a) * r * 1.2 - 0.008) * k), new Skin().one(id.head), 0, 0, MAT.hair, c);
    });
    if (hair.style === 'bun') g.tube([ring(0.09, 0.012, 0.012, -0.115), ring(0.066, 0.036, 0.034, -0.115), ring(0.03, 0.034, 0.032, -0.112), ring(0.012, 0.012, 0.012, -0.108)], 6, { mat: MAT.hair, skin: head, cap0: true, cap1: true, col: paint(c) });
  }
  if (hat) {
    const r = (h: number, w: number): Ring => ({ c: new Vector3(0, tip - 0.035 + h, z), q: ID, rx: w, rz: w, v: h });
    g.tube([r(-0.004, 0.06), r(0, hat.radius), r(hat.height * 0.55, hat.radius * 0.42), r(hat.height, 0.01)], 12, { mat: MAT.straw, skin: head, col: (rr, i, a, to) => paint(hat.col, i === 0 ? 0.35 : i === 1 ? 0.85 : 1)(rr, i, a, to) });
  } else if (cap) g.tube([ring(0.07, 0.083, 0.102, -0.004), ring(0.02, 0.088, 0.106, -0.004), ring(-0.014, 0.07, 0.085, -0.004)], 10, { mat: MAT.wool, skin: head, cap1: true, col: (r, i, a, to) => paint(i ? cap.col : cap.band)(r, i, a, to) });
  if (scarf) g.tube([[-0.02, 0.062], [0.012, 0.09], [0.05, 0.07]].map(([y, w]): Ring => ({ c: new Vector3(0, neck.y + y * s, neck.z + 0.008), q: ID, rx: w * s, rz: w * 1.05 * s, v: y })), 8, { mat: MAT.wool, skin: one(id.neck), col: paint(scarf.col) });

  // one normal where two points lie on one another, or every tube has a hard line down its front
  const made = partsOf(g, reduced(rig.names)), { position: pos, normal: nrm } = made.parts, sum = new Map<string, [number, number, number]>(), key = (v: number): string => [0, 1, 2].map((e) => Math.round(pos[v * 3 + e] * 5e3)).join(' ');
  for (let v = 0; v < pos.length / 3; v++) { const w = key(v), n = sum.get(w) ?? [0, 0, 0]; for (let e = 0; e < 3; e++) n[e] += nrm[v * 3 + e]; sum.set(w, n); }
  for (let v = 0; v < pos.length / 3; v++) { const n = sum.get(key(v))!, l = Math.hypot(...n) || 1; for (let e = 0; e < 3; e++) nrm[v * 3 + e] = n[e] / l; }
  return made;
}
