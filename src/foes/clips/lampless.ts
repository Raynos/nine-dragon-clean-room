// The people of the cut-off streets, whom the company left without light: the dropper, the slinger, the lamp breaker. Nobody gave them anything to
// wear: patched work clothes, dark ones, and one thing each that is known in the dark. The dropper is small, close and hooded, copper wire in a coil
// across her back. The slinger has bare arms and a pale bag of bolts at the hip. The lamp breaker has a long loose coat and rags round his boots, so
// that he is not heard. And two who work with fire: the torch man in a leather apron with his bottle on his back, and the company's grenade man. For things.ts.
import type { GangRole } from '../../hero/gang';
import { band, JACKET, madeOf, overShoulder, singlet, trunkRing } from '../../hero/chest';
import { beltY, coatRing, type Outfit, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Ring, type Skin } from '../../hero/geo';
import { cord, laid, pad } from '../../hero/guard';
import type { CreateOptions } from '../../hero/hero';
import { basis } from '../../hero/skeleton';
import { Vector3 } from 'three/webgpu';
import { GUNNERS } from './crew';

type Body = GangRole & Pick<CreateOptions, 'fittings'>;
const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const INK: RGB = [0.014, 0.012, 0.012], COPPER = hex(0xb8693a), CANVAS = hex(0xb09c74), HIDE = hex(0x4a3222), RUBBED = hex(0x9b7550), PATCH = hex(0x7d6a4c), RAGS = hex(0x8b8069), BOTTLE = hex(0x8c3a26), STEEL = hex(0x9a9ea0), PITCH = hex(0x1d1b1b), TIN = hex(0xc23a22);
const trunk = (W: Wardrobe) => (p: Vector3, o: Skin): void => { W.B.torsoSkin(p, o); };
const base = { bracers: null, scarf: null, hat: null, sword: false, hook: false, held: null } as const;

