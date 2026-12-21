// Four different trades share the price of a market roof. Ramp and cloth
// street descend from the station. The fishmongers' stair cuts back east
// across the tanks to Ling. All numbers here are local, in metres.
import { SILK_SPAN } from '../../core/canvas-roof';
import { SQUARE_Y as F, world } from '../../ground/atlas';
import type { Build } from '../build';
import { BACKROOMS, ROOM_SHELL } from './backrooms';
import { FISH_PUMP } from './fish-pump';
import { awning, flats, line, pendant, pipes, shop, sign, stall, supper, X, Z } from './streets';

// Local placement shared by the collision body and the fridge carrying
// Han's horn. Keep the spot at z = 51 clear for Ling and the rescue.
export const FREEZER = { x: -15, y: -2, z: 50.108, width: 1.56, height: 2.1, back: .5, front: .463 };

export const TANKS = [
  { id: 'north', bit: 1, at: [-50, 4, 54.69], panel: [-50, 5.44, 53.74], yaw: 0 },
  { id: 'south', bit: 2, at: [-33, 0.6, 57.3], panel: [-33, 2.05, 58.26], yaw: Math.PI },
] as const;

// A tank has a level surface and individual feet cut to the rise below
// it. Four additional shop windows keep the alley lit around the puzzle.
export const GLASS = [
  [-50, 4, 52.89, 6.38, 1, 1], [-33, 0.6, 59.11, 6.38, -1, 2],
  [-56.56, 5.312, 52.89, 5.86, 1, 0], [-42.65, 2.53, 52.89, 6.87, 1, 0],
  [-25.74, -0.852, 59.11, 6.89, -1, 0], [-67.43, 6, 61.06, 6.64, -1, 0],
] as const;

// Stalls are built from a horizontal counter, back, stock shelves and
// awning at each change in grade. Leave the way beside the rail open.
export const BARROWS = [-54.92, -49.3, -43.68, -38.06, -32.44, -26.82];
export const BOLTS = [23.73, 28.97, 34.21, 39.45, 44.69, 50.94, 58.24, 63.48, 68.72];
// Side is east (+1) or west (-1) of the aisle. Each worktop and the
// person working at it share one row of the cloth stalls.
export const TAILORS = [
  { side: -1, row: 1, who: 'girl', work: 'sewing' },
  { side: 1, row: 3, who: 'auntie', work: 'cutting' },
] as const;
export type Tailor = typeof TAILORS[number];
export const cutterKey = ({row}: Tailor) => 'silk-cutter-' + row;
export function atWork(t: Tailor) {
  const z = BOLTS[t.row] - t.side * (t.work === 'sewing' ? .176 : 0);
  return world([-88 + t.side * 2.24, clothY(z), z]);
}
export const POSTS = [
  ...Array.from({ length: 6 }, (_, i) => [-94.532 + 6.437 * i, 11.313, 3.884]),
  ...[-92.13, -84.01, -70.89, -58.31].map(x => [x, 19.71, 4.197]),
];
export const BOATS = [-56.84, -50.178, -43.516, -36.721, -30.059, -23.397];
export const clothY = (z: number) => z < 50 ? 5 - (z - 20) / 10 : z < 55 ? 2 : 2 - 2 * (z - 55) / 17;
export const rampY = (x: number) => 5 - 7 * (x + 58) / 38;
export const DRUMS = [[-76.763, 9.427, 14.971], [-35.267, rampY(-35.267) + 5.172, 12.974]] as const;

