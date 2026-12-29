import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'wake': ['home', 'Four little feet', 'Listen under the cot',
    'Brass balls in the feet. I know when the little one wakes up.',
    'So do the neighbours. The felt for the feet comes tomorrow.'],
  'hammock': ['home', 'Perfectly level', 'Check the waterline',
    'This cup rides up every night as if we were back on the river.',
    'Two longer ropes on the low side and I get to keep all my tea.'],
  'pins': ['home', 'No bare feet', 'Look under the needle',
    'We all take our shoes off except when he brings his mending home.',
    'A little thread tied to each pin. That is my idea.'],
  'bride': ['home', 'Wedding bed', 'Count the posts',
    'Three shiny feet and one old dark one. My father would only part with one.',
    'The rest are still in my mother’s kitchen, keeping her pies off the floor.'],
  'bedroll': ['home', 'The moving day', 'Lift the bedroll',
    'All the family silver. Go on, lift it up, see if you believe me.',
    'Silver paper from ten years of sweets. I did say all of it.'],
  'whistle': ['home', 'A little wind', 'Check the hollow post',
    'At three in the morning the wind plays a high E through that hole.',
    'My grandson puts a plum stone in it when he has an exam.'],
  'dye-pot': ['trade', 'Sleeve before sunset', 'Unroll the wet edge',
    'Pull the thread at this end and it falls into two sleeves.',
    'The one in the sun will be a shade paler. I turn them at noon.'],
});
