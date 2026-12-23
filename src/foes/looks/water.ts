// Three strong ones who work with water (index.ts): the ferryman of Riverside in a cape of straw, the net man of Goodnight Bridge under his net, and the
// water carrier of The Well with a drum on his back.
import { Vector3 } from 'three/webgpu';
import { band, overShoulder, singlet } from '../../hero/chest';
import { beltY, coatRing, dressRing, neckLine, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Ring, type Skin } from '../../hero/geo';
import { cord, laid, pad } from '../../hero/guard';
import { basis } from '../../hero/skeleton';
import { gaff, punt } from './poles';
import type { Look, Wearer } from './index';
import { base, beanie, dim, hex, HIDE, INK, net, STEEL, trunk } from './pieces';


// ---- Riverside: the ferryman. Two tiers of straw, ragged at their hems, over the shoulders and down past the hip; a wide weathered hat, bare shins, a bamboo pole
const STALK = hex(0xa98c50), WET = hex(0x6a552f);
/** straw hangs in stalks: light and dark side by side, their ends uneven, darker towards them */
const odd = (a: number, k = 1): number => { const v = Math.sin(Math.round(a * 60) * 12.9898 * k) * 43758.5453; return v - Math.floor(v); };
const stalk = (a: number, down: number, o: number[]): void => { const k = 0.5 + 0.62 * odd(a), d = Math.min(1, down * 0.75); for (let j = 0; j < 3; j++) o[j] = (STALK[j]! * (1 - d) + WET[j]! * d) * k; };
function straw(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, yb = beltY(B), top = neckLine(W) - 0.01 * s, p = new Vector3();
  /** a ring of stalks from its hem up to where it is tied; `out`: how far off the coat, hem first */
  const tier = (low: number, high: number, out: readonly number[], seg: number, rag: number): void => {
    const m = g.mark(), n = out.length, ys = [low, ...out.map((_, i) => low + ((high - low) * i) / (n - 1))], es = [out[0]! - 0.012, ...out];
    g.tube(ys.map((y, i) => ({ ...dressRing(W, Math.max(yb - 0.16 * s, y), es[i]! * s), s: i ? (y - low) / (high - low) : -1 })), seg, { mat: MAT.straw, skin: (_r, _i, _a, q, o) => B.torsoSkin(q, o), disp: (r, i, a) => (i ? 0.009 * s * (odd(a, 1.7) - 0.4) * (1.15 - r.s!) : 0), col: (r, i, a, o) => { stalk(a, 1 - r.s!, o); if (!i) for (let j = 0; j < 3; j++) o[j]! *= 0.4; } });
    for (let v = m.v; v < g.verts; v++) { p.fromArray(g.pos, v * 3); const near = Math.max(0, 1 - (p.y - low) / ((high - low) * 0.3)), a = Math.atan2(p.x, p.z); if (near > 0) g.pos[v * 3 + 1] = p.y - near * rag * s * odd(a, 2.3); }
    g.smooth(m);
  };
  tier(yb - 0.13 * s, yb + 0.12 * s, [0.066, 0.05, 0.034], 34, 0.085); tier(yb + 0.03 * s, M.shY - 0.1 * s, [0.06, 0.044, 0.03], 34, 0.08); tier(M.shY - 0.17 * s, top + 0.012 * s, [0.054, 0.042, 0.034, 0.028, 0.02], 32, 0.07);
  // over each arm a piece of its own, which goes with it
  for (const sd of ['L', 'R'] as const) { const m = g.mark(); g.tube([[-0.03, 0.018], [0.12, 0.03], [0.34, 0.042], [0.6, 0.056], [0.74, 0.064], [0.72, 0.046]].map(([t, e]) => ({ ...B.limbRing('arm', sd, t!, e! * s), s: t! })), 18, { mat: MAT.straw, skin: (r, _i, _a, _p, o) => { B.limbSkin('arm', sd, r.s!, o); }, disp: (r, i, a) => (i < 5 ? 0.014 * s * (odd(a, 1.7) - 0.4) * r.s! : 0), col: (r, i, a, o) => { stalk(a, i === 5 ? 1.3 : r.s!, o); } }); g.smooth(m); }
  // the cord that ties it, its ends hanging on the breast
  const at = (x: number, y: number, off: number): Vector3 => laid(W).chest(0, 0, 0)(x * s, y, off * s, new Vector3()), y = M.shY - 0.005 * s; for (const x of [-1, 1]) cord(g, [at(0.004 * x, y, 0.04), at(0.016 * x, y - 0.05 * s, 0.05), at(0.02 * x, y - 0.12 * s, 0.056)], 0.0055 * s, MAT.wool, hex(0x8f2f24), trunk(W), 5);
  pad(g, laid(W).chest(0, y, 0.036 * s), { w: 0.017 * s, h: 0.013 * s, n: 2.4, thick: 0.014 * s, mat: MAT.wool, col: hex(0x8f2f24), skin: trunk(W), seg: 8 });
}
const ferryman: Wearer = {
  seed: 1711, params: { sex: 0, age: 74, neck: 0.012, height: 1.77, build: 0.15, muscle: 0.8, skin: 0.6, legRatio: 0, face: { jawWidth: 0.1, chin: 0.3, cheek: 0.9, noseLen: 0.4, noseWidth: 0.5, eyeSize: -0.5, lips: -0.8, brow: 0.6, browTilt: -0.4, fat: -1.1 } }, feels: { squint: 0.4, smile: 0.35, smileL: 0.25, press: 0.1 },
  outfit: { ...base, coat: { col: hex(0x3f5a5c), trim: hex(0x2c4042), hem: 0.86, flare: 0.02, sleeve: 1.55, wide: 0.9, sash: null, belt: null }, trousers: hex(0x3a4448), legs: { end: 1.32, wide: 0.02, roll: true }, boots: { col: hex(0x4b3a26), top: 1.94, sole: 0.02 }, hat: { col: hex(0xa88d58), radius: 0.3, height: 0.13, tilt: 0.06 }, hair: { col: INK, style: 'short', cut: 'crop', grey: 0.95 } },
  fittings: straw,
};

