import type { Lane } from '../lanes';
import { BASKET, basket } from './basket';
import { pole, towel } from './jobs';
import { shoe } from './shoe';
import { stops } from './stops';

export default {
  name: 'West Market', stops, scene: () => import('./scene'),
  work: [basket, towel, pole, shoe],
  clues: [
    { at: 'knot', word: 'Follow the second rope', read(life) {
      if(life.read(BASKET)?.choice==='low')return 'The rigger puts a token under each new splice. “If Fook can test his two handles, so can I.”';
      return 'The sound rope takes all the weight. Watch the shade. Each time a bundle goes by, the two cut ends on the board turn into one.';
    } },
    { at: 'stove', word: 'Check the basket marks', read(life) {
      const order = life.read(BASKET);
      if (order?.choice === 'low') return 'Fook’s two tokens. The cook lifts by each handle before paying Chai. Both show the same weight.';
      if (order?.choice === 'public') return 'The cook runs a thumb over the brass. “Three cuts. Just like the big table by the hoist.”';
    } },
    { at: 'beam', word: 'Read the true weight', read(life) {
      const order = life.read(BASKET);
      if (order?.choice === 'public') return 'The centre figure is polished bright. The toll men left a scratch between the two and the five.';
      if (order?.choice === 'low') return 'A pair of test tokens hang in place of the pebble. “Fook’s counter. Six flights below the freight hall.”';
    } },
  ],
} satisfies Lane;
