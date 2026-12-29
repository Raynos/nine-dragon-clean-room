import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'oiled-paper': ['home', 'Tomorrow’s weather', 'Ask why the paper is wet',
    'I oiled it to wrap my good dress. The siren went and I wore the dress instead.',
    'My son wrapped the teapot. Between us we had a decent afternoon.'],
  'rain-jar': ['home', 'A roof of jars', 'Listen under the gutter',
    'The tall one starts first. Then the two with the blue rims.',
    'When you hear a deep note, bring the washing in. The big jar takes a while.'],
  'torn-hem': ['home', 'The lowest stitch', 'Ask about the sail hem',
    'I put the red knot where I could reach it from the boat.',
    'My brother grew six inches and now every knot is out of place.'],
  'two-bags': ['home', 'The lighter bag', 'Lift a corner of the strap',
    'One bag for the ferry and one for the ground floor when I come back.',
    'You can leave the pots upstairs. I need the kettle as soon as I land.'],
  'river-mint': ['trade', 'A smell like rain', 'Bruise the end of a leaf',
    'This bundle came off the beam under the dry landing.',
    'The river took the garden and left the mint growing upside down.'],
  'snapper': ['trade', 'The ice line', 'Ask about the mark on the tank',
    'We pack to that line for a trip across the bank.',
    'For the far end of the quay I put a second layer on top. The children buy it for their drinks.'],
  'clay-press': ['plate', 'A tile to send', 'Wash the mark clear',
    'Under the grit is a picture of the steps as they used to be.',
    'Leave it on the dry shelf. The boatman can carry it to the old quay.'],
});
