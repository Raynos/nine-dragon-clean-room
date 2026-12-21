// The large district gauge faces the descending street, with the shortcut
// to the stair under the dial. Heights here are in live game coordinates.
import { SQUARE_Y } from '../../ground/atlas';
import type { Build } from '../build';

export const ROW = SQUARE_Y - 44;
export const DIAL_SWEEP = 4.36;
export const GAUGE = { x:-70.043, y:ROW+4.836, z:-15.114, face:.777, r:1.646 };
export const SUPPLY = { z:-17.681, h:4.832, slope:.35, a:-62, b:-26.74, radius:.729 };
export const rise = (x:number) => ROW + SUPPLY.h + (x - SUPPLY.a) * SUPPLY.slope;

export function heatNetwork(b:Build) {
  const {x,y,z,r} = GAUGE;
  // The camera follows the round lip in three strips. The stair and
  // adjacent alley have their whole ground area and the first 3 m clear.
  for(const [hy,hz] of [[r,.732],[1.286,1.286],[.732,r]])
    b.screen([x-.641,x+.841],[y-hy,y+hy],[z-hz,z+hz]);
  b.screen([-69.362,-61.973],[ROW+3.934,ROW+5.787],[-18.6,-16.771]);
  const s = SUPPLY;
  b.beam('metal',[s.a,rise(s.a),s.z],[s.b,rise(s.b),s.z],1.626,1.626,
    {soft:true,ghost:true,veil:true});
  b.screen([-68.243,-67.068],[ROW+4.066,ROW+5.166],[-10.313,7.988]);
  b.screen([-70.94,-69.843],[ROW+3.467,ROW+4.626],[12.614,34]);
  for (const z of [22.84,26.918,31.062]) {
    b.screen([-71.018,-70.711],[ROW+.03,ROW+3.789],[z-1.941,z+1.941]);
    b.screen([-65.236,-64.978],[ROW+.03,ROW+3.886],[z-1.941,z+1.941]);
  }
}
