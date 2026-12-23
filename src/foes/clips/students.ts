// Zhen's school. The students train in a short pale jacket and dark trousers, and a rope lies round the left forearm and the waist: that arm is not
// to be used yet (the clip keeps it behind the back). The seniors have both arms, and wear it the other way round: dark above, pale below. For things.ts.
import type { GangRole } from '../../hero/gang';
import { type Outfit, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Skin } from '../../hero/geo';
import { cord } from '../../hero/guard';
import type { CreateOptions } from '../../hero/hero';
import { Vector3 } from 'three/webgpu';
import { narrowSash } from '../bosses/sung-body';

type Pupil = GangRole & Pick<CreateOptions, 'fittings'>;
const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const PALE = hex(0xa9b4b0), PINE = hex(0x34423b), ROPE = hex(0x8f3226), BLACK: RGB = [0.014, 0.012, 0.012];

/** three turns of rope over the sleeve, above the wrist */
function bound(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, pts: Vector3[] = [], skin = (_p: Vector3, o: Skin): void => { B.limbSkin('arm', 'L', 1.6, o); };
  for (let i = 0; i <= 36; i++) { const a = (i / 12) * Math.PI * 2, r = B.limbRing('arm', 'L', 1.52 + (0.16 * i) / 36, 0.017 * s); pts.push(new Vector3(Math.sin(a) * r.rx, 0, Math.cos(a) * r.rz).applyQuaternion(r.q).add(r.c)); }
  cord(g, pts, 0.0062 * s, MAT.wool, ROPE, skin, 5);
}
const wear = (coat: RGB, legs: RGB, trim: RGB, hair: Outfit['hair'], hem: number): Outfit => ({
  coat: { col: coat, trim, hem, flare: 0.04, sleeve: 1.72, wide: 0.9, sash: null, belt: null }, trousers: legs, legs: { end: 1.84, wide: 0.02 }, boots: { col: hex(0x1f1d1f), top: 1.96, sole: 0.012 },
  bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null,
});
const student = (hair: Outfit['hair']): Pick<Pupil, 'outfit' | 'fittings'> => ({ outfit: wear(PALE, hex(0x2b3138), PINE, hair, 0.86), fittings: (W) => { narrowSash(W, ROPE); bound(W); } });
const senior = (hair: Outfit['hair']): Pick<Pupil, 'outfit' | 'fittings'> => ({ outfit: wear(PINE, hex(0x969f9c), PALE, hair, 0.78), fittings: (W) => { narrowSash(W, PALE); } });

export const STUDENTS: readonly Pupil[] = [
  { seed: 1541, params: { sex: 0, age: 19, neck: 0.01, height: 1.73, build: -0.35, muscle: 0.45, skin: 0.38, legRatio: 0.2, face: { jawWidth: -0.1, chin: 0.2, cheek: 0.2, brow: 0, browTilt: 0.2, fat: 0 } }, ...student({ col: BLACK, style: 'short' }) },
  { seed: 1542, params: { sex: 1, age: 20, neck: 0.01, height: 1.66, build: -0.3, muscle: 0.4, skin: 0.34, legRatio: 0.2, face: { jawWidth: -0.1, chin: 0.1, cheek: 0.3, brow: -0.1, browTilt: 0.2, fat: 0.05 } }, ...student({ col: BLACK, style: 'bun' }) },
  { seed: 1543, params: { sex: 0, age: 22, neck: 0.012, height: 1.79, build: 0.1, muscle: 0.55, skin: 0.45, legRatio: 0.05, face: { jawWidth: 0.4, chin: 0.2, brow: 0.3, browTilt: 0.2, noseWidth: 0.3, fat: 0.2 } }, ...student({ col: BLACK, style: 'bald' }) },
];
export const SENIORS: readonly Pupil[] = [
  { seed: 1551, params: { sex: 1, age: 28, neck: 0.01, height: 1.72, build: -0.2, muscle: 0.6, skin: 0.4, legRatio: 0.15, face: { jawWidth: 0.05, chin: 0.25, cheek: 0.5, brow: 0.15, browTilt: 0.4, fat: -0.2 } }, ...senior({ col: BLACK, style: 'bun' }) },
  { seed: 1552, params: { sex: 0, age: 33, neck: 0.012, height: 1.8, build: 0, muscle: 0.7, skin: 0.42, legRatio: 0.1, face: { jawWidth: 0.3, chin: 0.35, cheek: 0.3, brow: 0.4, browTilt: 0.4, fat: -0.15 } }, ...senior({ col: BLACK, style: 'bun' }) },
];
