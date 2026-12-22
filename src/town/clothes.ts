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
const SHIRT = [0xc4b69b, 0xa79a8b, 0x538796, 0xc46f53, 0xa0312b, 0xc39042, 0x35745c, 0xa95868, 0x667d8c, 0xa14d28, 0x797d44, 0xc4ad87, 0x71546d, 0x357570].map(hex);
const LEGS = [0x3c4149, 0x514b48, 0x72563d, 0x425465, 0x827363, 0x6a3939, 0x5e666e, 0xaca18e, 0x3d554c].map(hex);
const TRIM = [0xb43125, 0xe4aa52, 0xd1bfa3, 0x35557b, 0x296853, 0x282527].map(hex);
/** who wears what their work asks for */
const WORK: Partial<Record<StreetVoiceId | 'child' | 'guard' | 'thief' | 'lion', Partial<Dye>>> = {
  bun: { coat: hex(0xd7c7aa) }, skewer: { trim: hex(0xd9483b) }, guard: { coat: hex(0xb92b23), trim: hex(0x22262c), legs: hex(0x24272d) }, thief: { coat: hex(0x6f7a72), legs: hex(0x3a3a3e) }, lion: { coat: hex(0xe8b13a), trim: hex(0xd9483b), legs: hex(0xe8b13a) },
};
const pick = <T>(l: readonly T[], seed: number, k: number): T => l[Math.floor(hash2(seed, k) * l.length) % l.length];

export function dyeOf(seed: number, kind: StreetVoiceId | 'child' | 'guard' | 'thief' | 'lion'): Dye {
  return { coat: pick(SHIRT, seed, 61), trim: pick(TRIM, seed, 62), legs: pick(LEGS, seed, 63), ...WORK[kind] };
}

/** marks in place of colours: what is dyed afterwards is found by them */
const COAT: RGB = [1, 0, 0], TRIMMED: RGB = [0, 1, 0], LEG: RGB = [0, 0, 1];
// Repeated bodies of a trade carry the same silhouette. Their fabric,
// piping and trousers are dyed from the resident's own stable seed.
export type Trade = 'shop' | 'porter' | 'granny' | 'bun' | 'tiles' | 'skewer' | 'child';

const HIDE = hex(0x59392b), COIN = hex(0xd3a25c), LINEN = hex(0xddd0b5);
const LEAF = hex(0x39574b), ASH = hex(0x353439);
/** Give the wrists room to clear the flared hem in a relaxed stance. */
export const armRoom = (o: Outfit) => 0.086 + o.coat.flare * 0.65 + (o.coat.sash ? 0.021 : 0);
export const mannerOf = (seed: number, age: number) => ({
  phase: hash2(seed, 91) * Math.PI * 2,
  side: hash2(seed, 92) > 0.5 ? 1 : -1,
  pace: (age < 14 ? 1.26 : age > 62 ? 0.81 : 0.96) * (0.88 + hash2(seed, 93) * 0.24),
  rest: 0.56 + hash2(seed, 94) * 0.53,
});

function atWork(base: Outfit, work: Trade): Outfit {
  const coat = { ...base.coat, trim: TRIMMED };
  switch (work) {
    case 'shop':
      return { ...base, coat: { ...coat, sleeve: 1.55, hem: 0.73, sash: TRIMMED }, buttons: COIN };
    case 'porter':
      return { ...base, coat: { ...coat, sleeve: 0.92, belt: HIDE, sleeves: LINEN }, towel: { col: LINEN, stripe: TRIMMED }, buttons: COIN };
    case 'granny':
      return { ...base, coat: { ...coat, sleeve: 1.8, sash: TRIMMED }, satchel: hex(0x643831), buttons: COIN };
    case 'bun':
      return { ...base, coat: { ...coat, sleeve: 1.19, trim: LEAF }, apron: { col: LEAF, edge: LINEN }, towel: { col: LINEN, stripe: hex(0xb24233) } };
    case 'tiles':
      return { ...base, coat: { ...coat, sleeve: 1.6, sash: ASH, belt: HIDE }, hair: { ...base.hair, style: 'short' }, buttons: hex(0xb48959) };
    case 'skewer':
      return { ...base, coat: { ...coat, sleeve: 0.78, belt: HIDE, hem: 0.73 }, apron: { col: ASH, edge: TRIMMED }, hair: { ...base.hair, cut: 'brushed' } };
    case 'child':
      return { ...base, coat: { ...coat, sleeve: 1.48, sleeves: LINEN, sash: null }, satchel: hex(0xb06534) };
  }
}

/** A body's clothes, cut by its seed, undyed. In the sun nobody wears a long coat, and one in five a straw hat. */
export function cut(seed: number, age: number, o: { hat?: boolean; long?: boolean; hair?: Outfit['hair']['style']; work?: Trade } = {}): Outfit {
  const w = townOutfit(seed, age), long = o.long ?? hash2(seed, 64) < 0.25;
  const base: Outfit = {
    ...w, coat: { ...w.coat, col: COAT, trim: hash2(seed, 65) < 0.5 ? TRIMMED : COAT, hem: long ? 0.5 : 0.82, flare: long ? 0.1 : 0.075, sleeve: hash2(seed, 66) < 0.55 ? 0.9 : 1.7, sash: hash2(seed, 67) < 0.35 ? TRIMMED : null },
    // (`top` is how far down the leg a boot begins, 2 the ankle: shoes, so that the trousers show)
    trousers: LEG, boots: { col: hash2(seed, 69) < 0.5 ? hex(0x5a4030) : hex(0x2e3036), top: 1.66, sole: 0.018 }, scarf: null, ...(o.hair && { hair: { ...w.hair, style: o.hair } }), hat: o.hat ?? hash2(seed, 68) < 0.2 ? { col: hex(0xd9b978), radius: 0.24, height: 0.12 } : null,
  };
  return o.work ? atWork(base, o.work) : base;
}
/** those clothes in the colours somebody wears them in: every mark is replaced */
export function inDye(o: Outfit, d: Dye): Outfit {
  const marks: readonly (readonly [RGB, RGB])[] = [[COAT, d.coat], [TRIMMED, d.trim], [LEG, d.legs]];
  const go = (v: unknown): unknown => {
    if (Array.isArray(v)) return marks.find(([m]) => v.length === 3 && m.every((c, k) => c === v[k]))?.[1] ?? v;
    return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, go(w)])) : v;
  };
  return go(o) as Outfit;
}
/** Of a vertex's colour: how much of each dye it takes, or null for a colour of its own (skin, hair, leather, straw). */
export function dyed(r: number, g: number, b: number): [number, number, number] | null {
  const most = Math.max(r, g, b);
  return most > 0.15 && r + g + b - most < 0.02 * most ? [r, g, b] : null;
}