function gate(b: Build) {
  for (const [x, y, z] of DRUMS) {
    b.screen([x - 1.613, x + 1.613], [F + y - .932, F + y + .708], [z - 1.613, z + 1.613]);
    b.screen([x - .546, x + .546], [F + y + 1.287, F + y + 1.768], [z - 5.947, z + 5.947]);
  }
  // At the fork a player can see the cloth signs and the ramp drum from
  // the same spot. The bounty board on the south wall stays accessible.
  const front = X(11.18, 1);
  for (const [x, z, h] of POSTS) b.drum('red', x, [F + 5, F + 5 + h], z, 0.229, { ghost: true });
  for (let i = 0; i < 5; i++) {
    const x = -91.32 + 6.437 * i;
    shop(b, front, x, 5, 6.385, (['produce', 'radio', 'noodles', 'tea', 'laundry'] as const)[i], 3.04);
    awning(b, front, x, 8.49, 6.31, i, 1.51);
    pendant(b, [x + 1.92, 8.11, 11.97], i % 2 ? 'amber' : 'warm', 0.42, 14, 5);
  }
  for (const [i, x] of [-80.61, -74.82, -61.76].entries()) stall(b, X(19.78, -1), x, 5, i, 5.57);
  // West Roofs crosses both rows of tenements. Carry each first floor
  // under the footbridge, then resume the upper homes beyond its rails.
  const north=X(8.06, 1), south=X(19.94, -1);
  flats(b, north, [-94.84, -70.62], 8.81, ['BCLwBT','CwBwwB'], 212);
  flats(b, north, [-65.38, -63.04], 8.81, ['C','L'], 214);
  flats(b, south, [-83.87, -70.62], 9.07, ['wBXL','CBDC'], 262);
  flats(b, south, [-65.38, -58.1], 9.07, ['Pw','wT'], 264);
  // Beneath the walk the usual roof garden is replaced by a bridge
  // abutment with two shop windows and a painted steel cap.
  const span=[-70.62,-65.38] as const;
  for(const [face,y,seed] of [[north,8.81,213],[south,9.07,263]] as const) {
    flats(b, face, span, y, ['wC'], seed, 3.55, .3);
    b.on(face, 'wall', span, [F+y,F+13.586], [-2.8,-.29]);
    b.on(face, 'metal', span, [F+y+3.55,F+13.64], [-2.86,.046]);
    b.on(face, 'red', span, [F+13.412,F+13.579], [-2.89,.078], { soft:true });
  }
  for (const [x, id] of [[-92.27, 'west-market'], [-77.19, 'wonton'], [-64.83, 'teahouse-neon']] as const)
    sign(b, X(11.21, 1), x, 7.19, id, id === 'west-market' ? 0.79 : 2.79, 0.28);
  line(b, [-94.67, 9.02, 12.11], [-62.16, 9.02, 12.11], 11);
  line(b, [-84.13, 9.69, 19.54], [-60.57, 9.69, 18.17], 1.17, false);
}

