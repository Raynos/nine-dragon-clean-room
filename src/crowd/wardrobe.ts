// What people wear down here at night: jackets, aprons, long wet coats, boots; dark and worn, and one warm piece here and there.
// The cut belongs to a body (WEAR), the colours to whoever has it (nightDye), as in the street by day (town/clothes.ts).
import { hairOf, type CutName } from '../hero/cuts';
import type { Outfit } from '../hero/garments';
import { hash2 } from '../core/rng';
import type { Dye, RGB } from '../town/clothes';
import type { LookId } from '../town/looks';
import { wanted, type Wanted } from './cut';
import type { Plain } from './near';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
/** brown, black and olive, wet, and one slate: under a blue sky whatever is grey turns blue */
const COAT = [0x2f251d, 0x1d1a18, 0x35331f, 0x41301f, 0x24211d, 0x2c2e20, 0x4b3826, 0x191a1c, 0x39302a, 0x2c323a].map(hex);
/** (a lamp two metres off makes a white shirt a white hole: pale down here is the colour of old linen) one in ten has something pale or faded, one in eight something warm; everybody else is in dark, wet cloth, as in the painted street (02b) */
const PALE = [0x847b69, 0x75746d, 0x817056, 0x6d7478, 0x66736e, 0x878173].map(hex), WARM = [0x74301f, 0x7d5526, 0x5e2a26, 0x6b4a1e].map(hex);
const TRIM = [0x6b2c1b, 0x6a4a22, 0x33302a, 0x2a2521, 0x2b3c37, 0x4d4434].map(hex);
const LEGS = [0x25221e, 0x33291f, 0x1d1e20, 0x313225, 0x3b332a, 0x2a2e36].map(hex);
const HIDE = hex(0x6a4a2f), INK = hex(0x17171a), ASH = hex(0x3a3a3c), LINEN = hex(0x8f8877), RUST = hex(0x8a3a22), OCHRE = hex(0x96692b), MOSS = hex(0x36423a);
const pick = <T>(l: readonly T[], seed: number, k: number): T => l[Math.floor(hash2(seed, k) * l.length) % l.length];

export function nightDye(seed: number): Dye {
  const k = hash2(seed, 171);
  return { coat: k < 0.1 ? pick(PALE, seed, 172) : k < 0.225 ? pick(WARM, seed, 173) : pick(COAT, seed, 174), trim: pick(TRIM, seed, 175), legs: pick(LEGS, seed, 176) };
}

/** Work clothes, for halls and drains: the browns, blacks and olives alone (the slate turns blue), one warm coat in ten, none pale */
const WORK = COAT.slice(0, 8), WORK_TRIM = TRIM.slice(2, 4), WORK_LEGS = LEGS.slice(0, 5);
export function workDye(seed: number): Dye { return { coat: hash2(seed, 171) < 0.1 ? pick(WARM, seed, 173) : pick(WORK, seed, 174), trim: pick(WORK_TRIM, seed, 175), legs: pick(WORK_LEGS, seed, 176) }; }

