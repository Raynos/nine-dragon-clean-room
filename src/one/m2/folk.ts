// Who has a part in the second mission, until their finished heads are there: Yun, Fei, the Rail King, the thieves in car nine, and the woman with the soup.
import { GANG, type GangRole } from '../../hero/gang';
import type { Outfit, RGB } from '../../hero/garments';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const HAIR = hex(0x17130f);
const plain = (coat: RGB, hem: number, legs: RGB, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({
  coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.08, sleeve: 1.8, sash: null, belt: null }, trousers: legs, boots: { col: hex(0x2b2724), top: 1.2, sole: 0.02 },
  bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more,
});
/** a patched orange coat, and half behind a pillar */
export const FEI: GangRole = { seed: 931, params: { sex: 1, age: 22, height: 1.6, build: -0.5, muscle: 0.1, skin: 0.36, legRatio: 0.2, face: { jawWidth: -0.4, cheek: 0.3, eyeSize: 0.4, fat: -0.1, noseLen: -0.2 } }, outfit: plain(hex(0xc8641f), 0.5, hex(0x35383f), { col: HAIR, style: 'short' }, { wraps: hex(0x8f7a55) }) };
/** huge, bald, a railway coat to the shin, one steel arm */
export const RAIL_KING: GangRole = { ...GANG.red_pole[0], seed: 399, outfit: { ...GANG.red_pole[0].outfit, coat: { ...GANG.red_pole[0].outfit.coat, col: hex(0x3a2621), trim: hex(0xa4834a), sash: null }, carp: null, chrome: { col: [0.42, 0.45, 0.47], plate: [0.3, 0.27, 0.22] } } };
/** two who put their sacks down by themselves */
export const THIEVES: readonly GangRole[] = [
  { seed: 941, params: { sex: 0, age: 34, height: 1.71, build: 0.2, muscle: 0.4, skin: 0.56, face: { jawWidth: 0.3, brow: 0.3, fat: 0.2 } }, outfit: plain(hex(0x55604a), 0.7, hex(0x2d2f33), { col: HAIR, style: 'short' }) },
  { seed: 942, params: { sex: 0, age: 27, height: 1.77, build: -0.4, muscle: 0.3, skin: 0.33, face: { jawWidth: -0.2, chin: 0.4, fat: -0.4 } }, outfit: plain(hex(0x6a4a3a), 0.66, hex(0x3a3630), { col: HAIR, style: 'bun' }) },
];
export const SOUP: GangRole = { seed: 951, params: { sex: 1, age: 47, height: 1.6, build: 0.2, muscle: 0.1, skin: 0.49, face: { cheek: 0.4, fat: 0.4 } }, outfit: plain(hex(0x4d6d78), 0.58, hex(0x30343a), { col: hex(0x2c2926), style: 'bun' }) };
