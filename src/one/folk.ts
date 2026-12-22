// Who is in the first mission's market without fighting: Mrs Fong, for whoever stands her up (one/standing.ts, films). Her head comes from src/faces.
import type { GangRole } from '../hero/gang';
import type { RGB } from '../hero/garments';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
/** seventy, tall, straight: a rose work coat with rolled sleeves, and trainers. Her head brings the white plait: Worn.on(body, 'mrs-fong', { close: true }) */
export const FONG: GangRole = {
  seed: 921, params: { sex: 1, age: 72, height: 1.78, build: -0.35, muscle: 0.35, skin: 0.36, legRatio: 0.25, face: { jawWidth: -0.1, chin: 0.35, cheek: 0.6, brow: 0.05, browTilt: 0.25, fat: -0.5, eyeSize: -0.1, noseLen: 0.3 } },
  outfit: {
    coat: { col: hex(0xb0707c), trim: hex(0x8a4f5c), hem: 0.52, flare: 0.07, sleeve: 1.5, sash: null, belt: null, collar: 0.024 }, trousers: hex(0x3a3b42), boots: { col: hex(0xd8d6cf), top: 1.8, sole: 0.034, soleCol: hex(0xe9e7e0) },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: hex(0xd9d8d2), style: 'bun', cut: 'brushed' }, buttons: hex(0x6a3f4a), held: null,
  },
};
/** the colours of her four with the hose: canvas coats, washed out, no two the same */
export const CANVAS = [0xa8987a, 0x9c9072, 0xb0a48a, 0x93876c].map(hex);
