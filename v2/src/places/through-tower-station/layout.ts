// Train Street and Through-Tower Station in grey, by hand, on the numbers of docs/v2/city-plan.json. It is read, not
// solved: one level (262 m), one straight street due north from the Square with the line overhead, and at its end the
// tower with the hole and the train going through it. From the forecourt you see all of it: the platform hall in the
// hole, the toll yard open on the west. Behind the tower, by the hall or by the Customs Passage, is the back court.
//
//                 north
//      +---------------------------+ -232
//      |        back court         |          the line runs on north, over the wall
//      | dock        |             |
//      +--+    +-----+-----+    +--+ -182
//      |  | P  | leg |hall | leg|             P: Customs Passage      hall: platforms at 268, the road under them
//   +--+  +    +-----+-----+----+   -160
//   | toll     :                |
//   | yard   gate   forecourt   |
//   +----------+---+     +------+   -120
//                  |street|
//                  |      |Throat           x: -16   2  12  24  38  50
//                  +------+         -50     the Square
import type { Vec } from '../../core/hook';
import { Rng } from '../../core/rng';
import { Build, type Face, type P3, type Span } from '../build';
import { STOPS } from '../line';
import { trainGaps } from '../train-gaps';
import type { PlaceDef } from '../types';
import { BACK, BENCH, CHESS, CLOCK, COURT, EGGS, G, HOLE, LIFE, LINE, MID, NEWS, PASS, ROAD, SHOP, SHOPS, shopOf, STREET, TEA, TOP, TOWER, YARD } from './plan';

const X = (at: number, out: 1 | -1): Face => ({ along: 'x', at, out }), Z = (at: number, out: 1 | -1): Face => ({ along: 'z', at, out });

export const SPAWN: Vec = { x: MID - 3, y: G + 0.1, z: -56 };

export function buildStation(o: { /** a train standing in the hole, for a picture: the game runs its own */ train?: boolean; /** grey figures on the places of plan.ts LIFE, for a picture: the game has real ones */ people?: boolean } = {}): Build {
  const b = new Build();
  ground(b); line(b); westRow(b); eastRow(b); forecourt(b); tower(b); yard(b); passage(b); back(b);
  if (o.train) train(b);
  if (o.people) for (const p of LIFE.spots) b.folk(p.at[0], p.at[1], p.at[2], p.doing === 'sit');
  return b;
}

// -------------------------------------------------------------------- the walls of homes, each written by hand
// One string a storey, the top one first, one letter a bay (Build.homes has the letters). Balconies stand in stacks, so
// a wall reads as houses side by side; washing and cages are on the sunny sides; nothing stands out of a wall where
// people walk past it. Each wall has its own `seed`: that is its name for whoever paints it.
const HOMES = {
  /** Train Street, west side, over the shops: the low side, four storeys. Three stacks of bars, one of sheet iron, one of concrete */
  west: [
    'XwBwLwSwwXwBLwwPwCwBwX',
    'wLBwCwSwLwwBwCwPwLwBLw',
    'CwBwwLSwCwLBwwLPwCwBww',
    'wAPwtwSwAwtPwAwPtwAPwt',
  ],
  /** Train Street, east side, over the shops: the high side, in the sun all afternoon, so the washing is here */
  east: [
    'XwSwLwBwLwX',
    'wLSwCwBwwLw',
    'LwSwwLBwCww',
    'wCSwLwBwwLC',
    'LwSwwCBwLww',
    'wAPwtwPwAtw',
  ],
  /** the forecourt's east wall: a pair of balconies up the middle, cages either side; a bench stands at each blank of its foot */
  court: [
    'wXwLwBBwLwXw',
    'LwCwwBBwwCwL',
    'wLwGwPPwGwLw',
    'CwLwwBBwwLwC',
    'wLwCwPPwCwLw',
    'DT#s#DT#D#TD',
  ],
  /** the tower over its hole, towards the street: the same from both ends in, with its name on the blank of the lowest storey */
  front: [
    'wXwWcWWcWwXw',
    'BwLWwccwWLwB',
    'BwCWwWWwWCwB',
    'PLwWcWWcWwLP',
    'PwCtwWWwtCwP',
    'SwLWwccwWLwS',
    'BGwWcWWcWwGB',
    'BwCtwWWwtCwB',
    'PLwWwccwWwLP',
    'PwA######AwP',
  ],
  /** and towards the back court: the side nobody dresses up, coolers and washing */
  rear: [
    'wLwAwLwwAwLw',
    'SwLwBwwBwLwS',
    'SLwAwLLwAwLS',
    'wwCwBwwBwCww',
    'SLwAwLwwAwLS',
    'SwLwPwwPwLwS',
    'wLCAwLLwACLw',
    'SwLwPwwPwLwS',
    'SLwAwwLwAwLS',
    'w#Aw#tt#wA#w',
  ],
  /** its legs beside the hole, over the stairs: flat, for people walk along them. West and east, towards the street and away */
  legs: [[['wLW#', 'cWw#', 'wLW#', 'AwW#'], ['#WLw', '#wWc', '#WLw', '#WwA']], [['LwwA', 'wWLw', 'AwwL', '#tw#'], ['AwwL', 'wLWw', 'LwwA', '#wt#']]],
  /** the tower's west end, over the Customs Passage: bars and concrete up its corners, doors at its foot */
  towerWest: ['wXwwXw', 'BwLwwB', 'BwCwLB', 'PLwwwP', 'PwLCwP', 'SwwLwS', 'BLCwwB', 'BwwLwB', 'PwLwCP', 'PLwwwP', 'SwCLwS', 'BwwwLB', 'BLwCwB', 'PwwLwP', 'AwtwLw', '#DsTD#'],
  /** its east end: nobody walks there, and it is seen only from far off */
  towerEast: ['wLwwAw', 'cwwLww', 'wwAwwL', 'LwwcwA', 'wLwwAw', 'cwwLww', 'wwAwwL', 'LwwcwA', 'wLwwAw', 'cwwLww', 'wwAwwL', 'LwwcwA', 'wLwwAw', 'cwwLww', 'wwAwwt', '#w##w#'],
  /** the toll yard's west wall: its two lower storeys are behind the deck and its stair */
  yardWest: [
    'wLwBwSwBwLw',
    'LwwBwSwBwwL',
    'wAwwtwwtwAw',
    'Ds#########',
  ],
  /** the toll yard's north wall, in the sun */
  yardNorth: [
    'XwBLwX',
    'wLBwCw',
    'LwBwwL',
    'wCPLww',
    'sDwTD#',
  ],
  /** the back court's west wall: goods doors on the dock, blank behind its roof, homes over that */
  backWest: [
    'wLwBwwLwSwwLwBwwLwSwwLwX',
    'LwwBwCwwSwLwwBwCwwSwLwww',
    'wCwPwwLwSwwCwPwwLwSwwCwL',
    '#A##w##A###w##A##w###A##',
    's#ss#Ds#ss#sD#ss#s#Dss#s',
  ],
  /** the back court's east wall, in the sun */
  backEast: [
    'wXwLwBwwLwBwLXw',
    'LwCwwBwLwwBwCwL',
    'wLwGwPwwCwPwwLw',
    'CwLwwBwLwwBwLwC',
    'DT#sDwTD#sTDw#D',
  ],
} as const;

