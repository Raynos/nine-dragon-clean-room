// The recurring neighbours filmed at arm's length keep the same face
// seed, dimensions, dyed clothes and silhouette between scenes. Reuse one
// body from their first walk-on through their dialogue and close gestures.
import { storyTier } from '../hero/trades';
import type { Outfit, RGB } from '../hero/garments';
import type { Tier } from '../hero/params';
import { cut } from './clothes';
import type { TownTier } from './tailoring';

const PEARL: RGB = [0.62, 0.55, 0.43];
const OLD_BRASS: RGB = [0.51, 0.29, 0.08];
const PATINA: RGB = [0.16, 0.117, 0.078];

export function support(id: string, seed: number, age: number, screen: TownTier, street: Tier): { tier: Tier; outfit: Outfit } {
  const outfit = cut(seed, age, { hat: false });
  const tier = storyTier(id, screen);
  switch (id) {
    case 'tenant':
      outfit.hair.cut = 'brushed';
      outfit.buttons = PEARL;
      break;
    case 'guard':
      outfit.hair.cut = 'brushed';
      outfit.buttons = OLD_BRASS;
      break;
    case 'boy':
      outfit.buttons = PATINA;
      break;
    case 'fong':
      outfit.hair.cut = 'parted';
      outfit.buttons = PEARL;
      break;
    case 'ho':
    case 'fei':
      outfit.buttons = PATINA;
      break;
    default:
      return { tier: street, outfit };
  }
  return { tier, outfit };
}
