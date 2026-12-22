// Who has a part in the fifth mission, until their finished heads are there. Mrs Fong, Yun, Fei and Kang are the other missions' own.
import type { GangRole } from '../hero/gang';
import type { Outfit, RGB } from '../hero/garments';

export { FEI, FONG, KANG, PUBLIC, YUN } from './m4/folk';
const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const plain = (coat: RGB, hem: number, legs: RGB, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({
  coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.05, sleeve: 1.8, sash: null, belt: null }, trousers: legs, boots: { col: hex(0x14161a), top: 1.3, sole: 0.03 },
  bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more,
});
/** Foreman Wu, sixty-eight, small: the grey coat of the switch house, rubber boots and gloves, short grey hair combed back, as her finished head and her portrait have it */
export const WU_ROLE: GangRole = { seed: 1005, params: { sex: 1, age: 68, height: 1.55, build: -0.2, muscle: 0.4, skin: 0.4, legRatio: 0, face: { jawWidth: 0.1, chin: 0.2, cheek: 0.5, brow: 0.25, browTilt: 0.2, fat: -0.3, eyeSize: -0.1, noseLen: 0.1 } }, outfit: plain(hex(0x6d7276), 0.5, hex(0x33363b), { col: hex(0x9c9b97), style: 'short' }, { wraps: hex(0x9a3b22) }) };
/** Mrs Peng, who has a wardrobe */
export const PENG: GangRole = { seed: 1011, params: { sex: 1, age: 58, height: 1.6, build: 0.45, muscle: 0.3, skin: 0.4, face: { cheek: 0.6, fat: 0.5, jawWidth: 0.2 } }, outfit: plain(hex(0x7c3f52), 0.5, hex(0x2f3138), { col: hex(0x2c2926), style: 'bun' }, { wraps: hex(0xb7a88c) }) };
/** the man with the glue pot */
export const GLUE: GangRole = { seed: 1012, params: { sex: 0, age: 63, height: 1.68, build: -0.3, muscle: 0.2, skin: 0.42, face: { cheek: 0.3, fat: -0.3, noseLen: 0.2 } }, outfit: plain(hex(0x4d5a4c), 0.6, hex(0x34322d), { col: hex(0x9a9791), style: 'short' }) };