type Wear = Partial<Omit<Outfit, 'coat'>> & { coat?: Partial<Outfit['coat']> };
/** (`top`: 1 is at the knee, 2 at the ankle: work shoes, under the trousers) */
const boots = (top = 1.2): Outfit['boots'] => ({ col: INK, top: Math.max(1.68, top), sole: 0.024 });
/** by look, and which of that look it is */
const WEAR: Readonly<Record<LookId, readonly Wear[]>> = {
  shop: [
    { coat: { hem: 0.56, sleeve: 1.75, belt: null }, boots: boots(1), satchel: HIDE, buttons: hex(0x3a3430) },
    { coat: { hem: 0.8, sleeve: 1.7, belt: null }, boots: boots(1.3), buttons: hex(0x8a6a3a) },
    { coat: { hem: 0.42, sleeve: 1.8, belt: null }, boots: boots(0.9), buttons: hex(0x8a6a3a) },
    { coat: { hem: 0.8, sleeve: 1.7, belt: null }, boots: boots(1.4), satchel: MOSS },
    { coat: { hem: 0.56, sleeve: 1.75, belt: HIDE }, boots: boots(1.1), satchel: HIDE, buttons: hex(0x8a6a3a) },
  ],
  porter: [
    { coat: { hem: 0.82, sleeve: 1.75, belt: HIDE }, boots: boots(1.1), wraps: null, buttons: hex(0x8a6a3a), satchel: MOSS },
    { coat: { hem: 0.72, sleeve: 1.75, belt: null }, boots: boots(1.2), satchel: HIDE },
    { coat: { hem: 0.8, sleeve: 1.2, belt: null }, boots: boots(1), buttons: hex(0x8a6a3a), satchel: HIDE },
    { coat: { hem: 0.82, sleeve: 0.95, sleeves: ASH, belt: HIDE }, boots: boots(1.3), cap: { col: INK, band: ASH, peak: INK } },
    { coat: { hem: 0.76, sleeve: 1.75, belt: null }, boots: boots(1.2), hood: MOSS },
  ],
  granny: [
    { coat: { hem: 0.5, flare: 0.1, sleeve: 1.7, belt: null }, boots: boots(1.6) },
    { coat: { hem: 0.42, flare: 0.1, sleeve: 1.75, belt: null }, boots: boots(1.5), satchel: HIDE },
    { coat: { hem: 0.6, sleeve: 1.7 }, boots: boots(1.6) },
  ],
  bun: [
    { coat: { hem: 0.72, sleeve: 1.1, belt: null }, boots: boots(1.5), apron: { col: ASH, edge: RUST }, band: LINEN, towel: null },
    { coat: { hem: 0.78, sleeve: 1.7, belt: null }, boots: boots(1.3), apron: null, towel: null, satchel: HIDE },
  ],
  tiles: [
    { coat: { hem: 0.44, flare: 0.08, sleeve: 1.8, belt: HIDE, sash: null }, boots: boots(1.2), hat: null, buttons: hex(0x8a6a3a), satchel: MOSS },
    { coat: { hem: 0.74, sleeve: 1.75, belt: null, sash: null }, boots: boots(1.3), hat: null, cap: { col: ASH, band: INK, peak: ASH } },
    { coat: { hem: 0.8, sleeve: 1.15, belt: null, sash: null }, boots: boots(1.2), hat: null, towel: { col: LINEN, stripe: OCHRE } },
  ],
  skewer: [
    { coat: { hem: 0.78, sleeve: 0.8, belt: null }, boots: boots(1.5), apron: { col: hex(0x6e6858), edge: RUST }, band: LINEN },
    { coat: { hem: 0.74, sleeve: 0.85, belt: null }, boots: boots(1.4), apron: { col: INK, edge: OCHRE } },
    { coat: { hem: 0.8, sleeve: 1.7, belt: HIDE }, boots: boots(1.2), apron: null },
  ],
  // (no hood: from behind, on so small a body, it was a smooth red ball in place of a head)
  child: [{ coat: { hem: 0.7, sleeve: 1.7 }, boots: boots(1.4), cap: { col: ASH, band: INK, peak: INK } }, { coat: { hem: 0.78, sleeve: 1.7 }, boots: boots(1.4) }],
};
/** the one everybody's eye goes to */
export const HER = 'her';
const HER_WEAR: Wear = {
  coat: { hem: 0.37, flare: 0.08, sleeve: 1.1, sleeves: hex(0x4a4a52), sash: null, belt: null }, boots: { col: hex(0x5a3d26), top: 1.2, sole: 0.03 },
  bracers: null, satchel: null, hat: null, buttons: null, hair: { col: [0.012, 0.011, 0.012], style: 'bun', cut: 'brushed' }, pigtail: null,
};

