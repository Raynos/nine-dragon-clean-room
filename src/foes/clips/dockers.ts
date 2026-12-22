// The Golden Carp's dockers: very wide, short in the neck, arms bare, a folded sack on the left shoulder where the load lies, a
// hook at the belt. They hit with what they pick up, so nothing is in their hands. For things.ts.
import type { GangRole } from '../../hero/gang';
import { band, overShoulder, singlet, trunkRing } from '../../hero/chest';
import { beltY, type Outfit, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord, laid, pad } from '../../hero/guard';
import type { CreateOptions } from '../../hero/hero';
import { Vector3 } from 'three/webgpu';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const HESSIAN = hex(0x8d7650), SEAM = hex(0x5e4c30), OX = hex(0x5a3020), HIDE = hex(0x3b281c), RUBBED = hex(0x9b7550), IRON = hex(0x9a9a96), BRASS = hex(0xb08637), WOOD = hex(0x7a4f2c);

function kit(shirt: RGB): (W: Wardrobe) => void {
  return (W) => {
    const { B, gear: g } = W, s = B.s, yb = beltY(B), { waist } = laid(W), trunk = (p: Vector3, o: Skin): void => { B.torsoSkin(p, o); };
    singlet(W, shirt);
    // the sack, folded in three, edge on edge
    for (const [x, lift, w, k] of [[0.128, 0.017, 0.074, 0.82], [0.122, 0.038, 0.066, 1]] as const) band(g, B, overShoulder(B, x, 0.3 - 0.05 * k, 0.2, lift, 6), w, 0.0105, 12, trunk, (v, a) => { const seam = v < 0.035 || v > 0.965 || Math.abs(Math.sin(a)) > 0.97; return (seam ? SEAM : HESSIAN).map((c) => c * k * (0.92 + 0.1 * Math.sin(v * 90 + a * 7))) as RGB; });
    // a broad belt under the sash, and the hook that hangs from it on his right
    const y = yb - 0.055 * s, m = g.mark();
    g.tube([[-0.024, 0.016], [-0.024, 0.029], [0, 0.0315], [0.024, 0.029], [0.024, 0.016]].map(([d, e]) => ({ ...trunkRing(B, y + d * s, e * s), s: d })), 20, { mat: MAT.leather, skin: (_r, _i, _a, p, o) => trunk(p, o), col: (r, _i, a, o) => { const k = 0.9 + 0.25 * Math.sin(a * 5), c = Math.abs(r.s!) > 0.02 ? RUBBED : HIDE; for (let i = 0; i < 3; i++) o[i] = c[i] * k; } });
    g.smooth(m);
    pad(g, waist(0, y, 0.032 * s), { w: 0.034 * s, h: 0.03 * s, n: 5, thick: 0.007 * s, mat: MAT.metal, col: BRASS, skin: trunk, seg: 10 });
    const on = waist(-0.62, y, 0.034 * s), at = (x: number, up: number, lift: number): Vector3 => on(x * s, up * s, lift * s, new Vector3());
    pad(g, waist(-0.62, y - 0.012 * s, 0.032 * s), { w: 0.022 * s, h: 0.04 * s, n: 4, thick: 0.007 * s, mat: MAT.leather, col: OX, edge: RUBBED, skin: trunk, seg: 8 });
    cord(g, [-0.055, -0.02, 0.02, 0.055].map((x) => at(x, 0.012, 0.012)), 0.0125 * s, MAT.leather, WOOD, trunk, 7);
    const iron: Vector3[] = [at(0, 0.01, 0.012), at(0, -0.09, 0.016)]; for (let i = 0; i <= 8; i++) { const a = (i / 8) * 3.9; iron.push(at(0.04 - 0.04 * Math.cos(a), -0.1 - 0.042 * Math.sin(a), 0.018)); }
    cord(g, iron, 0.0062 * s, MAT.metal, IRON, trunk, 6);
  };
}

const wear = (sash: RGB, legs: RGB): Outfit => ({
  coat: { col: sash, trim: sash, hem: 0.9, flare: 0, sleeve: 0.2, sash, belt: null }, stripped: true, trousers: legs, boots: { col: hex(0x241d19), top: 1.5, sole: 0.026 },
  bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: [0.014, 0.012, 0.012], style: 'short' }, held: null,
});
export type Docker = GangRole & Pick<CreateOptions, 'fittings'>;
const RED = hex(0x9c2b1c), OCHRE = hex(0xb9822e), INK = hex(0x37323a), CLAY = hex(0x5b4636);
export const DOCKERS: readonly Docker[] = [
  { seed: 1301, params: { sex: 0, age: 36, neck: 0.02, height: 1.79, build: 0.95, muscle: 1, skin: 0.55, legRatio: -0.35, face: { jawWidth: 1, chin: 0.1, brow: 0.8, browTilt: 0.5, noseWidth: 0.7, fat: 0.35 } }, outfit: { ...wear(RED, INK), hair: { col: [0.014, 0.012, 0.012], style: 'bald' } }, fittings: kit(hex(0x5d6460)) },
  { seed: 1302, params: { sex: 0, age: 27, neck: 0.02, height: 1.74, build: 0.8, muscle: 1, skin: 0.46, legRatio: -0.25, face: { jawWidth: 0.8, chin: 0.4, brow: 0.6, browTilt: 0.6, noseWidth: 0.5, fat: 0.1 } }, outfit: wear(OCHRE, CLAY), fittings: kit(hex(0xa39a86)) },
  { seed: 1303, params: { sex: 0, age: 45, neck: 0.02, height: 1.82, build: 1, muscle: 0.95, skin: 0.6, legRatio: -0.3, face: { jawWidth: 0.9, chin: 0, brow: 0.9, browTilt: 0.4, noseWidth: 0.8, fat: 0.6 } }, outfit: wear(RED, CLAY), fittings: kit(hex(0x6d3324)) },
];
