// Kang, the doorman of the Red Door (M3): thin and old, a red coat to the knee, white gloves, a cap with a peak, and shoes that are perfect.
import type { GangRole } from '../../hero/gang';
import type { RGB } from '../../hero/garments';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const RED = hex(0x9c1f1c), BRASS = hex(0xb08a3c), INK = hex(0x16161a), WHITE = hex(0xece7dc), GREY = hex(0x8d8a84);
export const KANG: GangRole = {
  seed: 903,
  params: { sex: 0, age: 71, height: 1.76, build: -0.7, muscle: 0.35, skin: 0.38, legRatio: 0.2, face: { jawWidth: -0.1, chin: 0.3, cheek: 0.6, brow: 0.4, browTilt: 0.1, fat: -0.7, noseLen: 0.3 } },
  outfit: {
    coat: { col: RED, trim: BRASS, hem: 0.5, flare: 0.08, sleeve: 1.9, sash: null, belt: INK, pressed: true }, trousers: INK, boots: { col: INK, top: 1.8, sole: 0.02, polished: true },
    // (the gloves: white from the wrist up, until the body has hands of another colour than its face)
    bracers: null, wraps: WHITE, scarf: null, hat: null, sword: false, hook: false, hair: { col: GREY, style: 'short' }, cap: { col: RED, band: BRASS, peak: INK }, held: null,
  },
};
