// Who has a part in the fourth mission, until their finished heads are there. Mrs Fong, Fei and Kang are the other missions' own.
import type { GangRole } from '../../hero/gang';
import type { Outfit, RGB } from '../../hero/garments';
import { HO as CREW_HO } from '../../foes/clips/crew';
import { KANG } from '../m3/kang-look';

export { FONG } from '../folk';
export { FEI } from '../m2/folk';
export { SERGEANT } from '../../foes/clips/crew';
export { KANG };
const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const HAIR = hex(0x17130f), GREY = hex(0x9a9791), INK = hex(0x1b1b20);
const plain = (coat: RGB, hem: number, legs: RGB, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({
  coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.08, sleeve: 1.8, sash: null, belt: null }, trousers: legs, boots: { col: hex(0x2b2724), top: 1.2, sole: 0.02 },
  bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more,
});
/** strong as a porter, her hair up, a sleeveless blue work coat */
export const YUN: GangRole = { seed: 961, params: { sex: 1, age: 29, height: 1.7, build: 0.35, muscle: 0.75, skin: 0.42, legRatio: 0.1, face: { jawWidth: 0.2, cheek: 0.3, eyeSize: 0.2, fat: 0.1 } }, outfit: plain(hex(0x2f5673), 0.66, hex(0x3a3630), { col: HAIR, style: 'bun' }, { wraps: hex(0xb9a27c) }) };
/** the red coat folded away: a brown cardigan, and nowhere to put his hands. The cap stays on: his finished head has no hair under it */
export const GUEST: GangRole = { ...KANG, outfit: { ...KANG.outfit, coat: { col: hex(0x6b4a30), trim: hex(0x54391f), hem: 0.78, flare: 0.03, sleeve: 1.8, sash: null, belt: null }, wraps: null } };
/** a clear raincoat, a wide clear hat, two short curved knives */
export const RAIN: GangRole = { seed: 971, params: { sex: 1, age: 58, height: 1.68, build: -0.6, muscle: 0.4, skin: 0.34, legRatio: 0.3, face: { jawWidth: -0.2, chin: 0.3, cheek: 0.7, brow: 0.2, browTilt: 0.4, fat: -0.6, noseLen: 0.2 } }, outfit: plain(hex(0xb9ccd4), 0.42, INK, { col: hex(0xc9cbca), style: 'bun' }, { hat: { col: hex(0xc4d8df), radius: 0.34, height: 0.13 }, held: 'butterfly' }) };
/** and her hat beside her, when she talks */
export const RAIN_TALKS: GangRole = { ...RAIN, outfit: { ...RAIN.outfit, hat: null, held: null } };
/** Ho out of uniform, in a tie */
export const HO: GangRole = { ...CREW_HO, seed: 878, outfit: plain(hex(0x2c3550), 0.72, INK, { col: HAIR, style: 'short' }, { buttons: hex(0xd8d2c2) }) };
export const MOTHER: GangRole = { seed: 982, params: { sex: 1, age: 55, height: 1.46, build: 0.1, muscle: 0.1, skin: 0.4, face: { cheek: 0.4, fat: 0.2 } }, outfit: plain(hex(0x6a2f45), 0.5, hex(0x2a2a30), { col: hex(0x3a3633), style: 'bun' }) };
export const LATE: GangRole = { seed: 983, params: { sex: 0, age: 76, height: 1.62, build: -0.3, muscle: 0.1, skin: 0.42, face: { cheek: 0.4, fat: -0.4, noseLen: 0.3 } }, outfit: plain(hex(0x4f5a4a), 0.62, hex(0x33312d), { col: GREY, style: 'short' }) };
/** the thin woman in the doorway, who is cold */
export const COLD_LADY: GangRole = { seed: 984, params: { sex: 1, age: 51, height: 1.66, build: -0.8, muscle: 0.1, skin: 0.34, face: { cheek: 0.5, fat: -0.6 } }, outfit: plain(hex(0x3d5a55), 0.4, hex(0x2a2a30), { col: HAIR, style: 'bun' }) };
export const COATED: GangRole = { ...COLD_LADY, outfit: plain(hex(0x77787a), 0.4, hex(0x2a2a30), { col: HAIR, style: 'bun' }) };
/** whoever comes to the show, and whoever waits on the stair: no two alike beside one another */
export const PUBLIC: readonly GangRole[] = [
  [0, 66, 1.68, -0.2, 0x3b4652, 0x9a9791, 'short'], [1, 61, 1.56, 0.3, 0x74424a, 0x2c2926, 'bun'], [0, 38, 1.74, 0.1, 0x55604a, 0x17130f, 'short'], [1, 33, 1.63, -0.3, 0x3f6a72, 0x17130f, 'long'], [0, 52, 1.7, 0.6, 0x5a4636, 0x3a3633, 'short'], [1, 70, 1.52, 0, 0x4b4a63, 0xc9c7c0, 'bun'], [0, 24, 1.77, -0.5, 0x7a5a2c, 0x17130f, 'short'], [1, 44, 1.6, 0.2, 0x3a5a3f, 0x17130f, 'bun'],
].map(([sex, age, height, build, coat, hair, style], i) => ({ seed: 990 + i, params: { sex, age, height, build, muscle: 0.2, skin: 0.36 + 0.02 * (i % 4), face: { cheek: 0.1 * (i % 5), jawWidth: 0.3 - 0.1 * (i % 6), fat: 0.12 * (i % 4) - 0.2 } }, outfit: plain(hex(coat as number), 0.5 + 0.04 * (i % 5), hex([0x2d2f33, 0x3a3630, 0x26262c][i % 3]), { col: hex(hair as number), style: style as 'bun' }) }) as GangRole);
