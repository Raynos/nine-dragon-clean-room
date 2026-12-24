// Side stories from a new game, without the main quest (tools/zone/free-kit.mjs), levels 7 to 13: Dead on Paper, Put Out That Light and Half a House.
import { free } from '../zone/free-kit.mjs';
import dead from './dead-on-paper.mjs';
import house from './half-a-house.mjs';
import light from './put-out-that-light.mjs';
export const save = 'new-player', url = '?city=city';
export default free(
  { id: 'dead-on-paper', level: 7, parts: dead, only: ['steps', 'sneaks', 'cards', 'fight', 'back'] },
  { id: 'put-out-that-light', level: 12, parts: light, only: ['scarf', 'lamps', 'out'] },
  { id: 'half-a-house', level: 13, parts: house, only: ['house', 'asks', 'wire', 'told'] },
);
