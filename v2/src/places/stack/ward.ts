// Taiping Ward. Clinical frontage on Dentist Row, kitchens and evacuation
// works a level below the Water Gate. Coordinates are in Square-local metres.
import { SQUARE_Y as F, world } from '../../ground/atlas';
import type { Build } from '../build';
import { theatreBoundaries } from './theatre';
import { archiveFittings } from './archive-fittings';
import { awning, flats, line, pendant, pipes, shop, sign, stall, supper, X, Z } from './streets';

export const WARD_POWER = [
  { id: 'board', at: [44, -30, 5], x: 44, z: 6.05, d: 0 },
  { id: 'theatre', at: [32, -30, 0], x: 30.89, z: 0, d: 1 },
  { id: 'lift', at: [44, -30, -8], x: 45.07, z: -8, d: -1 },
] as const;
export const TREATMENT = [
  [45.276, -13.52, -1], [45.276, -19.795, -1], [45.276, -26.07, -1],
  [45.276, -32.345, -1], [45.276, -38.62, -1], [45.276, -44.895, -1],
  [38.724, -22.42, 1], [38.724, -28.695, 1], [38.724, -34.97, 1], [38.724, -41.245, 1],
] as const;
export const EVAC = { x: 47.526, z: -6.075, w: 2.523, d: 2.636 };
export const KITCHEN = { x: 37.247, z: -2.944, w: 6.834, d: 3.871 };

function waterGate(b: Build) {
  for (const [i, z] of [25.463, 32.495, 39.527].entries()) {
    const f = Z(48.194, 1);
    shop(b, f, z, -20, 6.953, (['tea', 'radio', 'produce'] as const)[i], 3.108);
    awning(b, f, z, -16.377, 6.937, i % 2 ? 3 : 0, 1.743);
    pendant(b, [49.404, -17.119, z - 1.859], 'amber', .718, 17, 5);
  }
  flats(b, Z(45.167, 1), [22.061, 43.865], -16.082, ['CBwXTC','LwPBCB','BXTwPw'], 1101);
  flats(b, Z(54.932, -1), [26.118, 43.941], -16.477, ['BwTCB','XPBCw','wTwLC'], 1102);
  pipes(b, Z(54.961, -1), 26.637, 38.487, -20, 3.947);
  sign(b, Z(48.177, 1), 40.159, -17.873, 'pharmacy', 3.337, .616);
  sign(b, Z(54.814, -1), 36.667, -17.436, 'clinic', 2.714, .29);
  line(b, [49.619, -15.878, 21.444], [49.619, -15.878, 56.616], 10);
  line(b, [54.267, -15.348, 56.417], [54.267, -15.348, 16.03], 1.27, false);
  for (const z of [18.497, 33.139, 47.68, 58.461]) line(b, [45.186, -14.618, z], [54.868, -14.618, z], 4);
  for (const x of [45.51, 54.517]) b.box('red', [x - .22, x + .22], [F - 20, F - 14.651], [57.032, 57.471], { ghost: true });
}