/** a square of other cloth sewn over a hole */
function patch(W: Wardrobe, x: number, up: number, w: number, h: number, back = false): void {
  const s = W.B.s; pad(W.gear, laid(W).chest(x * s, beltY(W.B) + up * s, 0.006 * s, back), { w: w * s, h: h * s, n: 6, thick: 0.004 * s, mat: MAT.cloth, col: PATCH, skin: trunk(W), seg: 10 });
}
/** copper wire, three rings of it, over the right shoulder and under the left arm */
function wire(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m;
  for (const [d, r] of [[0, 0.0075], [0.017, 0.0065], [-0.016, 0.0065]] as const) {
    const pts: Vector3[] = [], n = 22, low = beltY(B) + 0.07 * s, high = M.shY + 0.006 * s;
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, y = low + (high - low) * (0.5 - 0.5 * Math.sin(a)), ring = coatRing(B, y); pts.push(g.ringPoint(ring, a, (0.017 + d * 0.3) * s, new Vector3()).add(new Vector3(0, d * s, 0))); }
    cord(g, pts, r * s, MAT.metal, COPPER, trunk(W), 5);
  }
}
/** a canvas bag at the left hip, on a strap over the right shoulder */
function bag(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, y = beltY(B) - 0.05 * s, { waist } = laid(W);
  // (from the bag up across the breast, over the right shoulder, and down across the back to it again)
  const over = overShoulder(B, -0.085, 0.3, 0.3, 0.03, 3), top = over[2].y, line = (back: boolean): Vector3[] => [0, 0.2, 0.4, 0.6, 0.8].map((u) => laid(W).chest((0.13 - 0.215 * u) * s, y + 0.03 * s + (top - y - 0.03 * s) * u, 0.026 * s, back)(0, 0, 0, new Vector3()));
  band(g, B, [...line(false), ...over.slice(2, -2), ...line(true).reverse()], 0.015, 0.005, 6, trunk(W), () => HIDE);
  pad(g, waist(1.15, y, 0.024 * s), { w: 0.07 * s, h: 0.066 * s, n: 4, thick: 0.05 * s, crown: 0.012 * s, bevel: 0.014 * s, mat: MAT.cloth, col: CANVAS, skin: trunk(W), seg: 14 });
  pad(g, waist(1.15, y + 0.036 * s, 0.076 * s), { w: 0.072 * s, h: 0.03 * s, n: 5, thick: 0.006 * s, mat: MAT.cloth, col: CANVAS.map((c) => c * 0.75) as RGB, skin: trunk(W), seg: 12 });
}
/** rags wound round both boots */
function rags(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s;
  for (const sd of ['L', 'R'] as const) { const m = g.mark(); g.tube([[1.5, 0.018], [1.51, 0.027], [1.6, 0.029], [1.7, 0.027], [1.8, 0.028], [1.88, 0.024], [1.89, 0.014]].map(([t, e]) => ({ ...B.limbRing('leg', sd, t, e * s), s: t })), 12, { mat: MAT.wool, skin: (r, _i, _a, _p, o) => { B.limbSkin('leg', sd, r.s!, o); }, disp: (r, _i, a) => 0.003 * s * Math.sin(r.s! * 60 + a), col: (r, _i, a, o) => { const k = 0.8 + 0.22 * Math.sin(r.s! * 60 + a); for (let j = 0; j < 3; j++) o[j] = RAGS[j] * k; } }); g.smooth(m); }
}
/** a bottle upright on his back in a leather cradle, its valve, and the hose that comes round his right side to the belt */
function bottle(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, mid = M.shY - 0.17 * s, back = coatRing(B, mid), R = 0.074, z = back.c.z - (back.rzb ?? back.rz) - (R + 0.022) * s, id = B.rig.id.chest, on = (_p: Vector3, o: Skin): void => { o.one(id); }, q = basis(new Vector3(0, 1, 0), new Vector3(0, 0, 1));
  const turned = (rows: readonly (readonly [number, number])[], col: RGB, mat: number, seg = 16): void => { const m = g.mark(); g.tube(rows.map(([y, r]): Ring => ({ c: new Vector3(0, mid + y * s, z), q, rx: r * s, rz: r * s, v: y })), seg, { mat, cap0: true, cap1: true, skin: (_r, _i, _a, p, o) => on(p, o), col: (_r, _i, _a, o) => { for (let j = 0; j < 3; j++) o[j] = col[j]; } }); g.smooth(m); };
  turned([[-0.215, 0.06], [-0.2, R], [0.12, R], [0.155, R * 0.86], [0.178, R * 0.5], [0.185, 0.024]], BOTTLE, MAT.shell); turned([[0.18, 0.02], [0.22, 0.02], [0.222, 0.03], [0.236, 0.03], [0.238, 0.012]], STEEL, MAT.metal, 10);
  for (const y of [-0.13, 0.06]) turned([[y - 0.014, R + 0.001], [y - 0.013, R + 0.005], [y + 0.013, R + 0.005], [y + 0.014, R + 0.001]], HIDE, MAT.leather);
  pad(g, laid(W).chest(0, mid, 0.008 * s, true, 0.8), { w: 0.09 * s, h: 0.17 * s, n: 5, thick: 0.018 * s, mat: MAT.leather, col: HIDE, edge: RUBBED, skin: on, seg: 12 });
  // (they carry the bottle, and lie over the apron's own, which sink into the shoulder)
  for (const x of [-0.124, 0.124]) band(g, B, overShoulder(B, x, 0.17, 0.16, 0.026, 7), 0.021, 0.007, 6, trunk(W), () => HIDE);
  const hip = laid(W).waist(-1.2, beltY(B) - 0.01 * s, 0.03 * s)(0, 0, 0, new Vector3()), side = coatRing(B, mid - 0.1 * s), pts = [new Vector3(0, mid + 0.21 * s, z), new Vector3(-0.07 * s, mid + 0.2 * s, z), new Vector3(-0.115 * s, mid + 0.08 * s, z + 0.01 * s), new Vector3(-(side.rx + 0.035 * s), mid - 0.1 * s, back.c.z - 0.05 * s), hip];
  cord(g, pts, 0.0105 * s, MAT.leather, PITCH, trunk(W), 7);
}
/** four red tins across his belly, in loops: the fifth is in his hand */
function tins(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, { waist } = laid(W);
  for (const a of [-0.75, -0.27, 0.27, 0.75]) { const on = waist(a, beltY(B) + 0.035 * s, 0.03 * s), at = (up: number): Vector3 => on(0, up * s, 0.022 * s, new Vector3()); cord(g, [at(-0.045), at(0.04)], 0.0255 * s, MAT.shell, TIN, trunk(W), 10); cord(g, [at(0.04), at(0.056)], 0.012 * s, MAT.metal, STEEL, trunk(W), 7); pad(g, waist(a, beltY(B) + 0.025 * s, 0.05 * s), { w: 0.03 * s, h: 0.011 * s, n: 5, thick: 0.007 * s, mat: MAT.leather, col: HIDE, skin: trunk(W), seg: 8 }); }
}