// Section from Valve Floor (206) through the ring hall (238) to the
// fruit ramp (248–255). The hall needs both its ground-level aisle and
// the running balcony 4.5 m above it. Keep a continuous clear span here.
function rampBuilding(b: Build) {
  const darkroom = BACKROOMS.find(r => r.id === 'print')!;
  const left = -61.92, east = -10.33, bend = darkroom.x;
  const soffit = F - 32.1, ringCeiling = F - 3.12;
  // The outer frame stands at the walls of the valve room. The gap
  // between the gates and the two works entrances stays clear.
  for (const x of [-60.91, -52.17, -43.65, -34.4, -26.22, -17.85, -11.15]) {
    b.box('dark', [x-.39, x+.39], [F-44.55, soffit], [8.05, 8.84]);
    b.box('slab', [x-.49, x+.49], [soffit-.76, soffit+.07], [8.02, 20.31]);
    if (x < -31 || x > -21)
      b.box('wall', [x-.37, x+.37], [F-44.54, soffit], [19.91, 20.54]);
  }
  // The west block carries the fighting ring, the east one the stalls.
  // Leave the open approach from the valve catwalk on the east.
  b.box('slab', [left, bend], [soffit, F-12.34], [9.62, 21.94]);
  // The photographer's darkroom opens east off the ring. Seat its
  // floor on the podium and carry the ramp over the room's own ceiling.
  const back = bend + darkroom.depth, floor = F + darkroom.h;
  b.box('slab', [back, east], [soffit, ringCeiling], [9.62, 21.94]);
  b.box('slab', [bend, back], [soffit, ringCeiling], [darkroom.z + darkroom.width, 21.94]);
  b.box('slab', [bend, back], [soffit, floor + ROOM_SHELL.base], [9.62, darkroom.z + darkroom.width]);
  b.box('slab', [bend, back], [floor + ROOM_SHELL.top, ringCeiling], [9.62, darkroom.z + darkroom.width]);
  flats(b, X(9.38, -1), [left, bend], -31.95,
    ['wCwLLXCw', 'CBwPwBCL', 'TLwCXCTw', 'wCXBPwLw', 'wLLPwLCX'], 1346, 3.8, .34);
  flats(b, X(9.38, -1), [bend, east], -31.95,
    ['wwBXLC', 'LPCCXw', 'BXLCwC', 'CTLLCX', 'XLwCXP', 'wBPXLC', 'wTLCTC', 'LCwTCw'], 1347, 3.55, .34);
  flats(b, Z(-10.14, 1), [9.16, 19.62], -32.02,
    ['wLC','XTw','BXC','wLC','CwX','LwT','XwC','TCL'], 1348, 3.56, .39);
  // Increase the spandrel depth uphill. Each one-metre panel ends
  // beneath the downhill edge of the paving, clear of the walking plane.
  b.box('slab', [-58, bend], [ringCeiling-.41, ringCeiling], [8.09, 21.87]);
  for (let x = -58; x < -20; x++) {
    const top = F + rampY(x+1) - .348;
    b.box('wall', [x, x+1], [ringCeiling-.03,top], [8.16,18.27]);
  }
  b.box('slab', [-20, east], [ringCeiling-.03, F-2.36], [8.16, 21.74]);
}

function fruit(b: Build) {
  for (const [i, x] of BARROWS.entries()) {
    const y = rampY(x);
    b.box('wood', [x - 2.593, x + 2.593], [F + y - 0.51, F + y + 1.14], [16.29, 17.94], { ghost: true });
    awning(b, X(17.89, -1), x, y + 3.84, 5.53, i, 2.94);
    pendant(b, [x - 0.78, y + 3.479, 15.718], 'amber', 0.37, 12, 4);
    sign(b, X(17.87, -1), x - 2.49, y + 2.76, ['wonton','goldsmith','herbalist'][i % 3], i % 3 === 2 ? 0.667 : 2.97, 0.29);
    if (i % 2 === 0) b.pot(x + 2.41, F + rampY(x + 2.41), 15.86, 0.856);
  }
  for (const x of [-55.5, -44.26, -33.02, -22.43]) {
    const y = rampY(x);
    line(b, [x, y + 5.41, 8.24], [x, y + 5.41, 17.89], 4);
  }
  // Two stepped shop houses. The lowest bay is the wall behind the
  // fruit stalls. Neither has a door opening into space above the ramp.
  for (const [i, x] of [-58, -39.6].entries()) {
    const base = rampY(x) - 4.52;
    const end = i ? -20.54 : -39.6;
    flats(b, X(18.17, -1), [x, end], base,
      ['wCwBP','BLCwB','PwBCw','LCwBw','wCCwL','#####'], 343 + i, 3.55, 3.66);
    // Bear on the roof of the ring hall. Its balcony is at 242.5.
    b.box('slab', [x, end], [F - 3.12, F + base], [18.16, 21.84]);
    b.box('trim', [x, end], [F + base - .24, F + base + .095], [17.986, 21.97]);
  }
}

// Cross members over Food Deck. No upright in the mouth of the steps at
// z=31–33. The small warm lanterns carry the same light on both tiers.
export const FOOD_FRAMES = [18.617, 25.076, 30.619, 37.981, 43.932] as const;
export const DINING_TABLES = [20.5, 34.23, 42.15] as const;