function dentist(b: Build) {
  for (const [i, [x, z, d]] of TREATMENT.entries()) {
    b.box('mint', [x - .664, x + .664], [F - 30, F - 26.514], [z - 3.033, z + 3.033], { ghost: true });
    const f = Z(x + d * .712, d);
    sign(b, f, z - d * 2.604, -27.87, ['dentist-yi', 'dentist-yi-green', 'dentist-yi-neon', 'clinic', 'pharmacy'][i % 5], 2.28 + (i % 3) * .384, .128);
    if (i % 2 === 0) pendant(b, [x + d * 1.396, -26.702, z + 1.94], 'cool', .414, 12, 4.9);
  }
  for (const [x, d] of [[38.09, 1], [45.903, -1]] as const) {
    flats(b, Z(x, d), [d > 0 ? -42.941 : -51.819, d > 0 ? -19.127 : -10.063], -25.933,
      d > 0 ? ['BCBXTw','wCBTPB','LXwCBD'] : ['CXwCBPwTBXw','BwPXBTwCTBP','PwTBCXBLBww'], d > 0 ? 1110 : 1111);
    line(b, [x + d * 1.527, -24.657, -49.414], [x + d * 1.527, -24.657, -12.718], 1.789, false);
  }
  const tooth = world([44.248, -24.111, -28.107]);
  b.mark({ kind: 'giant-tooth', at: tooth, yaw: -Math.PI / 2, size: [1.93, 4.62, 3.38] }, () => {
    const [x, y, z] = tooth;
    b.beam('trim', [x, y + 1.7, z], [46.326, y + 1.7, z], .188, .163, { soft: true });
    b.drum('lamp', x, [y - .61, y + 1.78], z, 1.691, { soft: true });
  });
  for (const z of [-17.381, -30.913, -41.338]) line(b, [38.427, -23.86, z], [45.876, -23.86, z], 3);
  // The street-facing wall above the clinic threshold. The surgery
  // itself owns its bed, lights, blackout, actors and emergency booths.
  flats(b, X(-51.942, 1), [36.14, 47.664], -24.269, ['BXwC','TPLB'], 1121, 3.27, .541);
  sign(b, Z(38.296, 1), -50.673, -27.571, 'clinic', 2.96, .36);
  pipes(b, X(-79.906, 1), 28.663, 55.24, -26.007, 3.61);
  pipes(b, Z(55.898, -1), -79.662, -65.543, -25.837, 3.871);
}

function noodleCourt(b: Build) {
  const lo = F - 30, hi = F - 20;
  for (const { x, z, d } of WARD_POWER) {
    const dx = d ? .291 : .419, dz = d ? .419 : .291;
    b.box('metal', [x - dx, x + dx], [lo, lo + 1.583], [z - dz, z + dz], { ghost: true });
  }
  const { x, z, w, d } = EVAC;
  b.box('metal', [x - w / 2, x + w / 2], [lo, hi + 3.319], [z - d / 2, z + d / 2], { ghost: true });
  const a = x - w / 2, c = x + w / 2, rear = z + d / 2;
  b.box('metal', [a, c], [hi - .251, hi], [rear, 8]);
  for (const u of [a + .051, c - .051]) {
    b.rail([u, hi, rear], [u, hi, u < x ? -.361 : 7.946], { shade: 'metal' });
    if (u < x) b.rail([u, hi, 2.818], [u, hi, 7.946], { shade: 'metal' });
  }
  b.hook('ward-evac', [a - .217, hi + .244, 1.21], [x, hi, 1.21]);
  // A dry operating bay beside the street. The hand crank is in front
  // of the foot of the bed, with the aisle open around it.
  b.box('mint', [26.141, 29.783], [lo, lo + 1.087], [-1.638, 1.638], { ghost: true });
  b.box('metal', [26.062, 30.229], [lo + 3.326, lo + 3.538], [-2.698, 2.679], { ghost: true });
  for (const s of [-1, 1]) b.box('metal', [29.889, 30.092], [lo, lo + 3.327], [s * 2.501 - .121, s * 2.501 + .121], { ghost: true });
  const p = KITCHEN;
  b.mark({ kind: 'noodle-stall', at: world([p.x, -30, p.z]), yaw: 0, size: [p.w, 4.24, p.d], id: 'mr-ho' }, () => {
    for (const h of [-1, 1]) for (const s of [-1, 1]) {
      const x = p.x + h * (p.w / 2 - .162), z = p.z + s * (p.d / 2 - .159);
      b.drum('red', x, [lo, lo + 3.089], z, .127, { ghost: true });
    }
    b.box('wood', [p.x - 3.322, p.x + 3.322], [lo, lo + .976], [-2.068, -1.183], { ghost: true });
    b.box('cloth', [p.x - 3.562, p.x + 3.562], [lo + 3.181, lo + 4.078], [p.z - 2.064, p.z + 2.064], { ghost: true });
    b.drum('metal', p.x - .726, [lo, lo + 1.219], p.z - .451, .894, { ghost: true });
    b.drum('red', p.x, [lo + 9.53, lo + 11.697], p.z, 2.341, { soft: true });
    b.drum('gold', p.x, [lo + 11.697, lo + 12.059], p.z, 2.536, { soft: true });
  });
  for (const [x, z] of [[34.768, 3.729], [39.982, 4.409], [29.717, -6.038], [30.017, 5.984]]) supper(b, x, -30, z, .62);
  flats(b, Z(26.071, 1), [-9.88, 7.879], -25.976, ['BwXPB','CTPLw','wBCXB'], 1131);
  flats(b, X(11.887, -1), [26.157, 47.893], -18.551, ['wBXBTC','LCPTwX'], 1132);
  line(b, [26.127, -24.131, 5.691], [47.932, -24.131, 5.691], 8);
  line(b, [32.143, -21.659, -9.709], [32.143, -21.659, 11.65], 7);
  for (const x of [34.882, 37.119, 39.477]) pendant(b, [x, -27.366, -.817], 'amber', .579, 18, 5);
}