const NIGHT: readonly LookId[] = [
  'porter', 'shop', 'granny', 'tiles', 'bun', 'skewer', 'child', 'shop', 'porter', 'child', 'granny', 'tiles', 'shop', 'porter', 'child', 'skewer',
  'shop', 'porter', 'tiles', 'shop', 'porter', 'bun', 'granny', 'skewer',
];
const STRAW = hex(0x6a5636), HAT = { col: STRAW, radius: 0.29, height: 0.15 };
/** No two outlines alike: by slot, how tall and how heavy, whose hair, and what is on the head or round the neck */
type Shape = Partial<Pick<Wanted['params'] & object, 'height' | 'build' | 'muscle' | 'age'>> & { hair?: Outfit['hair']['style']; cut?: Outfit['hair']['cut']; wear?: Wear };
const SHAPE: Readonly<Record<number, Shape>> = {
  0: { height: 1.81, build: 0.35, muscle: 0.7 }, 1: { height: 1.61, build: -0.1, hair: 'bun', wear: { scarf: { col: RUST, tail: 0.3 } } }, 2: { height: 1.5, build: 0.55 },
  3: { height: 1.66, build: 0.95, wear: { hat: HAT } }, /* (the two cooks and the man with the skewers: heavier than this, coat and apron together stood out like a balloon) */ 4: { height: 1.57, build: 0.4 }, 5: { height: 1.74, build: 0.25, muscle: 0.6 }, 6: { height: 1.16 }, 7: { height: 1.71, build: -0.35, hair: 'long' },
  8: { height: 1.69, build: -0.5, wear: { cap: { col: ASH, band: INK, peak: INK } } }, 9: { height: 1.34 }, 10: { height: 1.55, build: -0.4, wear: { scarf: { col: ASH, tail: 0.25 } } }, 11: { height: 1.75, build: -0.3, wear: { cap: { col: MOSS, band: INK, peak: INK } } },
  12: { height: 1.65, build: 0.5, hair: 'short', cut: 'parted' }, 13: { height: 1.87, build: 0.1, muscle: 0.5, wear: { scarf: { col: OCHRE, tail: 0.3 } } }, 15: { height: 1.68, build: 0.45 },
  16: { height: 1.58, build: 0.15, hair: 'bun', cut: 'brushed' }, 17: { height: 1.77, build: -0.25, cut: 'parted' }, 18: { height: 1.7, build: 0.45, wear: { hat: { ...HAT, radius: 0.265 } } },
  19: { height: 1.75, build: -0.45, hair: 'long', wear: { scarf: { col: MOSS, tail: 0.35 } } }, 20: { height: 1.63, build: 0.4 }, 21: { height: 1.63, build: 0 }, 22: { height: 1.47, build: 0.75, wear: { hat: { ...HAT, radius: 0.25 } } }, 23: { height: 1.8, build: -0.35, cut: 'brushed' },
};
function shaped(o: Wanted, slot: number): Wanted {
  const { hair, cut, wear, ...body } = SHAPE[slot] ?? {}, { coat, ...rest } = wear ?? {};
  return { ...o, params: { ...o.params, ...body }, outfit: { ...o.outfit, ...rest, coat: { ...o.outfit.coat, ...coat }, hair: { ...o.outfit.hair, ...(hair && { style: hair }), ...(cut && { cut }) } } };
}
/** by slot: whose hair is cut how, how grey it is, and how brown. Whatever sits on the head presses it flat */
const HAIR: Readonly<Record<number, readonly [CutName, grey?: number, brown?: number]>> = {
  0: ['crop'], 1: ['knot', 0, 0.4], 2: ['knot', 0.95], 3: ['thin', 0.7], 4: ['perm', 0.3], 5: ['crop', 0.1], 6: ['bowl', 0, 0.5], 7: ['bob'], 8: ['side', 0, 0.3], 9: ['bowl'], 10: ['perm', 0.8], 11: ['thin', 0.85],
  12: ['fringe', 0, 0.6], 13: ['side'], 14: ['plait', 0, 0.3], 15: ['back', 0.2], 16: ['plait'], 17: ['crop', 0, 0.3], 18: ['back', 0.6], 19: ['bob', 0, 0.5], 20: ['crop'], 21: ['perm', 0.45], 22: ['knot', 0.9], 23: ['side', 0.12],
};
const combed = (o: Wanted, slot: number): Wanted => { const h = HAIR[slot], w = o.outfit; return h ? { ...o, outfit: { ...w, hair: hairOf(h[0], h[1], h[2]) } } : o; };
/** (a street coat hangs straight: a wide hem is a dancer's) */
const dress = (o: Wanted, w: Wear): Wanted => ({ ...o, arms: 0.45, pleats: 0.55, loose: 0.8 + 0.5 * hash2(o.seed, 31), outfit: { ...o.outfit, towel: null, scarf: null, satchel: null, buttons: null, apron: null, ...w, coat: { ...o.outfit.coat, sleeves: undefined, ...w.coat, flare: 0.022 + 0.3 * (w.coat?.flare ?? 0.03) } } });
/** `n` bodies: the same faces as by day (cut.ts, ROSTER), in these clothes, and she in place of one of the children */
export function nightRoster(n = 24): Wanted[] {
  return Array.from({ length: n }, (_, i) => {
    const o = wanted(i), all = WEAR[NIGHT[i]];
    if (i !== 14) return combed(shaped(dress(o, all[o.variation % all.length]), i), i);
    const her = wanted(1);
    return { ...dress({ ...her, params: { ...her.params, age: 27, height: 1.73, build: -0.55, legRatio: 0.35 } }, HER_WEAR), key: HER, look: 'shop', variation: 9, hers: true, loose: undefined, pleats: 1 };
  });
}