function food(b: Build) {
  // The two round pilots and the wide steel sign over the cold stair.
  b.screen([-19.954, -19.298], [F + .89, F + 2.251], [44.102, 49.898]);
  const fridge = FREEZER;
  b.box('metal', [fridge.x - fridge.width / 2, fridge.x + fridge.width / 2],
    [F + fridge.y, F + fridge.y + fridge.height],
    [fridge.z - fridge.back, fridge.z + fridge.front], { ghost: true });
  const west = Z(-16.95, 1);
  for (const [i, z] of [21.73, 34.936, 41.286].entries()) {
    shop(b, west, z, -2, i === 0 ? 6.47 : 6.188, i === 1 ? 'tea' : 'noodles', 3.031);
    awning(b, west, z, 1.495, i === 0 ? 6.39 : 6.11, i + 1, 1.936);
    pendant(b, [-15.926, 1.165, z + 0.83], 'amber', 0.409, 13, 4.5);
  }
  for (const z of DINING_TABLES) supper(b, -11.68, -2, z, 0.518);
  sign(b, Z(-16.93, 1), 22.71, 0.08, 'wonton', 3.206, 0.53);
  sign(b, Z(-16.93, 1), 39.23, 0.29, 'teahouse-neon', 2.617, 0.42);
  sign(b, Z(-19.67, 1), 26.07, -0.59, 'west-market', 0.821);
  line(b, [-11.02, 2.66, 13.89], [-11.02, 2.66, 42.07], 11);
  for (const [x, n] of [[-12.553, 15], [-15.278, 17]]) {
    line(b, [x, 3.197, FOOD_FRAMES[0]], [x, 3.197, FOOD_FRAMES[4]], n);
  }
  // The light over each meal is on its own hook from the girder.
  for (const z of DINING_TABLES) pendant(b, [-11.684, .972, z], 'amber', 2.196, 8, 4.6);
  sign(b, Z(-10.086, -1), 13.89, .618, 'tea', 1.371, .143);
  line(b, [-17.34, 4.04, 18.4], [-16.91, 4.04, 44.14], 1.17, false);
  // Recess the merchant far enough to leave room for a person at the
  // trade anchor and the approach from the stairs at z=47.
  awning(b, Z(-19.94, 1), 28.42, 1.86, 6.369, 1, 3.98);
  pipes(b, Z(-19.99, 1), 25.37, 31.771, -2, 3.61);
  b.box('wood', [-19.99, -19.089], [F - 2, F - 0.952], [25.641, 31.229], { ghost: true });
  // Return the frontage along Food Deck. The stair to the Open Middle
  // starts beyond z=44.5. Leave its full width below the overhanging eave.
  flats(b, Z(-20.06, 1), [18.14, 44.38], -2,
    ['wCLXwBP','BLCwwBT','BwCCTwB','#######'], 413, 3.7);
  b.box('wall', [-22.86, -20.06], [F - 3.12, F - 2], [18.14, 44.38]);
  for (const z of [24.36, 35.46, 41.84]) b.pot(-16.04, F - 2, z, 0.844);
  const at = world([-5.59, 2.13, 23.9]);
  b.mark({ kind: 'great-lantern', at, yaw: 0, size: [5.73, 5.32, 5.73] }, () =>
    b.drum('red', at[0], [at[1] - 2.62, at[1] + 2.7], at[2], 2.863, { soft: true }));
}

// The pump controls stand between the tanks and their fish trays. Keep
// the intake shallow so the approach to the northern scanner stays clear.
export const PUMP_FITTINGS = [
  { id: 'gauge', at: FISH_PUMP.gauge, z: 58.401, d: -1, depth: 1.108, w: 1.332, h: 2.366 },
  { id: 'intake', at: FISH_PUMP.valves.intake.at, z: 53.835, d: 1, depth: 0.307, w: 0.948, h: 1.831 },
  { id: 'outlet', at: FISH_PUMP.valves.outlet.at, z: 58.373, d: -1, depth: 1.143, w: 0.978, h: 1.831 },
  { id: 'prime', at: FISH_PUMP.valves.prime.at, z: 53.595, d: 1, depth: 1.239, w: 1.239, h: 1.991 },
] as const;