export function ward(b: Build) {
  theatreBoundaries(b);
  waterGate(b);
  dentist(b);
  noodleCourt(b);
  laundry(b);
  tenements(b);
  archiveFittings(b);
}

// The open homes of Laundry Deck. Keep both ends of the alley and the
// two cross passages open to the Ward's quieter side streets.
function laundry(b: Build) {
  const left = X(-15.874, 1), right = X(-13.131, -1);
  const north = [-12.526,-5.598,1.33,14.436,21.071,27.706,34.341];
  for (const [i,x] of north.entries()) {
    const w = i < 3 ? 6.87 : 6.611;
    shop(b,left,x,-30,w, (['laundry','tea','mei','radio','laundry','tea','laundry'] as const)[i],3.048);
    awning(b,left,x,-26.424,w,i % 3 === 0 ? 2 : i % 4,1.246);
    sign(b,left,x - w*.397,-27.348,['laundry','cakes','tailor','hardware'][i%4],.624,.306);
    if (i % 2 === 0) pendant(b,[x,-27.16,-15.148],i === 6 ? 'cool' : 'warm',.498,14,4.6);
  }
  for (const x of [11.127,22.883]) {
    shop(b,right,x,-30,6.011,'laundry',3.054);
    awning(b,right,x,-26.431,5.996,1,1.082);
  }
  pipes(b,X(-10.12,-1),14.357,19.622,-29.952);
  flats(b,X(-18.884,1),[-21.926,6.477],-25.964,['wCBTXLP','PCBTBwC','LCwCwTB'],1141);
  flats(b,X(-18.887,1),[9.176,37.834],-25.956,['BBwLTXPC','LTPBwCCX','TwCXBBCP'],1142);
  flats(b,X(-10.081,-1),[8.128,25.892],-25.984,['LwXCB','TCBPw','PwLTC'],1143,3.438,.79);
  for (const x of [-14.842,3.442,12.466,24.062,36.326]) line(b,[x,-23.73,-18.829],[x,-23.73,-10.074],3);
  line(b,[-21.331,-24.681,-15.393],[37.796,-24.681,-15.393],1.326,false);
  line(b,[-21.105,-25.179,-12.787],[37.49,-25.179,-12.787],1.033,false);
}

export const TANKS = [[58.358,-37.392],[69.438,-37.127],[69.11,-23.028]] as const;
export const BUNKS = [
  [71.021,-5.013,6.98,1], [78.368,-5.013,6.97,1],
  [71.021,9.013,6.98,-1], [78.368,9.013,6.97,-1],
] as const;

