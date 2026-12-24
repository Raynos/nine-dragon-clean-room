// Side stories from a new game, without the main quest (tools/zone/free-kit.mjs), levels 14 to 16: Four Ropes, The Dark Tour and The Tenth Family.
import { free } from '../zone/free-kit.mjs';
import family from './the-tenth-family.mjs';
import ropes from './four-ropes.mjs';
import tour from './the-dark-tour.mjs';
export const save = 'new-player', url = '?city=city';
export default free(
  { id: 'four-ropes', level: 14, parts: ropes, only: ['roofs', 'asks', 'up', 'down'] },
  { id: 'the-dark-tour', level: 14, parts: tour, only: ['opens', 'cord', 'hunt', 'home'] },
  { id: 'the-tenth-family', level: 16, parts: family, only: ['stop'] },
);