function tanks(b: Build) {
  for (const { at: { x, y }, z, depth, w, h } of PUMP_FITTINGS) {
    b.box('metal', [x - w / 2, x + w / 2], [y - 0.216, y + h], [z - depth / 2, z + depth / 2], { ghost: true });
  }
  for (const x of BOATS) {
    const y = -2 - (x + 20) * 0.2, d = x < -40 ? -1 : 1, z = 56 - 3.527 * d;
    b.box('metal', [x - 2.873, x + 2.873], [F + y - 0.627, F + y + 0.969], [z - 0.425, z + 0.425], { ghost: true });
    // At each break in the grade the wet shutter continues up behind
    // the stock. The striped tin shade covers the weighing pan.
    b.screen([x - 2.921, x + 2.921], [F + y + .958, F + y + 4.063], [z - d * .444, z + d * .416]);
    b.screen([x - 3.13, x + 3.13], [F + y + 3.264, F + y + 3.817], [z - d * .374, z + d * 1.182]);
  }
  for (const [x, y, z, w, d] of GLASS) {
    b.box('metal', [x - w / 2, x + w / 2], [F + y - 0.76, F + y + 3.31], [z - 0.789, z + 0.789], { ghost: true });
    awning(b, X(z - d * 0.766, d), x, y + 4.05, w, d === 1 ? 1 : 3, 2.351);
  }
  for (const [i, x] of [-57.45, -46.019, -35.1, -23.69].entries()) {
    const y = -2 - (x + 20) * 0.2;
    line(b, [x, y + 5.17, 52.239], [x, y + 5.17, 59.752], i === 1 ? 1.29 : 3, i !== 1);
  }
  sign(b, X(59.88, -1), -22.41, 0.871, 'goldfish-steps', 0.754, 0.471);
  // Leave the radio corner, the fishmonger and the two stair landings open.
  stall(b, X(48.09, 1), -72.69, 6, 3, 5.18);
  stall(b, X(48.08, 1), -62.48, 6, 1, 4.45);
  line(b, [-75.66, 10.79, 54.71], [-60.32, 10.79, 54.71], 6);
}

function bolts(b: Build) {
  for (const [i, z] of BOLTS.entries()) {
    const y = clothY(z);
    // The dipped centre of each canvas sits below its two eaves.
    const { left, width, start, run, billow } = SILK_SPAN;
    b.box('metal', [left, left + width], [F + y + 3.78, F + y + 5.02], [z + start, z + start + run + billow], {
      soft: true, ghost: true, veil: true, canopy: { kind: 'silk', base: F + y, bolt: z },
    });
    for (const x of [-91.31, -84.69]) {
      if (x > -90 && (z > 47 && z < 55)) continue;
      b.box('wood', [x - 0.602, x + 0.602], [F + y - 0.39, F + y + 2.52], [z - 2.292, z + 2.292], { ghost: true });
      b.screen([x - .61, x + .61], [F + y + 2.52, F + y + 3.68], [z - 2.292, z + 2.292]);
    }
    if (i % 2 === 0) {
      // Suspend both lights in the gap, clear of the bowed hem even at
      // the middle of the lane. The short pendant hangs from its own pipe.
      const wire = z + start + run + billow + .41;
      b.box('metal', [left, left + width], [F + y + 4.469, F + y + 4.531], [wire - .031, wire + .031], { soft: true });
      line(b, [left, y + 3.919, wire], [left + width, y + 3.919, wire], 3);
      pendant(b, [-88, y + 4.07, wire], 'warm', 0.43, 14, 5);
    }
  }
  sign(b, Z(-84.36, -1), 47.56, 4.913, 'goldfish-steps', 0.701, 0.31);
  sign(b, Z(-91.67, 1), 25.38, 7.527, 'west-market', 0.763);
}

