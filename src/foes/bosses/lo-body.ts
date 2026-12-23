// Master Lo, who makes the swords (mission 10): sixty, small and straight, grey silk to the knee with soot along its hem, a dark sash, the sleeves
// tied back with one long cord that goes under both arms and crosses between her shoulders. Bare from the elbows down, nothing on either wrist:
// the right one is what opens at the end. Thick wooden clogs, pale against the iron floor. Her blades are the fight's own things.
import { CatmullRomCurve3, Vector3 } from 'three/webgpu';
import { silken } from '../../hero/chest';
import { dressRing, overlap, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord } from '../../hero/guard';
import { lerp } from '../../hero/rng';
import type { Boss } from './bodies';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const SILK = hex(0x676d71), EDGE = hex(0x565c60), SASH = hex(0x2b2e35), SOOT = hex(0x3d3a37), LEGS = hex(0x34363b), STRAP = hex(0x35251a), WOOD = hex(0xc39c64), HEMP = hex(0xd0bd92), HAIR = hex(0x8d8c89);

/** the cord that holds her sleeves: over each shoulder, down before the arm, under it, and up across the back to the other shoulder */
export function tied(W: Wardrobe, stuff: RGB = HEMP): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, skin = (p: Vector3, o: Skin): void => { B.torsoSkin(p, o); }, pit = M.shY - 0.135 * s, X = 0.112 * s;
  const at = (y: number, x: number, back: boolean, off = 0.011): Vector3 => { const r = dressRing(W, y), a = overlap(r, 0, 0, x); return g.ringPoint(r, back ? Math.PI - a : a, off * s, new Vector3()); };
  let top = M.shY; for (let y = M.shY; y < M.neckY; y += 0.002 * s) if (dressRing(W, y).rx > X * 1.05) top = y;
  for (const sd of [1, -1]) {
    const pts: Vector3[] = [], under = dressRing(W, pit);
    for (let i = 0; i <= 5; i++) pts.push(at(lerp(top, pit + 0.03 * s, (i / 5) ** 1.4), sd * lerp(X, X * 1.12, i / 5), false));
    for (let i = 0; i <= 4; i++) pts.push(g.ringPoint({ ...under, wing: 0 }, sd * lerp(1.1, Math.PI - 1.1, i / 4), 0.011 * s, new Vector3()));
    // (across the back it lies on the cloth from under this arm to the top of the other shoulder)
    for (let i = 1; i <= 8; i++) { const t = i / 8; pts.push(at(lerp(pit + 0.01 * s, top, t), sd * lerp(X * 1.05, -X, t), true, 0.011 + (sd > 0 ? 0.006 * Math.exp(-(((t - 0.5) / 0.14) ** 2)) : 0))); }
    const end = pts[pts.length - 1].clone(), over = at(top, -sd * X, false); pts.push(end.lerp(over, 0.5).add(new Vector3(0, 0.008 * s, 0)), over);
    cord(g, new CatmullRomCurve3(pts, false, 'centripetal').getSpacedPoints(24), 0.0062 * s, MAT.wool, stuff, skin, 4);
  }
}

export const LO_BODY: Boss = {
  seed: 1210, params: { sex: 1, age: 60, neck: 0.012, height: 1.64, build: -0.1, muscle: 0.62, shoulders: 0.96, skin: 0.44, legRatio: -0.05, face: { jawWidth: 0.2, chin: 0.15, cheek: 0.6, brow: 0.15, browTilt: 0.2, noseWidth: 0.1, noseLen: 0.1, eyeSize: -0.1, lips: -0.25, fat: -0.35 } },
  outfit: {
    coat: { col: SILK, trim: EDGE, hem: 0.5, flare: 0.1, pressed: true, sleeve: 0.96, wide: 1.3, worn: SOOT, sash: SASH, belt: null }, trousers: LEGS, legs: { end: 1.7, wide: -0.005 }, boots: { col: STRAP, top: 1.96, sole: 0.05, soleCol: WOOD },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'short', cut: 'knot', grey: 0.9 }, held: null,
  },
  // (the skirt leans up to the light and came out paler than the coat over it)
  fittings: (W) => { silken(W, SILK, EDGE); for (let i = 0; i < W.cloth.col.length; i++) if (i % 4 < 3) W.cloth.col[i] *= 0.7; tied(W); },
};