/** A row of open shops in the foot of a wall: a room behind each counter, an awning and a sign over it; solid behind. */
function shops(b: Build, f: Face, row: { u: Span; n: number }, o: { back: number; seed: number; room?: number }): void {
  const room = o.room ?? 3.2, { u, n } = row, w = (u[1] - u[0]) / n, r = new Rng(`shops${o.seed}`), top = G + SHOP;
  if (o.back > room + 0.2) b.on(f, 'mass', u, [G, top], [-o.back, -room - 0.2]);
  b.on(f, 'room', u, [G, top - 0.6], [-room - 0.2, -room]);
  b.on(f, 'slab', u, [top - 0.6, top], [-room - 0.2, 0.25]);
  for (let i = 0; i <= n; i++) { const x = Math.min(u[1] - 0.25, Math.max(u[0] + 0.25, u[0] + w * i)); b.on(f, 'wall', [x - 0.25, x + 0.25], [G, top - 0.6], [-room, 0]); }
  for (let i = 0; i < n; i++) {
    const { a, c, counter } = shopOf(row, i), m = (a + c) / 2;
    b.mark({ kind: 'shop', at: f.along === 'z' ? [f.at, G, m] : [m, G, f.at], yaw: f.along === 'z' ? (f.out * Math.PI) / 2 : f.out > 0 ? 0 : Math.PI, size: [c - a, SHOP, room], id: `shop ${o.seed}-${i}` }, () => {
      b.on(f, r.pick(['warm', 'warm', 'cold', 'jade', 'rose'] as const), [a + 0.3, c - 0.3], [G + 2.7, G + 3.1], [-room + 0.02, -room + 0.08], { soft: true });
      b.on(f, 'wood', counter, [G, G + 0.95], [-1.3, -0.8]);
      b.awning(f, [a, c], G + 3.4, r.range(1.5, 2.3), r.pick(['red', 'cloth', 'red', 'metal'] as const), 0.6);
      b.sign(f, [m - 1.1, m + 1.1], [top - 0.45, top + 0.35], [0.26, 0.4], r.chance(0.3) ? 'gold' : 'sign');
      // (the way in is past the counter's far end: what is left out stands before its near end)
      if (r.chance(0.6)) b.clutter(f, [a + 0.1, a + 1.2], G, 0.8, o.seed * 20 + i, 1.3);
    });
  }
}

// -------------------------------------------------------------------- the ground: one level
function ground(b: Build): void {
  // the street from wall to wall, but not over the Throat, which opens behind the stalls of its east side
  b.plate('floor', [14, 50], G, STREET, 1, [[[42, 50], [-76, -50]]]);
  // the Station: one floor under all of it
  b.plate('floor', [-18, 50], G, [-235, -120], 1);
  // a drain down each side of the road, and the kerb line of the forecourt
  for (const x of [ROAD[0] + 1.1, ROAD[1] - 1.1]) b.drain('z', [-158, -52], x, G);
}

