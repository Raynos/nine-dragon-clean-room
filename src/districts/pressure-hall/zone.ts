import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  seam: ['home', 'Still dry', 'Examine the ceiling seam',
    'I pressed flour into it last night. See how white it is?',
    'One wet patch and I will be back up there with the bucket.'],
  cistern: ['home', 'Night measure', 'Ask who counts the turns',
    'I listen to the big wheel from my bed. Four turns mean a full cistern.',
    'Once it turned five. We floated the table to the stairs.'],
  pipework: ['home', 'Another mouth', 'Look for the singing valve',
    'It only sings when somebody two floors below draws a bath.',
    'That high whistle means they have pulled the plug.'],
  'rust-green': ['home', 'Copper hands', 'Ask about the green marks',
    'My boy spends his mornings polishing the water pipes.',
    'He leaves little green hands on every clean shirt in the house.'],
  meter: ['drawers', 'The meter case', 'Search for the inspection slip',
    'The slip bears the seal of the old pumping house.', 'The reader checks this shelf on her way round.'],
  floodmark: ['plate', 'The flood line', 'Develop a photograph of the intake',
    'See the ring on the post? The water reached that high in one night.',
    'Let the picture dry on the ledge. I want my grandchildren to see it.'],
  whistle: ['song', 'The wrong whistle', 'Listen for a cricket behind the pipes',
    'There is the little fellow. I thought we had a split valve.',
    'The night reader will take his basket out to the gallery.'],
  porter: ['cake', 'Second shift', 'Stamp cakes for the carriers',
    'Put the cakes by the door while the water boils.', 'A hungry porter can eat six before you turn round.'],
});