const dropper = (coat: RGB): Pick<Body, 'outfit' | 'fittings'> => ({
  outfit: { ...base, coat: { col: coat, trim: PITCH, hem: 0.9, flare: 0.01, sleeve: 1.9, wide: 0.55, sash: null, belt: HIDE }, trousers: hex(0x2e2c2e), boots: { col: PITCH, top: 1.96, sole: 0.012 }, hood: coat, wraps: RAGS, hair: { col: INK, style: 'short', under: true } },
  fittings: (W) => { wire(W); patch(W, 0.06, 0.12, 0.034, 0.03); },
});
const slinger = (shirt: RGB, hair: Outfit['hair']): Pick<Body, 'outfit' | 'fittings'> => ({
  outfit: { ...base, coat: { col: shirt, trim: shirt, hem: 0.9, flare: 0, sleeve: 0.2, sash: null, belt: null }, stripped: true, trousers: hex(0x4b4438), legs: { end: 1.66, wide: 0.02, roll: true }, boots: { col: hex(0x241d19), top: 1.5, sole: 0.02 }, band: PATCH, hair },
  fittings: (W) => { singlet(W, shirt, { ...JACKET, loose: 0.006 }); bag(W); patch(W, -0.07, 0.1, 0.03, 0.036, true); },
});
const breaker = (coat: RGB, hair: Outfit['hair']): Pick<Body, 'outfit' | 'fittings'> => ({
  outfit: { ...base, coat: { col: coat, trim: coat, hem: 0.62, flare: 0.06, sleeve: 1.8, wide: 1.1, worn: hex(0x2a2622), sash: null, belt: HIDE }, trousers: hex(0x35302b), boots: { col: PITCH, top: 1.5, sole: 0.02 }, hair },
  fittings: (W) => { rags(W); patch(W, 0.075, 0.2, 0.036, 0.042); patch(W, -0.05, 0.16, 0.045, 0.034, true); },
});
const torch = (coat: RGB, hair: Outfit['hair']): Pick<Body, 'outfit' | 'fittings'> => ({
  outfit: { ...base, coat: { col: coat, trim: coat, hem: 0.6, flare: 0.03, sleeve: 1.88, wide: 0.8, sash: null, belt: HIDE }, apron: { col: HIDE, edge: RUBBED }, trousers: hex(0x383a3d), boots: { col: PITCH, top: 1.62, sole: 0.034 }, gloves: RUBBED, hair },
  fittings: (W) => { bottle(W); },
});

export const DROPPERS: readonly Body[] = [
  { seed: 1561, params: { sex: 1, age: 24, neck: 0.012, height: 1.63, build: -0.4, muscle: 0.55, skin: 0.4, legRatio: 0.1, face: { jawWidth: -0.1, chin: 0.1, cheek: 0.5, brow: 0, browTilt: 0.4, fat: -0.4 } }, ...dropper(hex(0x4a4a55)) },
  { seed: 1562, params: { sex: 1, age: 33, neck: 0.012, height: 1.67, build: -0.3, muscle: 0.6, skin: 0.46, legRatio: 0.1, face: { jawWidth: 0.1, chin: 0.2, cheek: 0.5, brow: 0.2, browTilt: 0.4, fat: -0.3 } }, ...dropper(hex(0x574a3e)) },
];
export const SLINGERS: readonly Body[] = [
  { seed: 1571, params: { sex: 0, age: 21, neck: 0.012, height: 1.74, build: -0.4, muscle: 0.65, skin: 0.5, legRatio: 0.3, face: { jawWidth: 0, chin: 0.3, cheek: 0.4, brow: 0.2, browTilt: 0.4, fat: -0.5 } }, ...slinger(hex(0x5f6b52), { col: INK, style: 'short' }) },
  { seed: 1572, params: { sex: 0, age: 38, neck: 0.012, height: 1.7, build: -0.1, muscle: 0.7, skin: 0.54, legRatio: 0.1, face: { jawWidth: 0.3, chin: 0.2, brow: 0.5, browTilt: 0.3, noseWidth: 0.4, fat: -0.3 } }, ...slinger(hex(0x6a5148), { col: INK, style: 'bald' }) },
];
export const BREAKERS: readonly Body[] = [
  { seed: 1581, params: { sex: 0, age: 44, neck: 0.012, height: 1.81, build: -0.35, muscle: 0.5, skin: 0.44, legRatio: 0.2, face: { jawWidth: 0.1, chin: 0.4, cheek: 0.6, brow: 0.4, browTilt: 0.2, noseLen: 0.3, fat: -0.6 } }, ...breaker(hex(0x4d5548), { col: INK, style: 'short' }) },
  { seed: 1582, params: { sex: 1, age: 39, neck: 0.012, height: 1.7, build: -0.2, muscle: 0.5, skin: 0.4, legRatio: 0.1, face: { jawWidth: 0.05, chin: 0.2, cheek: 0.5, brow: 0.1, browTilt: 0.2, fat: -0.3 } }, ...breaker(hex(0x54484a), { col: INK, style: 'bun' }) },
];
export const TORCHES: readonly Body[] = [
  { seed: 1591, params: { sex: 0, age: 43, neck: 0.016, height: 1.83, build: 0.6, muscle: 0.9, skin: 0.5, legRatio: -0.1, face: { jawWidth: 0.8, chin: 0.2, brow: 0.7, browTilt: 0.3, noseWidth: 0.6, fat: 0.2 } }, ...torch(hex(0x6b6f6c), { col: INK, style: 'bald' }) },
  { seed: 1592, params: { sex: 0, age: 34, neck: 0.014, height: 1.78, build: 0.4, muscle: 0.85, skin: 0.42, legRatio: 0, face: { jawWidth: 0.5, chin: 0.3, brow: 0.5, browTilt: 0.4, fat: 0 } }, ...torch(hex(0x5d6874), { col: INK, style: 'short' }) },
];
/** the company's: a guard without caps on his shoulders, for he throws; what is red on him is what he throws */
export const GRENADES: readonly Body[] = GUNNERS.map((r, i) => ({ ...r, seed: 1601 + i, params: { ...r.params, age: 30 + 9 * i, build: 0.25 }, outfit: { ...r.outfit, guard: { ...r.outfit.guard!, pouches: 0, mute: true } }, fittings: tins }));
