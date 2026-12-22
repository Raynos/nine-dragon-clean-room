// The men who hold a gate with a spear: a quilted coat in dull green, lacquered plates tied over chest and belly, a broad ox-red sash, the
// hair in a knot. By outline the long one: a spear half as long again as he is. For things.ts.
import type { GangRole } from '../../hero/gang';
import { beltY, type Outfit, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord, laid, pad } from '../../hero/guard';
import type { CreateOptions } from '../../hero/hero';
import { Vector3 } from 'three/webgpu';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const LACQUER = hex(0x34453a), RUB = hex(0x9a8a62), CORD = hex(0xa04028), HIDE = hex(0x2e231b);
function plates(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, { chest, cap } = laid(W), trunk = (p: Vector3, o: Skin): void => { B.torsoSkin(p, o); }, top = M.shY - 0.02 * s, foot = beltY(B) + 0.07 * s, n = 5, h = (top - foot) / n;
  // rows of lacquer from the belt up, each over the next lower one, tied with cord
  for (const back of [false, true]) for (let i = 0; i < n; i++) {
    const y = foot + (i + 0.5) * h, w = (0.142 - 0.03 * Math.max(0, i - 2) / 2) * s * (1 + 0.1 * B.p.build), off = 0.01 + 0.0022 * i;
    pad(g, chest(0, y, off * s, back, 0.3), { w, h: h * 0.62, n: 8, thick: 0.007 * s, crown: 0.002 * s, bevel: 0.004 * s, mat: MAT.shell, col: LACQUER.map((c) => c * (i % 2 ? 1 : 0.82)) as RGB, edge: RUB, scuff: 1.15, skin: trunk, seg: 20 });
    if (!back) for (const x of [-0.62, 0, 0.62]) pad(g, chest(x * w, y + h * 0.12, (off + 0.0075) * s, back, 0.3), { w: 0.0065 * s, h: 0.015 * s, n: 3, thick: 0.004 * s, mat: MAT.cloth, col: CORD, skin: trunk, seg: 6 });
  }
  for (const side of ['L', 'R'] as const) {
    const sx = side === 'L' ? 1 : -1, stiff = (t: number) => (_p: Vector3, o: Skin): void => { B.limbSkin('arm', side, t, o); };
    [[0.5, 0.06, 0.032, 0], [0.33, 0.066, 0.034, 0.004], [0.13, 0.072, 0.05, 0.008]].forEach(([t, w, k, off], i) => pad(g, cap(side, t, off), { w: w * s, h: k * s, n: 7, thick: 0.007 * s, crown: 0.002 * s, mat: MAT.shell, col: LACQUER.map((c) => c * (i % 2 ? 0.82 : 1)) as RGB, edge: RUB, scuff: 1.15, skin: stiff(Math.max(0.2, t)), seg: 16 }));
    // the straps that carry it, front to back over the shoulder's root
    const x = 0.092 * s * sx, line: Vector3[] = [chest(x, top - 0.01 * s, 0.022 * s)(0, 0, 0, new Vector3())];
    for (let i = 0; i <= 6; i++) { const y = M.shY + 0.012 * s + 0.018 * s * Math.sin((i / 6) * Math.PI), f = chest(x, y, 0.006 * s, i > 3)(0, 0, 0, new Vector3()), z = chest(x, y, 0.006 * s, false)(0, 0, 0, new Vector3()).z, b = chest(x, y, 0.006 * s, true)(0, 0, 0, new Vector3()).z; f.z = z + (b - z) * (i / 6); line.push(f); }
    line.push(chest(x, top - 0.01 * s, 0.022 * s, true)(0, 0, 0, new Vector3())); cord(g, line, 0.008 * s, MAT.leather, HIDE, trunk, 7);
  }
}
const wear = (coat: RGB, legs: RGB): Outfit => ({
  coat: { col: coat, trim: hex(0x24302a), hem: 0.74, flare: 0.05, sleeve: 1.6, wide: 0.7, sash: hex(0x7c2f22), belt: null }, trousers: legs, boots: { col: hex(0x1d1a18), top: 1.55, sole: 0.026 },
  bracers: null, wraps: hex(0x9a8d74), scarf: null, hat: null, sword: false, hook: false, hair: { col: [0.014, 0.012, 0.012], style: 'bun' }, held: null,
});
export const SPEARS: readonly (GangRole & Pick<CreateOptions, 'fittings'>)[] = [
  { seed: 1501, params: { sex: 0, age: 38, neck: 0.012, height: 1.8, build: 0.3, muscle: 0.8, skin: 0.5, face: { jawWidth: 0.6, chin: 0.4, brow: 0.6, browTilt: 0.6, fat: -0.1 } }, outfit: wear(hex(0x55664f), hex(0x2f332e)), fittings: plates },
  { seed: 1502, params: { sex: 1, age: 30, neck: 0.012, height: 1.74, build: -0.1, muscle: 0.7, skin: 0.42, face: { jawWidth: 0.1, chin: 0.3, cheek: 0.5, brow: 0.3, browTilt: 0.5, fat: -0.2 } }, outfit: wear(hex(0x4d5f5a), hex(0x35302b)), fittings: plates },
];
