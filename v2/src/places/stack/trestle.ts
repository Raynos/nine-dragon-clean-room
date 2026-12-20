// Bearings outside Train Street. The two shorter piers carry the sky walk.
// Keep the footing out of the through passage at local height −10.
import { SQUARE_Y as Y } from '../../ground/atlas';
import type { Build } from '../build';

export const TRESTLE = {
  x:6.26, half:.563, foot:-.86, foundation:[11.29,-5.26],
  homes:[20.91,24.09], bridge:[29.38,32.62],
} as const;

/** The concourse trusses bear on existing walls and the outer face of the
 * rail. No foot in either of the stair mouths or the shortcut to Steps. */
export const SHED = {
  deck: Y + 5,
  north: 33.94, south: 44.09,
  // The west landing stays open to the view of the station clock from T1.
  bents: [19.12, 22.39, 30.18, 38.51, 46.63, 55.89],
  // Centre line of each return wheel, height of the carrying rail.
  west: 20.91, east: 54.03, z: 46.3, radius: 1.225, rail: 4.773,
} as const;

export function crossingPiers(b:Build) {
  const { deck, north, south, bents, rail } = SHED;
  for (const x of bents) {
    b.screen([x-.23,x+.23], [deck-.36,deck+5.68], [south-.23,south+.23]);
    if (x>22 && x<50)
      b.screen([x-.14,x+.14], [deck+.1,deck+5.68], [north-.14,north+.14]);
    b.screen([x-.14,x+.14], [deck+4.85,deck+5.25], [north,south]);
  }
  // Swept envelope of the mail carriers. Even when empty they hang
  // above the pedestrian crossing and just beyond the handrail.
  b.screen([bents[0],55.79],[deck+rail-1.466,deck+rail+.17],[44.65,47.95]);
  b.screen([bents[0],56],[deck+5.26,deck+5.92],[43.56,44.45]);
  b.screen([bents[0],56],[deck+5.26,deck+5.92],[33.76,34.38]);
  b.screen([55.48,55.93],[deck+3.11,deck+4.88],[36.04,42.02]);
  const {x,half,foot,foundation:[u,v],homes,bridge}=TRESTLE;
  for (const zs of [homes,bridge]) {
    const top=zs===homes?15:13.6;
    for(const z of zs) {
      b.box('slab',[x-half,x+half],[Y+foot,Y+top],[z-half,z+half],{ghost:true});
      b.beam('slab',[u,Y+v,z],[x,Y+foot,z],1.477,1.443,{ghost:true});
      // The pipe clips project beyond the pier. Keep a shoulder camera
      // from resting between the pipes when looking away from the drop.
      b.box('metal',[x-.86,x+.86],[Y+foot,Y+top],[z-.8,z+.8],{soft:true,ghost:true,veil:true});
    }
  }
}
