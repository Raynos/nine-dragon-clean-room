// What people wear in daylight: plain bright cotton, short coats and shirts, nobody like the next. A person is dressed by
// their own seed and stays so: the body they are lent near by is dyed for them, and the figure far off has the same colours.
import type { Outfit } from '../hero/garments';
import { townOutfit } from '../hero/outfits';
import { hash2 } from '../core/rng';
import type { StreetVoiceId } from './lines';

export type RGB = [number, number, number];
/** the three things that are dyed */
export interface Dye { coat: RGB; trim: RGB; legs: RGB }

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
// (no deep blue coat: that is the railway's, and only its people wear it)
const SHIRT = [0xf3efe4, 0xe9e4d4, 0x7cc4e4, 0xf08c6a, 0xd9483b, 0xe8b13a, 0x3f9b7a, 0xe58aa0, 0x86b8d8, 0xc9653a, 0x6f9f4a, 0xf0d9a8, 0x8a5fa8, 0x2aa3a0].map(hex);
const LEGS = [0x44587c, 0x6a6c74, 0x8f7658, 0x3f6f96, 0xa89a7c, 0xa8474a, 0x6a8ca8, 0xd8ccb0, 0x4f7f6c].map(hex);
const TRIM = [0xd9483b, 0xf0c24a, 0xf3efe4, 0x2f6fa8, 0x3f9b7a, 0x22262c].map(hex);
/** who wears what their work asks for */
const WORK: Partial<Record<StreetVoiceId | 'child' | 'guard' | 'thief' | 'lion', Partial<Dye>>> = {
  bun: { coat: hex(0xf6f3ea) }, skewer: { trim: hex(0xd9483b) }, guard: { coat: hex(0xb92b23), trim: hex(0x22262c), legs: hex(0x24272d) }, thief: { coat: hex(0x6f7a72), legs: hex(0x3a3a3e) }, lion: { coat: hex(0xe8b13a), trim: hex(0xd9483b), legs: hex(0xe8b13a) },
};
const pick = <T>(l: readonly T[], seed: number, k: number): T => l[Math.floor(hash2(seed, k) * l.length) % l.length];

export function dyeOf(seed: number, kind: StreetVoiceId | 'child' | 'guard' | 'thief' | 'lion'): Dye {
  return { coat: pick(SHIRT, seed, 61), trim: pick(TRIM, seed, 62), legs: pick(LEGS, seed, 63), ...WORK[kind] };
}

/** marks in place of colours: what is dyed afterwards is found by them */
const COAT: RGB = [1, 0, 0], TRIMMED: RGB = [0, 1, 0], LEG: RGB = [0, 0, 1];
/** A body's clothes, cut by its seed, undyed. In the sun nobody wears a long coat, and one in five a straw hat. */
export function cut(seed: number, age: number, o: { hat?: boolean; long?: boolean; hair?: Outfit['hair']['style'] } = {}): Outfit {
  const w = townOutfit(seed, age), long = o.long ?? hash2(seed, 64) < 0.25;
  return {
    ...w, coat: { ...w.coat, col: COAT, trim: hash2(seed, 65) < 0.5 ? TRIMMED : COAT, hem: long ? 0.5 : 0.82, flare: long ? 0.1 : 0.075, sleeve: hash2(seed, 66) < 0.55 ? 0.9 : 1.7, sash: hash2(seed, 67) < 0.35 ? TRIMMED : null },
    // (`top` is how far down the leg a boot begins, 2 the ankle: shoes, so that the trousers show)
    trousers: LEG, boots: { col: hash2(seed, 69) < 0.5 ? hex(0x5a4030) : hex(0x2e3036), top: 1.66, sole: 0.018 }, scarf: null, ...(o.hair && { hair: { ...w.hair, style: o.hair } }), hat: o.hat ?? hash2(seed, 68) < 0.2 ? { col: hex(0xd9b978), radius: 0.24, height: 0.12 } : null,
  };
}
/** Of a vertex's colour: how much of each dye it takes, or null for a colour of its own (skin, hair, leather, straw). */
export function dyed(r: number, g: number, b: number): [number, number, number] | null {
  const most = Math.max(r, g, b);
  return most > 0.15 && r + g + b - most < 0.02 * most ? [r, g, b] : null;
}
