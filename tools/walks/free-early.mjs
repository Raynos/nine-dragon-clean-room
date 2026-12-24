// Side stories from a new game, without the main quest (tools/zone/free-kit.mjs), levels 2 to 4: A Place in the Queue, Three Bows and Who's on the Stairs.
import { free } from '../zone/free-kit.mjs';
import bows from './three-bows.mjs';
import queue from './a-place-in-the-queue.mjs';
import stairs from './whos-on-the-stairs.mjs';
export const save = 'new-player', url = '?city=city';
export default free(
  { id: 'a-place-in-the-queue', level: 2, parts: queue, only: ['cheung'] },
  { id: 'three-bows', level: 3, parts: bows, only: ['the door opened'] },
  { id: 'whos-on-the-stairs', level: 4, parts: stairs, only: ['tell'] },
);