// -------------------------------------------------------------------- the line: follow it and you are there
function line(b: Build): void {
  // one beam, 6 m over the road, from the Square through the hole to its buffers in the back court: this is the end of the line
  const end = BACK[0] + 3;
  b.mark({ kind: 'line', at: [MID, G, (end + STREET[1]) / 2], yaw: 0, size: [1.2, LINE - G, STREET[1] - end], id: 'line' }, () => {
    // (felt a hand lower than it is seen: whoever stands on the middle line of a car must stand on the car)
    b.box('metal', [MID - 0.6, MID + 0.6], [LINE - 0.3, LINE], [end, STREET[1]], { soft: true }); b.box('metal', [MID - 0.6, MID + 0.6], [LINE - 1.6, LINE - 0.3], [end, STREET[1]]);
    b.box('trim', [MID - 0.66, MID + 0.66], [LINE - 0.5, LINE - 0.3], [end, STREET[1]], { soft: true });
  });
  b.mark({ kind: 'buffer', at: [MID, LINE, end + 0.6], yaw: 0, size: [2.4, 1.6, 1.2], id: 'buffer' }, () => { b.box('red', [MID - 1.2, MID + 1.2], [LINE - 1.8, LINE + 1.5], [end - 0.4, end + 0.8]); b.box('sign', [MID - 0.9, MID + 0.9], [LINE + 0.3, LINE + 1.1], [end + 0.8, end + 0.84], { soft: true }); });
  // carried from the east kerb, each pier between two shops with an arm out to the beam: nothing stands in the road, and nothing crosses the view to the hole
  const kerb = ROAD[1] - 0.5;
  for (const z of [-60.4, -80, -97.33, -114.33, -134]) {
    b.mark({ kind: 'pier', at: [kerb, G, z], yaw: 0, size: [0.8, LINE - 1.6 - G, 0.8], id: `pier ${z}` }, () => {
      b.box('red', [kerb - 0.4, kerb + 0.4], [G, LINE - 2.1], [z - 0.4, z + 0.4]); b.box('red', [kerb - 0.8, kerb + 0.8], [LINE - 2.1, LINE - 1.6], [z - 0.5, z + 0.5], { soft: true }); b.box('trim', [kerb - 0.55, kerb + 0.55], [G, G + 0.5], [z - 0.55, z + 0.55]);
    });
    b.box('red', [MID - 0.8, kerb - 0.7], [LINE - 2.05, LINE - 1.6], [z - 0.3, z + 0.3]); b.beam('red', [kerb - 0.3, LINE - 3.6, z], [kerb - 2.4, LINE - 2, z], 0.24, 0.3, { soft: true });
  }
  // (in the back court they stand under it)
  for (const z of [-200, -220, end + 0.2]) b.mark({ kind: 'pier', at: [MID, G, z], yaw: 0, size: [0.9, LINE - 1.6 - G, 0.9], id: `pier ${z}` }, () => {
    b.box('red', [MID - 0.45, MID + 0.45], [G, LINE - 2.1], [z - 0.45, z + 0.45]);
    b.box('red', [MID - 1.1, MID + 1.1], [LINE - 2.1, LINE - 1.6], [z - 0.6, z + 0.6], { soft: true });
    b.box('trim', [MID - 0.6, MID + 0.6], [G, G + 0.5], [z - 0.6, z + 0.6]);
  });
  // lanterns on lines across the street, over the trains: at its near end only, for past it everything is the mouth of the tunnel
  for (const z of [-65, -79]) b.mark({ kind: 'lantern-line', at: [MID, G + 10.6, z], yaw: 0, size: [14, 0.8, 0.6], id: `lanterns ${z}` }, () => {
    b.beam('rail', [ROAD[0], G + 10.6, z], [ROAD[1], G + 10.6, z], 0.03, 0.03, { soft: true });
    for (const x of [26, 28.4, 33.6, 36]) b.drum('red', x, [G + 9.9, G + 10.5], z, 0.28, { soft: true });
  });
  for (const z of [-58]) b.washing([ROAD[0], G + 12.4, z - 3], [ROAD[1], G + 13, z + 2], 9, Math.round(-z));
}

/** Four cars standing half out of the hole. */
function train(b: Build): void {
  b.mark({ kind: 'train', at: [MID, LINE, -180.3], yaw: 0, size: [3, 3.5, 51.4], id: 'train' }, () => trainCars(b));
}
function trainCars(b: Build): void {
  for (const z of [-206, -193, -180, -167]) {
    b.box('red', [MID - 1.5, MID + 1.5], [LINE + 0.05, LINE + 3.3], [z, z + 12.4]); b.box('trim', [MID - 1.3, MID + 1.3], [LINE + 3.3, LINE + 3.5], [z + 0.4, z + 12], { soft: true });
    b.box('trim', [MID - 1.1, MID + 1.1], [LINE - 1.1, LINE + 0.05], [z + 0.3, z + 12.1], { soft: true });
    for (const s of [-1, 1]) { b.box('cold', [MID + s * 1.5, MID + s * 1.53], [LINE + 1.5, LINE + 2.6], [z + 0.8, z + 11.6], { soft: true }); b.box('sign', [MID + s * 1.5, MID + s * 1.53], [LINE + 0.7, LINE + 1.05], [z + 0.1, z + 12.3], { soft: true }); }
  }
  b.box('cold', [MID - 1.1, MID + 1.1], [LINE + 1.5, LINE + 2.7], [-154.62, -154.6], { soft: true }); b.box('gold', [MID - 1.2, MID + 1.2], [LINE + 0.5, LINE + 0.9], [-154.62, -154.6], { soft: true });
}

// -------------------------------------------------------------------- Train Street, west side: the low side, towards the sun
function westRow(b: Build): void {
  const f = Z(ROAD[0], 1);
  shops(b, f, SHOPS.west, { back: 10, seed: 1 });
  b.homes(f, STREET, G + SHOP, HOMES.west, { back: 10, seed: 101, shade: 'pale', tint: 'mixed' });
  // its end on the forecourt: a blank gable with the Station's name down it
  b.sign(X(COURT[1], -1), [17.5, 20.5], [G + 5, G + 13], [0, 0.16], 'gold');
}