function tenements(b: Build) {
  const lo = F - 30, hi = F - 20, gallery = lo + 3.738;
  // Stairs to a shared landing above the Surgery back passage.
  b.stair('z',-30.227,-39.117,lo,gallery,[15.366,17.815],{rails:'low',railShade:'metal'});
  b.plate('slab',[11.321,17.842],gallery,[-43.902,-39.117],.263);
  b.rail([11.388,gallery,-43.861],[11.388,gallery,-40.104],{shade:'metal'});
  b.rail([13.565,gallery,-39.174],[15.322,gallery,-39.174],{shade:'metal'});
  b.hook('ward-kitchen',[12.494,gallery+.313,-38.97],[12.494,gallery,-40.376]);
  supper(b,15.772,-26.262,-42.248);
  awning(b,Z(17.917,-1),-41.416,-23.094,4.491,1,3.928);
  flats(b,Z(17.941,-1),[-43.782,-28.165],-22.324,['BCwT','XTwB'],1150);
  flats(b,Z(.091,1),[-43.891,-28.151],-25.861,['TwXC','CXBP','PCBX'],1151);
  // The rest house has its own counters and hoods at street level.
  // Start the flats above them so a second balcony never cuts the windows.
  flats(b,X(-43.901,1),[.212,11.778],-26.436,['XTw','BCL'],1152,3.53,1.957);
  stall(b,Z(.128,1),-31.144,-30,2,5.39);
  for (const z of [-31.149,-39.571]) line(b,[.69,-24.312,z],[17.74,-24.312,z],7);
  pendant(b,[15.687,-23.643,-41.714],'amber',.44,18,6);
  // Table steam and two stoves in a kitchen shared between the flats.
  for (const z of [-39.742,-32.302]) {
    shop(b,Z(-28.782,1),z,-30,7.335,'noodles',3.117);
    sign(b,Z(-28.733,1),z - 2.84,-27.636,'cakes',.758,.319);
    pendant(b,[-27.491,-27.213,z],'warm',.562,19,5);
  }
  for (const [x,z] of [[-26.327,-42.638],[-15.362,-41.656],[-16.017,-30.752],[-25.364,-29.623]]) supper(b,x,-30,z,.684);
  flats(b,Z(-31.835,1),[-43.835,-28.171],-25.992,['BTXw','TwLP','BCwX'],1153);
  flats(b,Z(-14.092,-1),[-43.819,-28.122],-25.931,['PwCB','wBCX','LwTP'],1154,3.521,1.274);
  for (const z of [-32.836,-38.06]) line(b,[-31.407,-25.478,z],[-14.272,-25.478,z],6);
  pipes(b,X(-43.842,1),-31.422,-21.829,-30);
  // The tank yard feeds the wards two floors below its roof.
  for (const [x,z] of TANKS) {
    b.drum('metal',x,[hi,hi+4.215],z,1.765,{ghost:true});
    pendant(b,[x,-15.071,z+1.884],'cool',.756,18,6);
  }
  flats(b,Z(71.901,-1),[-39.862,-20.144],-15.233,['TwCBB','BPwLX'],1155);
  pipes(b,Z(56.113,1),-39.201,-21.17,-20,5.457);
  for (const x of [60.349,66.513]) line(b,[x,-14.586,-39.621],[x,-14.586,-20.398],7);
  // Coffin homes. Preserve the centre for the elite and the western door.
  for (const [x,z,w] of BUNKS) b.box('wood',[x,x+w],[hi,hi+3.271],[z-.94,z+.94],{ghost:true});
  flats(b,X(-5.872,1),[70.289,85.781],-16.383,['TwCL','BPTB','XwBB'],1156);
  flats(b,X(9.874,-1),[70.246,85.682],-16.352,['TCwL','BBTP','PwXB'],1157);
  pipes(b,Z(85.878,-1),-5.887,9.86,-20,5.361);
  for (const x of [73.441,81.718]) {
    line(b,[x,-15.779,-5.533],[x,-15.779,9.864],.872,false);
    for (const z of [-3.062,7.114]) pendant(b,[x,-16.466,z],'amber',.718,18,6);
  }
}
