// Clothes for townsfolk, from a seed: the same garments as the Courier's,
// cut and dyed differently, so one wardrobe dresses the whole city.
import { rng } from './rng';
import { COURIER_OUTFIT, type Outfit } from './garments';

type RGB = [number, number, number];
const CLOTH: RGB[] = [[0.05, 0.045, 0.04], [0.09, 0.075, 0.055], [0.035, 0.05, 0.045], [0.11, 0.035, 0.03], [0.03, 0.04, 0.075], [0.12, 0.1, 0.07], [0.06, 0.03, 0.06], [0.02, 0.022, 0.026], [0.1, 0.06, 0.02], [0.03, 0.06, 0.07]];
const TRIM: RGB[] = [[0.3, 0.2, 0.05], [0.05, 0.25, 0.25], [0.35, 0.05, 0.1], [0.2, 0.2, 0.2], [0.08, 0.08, 0.3]];
const HAIR: RGB[] = [[0.012, 0.011, 0.012], [0.02, 0.014, 0.01], [0.05, 0.03, 0.018], [0.25, 0.24, 0.23], [0.1, 0.1, 0.1]];

/** A townsperson's outfit. `age` greys the hair. */
export function townOutfit(seed: number, age = 35): Outfit {
  const r = rng(seed * 104729 + 71), pick = <T>(a: T[]) => a[Math.floor(r() * a.length)];
  const coat = pick(CLOTH), long = r();
  return {
    coat: { col: coat, trim: r() < 0.5 ? pick(TRIM) : coat, hem: long < 0.35 ? 0.78 : long < 0.75 ? 0.6 : 0.4, flare: 0.04 + r() * 0.1, sleeve: r() < 0.3 ? 0.9 : 1.6 + r() * 0.3,
      sash: r() < 0.45 ? pick(TRIM) : null, belt: r() < 0.5 ? [0.07, 0.045, 0.03] : null },
    trousers: pick(CLOTH),
    boots: { col: r() < 0.5 ? [0.03, 0.024, 0.02] : [0.07, 0.05, 0.035], top: 0.2 + r() * 0.5, sole: 0.018 },
    bracers: null,
    scarf: r() < 0.25 ? { col: pick(TRIM), tail: 0.3 + r() * 0.2 } : null,
    hat: r() < 0.3 ? { col: [0.45 + r() * 0.1, 0.34 + r() * 0.08, 0.18], radius: 0.22 + r() * 0.06, height: 0.1 + r() * 0.06 } : null,
    sword: false, hook: false,
    hair: { col: age > 58 ? HAIR[3] : age > 48 && r() < 0.6 ? HAIR[4] : pick(HAIR.slice(0, 3)), style: pick(['bun', 'short', 'short', 'long', 'bald'] as const) },
  };
}
export { COURIER_OUTFIT };