// -------------------------------------------------------------------- Train Street, east side
function eastRow(b: Build): void {
  const f = Z(ROAD[1], -1), roof = G + SHOP;
  // beside the Throat: one storey of stalls, their roof a terrace with the drop behind it and the Spire's legs over it
  shops(b, f, SHOPS.rim, { back: 4, seed: 2, room: 3 });
  b.rail([41.92, roof, -76], [41.92, roof, -50.1]); b.rail([38, roof, -50.08], [41.92, roof, -50.08]);
  // the corner north of the Throat: the stair down to the road, and the deck over the rim
  b.box('mass', [41, 50], [G, roof - 0.6], [-86, -76]); b.box('slab', [40.7, 50], [roof - 0.6, roof], [-86, -76]);
  b.stair('z', -76, -84.4, roof, G, [38.3, 40.7], { rails: 'high', solid: G });
  b.rail([42, roof, -76.06], [50, roof, -76.06]); b.rail([49.94, roof, -76], [49.94, roof, -86]);
  // (the hook's way up, half way along the street: the view is the Throat, the Spire and the whole street; the stair is the way down)
  b.hook('rim-roof', [37.9, roof, -63], [39.6, roof, -63]);
  // north of that, six storeys of homes over shops: the high side, away from the sun
  shops(b, f, SHOPS.east, { back: 12, seed: 3 });
  b.homes(f, [-120, -86], roof, HOMES.east, { back: 12, seed: 103, shade: 'wall', tint: 'amber' });
}

// -------------------------------------------------------------------- the forecourt: everything in one look
function forecourt(b: Build): void {
  // east: homes
  b.homes(Z(49.8, -1), COURT, G, HOMES.court, { back: 3, seed: 104, shade: 'blush', tint: 'amber' });
  // west: the toll line. A low wall you see the yard over, and the Carp Boys' arch where the gate was
  const x = YARD.x[1], gate: Span = [-144, -132];
  b.box('wall', [x - 0.3, x + 0.3], [G, G + 1.2], [TOWER[1], gate[0]]); b.box('wall', [x - 0.3, x + 0.3], [G, G + 1.2], [gate[1], COURT[1]]);
  b.mark({ kind: 'gate', at: [x, G, (gate[0] + gate[1]) / 2], yaw: Math.PI / 2, size: [12.8, 6.6, 0.8], id: 'toll-gate' }, () => {
    for (const z of gate) b.box('red', [x - 0.4, x + 0.4], [G, G + 5.2], [z - 0.4, z + 0.4]);
    b.box('red', [x - 0.4, x + 0.4], [G + 4.6, G + 5.2], [gate[0] - 0.4, gate[1] + 0.4]);
    b.sign(Z(x + 0.4, 1), [gate[0] + 2, gate[1] - 2], [G + 5.3, G + 6.6], [0, 0.16], 'glow');
  });
  // and what is behind it, on a board under its beam
  b.mark({ kind: 'name-board', at: [x, G, -138], yaw: Math.PI / 2, size: [4, 4.6, 0.2], id: 'tower-yard' }, () => { b.box('sign', [x - 0.08, x + 0.08], [G + 2.9, G + 4.5], [-139.9, -136.1], { soft: true }); });
  // the toll booth beside it
  b.mark({ kind: 'booth', at: [x + 1.45, G, -129.5], yaw: Math.PI / 2, size: [3, 2.7, 2.3], id: 'toll-booth' }, () => { b.box('wood', [x + 0.3, x + 2.6], [G, G + 2.6], [-131, -128]); b.box('metal', [x + 0.1, x + 2.9], [G + 2.6, G + 2.72], [-131.3, -127.7]); b.box('warm', [x + 2.6, x + 2.63], [G + 1.1, G + 2], [-130.6, -128.4], { soft: true }); });
  // the clock: where people meet
  b.mark({ kind: 'clock', at: [CLOCK[0], G, CLOCK[1]], yaw: 0, size: [1.2, 5.6, 0.4], id: 'station-clock' }, () => { b.box('trim', [CLOCK[0] - 0.15, CLOCK[0] + 0.15], [G, G + 4.4], [CLOCK[1] - 0.15, CLOCK[1] + 0.15]); b.box('sign', [CLOCK[0] - 0.6, CLOCK[0] + 0.6], [G + 4.4, G + 5.6], [CLOCK[1] - 0.2, CLOCK[1] + 0.2], { soft: true }); });
  // benches along the east wall
  for (const z of BENCH.z) b.mark({ kind: 'bench', at: [BENCH.x, G, z], yaw: -Math.PI / 2, size: [2.2, 0.46, 0.7], id: `bench ${z}` }, () => b.box('wood', [BENCH.x - 0.35, BENCH.x + 0.35], [G, G + 0.46], [z - 1.1, z + 1.1]));
  // the chess board on its crate, and the noodle shop's table: the street's people bring their own stools
  b.mark({ kind: 'chess-board', at: [CHESS[0], G, CHESS[1]], yaw: 0, size: [0.7, 0.65, 0.7], id: 'chess' }, () => { b.crate(CHESS[0], G, CHESS[1], 0.7, 0.62, 0.7); b.box('pale', [CHESS[0] - 0.28, CHESS[0] + 0.28], [G + 0.62, G + 0.65], [CHESS[1] - 0.28, CHESS[1] + 0.28], { soft: true }); });
  // the tea-egg cart at the foot of the east stair, for whoever waits for a train
  b.mark({ kind: 'cart', at: [EGGS[0], G, EGGS[1]], yaw: Math.PI, size: [1.6, 2.2, 0.9], id: 'egg-cart' }, () => {
    b.box('wood', [EGGS[0] - 0.8, EGGS[0] + 0.8], [G + 0.3, G + 0.95], [EGGS[1] - 0.45, EGGS[1] + 0.45]); for (const u of [-0.6, 0.6]) b.drum('trim', EGGS[0] + u, [G, G + 0.5], EGGS[1], 0.25);
    b.drum('metal', EGGS[0] - 0.3, [G + 0.95, G + 1.25], EGGS[1], 0.28); b.box('red', [EGGS[0] - 0.9, EGGS[0] + 0.9], [G + 2.1, G + 2.16], [EGGS[1] - 0.6, EGGS[1] + 0.6], { soft: true }); for (const u of [-0.78, 0.78]) b.box('trim', [EGGS[0] + u - 0.03, EGGS[0] + u + 0.03], [G + 0.95, G + 2.1], [EGGS[1] + 0.38, EGGS[1] + 0.44], { soft: true });
  });
  b.mark({ kind: 'table', at: [TEA[0], G, TEA[1]], yaw: 0, size: [1.1, 0.76, 1.1], id: 'tea-table' }, () => { b.drum('wood', TEA[0], [G + 0.7, G + 0.76], TEA[1], 0.55); b.box('trim', [TEA[0] - 0.06, TEA[0] + 0.06], [G, G + 0.7], [TEA[1] - 0.06, TEA[1] + 0.06]); });
}

