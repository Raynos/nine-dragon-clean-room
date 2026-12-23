// The hired blades who are quick: the two who stand beside the spears (gatemen.ts), in the same ox-red sash. The one with two knives has nothing on
// him that catches: a short vest, bare arms bound from wrist to elbow, trousers that end over the ankle, cloth shoes. The one who fences for money
// has a fitted leather jacket closed with pale knots, pale gloves and high boots. For things.ts.
import type { GangRole } from '../../hero/gang';
import { JACKET, madeOf, singlet } from '../../hero/chest';
import type { Outfit, RGB } from '../../hero/garments';
import { MAT } from '../../hero/geo';
import type { CreateOptions } from '../../hero/hero';
import { knots, narrowSash } from '../bosses/sung-body';

type Hired = GangRole & Pick<CreateOptions, 'fittings'>;
const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const OX = hex(0x5f261c), BONE = hex(0xc9b995), BIND = hex(0xa89a7e), HIDE = hex(0x2e231b), BLACK: RGB = [0.014, 0.012, 0.012];

const fencer = (coat: RGB, legs: RGB, hair: Outfit['hair']): Pick<Hired, 'outfit' | 'fittings'> => ({
  outfit: {
    coat: { col: coat, trim: HIDE, hem: 0.88, flare: 0.012, sleeve: 1.9, wide: 0.6, pressed: true, sash: null, belt: null }, trousers: legs, boots: { col: hex(0x231c18), top: 1.2, sole: 0.018, polished: true },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, gloves: BONE, held: null,
  },
  fittings: (W) => { madeOf(W, MAT.leather, coat); knots(W, BONE, [0.08, 0.34, 0.6]); narrowSash(W, OX); },
});
const knifer = (vest: RGB, legs: RGB, hair: Outfit['hair']): Pick<Hired, 'outfit' | 'fittings'> => ({
  outfit: {
    coat: { col: vest, trim: vest, hem: 0.9, flare: 0, sleeve: 0.2, sash: null, belt: null }, stripped: true, trousers: legs, legs: { end: 1.62, wide: 0.02 }, boots: { col: hex(0x201c1a), top: 1.96, sole: 0.012 },
    bracers: null, wraps: BIND, scarf: null, hat: null, sword: false, hook: false, hair, held: null,
  },
  fittings: (W) => { singlet(W, vest, { ...JACKET, low: 0.1, loose: 0.006 }); narrowSash(W, OX); },
});

export const FENCERS: readonly Hired[] = [
  { seed: 1521, params: { sex: 0, age: 35, neck: 0.01, height: 1.82, build: -0.35, muscle: 0.6, skin: 0.38, legRatio: 0.25, face: { jawWidth: 0.1, chin: 0.45, cheek: 0.5, brow: 0.35, browTilt: 0.5, noseLen: 0.3, fat: -0.4 } }, ...fencer(hex(0x4a3340), hex(0x2b2a30), { col: BLACK, style: 'short' }) },
  { seed: 1522, params: { sex: 1, age: 29, neck: 0.01, height: 1.74, build: -0.25, muscle: 0.55, skin: 0.44, legRatio: 0.2, face: { jawWidth: 0.05, chin: 0.25, cheek: 0.5, brow: 0.2, browTilt: 0.5, fat: -0.3 } }, ...fencer(hex(0x44493a), hex(0x302a26), { col: BLACK, style: 'bun' }) },
];
export const KNIFERS: readonly Hired[] = [
  { seed: 1531, params: { sex: 0, age: 26, neck: 0.012, height: 1.7, build: -0.25, muscle: 0.75, skin: 0.48, legRatio: 0.1, face: { jawWidth: 0.2, chin: 0.2, cheek: 0.4, brow: 0.4, browTilt: 0.7, fat: -0.4 } }, ...knifer(hex(0x4f5a63), hex(0x3a342d), { col: BLACK, style: 'short' }) },
  { seed: 1532, params: { sex: 1, age: 31, neck: 0.012, height: 1.66, build: -0.15, muscle: 0.7, skin: 0.4, legRatio: 0.1, face: { jawWidth: 0.15, chin: 0.15, cheek: 0.45, brow: 0.2, browTilt: 0.6, fat: -0.25 } }, ...knifer(hex(0x6b5a3a), hex(0x2d3136), { col: BLACK, style: 'bun' }) },
];
