// What people wear down here at night: jackets, aprons, long wet coats, boots; dark and worn, and one warm piece here and there.
// The cut belongs to a body (WEAR), the colours to whoever has it (nightDye), as in the street by day (town/clothes.ts).
import type { Outfit } from '../hero/garments';
import { hash2 } from '../core/rng';
import type { Dye, RGB } from '../town/clothes';
import type { LookId } from '../town/looks';
import { wanted, type Wanted } from './cut';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const COAT = [0x55545a, 0x645b50, 0x4d5d57, 0x6e5747, 0x49576d, 0x79644d, 0x66706a, 0x7f6956, 0x5b494d, 0x5d677a].map(hex);
/** one in three has something pale or faded, one in six something warm: whoever is dark from head to foot is lost against a dark street */
const PALE = [0xb8ac95, 0xa3a198, 0xb39c78, 0x9aa3a8, 0x8fa09a, 0xc0b8a8].map(hex), WARM = [0x74301f, 0x7d5526, 0x5e2a26, 0x6b4a1e].map(hex);
const TRIM = [0x8a3a22, 0x96692b, 0x55564f, 0x6d2b28, 0x3c5a55, 0x7a6a50].map(hex);
const LEGS = [0x3f444e, 0x514840, 0x555353, 0x404e4a, 0x625b52, 0x465169].map(hex);
const HIDE = hex(0x6a4a2f), INK = hex(0x17171a), ASH = hex(0x3a3a3c), LINEN = hex(0x8f8877), RUST = hex(0x8a3a22), OCHRE = hex(0x96692b), MOSS = hex(0x36423a);
const pick = <T>(l: readonly T[], seed: number, k: number): T => l[Math.floor(hash2(seed, k) * l.length) % l.length];

export function nightDye(seed: number): Dye {
  const k = hash2(seed, 171);
  return { coat: k < 0.36 ? pick(PALE, seed, 172) : k < 0.52 ? pick(WARM, seed, 173) : pick(COAT, seed, 174), trim: pick(TRIM, seed, 175), legs: pick(LEGS, seed, 176) };
}