export const RING = [
  [-61.69, -34.3, 8.29, 10.91], [-61.69, -34.3, 32.47, 35.66],
  [-61.69, -58.42, 10.91, 32.47], [-37.654, -34.3, 10.91, 32.47],
] as const;
export const POLES = [
  [-59.21, 10.18], [-59.21, 19.09], [-59.21, 28.71], [-59.21, 33.16],
  [-36.857, 10.18], [-36.857, 14.77], [-36.857, 25.18], [-36.857, 33.16],
  [-50.163, 33.16], [-47.163, 10.18],
] as const;
export const RING_EYES = [
  [-58.172, 21.81, 1, 0], [-37.914, 21.81, -1, 0],
  [-48.87, 11.2, 0, 1], [-48.87, 32.194, 0, -1],
] as const;
function hall(b: Build) {
  const top = F - 7.5, floor = F - 12;
  for (const [l, r, a, c] of RING) b.box('metal', [l, r], [top - 0.267, top], [a, c]);
  for (const [x, z] of POLES) b.box('red', [x - 0.149, x + 0.149], [floor, top], [z - 0.159, z + 0.159], { ghost: true });
  for (const [x, z, dx, dz] of RING_EYES) b.hook('ring-' + dx + '-' + dz,
    [x, top + 0.232, z], [x - 1.73 * dx, top, z - 1.73 * dz]);
  const bar = (x: number, z: number, a: number, c: number) => b.rail([x, top, z], [a, top, c], { shade: 'red', high: 0.964 });
  for (const z of [10.849, 32.526]) {
    bar(-58.48, z, -50.49, z);
    bar(-47.232, z, -37.59, z);
  }
  for (const x of [-58.491, -37.592]) {
    bar(x, x < -50 ? 10.849 : 13.14, x, 20.14);
    bar(x, 23.441, x, x < -50 ? 29.837 : 32.526);
  }
  bar(-61.586, 8.349, -34.36, 8.349);
  bar(-61.586, 35.57, -34.36, 35.57);
  for (const x of [-61.586, -34.36]) bar(x, 8.349, x, 35.57);
  b.stair('x', -49.92, -58.42, floor, top, [29.922, 32.4], { railShade: 'red', shade: 'wood' });
  b.stair('x', -46.41, -37.654, floor, top, [10.97, 13.04], { railShade: 'red', shade: 'wood' });
  // Shop fronts sit outside the ring, with an unbroken clear circle
  // of radius eight in the centre for Han's hinged stall and weights.
  for (const [x, side, z] of [[-61.9, 1, 25.54], [-34.12, -1, 18.42], [-34.12, -1, 28.93]] as const)
    stall(b, Z(x, side), z, -12, side > 0 ? 2 : 3, 5.69);
  for (const x of [-58.74, -37.211]) {
    line(b, [x, -4.876, 9.016], [x, -4.876, 34.905], 10);
    for (const z of [14.71, 21.435, 27.34]) pendant(b, [x, -7.86, z], 'amber', 0.71, 21, 6);
  }
  line(b, [-60.681, -5.18, 33.025], [-35.51, -5.18, 33.025], 10);
  sign(b, X(35.771, -1), -39.022, -9.253, 'night-market', 0.87);
  pipes(b, X(35.91, -1), -61.3, -46.14, -11.95, 4.015);
}

export function market(b: Build) {
  // The two rows of kite sellers stand just beyond the roof railing.
  // Their striped valances reach a metre over the original parapet.
  for (const face of [Z(90, -1), X(-80, 1)]) {
    const centre = face.along === 'z' ? -67 : 77.72;
    const span = [centre - 8.88, centre + 8.88] as const;
    const screen = { soft: true, ghost: true, veil: true };
    b.on(face, 'wood', span, [F + 80, F + 84.19], [0, 1.824], screen);
    b.on(face, 'cloth', span, [F + 83.31, F + 84.18], [.16, 3.12], screen);
  }
  gate(b);
  rampBuilding(b);
  fruit(b);
  food(b);
  tanks(b);
  bolts(b);
  hall(b);
}
