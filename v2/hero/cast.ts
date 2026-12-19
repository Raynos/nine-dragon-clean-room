// The people of the viewer's proof scene: invented faces, from numbers.
import type { BodyParams, FaceParams } from '../src/hero/params';
import { COURIER } from '../src/hero/params';
import { COURIER_OUTFIT, type Outfit } from '../src/hero/garments';
import { GANG } from '../src/hero/gang';
import { NAMED } from '../src/hero/trades';

export interface Role { params: Partial<Omit<BodyParams, 'face'>> & { face?: Partial<FaceParams> }; seed: number; outfit: Outfit }

/** Old Yeung: late seventies, thin, bent and kind. Keeps a stall at the foot of the stairs. His clothes were cut for a bigger man. */
const grandpa: Role = {
  seed: 41,
  params: { height: 1.6, build: -0.95, muscle: -0.3, sex: 0, age: 78, skin: 0.42, legRatio: -0.2, headScale: 1.03,
    face: { jawWidth: -0.1, chin: -0.1, cheek: 0.5, noseLen: 0.35, noseWidth: 0.35, noseBridge: -0.1, eyeSize: -0.35, eyeTilt: -0.25, eyeSpace: 0, lidFold: 0.6, lips: -0.5, mouthWidth: 0.2, brow: 0.1, browTilt: -0.5, fat: -0.7 } },
  outfit: {
    // (a padded jacket the colour of dry earth, gone pale at the seams: in the square's sun a charcoal one was a black shape)
    coat: { col: [0.2, 0.145, 0.09], trim: [0.13, 0.09, 0.055], hem: 0.56, flare: 0.09, sleeve: 1.8, sash: null, belt: null },
    trousers: [0.05, 0.055, 0.07], boots: { col: [0.035, 0.03, 0.026], top: 1.75, sole: 0.014 }, bracers: null,
    scarf: { col: [0.085, 0.13, 0.1], tail: 0.28 }, hat: null, sword: false, hook: false, hair: { col: [0.33, 0.335, 0.35], style: 'short' },
  },
};
/** Siu Ling: fourteen, small, quick and cheeky. Knows every stair in the ward. A rain jacket too big for her, hood up. */
const girl: Role = {
  seed: 67,
  params: { height: 1.44, build: -0.8, muscle: -0.1, sex: 1, age: 14, skin: 0.36, legRatio: 0.2, headScale: 1.1,
    face: { jawWidth: -0.7, chin: -0.55, cheek: 0.1, noseLen: -0.7, noseWidth: -0.2, noseBridge: -0.5, eyeSize: 0.95, eyeTilt: 0.35, eyeSpace: 0.25, lidFold: 0.3, lips: 0.3, mouthWidth: -0.1, brow: -0.8, browTilt: 0.15, fat: 0.5 } },
  outfit: {
    coat: { col: [0.36, 0.24, 0.035], trim: [0.2, 0.13, 0.02], hem: 0.74, flare: 0.1, sleeve: 1.86, sash: null, belt: null },
    trousers: [0.028, 0.034, 0.05], boots: { col: [0.05, 0.02, 0.02], top: 0.9, sole: 0.03 }, bracers: null,
    scarf: { col: [0.03, 0.15, 0.14], tail: 0.3 }, hat: null, sword: false, hook: false, hair: { col: [0.014, 0.012, 0.012], style: 'long' },
    hood: [0.36, 0.24, 0.035],
  },
};
export const CAST: Record<string, Role> = {
  courier: { params: COURIER, seed: 1, outfit: COURIER_OUTFIT }, grandpa, girl,
  // the story's people of the street (src/hero/trades.ts)
  ...NAMED,
  // the Golden Carp Boys (src/hero/gang.ts): cleaver, cleaver2 .. and shooter, shooter2
  ...Object.fromEntries(GANG.cleaver_boy.map((r, i) => [`cleaver${i ? i + 1 : ''}`, r])), ...Object.fromEntries(GANG.toll_shooter.map((r, i) => [`shooter${i ? i + 1 : ''}`, r])),
  ...Object.fromEntries(GANG.runner.map((r, i) => [`runner${i ? i + 1 : ''}`, r])), redpole: GANG.red_pole[0],
  // the Painted Faces (src/hero/opera.ts): pknife, pknife2, pdart, psmoker and redmask
  ...Object.fromEntries(GANG.painted_knife.map((r, i) => [`pknife${i ? i + 1 : ''}`, r])), pdart: GANG.rope_dart[0], psmoker: GANG.lantern_smoker[0], redmask: GANG.red_mask[0],
  // the Neon Visors (src/hero/visors.ts): vblade, vblade2, vgunner, vgunner2, vlookout and vhawk
  vlookout: GANG.lookout[0], vhawk: GANG.neon_hawk[0],
  // the jiangshi (src/hero/dead.ts)
  hopper: GANG.hopper[0], hopper2: GANG.hopper[1],
  ...Object.fromEntries(GANG.visor_blade.map((r, i) => [`vblade${i ? i + 1 : ''}`, r])), ...Object.fromEntries(GANG.visor_gunner.map((r, i) => [`vgunner${i ? i + 1 : ''}`, r])),
};