// -------------------------------------------------------------------- the tower: a house with a train through it
function tower(b: Build): void {
  const [z0, z1] = TOWER, legs: Span[] = [[12, ROAD[0]], [ROAD[1], 50]];
  // the two legs and what stands over the hole; their outer 0.7 m is the wall of homes
  b.box('mass', [12.7, ROAD[0]], [G, TOP], [z0 + 0.7, z1 - 0.7]); b.box('mass', [ROAD[1], 49.3], [G, TOP], [z0 + 0.7, z1 - 0.7]); b.box('mass', ROAD, [HOLE, TOP], [z0 + 0.7, z1 - 0.7]);
  b.box('slab', [12, 50], [TOP, TOP + 0.5], [z0, z1]);
  for (const [f, k] of [[X(z1, 1), 0], [X(z0, -1), 1]] as const) {
    for (const [i, u] of legs.entries()) { b.on(f, 'wall', u, [G, LINE], [-0.7, 0]); b.homes(f, u, LINE, HOMES.legs[k][i], { back: 0.7, to: HOLE, seed: 110 + k * 2 + i, shade: 'ochre', tint: 'amber' }); }
    b.homes(f, [12, 50], HOLE, k ? HOMES.rear : HOMES.front, { back: 0.7, to: TOP, seed: 114 + k, shade: 'ochre', tint: 'amber' });
    // the frame of the hole, lit, on the side nobody comes from (the street's side has the mouth)
    if (k) { b.on(f, 'tube', ROAD, [HOLE - 0.5, HOLE], [0, 0.12], { soft: true }); for (const x of ROAD) b.on(f, 'tube', [x - 0.25, x + 0.25], [G, HOLE], [0, 0.12], { soft: true }); }
  }
  b.homes(Z(12, -1), TOWER, G, HOMES.towerWest, { back: 0.7, to: TOP, seed: 116, shade: 'ochre', tint: 'amber' });
  b.homes(Z(50, 1), TOWER, G, HOMES.towerEast, { back: 0.7, to: TOP, seed: 117, shade: 'ochre', tint: 'amber' });
  // the paper stand in the hall, against the west leg: a counter, a shelf behind it, a lamp over both
  b.mark({ kind: 'kiosk', at: [ROAD[0] + 0.9, G, NEWS], yaw: Math.PI / 2, size: [3, 2.5, 1.8], id: 'paper-stand' }, () => {
    b.box('wood', [ROAD[0] + 1.3, ROAD[0] + 1.8], [G, G + 0.95], [NEWS - 1.5, NEWS + 1.5]); b.box('wood', [ROAD[0], ROAD[0] + 0.3], [G, G + 2.3], [NEWS - 1.5, NEWS + 1.5]);
    b.box('metal', [ROAD[0], ROAD[0] + 2], [G + 2.4, G + 2.5], [NEWS - 1.6, NEWS + 1.6]); b.box('warm', [ROAD[0] + 0.3, ROAD[0] + 0.33], [G + 1.2, G + 2.2], [NEWS - 1.3, NEWS + 1.3], { soft: true });
    for (const u of [-1, -0.3, 0.4, 1.1]) b.box(u > 0 ? 'pale' : 'red', [ROAD[0] + 1.35, ROAD[0] + 1.75], [G + 0.95, G + 1.05], [NEWS + u - 0.25, NEWS + u + 0.25], { soft: true });
  });
  // its name over the hole, towards the street
  b.mark({ kind: 'sign', at: [MID, HOLE + 3.2, z1 + 0.1], yaw: 0, size: [13, 3.3, 0.4], id: 'station-name' }, () => b.sign(X(z1 + 0.1, 1), [MID - 6.5, MID + 6.5], [HOLE + 1.55, HOLE + 4.85], [0.05, 0.4], 'gold'));
  mouth(b);

  // and again under the platform's edge, at the height of the eyes: the beam hides the great one from whoever walks under it
  b.mark({ kind: 'name-board', at: [26.6, LINE - 2.5, z1 + 2.8], yaw: 0, size: [4.6, 1.9, 0.2], id: 'station-board' }, () => { b.box('sign', [24.3, 28.9], [LINE - 2.5, LINE - 0.6], [z1 + 2.72, z1 + 2.88], { soft: true }); });

  // the platform hall: a platform each side of the line, 6 m up; the road goes on under them to the back court
  for (const [x, edge] of [[[ROAD[0], MID - 1.7], MID - 1.7], [[MID + 1.7, ROAD[1]], MID + 1.7]] as const) {
    b.box('slab', x, [LINE - 0.5, LINE], [z0 - 2.7, z1 + 2.7]);
    // (the train is 3 m wide: nothing of the platform is nearer than 1.7 m to the middle of the line, and its rails stand 1.8 m off)
    const off = Math.sign(edge - MID), back = edge + off * 0.14;
    b.box('ochre', [Math.min(edge, edge + off * 0.3), Math.max(edge, edge + off * 0.3)], [LINE, LINE + 0.02], [z0, z1], { soft: true });
    for (const z of [z1 + 2.64, z0 - 2.64]) b.rail([off > 0 ? back : x[0], LINE, z], [off > 0 ? x[1] : back, LINE, z], { shade: 'red' });
    trainGaps(b, { edge, off: off as 1 | -1, y: LINE, run: [z0 - 2.64, z1 + 2.64], mid: STOPS['through-tower-station'].at[2], id: 'west-market-gap' });
  }
  // four stairs along its faces, from the corners up to the landings
  for (const side of [[z1 + 0.1, z1 + 2.7], [z0 - 2.7, z0 - 0.1]] as const) {
    const rails = side[0] > z1 ? 'high' : 'low';
    // (their feet stand 3 m clear of the corners, so that you walk on at the end)
    for (const [from, to, name] of [[15, ROAD[0], 'west'], [47, ROAD[1], 'east']] as const) b.mark({ kind: 'stair', at: [(from + to) / 2, G, (side[0] + side[1]) / 2], yaw: rails === 'high' ? 0 : Math.PI, size: [Math.abs(to - from), LINE - G, 2.6], id: `${name} stair ${rails === 'high' ? 'front' : 'rear'}` }, () => b.stair('x', from, to, G, LINE, side, { rails, solid: G }));
  }
  // light under the roof of the hall, and Conductor Pang's booth by its west jamb
  for (const z of [-165, -171, -177]) for (const x of [26.6, 35.4]) b.box('tube', [x - 0.6, x + 0.6], [HOLE - 0.25, HOLE - 0.15], [z - 0.08, z + 0.08], { soft: true });
  b.mark({ kind: 'booth', at: [ROAD[0] + 0.8, G, -163], yaw: Math.PI / 2, size: [3, 3.2, 1.6], id: 'conductor' }, () => { b.box('wood', [ROAD[0], ROAD[0] + 1.6], [G, G + 2.5], [-164.5, -161.5]); b.box('warm', [ROAD[0] + 1.6, ROAD[0] + 1.63], [G + 1.05, G + 2], [-164.1, -161.9], { soft: true }); b.sign(Z(ROAD[0] + 1.6, 1), [-164.3, -161.7], [G + 2.55, G + 3.2], [0, 0.14]); });
  for (const x of [ROAD[0] + 0.1, ROAD[1] - 0.8]) for (const z of [-176, -170]) if (x > MID || z < -168) b.box('wood', [x, x + 0.7], [G, G + 0.46], [z - 1.1, z + 1.1]);
}

