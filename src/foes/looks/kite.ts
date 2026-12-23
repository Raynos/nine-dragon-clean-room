// The strong one of Kite Roofs (index.ts): he cuts other people's lines. Dark, narrow, tied at wrist and shin so that nothing of him catches; on his back a
// kite's bare frame of split bamboo, taller than he is and as wide as his arms are long; a reel of red line at the hip, a short knife in each hand.
import { Vector3, type Mesh } from 'three/webgpu';
import { band, overShoulder } from '../../hero/chest';
import { beltY, coatRing, type Wardrobe } from '../../hero/garments';
import { MAT, Skin, type Ring } from '../../hero/geo';
import { cord, laid } from '../../hero/guard';
import { basis } from '../../hero/skeleton';
import { shortSword } from '../bosses/sung-body';
import type { Look } from './index';
import { base, dim, hex, HIDE, INK, trunk } from './pieces';

const BAMBOO = hex(0xd8b878), LINE = hex(0xc3301f), DARK = hex(0x66696c), PAPER = hex(0xe7ddc4);
function frame(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, id = B.rig.id.chest, on = (_p: Vector3, o: Skin): void => { o.one(id); }, back = coatRing(B, M.shY - 0.1 * s), z = back.c.z - (back.rzb ?? back.rz) - 0.035 * s, y0 = M.shY - 0.06 * s;
  const at = (x: number, y: number, dz = 0): Vector3 => new Vector3(x * s, y0 + y * s, z - dz * s), spar = (pts: Vector3[], r: number): void => { cord(g, pts, r * s, MAT.polish, BAMBOO, on, 6); }, tight = (pts: Vector3[], col = LINE): void => { cord(g, pts, 0.0032 * s, MAT.wool, col, on, 4); };
  const arc = (y: number, half: number, rise: number, n = 9): Vector3[] => Array.from({ length: n }, (_, i) => { const u = (i / (n - 1)) * 2 - 1; return at(u * half, y + rise * (1 - u * u), 0.012 + 0.05 * u * u); });
  // the spine, the two bows, a short one for the tail; and the line that runs round their ends
  const upper = arc(0.26, 0.44, 0.1), lower = arc(-0.06, 0.3, -0.05), tail = arc(-0.42, 0.15, -0.03, 5);
  spar([at(0, -0.5), at(0, -0.1), at(0, 0.3), at(0, 0.66)], 0.0095); spar(upper, 0.0075); spar(lower, 0.0068); spar(tail, 0.006);
  for (const e of [0, -1]) { const u = upper.at(e)!, l = lower.at(e)!, t = tail.at(e)!; tight([at(0, 0.655), u]); tight([u, l]); tight([l, t]); tight([t, at(0, -0.495)]); tight([u, at(0, -0.1)], hex(0xe9e2d0)); }
  // where bamboo crosses bamboo it is bound
  for (const y of [0.36, -0.11, -0.45]) cord(g, [at(0, y - 0.016, 0.004), at(0, y + 0.016, 0.004)], 0.0155 * s, MAT.wool, LINE, on, 7);
  // one scrap of paper is left in a corner of it
  const m = g.mark(), scrap = [[0.02, 0.36], [0.24, 0.32], [0.2, 0.18], [0.1, 0.23], [0.02, 0.1]] as const;
  for (const side of [1, -1]) { const b = g.verts; for (const [x, y] of scrap) g.vert(at(x, y, 0.02 + side * 0.0012), new Skin().one(id), x, y, MAT.cloth, [...PAPER, 1]); for (let i = 1; i < 4; i++) if (side > 0) g.tri(b, b + i + 1, b + i); else g.tri(b, b + i, b + i + 1); }
  g.smooth(m);
  for (const x of [-0.1, 0.1]) band(g, B, overShoulder(B, x, 0.14, 0.12, 0.016, 7), 0.016, 0.005, 6, trunk(W), () => HIDE);
}
/** a wooden reel on the belt, wound full with red line */
function reel(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, on = laid(W).waist(1.25, beltY(B) - 0.02 * s, 0.03 * s), c = on(0, 0, 0.045 * s, new Vector3()), out = c.clone().sub(on(0, 0, 0, new Vector3())).normalize(), q = basis(out, new Vector3(0, 1, 0)), m = g.mark(), skin = trunk(W);
  const ring = (d: number, r: number): Ring => ({ c: c.clone().addScaledVector(out, d * s), q, rx: r * s, rz: r * s, v: d });
  g.tube([ring(-0.042, 0.062), ring(-0.034, 0.064), ring(-0.032, 0.048), ring(0.028, 0.048), ring(0.03, 0.064), ring(0.038, 0.062), ring(0.04, 0.016), ring(0.052, 0.015)], 18, { mat: MAT.polish, cap0: true, cap1: true, skin: (_r, _i, _a, p, o) => skin(p, o), col: (_r, i, _a, o) => { const k = i === 2 || i === 3 ? LINE : dim(hex(0x8a5a30), i > 5 ? 0.7 : 1); for (let j = 0; j < 3; j++) o[j] = k[j]!; } }); g.smooth(m);
}
/** (the points come out below his fists, as his kind has them) */
const knife = (s: number): Mesh => { const k = shortSword(s, 0.24); k.rotation.x = Math.PI; return k; };

export const KITE: Readonly<Record<string, Look>> = {
  'kite-cutter': {
    outline: 'narrow, in faded grey under the bare bamboo frame of a kite, taller than he is; a reel at the hip, two short knives',
    by: { knives: { holds: { right: knife, left: knife }, roles: [{
      seed: 1721, params: { sex: 0, age: 25, neck: 0.012, height: 1.75, build: -0.3, muscle: 0.7, skin: 0.46, legRatio: 0.2, face: { jawWidth: -0.3, chin: 0.5, cheek: 1, noseLen: 0.2, noseWidth: -0.4, eyeSize: 0.3, eyeTilt: 0.8, eyeSpace: -0.1, lips: -0.1, brow: -0.1, browTilt: 0.2, fat: -0.7 } }, feels: { smile: 0.32, smileR: 0.45, squint: 0.2, browDown: 0.2, browUpL: 0.35 },
      outfit: { ...base, coat: { col: DARK, trim: hex(0x43464a), hem: 0.88, flare: 0.02, sleeve: 1.6, wide: 0.6, sash: LINE, belt: null }, trousers: hex(0x48453f), boots: { col: hex(0x2a2624), top: 1.3, sole: 0.014 }, wraps: hex(0x8d8671), hair: { col: INK, style: 'short', cut: 'tail' } },
      fittings: (W) => { frame(W); reel(W); },
    }] } },
  },
};
