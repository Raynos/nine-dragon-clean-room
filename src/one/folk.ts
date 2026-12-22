// Who is in the first mission's market without fighting: Mrs Fong, for whoever stands her up (one/standing.ts, films). Her head comes from src/faces.
import type { GangRole } from '../hero/gang';
import type { RGB } from '../hero/garments';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
/** seventy, tall, straight: a work coat of faded red, its brown cuffs turned back, wet along the hem (docs/mockups/both-hands/cast/queen-2-approved.jpg), and trainers. Her head brings the white plait: Worn.on(body, 'mrs-fong', { close: true }) */
export const FONG: GangRole = {
  seed: 921, params: { sex: 1, age: 78, height: 1.76, build: -0.6, muscle: 0.05, shoulders: 0.87, waist: 0.045, skin: 0.3, legRatio: 0.25, face: { jawWidth: -0.1, chin: 0.35, cheek: 0.6, brow: 0.05, browTilt: 0.25, fat: -0.5, eyeSize: -0.1, noseLen: 0.3 } },
  outfit: {
    coat: { col: hex(0x793f45), trim: hex(0x5f3237), cuffs: hex(0x6b523a), worn: hex(0x2f2220), hem: 0.37, flare: 0.09, sleeve: 1.5, wide: 0.55, meter: true, sash: null, belt: hex(0x2e231d), collar: 0.005 }, trousers: hex(0x2f2c2c), boots: { col: hex(0x6b6763), top: 1.8, sole: 0.034, soleCol: hex(0xb9b2a4) },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: hex(0xd9d8d2), style: 'bun', cut: 'brushed' }, buttons: hex(0x4a2a2c), held: null,
  },
};
/** the colours of her four with the hose: canvas coats, washed out, no two the same */
export const CANVAS = [0xa8987a, 0x9c9072, 0xb0a48a, 0x93876c].map(hex);