// ---- Goodnight Bridge: the net man. A net rolled over one shoulder and across the breast, orange floats on it, a dark smock, a knitted cap, a pole with a hook
const WOOL = hex(0xb23a2c);
const netman: Wearer = {
  seed: 1712, params: { sex: 0, age: 52, neck: 0.012, height: 1.84, build: 0.3, muscle: 0.8, skin: 0.48, legRatio: 0.1, face: { jawWidth: 0.8, chin: 0.9, cheek: 0.4, noseLen: 0.7, noseBridge: 0.7, eyeSize: -0.3, eyeSpace: 0.2, lips: -0.2, brow: 0.8, browTilt: 0.1, fat: -0.3 } }, feels: { smile: 0.32, smileR: 0.45, browUpR: 0.5, browDown: 0.2, squint: 0.2 },
  outfit: { ...base, coat: { col: hex(0x3b4756), trim: hex(0x28313c), hem: 0.7, flare: 0.05, sleeve: 1.72, wide: 1, sash: null, belt: HIDE }, trousers: hex(0x2f3338), boots: { col: hex(0x23262a), top: 1.12, sole: 0.034 }, gloves: hex(0x8b6b45), hair: { col: INK, style: 'short', cut: 'crop', under: true } },
  fittings: (W) => { beanie(W, WOOL); net(W, [-0.95, -0.35, 0.3, 0.95, 2.3, 3.1, 3.9]); },
};