/**
 * The heart of the place: the mouth the train goes into. A red frame with rows of bulbs round the hole, and behind it
 * rib after rib of light through the whole tower, each a little smaller, so that from the first step on to Train Street
 * it is one tunnel of light with the train in it. Nothing of it is in anybody's way: under 2.5 m over the platforms it is flat on the wall.
 */
function mouth(b: Build): void {
  const [z0, z1] = TOWER, [x0, x1] = ROAD, wide = 1.5, free = LINE + 2.5;
  b.mark({ kind: 'station-mouth', at: [MID, LINE, z1], yaw: 0, size: [x1 - x0 + 2 * wide, HOLE - LINE + wide, 0.4], id: 'station-mouth' }, () => {
    const f = X(z1, 1), jambs: [Span, number][] = [[[x0 - wide, x0], -1], [[x1, x1 + wide], 1]];
    for (const [u, s] of jambs) {
      b.on(f, 'red', u, [LINE, free], [0, 0.07], { soft: true }); b.on(f, 'red', u, [free, HOLE], [0, 0.3], { soft: true });
      const edge = s < 0 ? x0 : x1; b.on(f, 'gold', [edge - 0.08, edge + 0.08], [free, HOLE], [0.3, 0.42], { soft: true });
    }
    b.on(f, 'red', [x0 - wide, x1 + wide], [HOLE, HOLE + 1.3], [0, 0.3], { soft: true }); b.on(f, 'gold', [x0 - 0.08, x1 + 0.08], [HOLE - 0.08, HOLE + 0.08], [0.3, 0.42], { soft: true });
  });
  // the bulbs: two rows, all the way round
  b.mark({ kind: 'bulbs', at: [MID, LINE, z1 + 0.3], yaw: 0, size: [x1 - x0 + 2 * wide, HOLE - LINE + wide, 0.2], id: 'station-mouth@bulbs' }, () => {
    const bulb = (x: number, y: number): void => b.box('lamp', [x - 0.15, x + 0.15], [y - 0.15, y + 0.15], [z1 + 0.3, z1 + 0.44], { soft: true });
    for (const d of [0.45, 1.05]) {
      for (let y = free + 0.3; y < HOLE - 0.1; y += 0.9) { bulb(x0 - d, y); bulb(x1 + d, y); }
      for (let i = 0, n = 17; i <= n; i++) bulb(x0 - d + ((x1 - x0 + 2 * d) * i) / n, HOLE + d);
    }
  });
  // and round the way in under the platforms, where the beam hides nothing of it from whoever is on the road
  const z = z1 + 2.7;
  b.mark({ kind: 'bulbs', at: [MID, G, z], yaw: 0, size: [x1 - x0 + 1.4, LINE - G, 0.2], id: 'station-mouth@road' }, () => {
    for (const [a, c] of [[x0 - 0.7, x0], [x1, x1 + 0.7]] as const) {
      b.box('red', [a, c], [G, LINE - 0.5], [z, z + 0.06], { soft: true });
      for (let y = G + 0.5; y < LINE - 0.7; y += 0.8) b.box('lamp', [(a + c) / 2 - 0.14, (a + c) / 2 + 0.14], [y - 0.14, y + 0.14], [z + 0.06, z + 0.16], { soft: true });
    }
    for (const [a, c] of [[x0 - 0.7, MID - 1.75], [MID + 1.75, x1 + 0.7]] as const) {
      b.box('red', [a, c], [LINE - 0.5, LINE - 0.02], [z, z + 0.06], { soft: true });
      const n = Math.round((c - a) / 0.8); for (let i = 0; i <= n; i++) { const x = a + 0.2 + ((c - a - 0.4) * i) / n; b.box('lamp', [x - 0.12, x + 0.12], [LINE - 0.38, LINE - 0.14], [z + 0.06, z + 0.16], { soft: true }); }
    }
  });
  // the ribs, and the light on each of them
  for (let i = 0; i < 5; i++) {
    const z = z1 - 2.6 - i * 4.2, d = 0.4 + i * 0.16, top = HOLE - 0.25 - i * 0.3, u: Span = [x0 + d, x1 - d];
    if (z < z0 + 1) break;
    b.mark({ kind: 'light-rib', at: [MID, LINE, z], yaw: 0, size: [x1 - x0, HOLE - LINE, 0.5], id: `station-rib ${i}` }, () => {
      for (const [a, c] of [[x0, u[0]], [u[1], x1]] as const) { b.box('red', [a, c], [free, HOLE], [z - 0.25, z + 0.2], { soft: true }); }
      b.box('red', [x0, x1], [top - 0.4, HOLE], [z - 0.25, z + 0.2], { soft: true });
      b.box('lamp', [u[0] - 0.3, u[0]], [free + 0.1, top - 0.4], [z + 0.2, z + 0.27], { soft: true }); b.box('lamp', [u[1], u[1] + 0.3], [free + 0.1, top - 0.4], [z + 0.2, z + 0.27], { soft: true });
      b.box('lamp', [u[0] - 0.3, u[1] + 0.3], [top - 0.4, top - 0.1], [z + 0.2, z + 0.27], { soft: true });
    });
  }
}

