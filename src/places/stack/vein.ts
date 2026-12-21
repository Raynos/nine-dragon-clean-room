// Dragon Vein. The Works sight breaks are real solid pipe packs. Keep
// these clear of the outside stair and the plume at the gallery opening.
import { yardBoundaries } from './defense';
import { SQUARE_Y as F } from '../../ground/atlas';
import { awning, flats, line, pendant, pipes, shop, sign, supper, X, Z } from './streets';
import { ESCAPE } from './escape';
import { HEAT, PRESSURE } from './heat';
import { heatNetwork } from './heat-network';
import type { Build } from '../build';

export const PRACTICE = { x: -64.44, y: F - 44, z: -5.929 };
export const RISERS = [[-27.5, 29], [-34.5, 36]] as const;
export const DRUM_MAINS = [[-9.947, 17.607], [24.369, 21.646]] as const;

export const HEAT_GEAR = [
  ...HEAT.valves.map(({ at }, i) => ({ at, dz: i === 1 ? 1.261 : -1.124 })),
  { at: HEAT.close, dz: 1.059 }, { at: HEAT.latch, dz: .96 },
  { at: PRESSURE.routes[0].wheel, dz: -1.352 }, { at: PRESSURE.routes[1].wheel, dz: 1.298 },
  ...PRESSURE.routes.flatMap(r => [r.supply, r.district].map(at => ({ at, dz: -1.12 }))),
];

function heatWorks(b: Build) {
  // The two operating gates are the chapter's. The walls stop the
  // player entering from the side until the valve puzzle is resolved.
  const [a,c] = HEAT.gates;
  b.box('metal', [a.x,c.x], [a.y,a.y + 2.316], [17.702,17.95]);
  b.box('metal', [a.x,c.x], [a.y + 2.05,a.y + 2.318], [17.893,20]);
  for (const {at:{x,y,z},dz} of HEAT_GEAR) {
    b.box('metal', [x - .37, x + .37], [y, y + 1.858], [z + dz - .281, z + dz + .281], { ghost: true });
  }
}

export function vein(b: Build) {
  heatNetwork(b);
  yardBoundaries(b);
  // Six parallel flue tubes under the red main cover the repair walk.
  b.screen([7.536, 24.472], [F - 36.46, F - 35.65], [50.21, 55.82], true);
  // The round ends face the exit from the repair stair. Approximate the
  // cylinder with overlapping strips to retain the clearance underneath.
  for (const [x, length] of DRUM_MAINS) for (const [hy, hz] of [[3.46, 1.57], [2.72, 2.72], [1.57, 3.46]]) {
    const y = F - 38.966;
    b.screen([x, x + length], [y - hy, y + hy], [53 - hz, 53 + hz], true);
  }
  // Supply drops at the same grade as the approach above Warm Row.
  const dx = 41.819 / Math.hypot(1, .35);
  for (let i = 0; i < 3; i++) {
    const y = F - 44 + 4.442 + i * .611, z = -10.717 - i * .822, w = i ? .545 : .962;
    b.beam('metal', [-61.831, y, z], [-61.831 + dx, y + dx * .35, z], w, w,
      { soft: true, ghost: true, veil: true });
  }
  b.updrafts.push({ ...PRACTICE, y0: PRACTICE.y - .1, y1: F - 31.92, r: 1.647, lift: 7.2, keeps: 3.3 });
  const { x, y, z } = ESCAPE.clutch;
  b.box('metal', [x - .62, x + .62], [y, y + 2.17], [z - .38, z + .38], { ghost: true });
  heatWorks(b);
  warmRow(b);
  works(b);
  for (const [x, z] of RISERS) {
    const y = F - 44;
    b.box('metal', [x - .8, x + .8], [y, y + 3.4], [z - .8, z + .8], { ghost: true });
    for (const u of [-.386, .386]) for (const v of [-.386, .386]) {
      b.drum(u === v ? 'red' : 'metal', x + u, [y, y + 3.35], z + v, .383, { soft: true });
    }
    for (const h of [.036, .77, 2.732, 3.284]) b.box('metal', [x - .807, x + .807], [y + h, y + h + .113], [z - .807, z + .807], { soft: true });
  }
  b.hook('vein-riser', [-22.263, F - 34.732, 43.2], [-20.639, F - 35, 43.2]);
  b.hook('vein-return', [22, F - 34.744, 56.319], [22, F - 35, 54.555]);
}