// ---- The Well: the water carrier. Broad and bare-armed, a steel drum upright on his back, taller than his shoulders, a folded cloth under the straps
const DRUM = hex(0x2f6f8f), LINEN = hex(0xc9bfa4);
function drum(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, id = B.rig.id.chest, on = (_p: Vector3, o: Skin): void => { o.one(id); }, R = 0.158, low = beltY(B) - 0.02 * s, high = M.shY + 0.095 * s, back = coatRing(B, M.shY - 0.14 * s), z = back.c.z - (back.rzb ?? back.rz) - (R + 0.004) * s, q = basis(new Vector3(0, 1, 0), new Vector3(0, 0, 1)), h = high - low;
  const turned = (rows: readonly (readonly [number, number])[], mat: number, col: (i: number, a: number) => RGB, seg = 20, x = 0, dz = 0, inner = true): void => { const m = g.mark(); g.tube(rows.map(([y, r]): Ring => ({ c: new Vector3(x * s, y, z + dz * s), q, rx: r * s, rz: r * s, v: y })), seg, { mat, cap0: inner, cap1: inner, skin: (_r, _i, _a, p, o) => on(p, o), col: (_r, i, a, o) => { const c = col(i, a); for (let j = 0; j < 3; j++) o[j] = c[j]!; } }); g.smooth(m); };
  const at = (u: number): number => low + h * u;
  // (rusty at both rims, a pale line on its two rolled hoops)
  const rust = hex(0x7a4a2c), pale = hex(0x9fb7bd);
  turned([[at(0), R - 0.004], [at(0.012), R + 0.004], [at(0.03), R], [at(0.32), R], [at(0.335), R + 0.009], [at(0.35), R], [at(0.65), R], [at(0.665), R + 0.009], [at(0.68), R], [at(0.97), R], [at(0.988), R + 0.005], [at(1), R + 0.002], [at(0.985), R - 0.008]], MAT.shell, (i, a) => { const r = i < 3 || i > 9 ? 0.55 + 0.3 * Math.sin(a * 5) : 0.12 * Math.max(0, Math.sin(a * 3 + i)), t = i === 4 || i === 7 ? 0.5 : 0; return DRUM.map((c, j) => (c * (1 - t) + pale[j]! * t) * (1 - r) + rust[j]! * r) as RGB; });
  turned([[at(0.985), 0.03], [at(1.02), 0.03], [at(1.022), 0.024]], MAT.metal, () => STEEL, 10, 0.07, -0.05);
  // the tap low at the back
  const tap = new Vector3(0, at(0.1), z - (R + 0.004) * s); cord(g, [tap, tap.clone().add(new Vector3(0, 0, -0.04 * s)), tap.clone().add(new Vector3(0, -0.035 * s, -0.052 * s))], 0.0115 * s, MAT.metal, hex(0xb08637), on, 7);
  for (const x of [-0.118, 0.118]) band(g, B, overShoulder(B, x, 0.1, 0.1, 0.03, 5), 0.026, 0.007, 5, trunk(W), () => HIDE);
  // round the drum, where the straps hold it
  for (const u of [0.2, 0.82]) turned([[at(u) - 0.017 * s, R + 0.002], [at(u) - 0.016 * s, R + 0.009], [at(u) + 0.016 * s, R + 0.009], [at(u) + 0.017 * s, R + 0.002]], MAT.leather, () => HIDE, 20, 0, 0, false);
}
const carrier: Wearer = {
  seed: 1713, params: { sex: 0, age: 41, neck: 0.02, height: 1.82, build: 1, muscle: 1, skin: 0.56, legRatio: -0.25, face: { jawWidth: 1.2, chin: 0.1, cheek: 0, noseLen: -0.4, noseWidth: 1, noseBridge: -0.4, eyeSize: -0.5, eyeSpace: 0.4, lips: 0.4, mouthWidth: 0.5, brow: 1.1, browTilt: 0.6, fat: 0.6 } }, feels: { browDown: 0.55, press: 0.4, puff: 0.12, smile: 0.4 },
  outfit: { ...base, coat: { col: LINEN, trim: LINEN, hem: 0.9, flare: 0, sleeve: 0.2, sash: hex(0x2f5f6d), belt: null }, stripped: true, trousers: hex(0x4a4e46), boots: { col: hex(0x2a221c), top: 1.5, sole: 0.026 }, band: hex(0x2f5f6d), hair: { col: INK, style: 'short', cut: 'crop' } },
  fittings: (W) => {
    const { B, gear: g } = W; singlet(W, LINEN);
    // the cloth under the straps, folded over both shoulders
    for (const x of [-0.118, 0.118]) band(g, B, overShoulder(B, x, 0.24, 0.2, 0.016, 5), 0.05, 0.0085, 7, trunk(W), (v, a) => dim(hex(0x8b4f3a), Math.abs(Math.sin(a)) > 0.97 || v < 0.05 || v > 0.95 ? 0.6 : 0.95));
    drum(W);
  },
};

export const WATER: Readonly<Record<string, Look>> = {
  ferryman: { outline: 'a cape of straw, ragged and wider than his arms, a wide hat, bare shins, a bamboo pole', by: { spear: { roles: [ferryman], holds: { right: punt } } } },
  'net-man': { outline: 'a thick roll of net from shoulder to hip with orange floats, high boots, a pole with a hook', by: { spear: { roles: [netman], holds: { right: gaff } } } },
  'water-carrier': { outline: 'as broad as a door, a blue drum upright on his back, its lid behind his ears, bare arms', by: { docker: { roles: [carrier] } } },
};