/** The people of the city: the same, but the young women go in a jacket and a skirt. In dark cloth and from afar a street of long coats is a street of one person */
const SKIRTS: Readonly<Record<number, number>> = { 1: 0.42, 7: 0.46, 12: 0.37, 16: 0.44, 19: 0.4 };
/** and two more of the first twelve wear an apron: whoever sells is given one of these when both cooks are taken (view.ts, hand) */
const APRON: Readonly<Record<number, NonNullable<Wear['apron']>>> = { 7: { col: ASH, edge: RUST }, 8: { col: hex(0x6e6858), edge: OCHRE } };
export const cityRoster = (): Wanted[] => nightRoster(24).map((o, i): Wanted => (SKIRTS[i] ? { ...o, skirted: true, outfit: { ...o.outfit, coat: { ...o.outfit.coat, hem: SKIRTS[i], flare: 0.05 } } } : o)).map((o, i): Wanted => (APRON[i] ? { ...o, outfit: { ...o.outfit, satchel: null, hat: null, cap: null, apron: APRON[i] } } : o)).filter((o) => o.key !== HER);

/** Up in the sun: shirts and blouses, vests, thin trousers, cloth shoes; washed out and light, a check or a flower here and there */
const SHIRT = [0xcfc9ba, 0xb3aea3, 0xdedad1, 0xb8ab92, 0xb9c6cd, 0xa9a89f, 0xa6b8ab, 0xb0c2d0, 0x8fa5bc, 0xccbf9a, 0xdad7cc, 0xc9a7a2].map(hex), SLACKS = [0x6a6e74, 0x57606c, 0x7c7466, 0x8a8272, 0x4f565e, 0x9a9282].map(hex), LIGHT_TRIM = [0x7f95a0, 0x6a8f9a, 0xa89a72, 0x8a9a86].map(hex);
export function sunDye(seed: number): Dye { return { coat: pick(SHIRT, seed, 181), trim: pick(LIGHT_TRIM, seed, 182), legs: pick(SLACKS, seed, 183) }; }
const SHOE = hex(0x3a342e), SANDAL = hex(0x8f7050), WHITE = hex(0xdedacf), PEARL = hex(0xb4aea0), SUN_HAT = { col: hex(0xc9a86a), radius: 0.24, height: 0.12 };
/** `at`: his the open shirt and the bird; hers the sunshade; the carter's bare arms */
export const OLD_MAN = 'old man', CARTER = 'carter', COOK = 'cook', MOTHER = 'mother', BOY = 'boy', GIRL = 'girl', GRANNY = 'granny', BEARER = 'bearer';
export function sunRoster(n = 24): Wanted[] {
  return Array.from({ length: n }, (_, i): Wanted => {
    const look = NIGHT[i], o = wanted(i), child = look === 'child', cook = look === 'bun' || look === 'skewer', k = hash2(i, 41);
    const w: Wear = { coat: { hem: look === 'granny' ? 0.74 : child ? 0.82 : 0.8 + 0.04 * k, sleeve: k < 0.75 ? 0.62 + 0.3 * k : 1.5, belt: null, sash: null }, boots: { col: SHOE, top: 1.8, sole: 0.016 }, wraps: null, buttons: PEARL,
      ...(look === 'granny' && { satchel: hex(0x8a6a42) }), hat: null, cap: null, band: null };
    const { wear, ...rest } = SHAPE[i] ?? {}, d = dress(o, w), hat = i % 6 === 3 ? SUN_HAT : null;
    const lady = look === 'granny' || look === 'bun' || look === 'shop' && rest.hair !== undefined, plain: Plain = lady ? { cut: 'blouse', sleeve: 0.5 + 0.2 * k, hem: 0.17 + 0.05 * k, print: i % 4 === 3 ? 'check' : 'flowers' } : child && i % 2 ? { cut: 'singlet', hem: 0.18 } : { cut: 'shirt', sleeve: k > 0.8 ? 1.8 : 0.56 + 0.14 * k, hem: 0.19 + 0.05 * k, print: child ? 'flowers' : ([undefined, 'check', undefined, 'stripes', 'check'] as const)[i % 5] };
    const out: Wanted = { ...d, plain, tied: cook, pleats: 0.22, loose: child ? 0.7 : 0.75, params: { ...d.params, height: rest.height ?? d.params!.height, build: (rest.build ?? 0) * 0.7, ...(rest.muscle && { muscle: rest.muscle }) }, outfit: { ...d.outfit, hat, hood: null, scarf: null, ...(lady && { boots: { ...d.outfit.boots, top: 1.95 } }) } };
    if (i === 0) return { ...out, key: OLD_MAN, plain: { cut: 'open' }, params: { ...out.params, age: 74, height: 1.66, build: -0.35 }, outfit: { ...out.outfit, satchel: null, hair: { ...out.outfit.hair, col: hex(0x74726c) }, coat: { ...out.outfit.coat, sleeve: 0.85, hem: 0.76 } } };
    if (i === 2) return { ...out, key: GRANNY, plain: { cut: 'blouse', sleeve: 0.6, hem: 0.2, print: 'flowers' }, params: { ...out.params, age: 68, height: 1.54 }, outfit: { ...out.outfit, hat: null } };
    if (i === 1) return { ...out, key: COOK, tied: true, plain: { cut: 'blouse', sleeve: 0.7, print: 'flowers' }, params: { ...out.params, age: 46, height: 1.58, build: 0.45 }, outfit: { ...out.outfit, satchel: null, hat: null, apron: null, hair: { ...out.outfit.hair, style: 'bun', cut: 'brushed' }, coat: { ...out.outfit.coat, sleeve: 0.7, hem: 0.8 } } };
    if (i === 8) return { ...out, key: CARTER, plain: { cut: 'singlet', hem: 0.17 }, params: { ...out.params, age: 38, height: 1.74, build: 0.2, muscle: 0.8 }, outfit: { ...out.outfit, satchel: null, buttons: null, coat: { ...out.outfit.coat, sleeve: 0.12, hem: 0.84 } } };
    if (i === 7) return { ...out, key: MOTHER, plain: { cut: 'blouse', sleeve: 0.55, hem: 0.2, print: 'flowers' }, params: { ...out.params, age: 33, height: 1.6, build: 0.1 }, outfit: { ...out.outfit, boots: { ...out.outfit.boots, col: SANDAL }, satchel: null, hat: null } };
    if (i === 6) return { ...out, key: BOY, plain: { cut: 'singlet', hem: 0.15, legs: 0.86 }, outfit: { ...out.outfit, boots: { ...out.outfit.boots, col: SANDAL }, satchel: null, hat: null, hair: { ...out.outfit.hair, style: 'short' } } };
    if (i === 9) return { ...out, key: GIRL, plain: { cut: 'blouse', sleeve: 0.4, hem: 0.42, print: 'flowers', legs: 0.4 }, params: { ...out.params, sex: 1 }, outfit: { ...out.outfit, boots: { ...out.outfit.boots, col: SANDAL }, satchel: null, hat: null, hair: { ...out.outfit.hair, style: 'bun' } } };
    if (i === 17) return { ...out, key: BEARER, plain: { cut: 'shirt', sleeve: 0.6, hem: 0.2, print: 'check' }, params: { ...out.params, age: 41, height: 1.68, build: -0.1, muscle: 0.6 }, outfit: { ...out.outfit, satchel: null, hat: SUN_HAT } };
    return out;
  }).map((o, i) => (o.key === OLD_MAN ? { ...o, outfit: { ...o.outfit, hair: hairOf('thin', 0.8) } } : combed(o, i)));
}