// Shaded frontage at Warm Row and the return tap above it. The gaps
// between the shops belong to the canopy circuit and the two descending
// bridges. The repair booth looks out onto the Valve Floor approach.
// Set back the red end posts, keeping the full 3.046 m behind each
// threshold for stock and cooks. The street has a clear elbow to Valve Floor.
export const NOODLE_FRONT=-67.851, NOODLE_RECESS=.48;

function warmRow(b: Build) {
  // The low counter does not cover the stacks of steamers or the rail
  // of hanging woks seen from the alley with the shoulder camera lifted.
  b.screen([NOODLE_FRONT+.215,NOODLE_FRONT+1.174],[F-43.068,F-42.291],[4.812,6.251]);
  b.screen([NOODLE_FRONT-NOODLE_RECESS+.013,NOODLE_FRONT+.932],[F-42.332,F-41.374],[1.662,6.322]);
  b.screen([NOODLE_FRONT-NOODLE_RECESS-.18,NOODLE_FRONT+.13],[F-41.282,F-40.525],[-.99,7.56]);
  for (const z of [-8.627,-2.869,6.783]) b.drum('metal',-62.681,[F-44,F-36.579],z,.452,{ghost:true});
  b.drum('metal',-43,[F-44,F-40.188],13.218,.198,{ghost:true});
  for (const x of [-38.788,-34.076,-29.364,-24.652]) for (const z of [45.759,49.242]) {
    b.box('metal',[x-.138,x+.138],[F-44,F-44+(x+42)*.45-.536],[z-.116,z+.116],{ghost:true});
  }
  for (const [i,z] of [-5.584,3.292].entries()) {
    const front=NOODLE_FRONT;
    shop(b,Z(front,1),z,-44,8.758,i ? 'noodles' : 'tea',3.046,i ? NOODLE_RECESS : 0);
    awning(b,Z(front,1),z,-40.422,8.744,i ? 0 : 3,-66.367-front);
    sign(b,Z(front-.078,1),z+2.56,-41.127,i ? 'cakes' : 'tailor',.691,.473);
    pendant(b,[-67.071,-41.339,z],'warm',.559,21,6);
  }
  for (const [z0,z1] of [[-18.923,.831],[5.094,19.813]]) {
    flats(b,Z(-70.91,1),[z0,z1],-39.812,z0 < 0 ?
      ['XwTCB','BPwPL','wLPXC','CTBLB'] : ['LPXw','wCTB','TBBP','BCwX'],z0 < 0 ? 1201 : 1202,3.513,.732);
    flats(b,Z(-62.094,-1),[z0,z0 < 0 ? -8.694 : z1],-34.762,z0<0 ? ['CTB','BwC','LXT'] :
      ['BLPX','CwTC','XBCw'],z0<0?1203:1204,3.474,.511);
  }
  for (const z of [-6.667,6.292,14.727]) line(b,[-70.286,-38.612,z],[-62.121,-38.612,z],3);
  line(b,[-68.728,-37.789,-10.026],[-68.728,-37.789,19.617],1.172,false);
  shop(b,X(16.811,-1),-17.467,-44,6.744,'radio',3.077);
  awning(b,X(16.804,-1),-17.467,-40.414,6.762,3,1.431);
  sign(b,X(16.753,-1),-14.668,-41.369,'hardware',.757,.329);
  pendant(b,[-16.996,-41.258,16.109],'amber',.427,18,5);
  flats(b,X(19.877,-1),[-61.778,-30.396],-39.67,['BXLCTTwB','CTPLwBPX','XwBLCTwB'],1210,3.484,.611);
  flats(b,X(19.893,-1),[-22.761,-14.147],-39.677,['XB','wL','TC'],1211,3.494,.671);
  for (const x of [-58.732,-52.588,-43.873,-37.049,-26.871,-15.727])
    pendant(b,[x,-38.81,14.229],'warm',1.021,25,8);
  pipes(b,X(19.787,-1),-61.346,-50.217,-44,4.37);
  line(b,[-60.795,-37.342,11.308],[-11.217,-37.342,11.308],1.322,false);
  // Leave the family and the fight in the centre of the room.
  flats(b,Z(-34.071,-1),[-38.792,-23.228],-36.963,['CTwB','XPwL','LBPT'],1212,3.448,.787);
  flats(b,X(-38.901,1),[-49.781,-34.236],-32.759,['TBLP','XLPB','wwBC'],1213,3.488,.612);
  // A gallery cantilevered from the eastern flats shades the family
  // table. Leave open sky over the red main and its inspection valve.
  const sill = F - 31.37;
  b.box('slab', [-40.48, -33.98], [sill, sill + .28], [-38.76, -23.14]);
  b.box('dark', [-40.56, -40.24], [sill - .41, sill + .09], [-38.76, -23.14], { soft:true, veil:true });
  for (const z of [-38.42, -34.62, -30.9, -27.17, -23.46]) {
    b.box('metal', [-40.46, -34], [sill - .22, sill], [z - .08, z + .08], { soft:true, veil:true });
    b.beam('red', [-34, sill - 1.82, z], [-38.28, sill - .17, z], .14, .18, { soft:true, veil:true });
    b.box('warm', [-39.39, -38.46], [sill - .29, sill - .22], [z - .057, z + .057], { soft:true });
  }
  supper(b,-47.849,-37,-36.569);
  supper(b,-36.337,-37,-25.384);
  awning(b,X(-38.796,1),-42.12,-33.367,6.829,0,2.32);
  for (const z of [-36.544,-27.596]) line(b,[-49.921,-32.286,z],[-34.329,-32.286,z],6);
  pendant(b,[-42,-34.227,-37.232],'amber',.614,18,5);
}