type Wear = Partial<Omit<Outfit, 'coat'>> & { coat?: Partial<Outfit['coat']> };
const boots = (top = 1.2): Outfit['boots'] => ({ col: INK, top, sole: 0.022 });
/** by look, and which of that look it is */
const WEAR: Readonly<Record<LookId, readonly Wear[]>> = {
  shop: [
    { coat: { hem: 0.5, flare: 0.09, sleeve: 1.75, belt: HIDE }, boots: boots(1), satchel: HIDE },
    { coat: { hem: 0.62, sleeve: 1.75, belt: null }, boots: boots(1.3), buttons: hex(0x8a6a3a) },
    { coat: { hem: 0.44, flare: 0.1, sleeve: 1.8, belt: HIDE }, boots: boots(0.9), buttons: hex(0x8a6a3a) },
    { coat: { hem: 0.8, sleeve: 1.7, belt: null }, boots: boots(1.4), satchel: MOSS },
    { coat: { hem: 0.56, sleeve: 1.75, belt: HIDE }, boots: boots(1.1), satchel: HIDE, buttons: hex(0x8a6a3a) },
  ],
  porter: [
    { coat: { hem: 0.82, sleeve: 1.75, belt: HIDE }, boots: boots(1.1), wraps: null, buttons: hex(0x8a6a3a), satchel: MOSS },
    { coat: { hem: 0.72, sleeve: 1.75, belt: null }, boots: boots(1.2), satchel: HIDE },
    { coat: { hem: 0.46, flare: 0.09, sleeve: 1.8, belt: HIDE }, boots: boots(1), buttons: hex(0x8a6a3a), satchel: HIDE },
    { coat: { hem: 0.82, sleeve: 0.95, sleeves: ASH, belt: HIDE }, boots: boots(1.3), cap: { col: INK, band: ASH, peak: INK } },
    { coat: { hem: 0.6, sleeve: 1.75, belt: null }, boots: boots(1.2), hood: MOSS },
  ],
  granny: [
    { coat: { hem: 0.5, flare: 0.1, sleeve: 1.7, belt: null }, boots: boots(1.6) },
    { coat: { hem: 0.42, flare: 0.1, sleeve: 1.75, belt: null }, boots: boots(1.5), satchel: HIDE },
    { coat: { hem: 0.6, sleeve: 1.7 }, boots: boots(1.6) },
  ],
  bun: [
    { coat: { hem: 0.72, sleeve: 1.1, belt: null }, boots: boots(1.5), apron: { col: ASH, edge: RUST }, band: LINEN, towel: null },
    { coat: { hem: 0.55, sleeve: 1.7, belt: HIDE }, boots: boots(1.3), apron: null, towel: null, satchel: HIDE },
  ],
  tiles: [
    { coat: { hem: 0.44, flare: 0.08, sleeve: 1.8, belt: HIDE, sash: null }, boots: boots(1.2), hat: null, buttons: hex(0x8a6a3a), satchel: MOSS },
    { coat: { hem: 0.74, sleeve: 1.75, belt: null, sash: null }, boots: boots(1.3), hat: null, cap: { col: ASH, band: INK, peak: ASH } },
    { coat: { hem: 0.55, sleeve: 1.75, belt: HIDE, sash: null }, boots: boots(1.2), hat: null, towel: { col: LINEN, stripe: OCHRE } },
  ],
  skewer: [
    { coat: { hem: 0.78, sleeve: 0.8, belt: null }, boots: boots(1.5), apron: { col: hex(0x6e6858), edge: RUST }, band: LINEN },
    { coat: { hem: 0.74, sleeve: 0.85, belt: null }, boots: boots(1.4), apron: { col: INK, edge: OCHRE } },
    { coat: { hem: 0.8, sleeve: 1.7, belt: HIDE }, boots: boots(1.2), apron: null },
  ],
  child: [{ coat: { hem: 0.7, sleeve: 1.7 }, boots: boots(1.4), hood: RUST }, { coat: { hem: 0.78, sleeve: 1.7 }, boots: boots(1.4) }],
};
/** the one everybody's eye goes to */
export const HER = 'her';
const HER_WEAR: Wear = {
  coat: { hem: 0.37, flare: 0.1, sleeve: 1.55, sleeves: hex(0x59606a), sash: null, belt: null }, boots: { col: hex(0x5a3d26), top: 1.2, sole: 0.03 },
  bracers: HIDE, satchel: null, hat: null, buttons: null, hair: { col: [0.012, 0.011, 0.012], style: 'bun', cut: 'brushed' }, pigtail: null,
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
  3: { height: 1.66, build: 0.95, wear: { hat: HAT } }, 4: { height: 1.57, build: 0.8 }, 5: { height: 1.74, build: 0.25, muscle: 0.6 }, 6: { height: 1.16 }, 7: { height: 1.71, build: -0.35, hair: 'long' },
  8: { height: 1.69, build: -0.5, wear: { cap: { col: ASH, band: INK, peak: INK } } }, 9: { height: 1.34 }, 10: { height: 1.55, build: -0.4, wear: { scarf: { col: ASH, tail: 0.25 } } }, 11: { height: 1.75, build: -0.3, wear: { cap: { col: MOSS, band: INK, peak: INK } } },
  12: { height: 1.65, build: 0.5, hair: 'short', cut: 'parted' }, 13: { height: 1.87, build: 0.1, muscle: 0.5, wear: { scarf: { col: OCHRE, tail: 0.3 } } }, 15: { height: 1.68, build: 1 },
  16: { height: 1.58, build: 0.15, hair: 'bun', cut: 'brushed' }, 17: { height: 1.77, build: -0.25, cut: 'parted' }, 18: { height: 1.7, build: 0.45, wear: { hat: { ...HAT, radius: 0.265 } } },
  19: { height: 1.75, build: -0.45, hair: 'long', wear: { scarf: { col: MOSS, tail: 0.35 } } }, 20: { height: 1.63, build: 0.75 }, 21: { height: 1.63, build: 0 }, 22: { height: 1.47, build: 0.75, wear: { hat: { ...HAT, radius: 0.25 } } }, 23: { height: 1.8, build: -0.35, cut: 'brushed' },
};
function shaped(o: Wanted, slot: number): Wanted {
  const { hair, cut, wear, ...body } = SHAPE[slot] ?? {}, { coat, ...rest } = wear ?? {};
  return { ...o, params: { ...o.params, ...body }, outfit: { ...o.outfit, ...rest, coat: { ...o.outfit.coat, ...coat }, hair: { ...o.outfit.hair, ...(hair && { style: hair }), ...(cut && { cut }) } } };
}
const dress = (o: Wanted, w: Wear): Wanted => ({ ...o, arms: 0.45, outfit: { ...o.outfit, towel: null, scarf: null, satchel: null, buttons: null, apron: null, ...w, coat: { ...o.outfit.coat, sleeves: undefined, ...w.coat } } });
/** `n` bodies: the same faces as by day (cut.ts, ROSTER), in these clothes, and she in place of one of the children */
export function nightRoster(n = 24): Wanted[] {
  return Array.from({ length: n }, (_, i) => {
    const o = wanted(i), all = WEAR[NIGHT[i]];
    if (i !== 14) return shaped(dress(o, all[o.variation % all.length]), i);
    const her = wanted(1);
    return { ...dress({ ...her, params: { ...her.params, age: 27, height: 1.73, build: -0.55, legRatio: 0.35 } }, HER_WEAR), key: HER, look: 'shop', variation: 9, hers: true };
  });
}