// -------------------------------------------------------------------- the toll yard: open, level, with cover; the first real fight
function yard(b: Build): void {
  const [x0, x1] = YARD.x, [z0, z1] = YARD.z;
  // south: a wall, and in it the gate of the Fire Stairs down to Pear Garden, shut for now
  b.box('wall', [-18, 14], [G, G + 5], [z1, z1 + 1.4]);
  b.mark({ kind: 'door', at: [-8, G, z1], yaw: Math.PI, size: [3.2, 3.6, 0.2], id: 'fire-stairs' }, () => { b.box('metal', [-9.6, -6.4], [G, G + 2.8], [z1 - 0.12, z1]); b.sign(X(z1 - 0.12, -1), [-9.4, -6.6], [G + 2.9, G + 3.6], [0, 0.14], 'jade'); });
  // west and north: homes; the lowest two storeys flat, for the deck that hangs on the west wall
  b.homes(Z(x0, 1), [z0, z1], G, HOMES.yardWest, { back: 2, seed: 105, shade: 'mint', tint: 'mixed' });
  b.homes(X(z0, 1), [x0, PASS.x[0]], G, HOMES.yardNorth, { back: 3, seed: 106, shade: 'pale', tint: 'mixed' });
  // a deck 4.5 m up on the west wall: where a shooter stands, and where the hook takes you; its stair is the way down
  const d = G + 4.5;
  b.mark({ kind: 'deck', at: [x0 + 1.5, d, -141], yaw: Math.PI / 2, size: [18, 0.2, 3], id: 'yard-deck' }, () => {
    b.box('metal', [x0, x0 + 3], [d - 0.2, d], [-150, -132]);
    for (const z of [-149, -141, -133]) b.beam('trim', [x0, d - 2.2, z], [x0 + 2.8, d - 0.2, z], 0.12, 0.12, { soft: true });
    b.stair('z', -132, -122.6, d, G, [x0 + 0.1, x0 + 2.4], { rails: 'high', solid: G });
  });
  b.hook('yard-deck', [x0 + 3.05, d, -141], [x0 + 1.6, d, -141]);
  // the Carp Boys' table, and things to fight round: nothing higher than a chest but the stacks at the walls
  b.table(-3, G, -150, 0.7);
  for (const [x, z, w, h, dd] of [[-8, -128, 2.2, 1.1, 1.4], [4, -147, 1.6, 1.2, 1.6], [-9, -144, 1.4, 0.9, 2.4], [5, -127, 2.4, 1, 1.2], [-2, -137, 1.2, 0.6, 1.2]]) b.crate(x, G, z, w, h, dd);
  b.clutter(X(z0, 1), [-14, -8], G, 1.2, 71, 1.8); b.clutter(X(z1, -1), [0, 6], G, 1.1, 72, 1.6);
  // a hand cart by the gate
  b.box('wood', [7, 9.6], [G + 0.5, G + 0.7], [-152.6, -151]); for (const x of [7.5, 9.1]) b.drum('trim', x, [G, G + 0.5], -151.8, 0.25, { soft: true });
}