export const WORKS_DRUMS = [
  [-40.731,-44,25.58,2.044,6.936],[-19.334,-44,27.12,2.165,6.821],
  [-18.82,-44,40.833,1.743,7.469],[-68.501,-44,38.391,1.641,5.514],
  [-57.236,-44,48.729,2.087,4.675],[-57.362,-44,36.367,1.641,4.937],
  [64.833,-60,47.082,1.86,5.797],[75.244,-60,57.981,1.674,4.857],
  [13.216,-60,73.741,2.072,6.67],[24.519,-60,74.018,2.105,6.669],
  [13.354,-60,84.736,1.974,6.826],[24.755,-60,84.793,2.168,6.961],
] as const;

function works(b: Build) {
  for (const [x,y,z,r,h] of WORKS_DRUMS) {
    b.drum('metal',x,[y+F,y+F+h],z,r,{ghost:true});
    pendant(b,[x,y+h+.7,z+r*.92],'amber',.487,16,5);
  }
  flats(b,Z(-43.875,1),[22.076,49.823],-36.279,['CTBwTPL','wPXwBCw'],1221,3.677,.738);
  flats(b,X(22.114,1),[-43.47,-16.324],-36.787,['LCXBwPT','CwTCBXL'],1222,3.521,.587);
  for (const z of [26.937,35.668,42.154]) {
    line(b,[-43.694,-31.579,z],[-16.488,-31.579,z],1.629,false);
    for (const x of [-38.242,-26.612]) pendant(b,[x,-34.911,z],'warm',1.464,46,10);
  }
  for (const x of [-8.309,3.41,16.403,27.174,38.377]) pendant(b,[x,-29.309,53.391],'amber',.976,34,8);
  for (const [a,c,j,k,y] of [[-72,-54,34,52,-44],[62,78,44,61,-60],[10,28,70,88,-60]]) {
    pipes(b,X(k-.082,-1),a+.221,c-.481,y+2.469,4.391);
    pipes(b,Z(c-.082,-1),j+.288,k-.281,y+3.577,3.447);
    flats(b,X(j+.107,1),[a+.143,c-.184],y+6.384,['CTwBP','XLwBC'],1223+a,3.514,.791);
    line(b,[a+.558,y+5.921,k-4.636],[c-.401,y+5.921,k-4.636],.917,false);
    pendant(b,[(a+c)*.5,y+5.847,(j+k)*.5],'cool',.873,35,9);
  }
}
