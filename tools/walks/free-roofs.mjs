// Side stories from a new game, without the main quest (tools/zone/free-kit.mjs), levels 3 to 8: Four Families, One Grandmother, The Wall as far as it goes and The Red Scarf.
import { free } from '../zone/free-kit.mjs';
import families from './four-families.mjs';
import scarf from './the-red-scarf.mjs';
import yard from './the-wall.mjs';
export const save = 'new-player', url = '?city=city';
export default free(
  { id: 'four-families-one-grandmother', level: 3, parts: families, only: ['stair', 'asks', 'race', 'one'] },
  { id: 'the-red-scarf', level: 8, parts: scarf, only: ['hidden'] },
  // (last: from the ledge no travel stop is near)
  { id: 'the-wall', level: 7, parts: yard, only: ['yard', 'roof', 'ledge'], ends: 'ming' },
);
