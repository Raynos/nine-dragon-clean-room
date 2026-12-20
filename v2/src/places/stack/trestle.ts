// Bearings outside Train Street. The two shorter piers carry the sky walk.
// Keep the footing out of the through passage at local height −10.
import { SQUARE_Y as Y } from '../../ground/atlas';
import type { Build } from '../build';

export const TRESTLE = {
  x:6.26, half:.563, foot:-.86, foundation:[11.29,-5.26],
  homes:[20.91,24.09], bridge:[29.38,32.62],
} as const;

export function crossingPiers(b:Build) {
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
