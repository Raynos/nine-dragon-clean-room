import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'ferrule': ['home', 'One good oar', 'Feel the two collars',
    'The new oar gets the bright one. The old oar keeps the brass.',
    'Run your finger round it. Two turns of wire and it lasted us another year.'],
  'red-basin': ['home', 'The red basin', 'Count the rings in the enamel',
    'One ring for each summer the water came indoors.',
    'Upstairs they count by looking at our windows.'],
  'thumbprint': ['home', 'The potter’s thumb', 'Compare the tiny prints',
    'Every tile we fired that year had a hole in the corner.',
    'The little girl next door came in each morning to count them while they were soft.'],
  'carved-man': ['trade', 'The lost horse', 'Try a brass horse on the board',
    'I make up a spare horse whenever I have metal left over.',
    'The players here leave horses by the kettle when they carry the board upstairs.'],
  'lampblack': ['paper', 'The river profile', 'Hold up a paper cut',
    'Look at the shadow. The little tooth on top is the funnel on our ferry.',
    'They can see it from the wash steps. I will leave yours in the window.'],
  'glass-weight': ['scales', 'The heavy float', 'Balance the parcel',
    'The water got past the seal. Feel it shift inside.',
    'This one can keep the letters down until the next crossing.'],
});
