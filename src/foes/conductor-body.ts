// The Conductor's body: a railway man's long blue coat, brushed and mended, and the cap he should have handed in.
import { CARP, type GangRole } from '../hero/gang';
import type { RGB } from '../hero/garments';

const COAT: RGB = [0.03, 0.062, 0.125], GREY: RGB = [0.2, 0.19, 0.18];
export const CONDUCTOR: GangRole = {
  seed: 1931, params: { sex: 0, age: 58, height: 1.72, build: -0.2, muscle: 0.1, skin: 0.44, face: { jawWidth: -0.1, chin: 0.1, cheek: 0.4, brow: 0.3, noseWidth: 0.1, noseBridge: 0.1, fat: -0.4 } },
  outfit: {
    coat: { col: COAT, trim: CARP.gold, hem: 0.62, flare: 0.08, sleeve: 1.8, sash: null, belt: CARP.ink }, trousers: [0.02, 0.03, 0.055], boots: { col: CARP.ink, top: 1.75, sole: 0.02 }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
    hair: { col: GREY, style: 'short' }, cap: { col: COAT, band: CARP.gold }, held: 'fists',
  },
} as GangRole;
