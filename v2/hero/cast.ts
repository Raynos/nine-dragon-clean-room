// The people of the viewer's proof scene: invented faces, from numbers.
import type { BodyParams, FaceParams } from '../src/hero/params';
import { COURIER } from '../src/hero/params';
import { COURIER_OUTFIT, type Outfit } from '../src/hero/garments';

export interface Role { params: Partial<Omit<BodyParams, 'face'>> & { face?: Partial<FaceParams> }; seed: number; outfit: Outfit }

/** Old Yeung: late seventies, frail and kind. Keeps a stall at the foot of the stairs. */
const grandpa: Role = {
  seed: 41,
  params: { height: 1.61, build: -0.55, muscle: 0.1, sex: 0, age: 78, skin: 0.42, legRatio: -0.2, headScale: 1.02,
    face: { jawWidth: -0.1, chin: -0.1, cheek: 0.5, noseLen: 0.35, noseWidth: 0.35, noseBridge: -0.1, eyeSize: -0.35, eyeTilt: -0.25, eyeSpace: 0, lidFold: 0.6, lips: -0.5, mouthWidth: 0.2, brow: 0.1, browTilt: -0.5, fat: -0.55 } },
  outfit: {
    coat: { col: [0.085, 0.075, 0.06], trim: [0.085, 0.075, 0.06], hem: 0.62, flare: 0.05, sleeve: 1.72, sash: null, belt: null },
    trousers: [0.03, 0.03, 0.034], boots: { col: [0.035, 0.03, 0.026], top: 1.75, sole: 0.014 }, bracers: null,
    scarf: null, hat: null, sword: false, hook: false, hair: { col: [0.34, 0.33, 0.32], style: 'short' },
  },
};
/** Siu Ling: fifteen, quick and cheeky. Knows every stair in the ward. */
const girl: Role = {
  seed: 67,
  params: { height: 1.53, build: -0.45, muscle: 0.3, sex: 1, age: 15, skin: 0.36, legRatio: 0.3, headScale: 1.03,
    face: { jawWidth: -0.35, chin: -0.25, cheek: 0.3, noseLen: -0.5, noseWidth: -0.1, noseBridge: -0.35, eyeSize: 0.6, eyeTilt: 0.4, eyeSpace: 0.2, lidFold: 0.3, lips: 0.2, mouthWidth: 0.15, brow: -0.6, browTilt: 0.1, fat: 0.2 } },
  outfit: {
    coat: { col: [0.2, 0.11, 0.025], trim: [0.03, 0.16, 0.15], hem: 0.86, flare: 0.03, sleeve: 1.35, sash: [0.03, 0.16, 0.15], belt: null },
    trousers: [0.03, 0.036, 0.05], boots: { col: [0.045, 0.035, 0.03], top: 1.6, sole: 0.02 }, bracers: null,
    scarf: null, hat: null, sword: false, hook: false, hair: { col: [0.014, 0.012, 0.012], style: 'long' },
  },
};
export const CAST: Record<string, Role> = { courier: { params: COURIER, seed: 1, outfit: COURIER_OUTFIT }, grandpa, girl };