// -------------------------------------------------------------------- the Customs Passage: straight, 10 m wide, the back court at its end
function passage(b: Build): void {
  const [x0, x1] = PASS.x, [z0, z1] = PASS.z;
  // the block of homes that fills the north-west of the Station: its east wall is the passage's and the back court's
  b.box('mass', [-18, x0 - 0.7], [G, G + 17.5], [-235, YARD.z[0] - 0.7]);
  b.homes(Z(x0, 1), [BACK[0], z1], G, HOMES.backWest, { back: 0.7, seed: 107, shade: 'wall', tint: 'white' });
  // the customs gate half way: two posts and a bar that has been up for years
  b.mark({ kind: 'gate', at: [(x0 + x1) / 2, G, -169], yaw: 0, size: [9.6, 5.4, 0.6], id: 'customs-gate' }, () => {
    for (const x of [x0 + 0.2, x1 - 0.8]) b.box('trim', [x, x + 0.6], [G, G + 4.4], [-169.3, -168.7]);
    b.box('trim', [x0 + 0.2, x1 - 0.2], [G + 3.8, G + 4.4], [-169.3, -168.7]); b.sign(X(-168.7, 1), [x0 + 2.5, x1 - 2.5], [G + 4.5, G + 5.4], [0, 0.14]);
  });
  b.clutter(Z(x0 + 0.02, 1), [z0 + 2, z0 + 8], G, 1.2, 73, 1.7); b.clutter(Z(x1 - 0.02, -1), [z1 - 12, z1 - 6], G, 1, 74, 1.5);
  b.crate(x0 + 3.2, G, -176, 1.6, 1.1, 1.2); b.crate(x1 - 3, G, -162, 1.4, 0.9, 1.6);
}

// -------------------------------------------------------------------- the back court: goods in on the west, the line overhead
function back(b: Build): void {
  const [z0, z1] = BACK, x0 = PASS.x[0];
  // north: a low wall with the sky over it, so the hole in the tower is bright from the street; the line ends before it
  b.box('wall', [x0, 50], [G, G + 4], [z0 - 1, z0]);
  // east: homes, in front of the Tea Block
  b.homes(Z(49.8, -1), [z0, z1], G, HOMES.backEast, { back: 0.7, seed: 108, shade: 'blush', tint: 'amber' });
  // the goods dock along the west wall, and its tin roof: something to stand on above
  const roof = G + 5;
  b.mark({ kind: 'dock', at: [x0 + 3.5, G, -211], yaw: Math.PI / 2, size: [42, 5, 7], id: 'goods-dock' }, () => {
    b.box('slab', [x0, x0 + 6], [G, G + 1.1], [-226, -190]); b.stair('z', -187.6, -190, G, G + 1.1, [x0 + 1, x0 + 5], { rails: 'none', solid: G });
    b.box('metal', [x0, x0 + 7], [roof - 0.2, roof], [z0, -190]);
    for (const z of [-229, -216, -203, -190.4]) b.box('trim', [x0 + 6.5, x0 + 6.9], [G, roof - 0.2], [z - 0.2, z + 0.2]);
    b.stair('x', x0 + 7, x0 + 17, roof, G, [z0 + 0.1, z0 + 2.4], { rails: 'high', solid: G });
  });
  b.hook('dock-roof', [x0 + 7.05, roof, -208], [x0 + 5.5, roof, -208]);
  for (const [x, z, w, h, d] of [[3.1, -196, 1.6, 1, 1.2], [3.3, -210, 2, 1.2, 1.6], [3, -220, 1.4, 0.8, 1.4]]) b.crate(x, G + 1.1, z, w, h, d);
  // goods on the ground, and cover under the line
  for (const [x, z, w, h, d] of [[13, -200, 2.4, 1.2, 1.6], [18, -214, 1.6, 1, 2.2], [27, -203, 1.8, 1.1, 1.4], [35, -219, 2.2, 1.2, 1.4], [42, -206, 1.6, 0.9, 2], [29, -226, 2.6, 1.3, 1.4]]) b.crate(x, G, z, w, h, d);
  b.clutter(Z(49.78, -1), [-228, -220], G, 1.3, 75, 1.9); b.clutter(X(z0, 1), [22, 28], G, 1.1, 76, 1.6);
}

// -------------------------------------------------------------------- what the game, the story and the street's people are told
const at = (x: number, z: number, y = G): P3 => [x, y, z];
export const place: PlaceDef = {
  id: 'through-tower-station', name: 'Through-Tower Station', zh: '穿樓站',
  // (Train Street is the Station's: it is built with it)
  box: { min: [-18, 250, -235], max: [50, 325, -50] },
  build: () => buildStation(),
  spawn: { at: [SPAWN.x, SPAWN.y, SPAWN.z], yaw: 0 },
  spots: {
    'through-tower-station:station': at(27, -155), // before the hole, by the west jamb: Conductor Pang's booth is behind him
    'through-tower-station:platform': at(35.3, -171, LINE), // the east platform, in the hole
    'through-tower-station:toll-yard': at(-2, -138),
    'through-tower-station:back-way': at(7, -172), // in the Customs Passage, past its gate
    'through-tower-station:freight': at(15, -208), // before the goods dock
    'through-tower-station:under-tracks': at(MID, -214), // in the back court, under the beam
  },
  perches: {
    'through-tower-station:toll-yard': [at(-14.6, -141, G + 4.5)],
    'through-tower-station:freight': [at(5.5, -208, G + 5)],
    'through-tower-station:under-tracks': [at(27, -183.4, LINE), at(35.3, -183.4, LINE)],
  },
  roads: [
    { id: 'train-street', name: 'Train Street', path: [at(MID, -50), at(MID, -120)], wide: 14 },
    { id: 'customs-passage', name: 'Customs Passage', path: [at(7, -156), at(7, -182)], wide: 10 },
  ],
  courts: [
    { id: 'station-forecourt', name: 'The Forecourt', y: G, poly: [[12, -160], [50, -160], [50, -120], [12, -120]] },
    { id: 'platform-hall', name: 'The Platform Hall', y: G, poly: [[24, -182], [38, -182], [38, -160], [24, -160]] },
    { id: 'toll-yard', name: 'The Toll Yard', y: G, poly: [[-16, -156], [12, -156], [12, -120], [-16, -120]] },
    { id: 'back-court', name: 'The Back Court', y: G, poly: [[2, -232], [50, -232], [50, -182], [2, -182]] },
  ],
};
