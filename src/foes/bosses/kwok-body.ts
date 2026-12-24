// Kwok, head chef of the Golden Carp (story-v2/bosses-and-zone.md; his orders are in src/districts/golden-carp/orders.ts): fifty-eight, broad, straight as a post. A cook's white coat buttoned to the
// neck, its sleeves rolled, a long dark apron with a gold edge, grey hair cut short.
import type { RGB } from '../../hero/garments';
import type { Boss } from './bodies';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const WHITE = hex(0xd9d4c6), APRON = hex(0x24303a), GOLD = hex(0xb98a35), BLACK = hex(0x1c1d1f);
export const KWOK_BODY: Boss = {
  seed: 1231, params: { sex: 0, age: 58, neck: 0.01, height: 1.76, build: 0.55, muscle: 0.6, skin: 0.5, legRatio: -0.1, face: { jawWidth: 0.6, chin: 0.1, cheek: 0.2, brow: 0.6, browTilt: 0.15, noseWidth: 0.4, noseLen: 0.2, eyeSize: -0.2, lips: 0, fat: 0.3 } },
  outfit: {
    coat: { col: WHITE, trim: GOLD, hem: 0.8, flare: 0.02, sleeve: 1.2, wide: 0.9, sash: null, belt: BLACK }, apron: { col: APRON, edge: GOLD }, trousers: BLACK, boots: { col: BLACK, top: 1.9, sole: 0.012, soleCol: BLACK },
    bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: hex(0x8b8882), style: 'short' }, buttons: GOLD, held: null,
  },
};
