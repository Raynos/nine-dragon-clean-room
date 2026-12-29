import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'comb': ['home', 'A tooth missing', 'Check the wide end',
    'Every time I set the slats they come one little finger short.',
    'I found the lost tooth. It is just the right size to prop up our clock.'],
  'cradle': ['home', 'One short breath', 'Listen at the headboard',
    'The cradle moves every time a lorry goes through the street below.',
    'We put that little bell on for the nights without traffic.'],
  'wind-test': ['scales', 'Before the rain', 'Weigh the dry length',
    'Bamboo drinks from the air. This dry length drops first when the rain is coming.',
    'If it reaches the lip we send a boy upstairs to bring the washing in.'],
  'fresh-cut': ['trade', 'A steady comb', 'Test the dark comb',
    'You are meant to see daylight between every second tooth.',
    'Cuts out half the work for me. Only if you keep still.'],
  'sailcloth': ['trade', 'A flap of cloth', 'Lift the blue patch',
    'Hold the cloth flat against the light. The little holes let it breathe.',
    'No one sees the patch from the street. That is why I made it blue.'],
});
