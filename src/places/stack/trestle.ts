// Bearings outside Train Street. The two shorter piers carry the sky walk.
// Keep the footing out of the through passage at local height −10.
import { SQUARE_Y as Y } from '../../ground/atlas';
import type { Build, P3 } from '../build';

export const TRESTLE = {
  x:6.26, half:.563, foot:-.86, foundation:[11.29,-5.26],
  gallery: { west: -21.39, east: 6.972, y: 15.12 },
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

const centre = (SHED.north + SHED.south) * .5;
const span = (SHED.south - SHED.north) * .5;
export const ARCH = {
  centre, span,
  bay: [0, 1.954, 3.69, span],
  crown: [7.623, 7.392, 6.694, 5.545],
} as const;

export const LAMP_STANDS = [-7.07,.249,7.764,17.597];

export function crossingPiers(b:Build) {
  for (const z of LAMP_STANDS) {
    b.screen([7.612,8.142],[Y-.48,Y+4.48],[z-.2,z+.2]);
    b.screen([7.73,10.431],[Y+4.11,Y+4.49],[z-.221,z+.221]);
    b.screen([9.413,10.32],[Y+3.328,Y+4.2],[z-.433,z+.433]);
  }
  // The crane is parked above the loading bay, outside the fight.
  b.screen([64.48,66.12],[Y+8.51,Y+9.72],[68.21,69.79]);
  // Outboard testing racks, axle ends and inn lights. The lowest point
  // of these fittings is over three metres above the fighting floors.
  for (const side of [-1,1]) {
    const x = 106+side*6.38, z = 1+side*5.661;
    for (const n of [-1,0,1]) {
      const t = 39+n*2.612;
      b.screen([x-.511,x+.511],[Y+8.021,Y+10.21],[t-.458,t+.458]);
    }
    for (const d of [-1,1]) {
      const u = 31+d*1.083, l = 73+side*(d===1?6.714:3.357);
      b.screen([u-.25,u+.25],[Y-3.86,Y-2.13],[z-.872,z+.872]);
      b.screen([l-.486,l+.486],[Y+19.08,Y+20.4],[12.857,13.814]);
    }
  }
  const { deck, north, south, bents, rail } = SHED;
  for (const x of bents) {
    b.screen([x-.23,x+.23], [deck-.36,deck+5.68], [south-.23,south+.23]);
    if (x>22 && x<50)
      b.screen([x-.14,x+.14], [deck+.1,deck+5.68], [north-.14,north+.14]);
    b.screen([x-.14,x+.14], [deck+4.85,deck+5.25], [north,south]);
  }
  // A portrait lens looking straight down used to climb outside the
  // corrugated roof between pairs of trusses. Follow both slopes so the
  // sightline from the landing above remains open, including at the ridge.
  const { bay, crown } = ARCH;
  const east = bents[bents.length - 1], mid = (east + bents[0]) / 2;
  for (const side of [-1,1]) for(let i=1; i<bay.length; i++) {
    const edge = (j: number): P3 => [mid, deck+crown[j]+.069, centre+side*bay[j]];
    b.beam('metal',edge(i-1),edge(i),east-bents[0],.242,{soft:true,ghost:true,veil:true});
  }
  // Swept envelope of the mail carriers. Even when empty they hang
  // above the pedestrian crossing and just beyond the handrail.
  b.screen([bents[0],55.79],[deck+rail-1.466,deck+rail+.17],[44.65,47.95]);
  b.screen([bents[0],56],[deck+5.26,deck+5.92],[43.56,44.45]);
  b.screen([bents[0],56],[deck+5.26,deck+5.92],[33.76,34.38]);
  b.screen([55.48,55.93],[deck+3.11,deck+4.88],[36.04,42.02]);
  const {x,half,foot,foundation:[u,v],homes,bridge}=TRESTLE;
  lanternDeck(b);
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

function lanternDeck(b: Build) {
  const {homes} = TRESTLE;
  // The maintenance gallery spans the lantern well. The west bearings
  // sit on the market building, the east ones on the Train Street piers.
  const {west, east, y} = TRESTLE.gallery;
  const n = homes[0] - .21, s = homes[1] + .21;
  b.box('metal', [west-.49,east],[Y+y-.23,Y+y],[n,s],{ghost:true});
  for (const z of homes) {
    b.rail([west-.4,Y+y,z],[east-.16,Y+y,z],{shade:'metal',high:1.07,gap:2.63});
    b.box('metal',[west,east],[Y+y-1.47,Y+y-.18],[z-.16,z+.16],{ghost:true});
    b.box('slab',[west-.49,west+.49],[Y+12.74,Y+y-.16],[z-.46,z+.46],{ghost:true});
  }
  b.rail([east-.16,Y+y,homes[0]],[east-.16,Y+y,homes[1]],{shade:'metal',high:1.07});
  b.hook('lantern-gallery',[east+.04,Y+y+1.17,22.5],[east-1.03,Y+y,22.5]);
}
