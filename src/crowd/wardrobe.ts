// What people wear down here at night: jackets, aprons, long wet coats, boots; dark and worn, and one warm piece here and there.
// The cut belongs to a body (WEAR), the colours to whoever has it (nightDye), as in the street by day (town/clothes.ts).
import type { Outfit } from '../hero/garments';
import { hash2 } from '../core/rng';
import type { Dye, RGB } from '../town/clothes';
import type { LookId } from '../town/looks';
import { wanted, type Wanted } from './cut';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const COAT = [0x3a393d, 0x47413a, 0x37433f, 0x503f34, 0x333d4d, 0x5a4a39, 0x4b524b, 0x5f4e40, 0x3f3336, 0x434a58].map(hex);
/** one in six has something pale, one in six something warm */
const PALE = [0x8d8371, 0x7c7a72, 0x8a7a62].map(hex), WARM = [0x74301f, 0x7d5526, 0x5e2a26, 0x6b4a1e].map(hex);
const TRIM = [0x8a3a22, 0x96692b, 0x55564f, 0x6d2b28, 0x3c5a55, 0x7a6a50].map(hex);
const LEGS = [0x2a2d34, 0x36302b, 0x3a3939, 0x2b3532, 0x443f39, 0x2f3748].map(hex);
const HIDE = hex(0x3a281c), INK = hex(0x17171a), ASH = hex(0x3a3a3c), LINEN = hex(0x8f8877), RUST = hex(0x8a3a22), OCHRE = hex(0x96692b), MOSS = hex(0x36423a);
const pick = <T>(l: readonly T[], seed: number, k: number): T => l[Math.floor(hash2(seed, k) * l.length) % l.length];

export function nightDye(seed: number): Dye {
  const k = hash2(seed, 171);
  return { coat: k < 0.16 ? pick(PALE, seed, 172) : k < 0.32 ? pick(WARM, seed, 173) : pick(COAT, seed, 174), trim: pick(TRIM, seed, 175), legs: pick(LEGS, seed, 176) };
}

type Wear = Partial<Omit<Outfit, 'coat'>> & { coat?: Partial<Outfit['coat']> };
const boots = (top = 1.2): Outfit['boots'] => ({ col: INK, top, sole: 0.022 });
/** by look, and which of that look it is */
const WEAR: Readonly<Record<LookId, readonly Wear[]>> = {
  shop: [
    { coat: { hem: 0.5, flare: 0.09, sleeve: 1.75, belt: HIDE }, boots: boots(1), satchel: HIDE },
    { coat: { hem: 0.62, sleeve: 1.75, belt: null }, boots: boots(1.3), hood: ASH },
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
  coat: { hem: 0.37, flare: 0.1, sleeve: 1.8, sleeves: hex(0x3a2c24), sash: hex(0x4b2a1c), belt: HIDE }, boots: { col: hex(0x1a1512), top: 0.75, sole: 0.026 },
  bracers: HIDE, satchel: null, hat: null, buttons: null, hair: { col: [0.012, 0.011, 0.012], style: 'bun', cut: 'brushed' }, pigtail: { col: [0.012, 0.011, 0.012], tie: RUST },
};

const NIGHT: readonly LookId[] = [
  'porter', 'shop', 'granny', 'tiles', 'bun', 'skewer', 'child', 'shop', 'porter', 'child', 'granny', 'tiles', 'shop', 'porter', 'child', 'skewer',
  'shop', 'porter', 'tiles', 'shop', 'porter', 'bun', 'granny', 'skewer',
];
const dress = (o: Wanted, w: Wear): Wanted => ({ ...o, outfit: { ...o.outfit, towel: null, scarf: null, satchel: null, buttons: null, apron: null, ...w, coat: { ...o.outfit.coat, sleeves: undefined, ...w.coat } } });
/** `n` bodies: the same faces as by day (cut.ts, ROSTER), in these clothes, and she in place of one of the children */
export function nightRoster(n = 24): Wanted[] {
  return Array.from({ length: n }, (_, i) => {
    const o = wanted(i), all = WEAR[NIGHT[i]];
    if (i !== 14) return dress(o, all[o.variation % all.length]);
    const her = wanted(1);
    return { ...dress({ ...her, params: { ...her.params, age: 27, height: 1.72 } }, HER_WEAR), key: HER, look: 'shop', variation: 9 };
  });
}
