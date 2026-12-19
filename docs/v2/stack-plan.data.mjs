// The slice as one stack round the Well: six places over and under each other (STACK-PLAN.md). Numbers only.
// Metres. y 0 is the floor of Dragon Gate Square. The plan is turned to the sun: +x is compass bearing 65, +z bearing 155.
// A volume is a piece of open space cut out of a city that is solid: what is not listed here is houses.

export const FRAME = { xBearing: 65, zBearing: 155, sunBearing: 225, sunUp: 60, city: [38, 52], box: { x: [-100, 90], y: [-66, 100], z: [-86, 88] } };
/** what one looks down into from all six places */
export const WELL = { x: [-18, 20], z: [-14, 14], y: -62 };

export const PLACES = {
  square: { name: 'Dragon Gate Square', zh: '龍門廣場', colour: '#e23b2e' },
  station: { name: 'Through-Tower Station', zh: '穿樓站', colour: '#3f9bff' },
  market: { name: 'West Market', zh: '西市', colour: '#20b36b' },
  steps: { name: 'Eighteen Steps', zh: '十八梯', colour: '#f2a516' },
  ward: { name: 'Taiping Ward', zh: '太平坊', colour: '#b26bff' },
  vein: { name: 'Dragon Vein', zh: '龍脈', colour: '#ff6a3d' },
  roofs: { name: 'The roofs', zh: '天台', colour: '#7fd6d0' },
};

// ---- the legs of the main way. a to b along the middle; `up` says how the floor climbs, as [metres along, height]
// paint: the painting it is; mark: what stands at its end [x, y, z]; over: what hangs above [metres along, height over the floor, thickness along]
// open: the side that is open as one walks; sky: the width of the slit over it; cuts: the sun's patches [metres along, metres to the right, long, wide]
const leg = (id, place, name, paint, a, b, w, h, o = {}) => ({ kind: 'leg', id, place, name, paint, a, b, w, h, ...o });
const S = 'dragon-gate-square/', T = 'through-tower-station/', K = 'west-market/', E = 'eighteen-steps/', W = 'taiping-ward/', V = 'dragon-vein/';
export const LEGS = [
  leg('S1', 'square', 'Covered Road', S + '01-covered-road', [-64, 0, -25], [-22, 0, -25], 9, 5.5, { mark: ['the gate and its screen, red', 12, 3, -30], over: [], cuts: [[12, 0, 5, 3], [28, 0, 5, 3], [39, -1, 6, 3]] }),
  leg('S2', 'square', 'The Square', S + '02-the-square + day/square', [-22, 0, -25], [14, 0, -25], 22, 10, { pocket: 1, sky: 12, open: 'right: the rail over the Well', mark: ['the little temple between two towers', 16, 3, -30], over: [[8, 16.5, 4, 'foot bridge'], [26, 17, 3, 'foot bridge with homes']], cuts: [[16, 3, 9, 7], [28, 5, 7, 5]] }),
  leg('S3', 'square', 'Noodle House Gallery', S + '04-teahouse-gallery', [-18, 5, -39], [18, 5, -39], 6, 4.3, { open: 'right: the Square below', mark: ['the lit counter', 17, 6.5, -39], cuts: [[32.5, 0, 5, 3]] }),
  leg('S4', 'square', 'Temple Court', S + '03-temple-court', [14, 0, -19], [38, 0, -19], 10, 8, { open: 'right: the Well', mark: ['the broken clock', 37, 5, -19], over: [[6, 5.5, 3, 'slab with homes']], cuts: [[17, 0, 6, 4]] }),
  leg('S5', 'square', 'The Kite Ledge', S + '09-kite-ledge', [16, 12, -50], [46, 12, -50], 8, 30, { roof: 1, sky: 8, mark: ['the kite frame against the sky', 60, 16, -50], cuts: [[15, 0, 22, 7]] }),

  leg('T1', 'station', 'Train Street', T + '07-hole-from-below + day/tower', [25, 0, -14], [25, 5, 22], 10, 8, { up: [[0, 0], [26, 0], [36, 5]], sky: 8, open: 'right: the Well', mark: ['the lit hall under the sign, the hole with the train over it', 25, 8, 23], cuts: [] }),
  leg('T2', 'station', 'Concourse', T + '03-concourse', [25, 5, 22], [25, 5, 48], 12, 5, { open: 'right: the great stair below', mark: ['the stair up to the trains', 30, 6.5, 44], cuts: [[12, 2, 6, 3]] }),
  leg('T3', 'station', 'Stair to the trains', T + '10-roof-stair', [31, 5, 43], [48, 11, 43], 6, 4.4, { up: [[0, 5], [5, 5], [17, 11]], mark: ['daylight at its head', 50, 13, 43], cuts: [] }),
  leg('T4', 'station', 'The Platform', T + '01-platform, 02-train-arrives', [39.6, 11, 40], [39.6, 11, 14], 9.8, 5, { open: 'left: the train; right: the yard', mark: ['the mouth of the hole, full of day', 36, 13, 12], cuts: [[7, -1.5, 6, 3], [21, -0.6, 6, 4]] }),

  leg('K1', 'market', 'Gate Hall', K + '01-gate-hall, 10-from-the-train-stop', [-68, 5.5, 0], [-46, 5.5, 0], 12, 6, { mark: ['the great lantern, hung in the Well', -12, 4, 0], cuts: [[14, 0, 6, 3]] }),
  leg('K2', 'market', 'The Ramp', K + '02-the-ramp, 09-delivery-chase', [-46, 5.5, 0], [-28, -2, 0], 10, 7.5, { mark: ['the great lantern, hung in the Well', -12, 4, 0], cuts: [[8, 3, 6, 2]] }),
  leg('K3', 'market', 'Food Deck', K + '03-food-deck, 04-open-middle', [-23, -2, -12], [-23, -2, 14], 10, 11, { pocket: 1, open: 'left: the Well', mark: ['the goldfish over its steps', -23, 5, 22], cuts: [[6, -3, 5, 4]] }),
  leg('K4', 'market', 'Goldfish Steps', K + '07-goldfish-steps', [-23, -2, 14], [-23, 6, 34], 8, 7, { mark: ['the goldfish on its landing', -23, 8, 37], cuts: [[15, -2, 4, 3]] }),
  leg('K5', 'market', 'Cloth Way', K + '08-cloth-way', [-56, 5.5, 6], [-56, 0, 27], 8, 5, { mark: ['the gate at the head of the stair', -56, 3, 30], cuts: [[9, 0, 5, 4]] }),

  leg('E1', 'steps', 'Head of the Stairs', E + '01-head-of-stairs', [-64, 0, 37], [-46, 0, 37], 21, 10, { pocket: 1, sky: 10, mark: ['the slit of the great stair', -38, 2, 34], over: [[14, 7, 3, 'bridge with homes']], cuts: [[9, 0, 7, 6]] }),
  leg('E2', 'steps', 'Upper Flights', E + '02-barbers-landing', [-46, 0, 34], [-22, -11, 34], 10, 9, { sky: 7, up: [[0, 0], [10, -5], [14, -5], [24, -11]], mark: ['the lit front of the bridge house', -20, -4.5, 34], over: [[6, 8, 4, 'bridge with gunners'], [14, 8, 4, 'bridge with homes']], cuts: [[12, 0, 6, 4]] }),
  leg('E3', 'steps', 'Long Landing', E + '04-long-landing', [-22, -11, 34], [-4, -11, 34], 16, 8, { pocket: 1, mark: ['the cracked wall and its glass', -6, -9, 34], cuts: [[4.5, 1.5, 4, 5, 'K-y']] }),
  leg('E4', 'steps', 'Lower Flights', E + '05-rain-river, 08-look-back-up + day/stair', [-4, -11, 34], [20, -22, 34], 10, 9, { sky: 7, up: [[0, -11], [10, -15.5], [13, -15.5], [24, -22]], mark: ['the water tank on its legs', 27, -18, 34], over: [[9, 8, 4, 'bridge with gunners']], cuts: [[16, 0, 6, 4]] }),
  leg('E5', 'steps', 'The Foot', E + '10-the-foot', [20, -22, 34], [34, -22, 34], 14, 9, { pocket: 1, mark: ['the white tooth over the gate', 27, -18, 28], cuts: [[4, 0, 5, 5]] }),

  leg('W1', 'ward', 'Water Gate', W + '01-water-gate', [25, -22, 27], [25, -22, 8], 10, 6, { open: 'left: the Well', mark: ['the lamp over the plank', 25, -19, 7.5], cuts: [[17.5, -2.5, 3, 4]] }),
  leg('W2', 'ward', 'Dentist Row', W + '02-dentist-row + day/alley', [29, -32, -14], [29, -32, -46], 8, 9, { mark: ['the white glass front of the surgery', 29, -29, -47], over: [[11, 5.5, 4, 'slab bridge with homes'], [23, 6.5, 3, 'slab bridge']], cuts: [[6, -1, 5, 4, 'S2']] }),
  leg('W3', 'ward', 'Laundry Deck', W + '06-laundry-deck, 07-light-shaft-down', [25, -32, -18.5], [-18, -32, -18.5], 9, 7, { open: 'left: the Well', mark: ['the three red trunks', -22, -28, -18.5], cuts: [[9, -2.5, 8, 3], [20, -2.5, 6, 3]] }),

  leg('V1', 'vein', 'Pipe Gate', V + '01-pipe-gate, 03-trunk-shaft-down', [-22.5, -32, -14], [-22.5, -46, 14], 9, 7, { open: 'left: the Well', mark: ['the red gate between two trunks', -23, -42, 16], cuts: [[24, 2, 3, 3]] }),
  leg('V2', 'vein', 'Warm Row', V + '04-warm-row, 02-trunk-shaft-up', [-22.5, -46, 14], [-22.5, -46, 26], 9, 7, { mark: ['the first red wheel', -22.5, -44, 25], cuts: [] }),
  leg('V3', 'vein', 'Valve Floor', V + '05-valve-floor', [-18, -46, 20], [20, -46, 20], 12, 8.5, { open: 'left: the Well', pocket: 1, mark: ['the fire in the pipe works', 23, -43, 20], cuts: [[11.5, -1, 5, 3]] }),
  leg('V4', 'vein', 'The Red Main', V + '06-on-the-pipe', [17, -36, 14], [17, -36, -14], 5, 12, { open: 'both: it crosses the Well', mark: ['the burst joint, steaming', 17, -35, -13], cuts: [[16, 0, 12, 2]] }),
  leg('V5', 'vein', 'Gauge Yard', V + '08-gauge-yard', [-18, -62, 0], [20, -62, 0], 28, 20, { pocket: 1, sky: 28, mark: ['the great gauge on the cracked wall', 19, -56, -2], cuts: [[35.5, -4, 5, 10]] }),
];

// ---- rooms and yards beside the main way. at: [x0, x1, z0, z1]; high: the level above its floor to drop or shoot from
const room = (kind, id, place, name, at, y, h, o = {}) => ({ kind, id, place, name, at, y, h, ...o });
export const ROOMS = [
  room('hall', 'S-hall', 'square', 'Noodle House', [-14, 14, -64, -42], 0, 10, { paint: S + '04-teahouse-gallery', high: 'the gallery, +5, round three sides', fight: 'Dead Drop: two waves, out by the kitchen' }),
  room('camp', 'S-a', 'square', 'Underdeck', [-22, 4, -34, -14], -8, 6.5, { cuts: [[-8, -23, 8, 4, 'S2']], paint: S + '07-underdeck', high: 'crates and the duct, +3' }),
  room('camp', 'S-b', 'square', 'Goods Yard', [-54, -36, -50, -33], 0, 8, { high: 'the loading deck, +4' }),
  room('camp', 'S-c', 'square', 'Pigeon Roofs', [-52, -34, -44, -28], 14, 20, { roof: 1, cuts: [[-43, -36, 14, 12]], high: 'the lofts, +3' }),
  room('elite', 'S-e', 'square', 'Lift Hall', [44, 62, -22, -6], 0, 8, { paint: S + '06-lift-hall', high: 'the lift truss, +5' }),
  room('yard', 'S-y', 'square', 'Clock Yard', [22, 38, -30, -14], 0, 8, { paint: S + '10-quiet-hour', high: 'the slab, +5' }),
  room('yard', 'S-k', 'square', 'Kite Pocket', [46, 64, -58, -42], 12, 30, { roof: 1, paint: S + '09-kite-ledge', high: 'the frame, +4', fight: 'Dead Drop: the last ambush' }),

  room('hall', 'T-hall', 'station', 'Tower Yard', [54, 80, 12, 40], 5, 30, { sky: 1, cuts: [[66, 26, 14, 12]], paint: T + '05-tower-yard', high: 'old car, +4; roof walk, +6', fight: 'Price on Your Arm: ground, stair, roof' }),
  room('camp', 'T-a', 'station', 'Freight Hall', [54, 72, 44, 62], 5, 8, { high: 'the crane rail, +4' }),
  room('camp', 'T-b', 'station', 'Inner Balconies', [54, 72, -5, 11], 16, 20, { cuts: [[62, 3, 8, 5]], paint: T + '04-inner-balconies', high: 'the upper ring, +4' }),
  room('camp', 'T-c', 'station', 'Car Shed', [36, 54, -12, 6], -7, 6, { high: 'the pit bridge, +3' }),
  room('elite', 'T-e', 'station', 'Signal Works', [56, 74, 66, 82], 5, 8, { paint: T + '06-track-edge', high: 'the cable gallery, +4' }),

  room('hall', 'K-hall', 'market', 'The Open Middle', [-62, -34, -22, 6], -12, 8.5, { cuts: [[-55, -20.5, 8, 2.5]], paint: K + '04-open-middle', high: 'the ring deck, +4.5', fight: 'Red Pole: Iron Han' }),
  room('camp', 'K-a', 'market', 'Car Deck', [-62, -44, 18, 36], -12, 7, { paint: K + '09-delivery-chase', high: 'the half deck, +3' }),
  room('camp', 'K-b', 'market', 'Chop Shop', [-92, -76, -20, -2], -4, 8, { cuts: [[-84, -10, 6, 4]], paint: K + '06-chop-shop', high: 'car hoists, +3' }),
  room('camp', 'K-c', 'market', 'Lantern Loft', [-50, -32, -14, 4], 14, 20, { roof: 1, cuts: [[-41, -5, 14, 12]], paint: K + '05-lantern-loft', high: 'the drying racks, +3' }),
  room('elite', 'K-e', 'market', 'Cold Store', [-92, -76, 2, 20], -4, 7, { high: 'the meat rails, +3' }),
  room('yard', 'K-y', 'market', 'Goldfish Landing', [-28, -14, 34, 46], 6, 5, { paint: K + '07-goldfish-steps', high: '' }),

  room('hall', 'E-hall', 'steps', 'Herbalists’ Court', [-22, 6, 48, 76], -11, 16, { cuts: [[-8, 60, 10, 8]], paint: E + '07-herbalists-court', high: 'three galleries, +4, +8', fight: 'Eighteen Floors Down: people to free' }),
  room('camp', 'E-a', 'steps', 'Bridge House', [-19, -1, 22, 46], -2, 5, { paint: E + '03-bridge-house', high: 'the house itself' }),
  room('camp', 'E-b', 'steps', 'Funicular Yard', [18, 36, 46, 64], -17, 8, { paint: E + '06-goods-funicular', high: 'the trolley way, +4' }),
  room('camp', 'E-c', 'steps', 'Rain Drains', [-46, -30, 47, 63], -7, 5.5, { high: 'the pipe bridge, +3' }),
  room('elite', 'E-e', 'steps', 'Tank Works', [38, 56, 26, 42], -22, 9, { paint: E + '10-the-foot', high: 'round the tank, +5' }),

  room('hall', 'W-hall', 'ward', 'The Surgery', [15, 43, -74, -46], -32, 9, { paint: W + '09-blackout', high: 'the glass gallery, +4.5', fight: 'The Surgeon: Red Mask in a power cut', cuts: [[19, -71.8, 4, 3.5], [29, -71.8, 4, 3.5], [39, -71.8, 4, 3.5]] }),
  room('yard', 'W-y', 'ward', 'Noodle Court', [20, 38, -14, 8], -32, 18, { paint: W + '03-noodle-court, 04-court-from-above', high: 'the Water Gate’s balcony, +10', cuts: [[24, -4, 6, 10]] }),
  room('camp', 'W-a', 'ward', 'Cut Flats', [-6, 12, -46, -30], -32, 7, { paint: W + '05-cut-flats', high: 'the cut floor above, +3.5' }),
  room('camp', 'W-b', 'ward', 'Shared Kitchen', [-34, -16, -46, -30], -32, 7, { high: 'the store deck, +3.5' }),
  room('camp', 'W-c', 'ward', 'Over the Row', [38, 54, -42, -22], -22, 7, { paint: W + '08-light-shaft-up', high: 'water tanks, +3' }),
  room('elite', 'W-e', 'ward', 'Coffin Homes', [58, 74, -18, -2], -22, 7, { high: 'the upper bunks, +3' }),

  room('hall', 'V-hall', 'vein', 'Pipe Works', [24, 52, 12, 40], -46, 13, { cuts: [[28, 17.5, 4, 5]], paint: V + '10-neon-hawk', high: 'two rings, +5 and +10, up to the red main', fight: 'Hawk: up through his crew' }),
  room('camp', 'V-a', 'vein', 'Condensers', [-64, -46, 10, 28], -46, 7, { paint: V + '07-repair-shop', high: 'the hot pipes, +3' }),
  room('camp', 'V-b', 'vein', 'Family Ledge', [-46, -29, -10, 6], -39, 6.5, { high: 'the bunks, +3' }),
  room('camp', 'V-c', 'vein', 'The Sump', [28, 44, -12, 6], -62, 8, { high: 'the sluice, +4' }),
  room('elite', 'V-e', 'vein', 'Boiler Room', [-12, 6, 42, 60], -62, 9, { high: 'the boiler tops, +5' }),
];

// ---- everything else one walks on: doors, side stairs, platforms. a to b with a width, or a flat piece `at`
const way = (id, place, name, a, b, w, h = 4, o = {}) => ({ kind: 'way', id, place, name, a, b, w, h, ...o });
const flat = (id, place, name, at, y, h = 4, o = {}) => ({ kind: 'way', id, place, name, at, y, h, ...o });
export const WAYS = [
  // the Square
  way('s1', 'square', 'Red stair', [-8, 0, -34], [-18, 5, -34], 4, 4.8, { inside: 'S2' }),
  flat('s2', 'square', 'its head', [-22, -18, -42, -32], 5),
  flat('s3', 'square', 'Noodle house door', [-3, 3, -42, -36], 0, 4),
  flat('s4', 'square', 'Goods door', [-48, -42, -33, -29], 0, 4),
  flat('s5', 'square', 'Side door', [-36, -14, -49, -45], 0, 4),
  flat('s6', 'square', 'Kitchen', [14, 25, -61, -51], 0, 4.5, { high: '' }),
  way('s7', 'square', 'Kitchen stair', [25, 0, -59.3], [36, 6, -59.3], 3.4),
  flat('s18', 'square', 'its turn', [36, 40, -61, -54.3], 6, 4.5),
  way('s19', 'square', 'Kitchen stair, up', [36, 6, -55.9], [25, 12, -55.9], 3.2, 4.5),
  flat('s20', 'square', 'its head', [21, 25, -57.5, -54], 12, 20, { roof: 1 }),
  way('s8', 'square', 'Kite stair', [54, 12, -42], [54, 0, -22], 5, 4.5),
  flat('s9', 'square', 'Lift door', [38, 44, -21, -17], 0),
  way('s10', 'square', 'Rim stair', [6, 0, -11.5], [-12, -8, -11.5], 4, 5),
  flat('s11', 'square', 'its foot', [-16, -12, -14, -9], -8),
  flat('s12', 'square', 'its head', [6, 10, -14, -9], 0),
  flat('s13', 'square', 'Train stop', [-20, 8, -37, -31.7], 11, 5, { stop: 1 }),
  way('s14', 'square', 'Stop stair', [-20, 11, -35], [-32, 5, -35], 4),
  flat('s15', 'square', 'its foot', [-36, -32, -42, -33], 5),
  flat('s16', 'square', 'to the gallery', [-36, -22, -42, -38], 5),
  flat('s17', 'square', 'Roof door', [12, 20, -56, -54], 12, 20, { roof: 1 }),
  // the Station
  flat('t1', 'station', 'Stair head', [48, 52.5, 34, 46], 11),
  flat('t2', 'station', 'on to the platform', [44, 48, 34, 39], 11),
  flat('t3', 'station', 'Under the trains', [31, 54, 26, 32], 5, 4.6),
  flat('t4', 'station', 'Back passage', [19, 54, 48, 53], 5, 4),
  flat('t5', 'station', 'Yard to Freight', [60, 66, 40, 44], 5),
  way('t6', 'station', 'Balcony stair', [47, 11, 24], [47, 16, 10], 4),
  flat('t7', 'station', 'its head', [45, 54, 5, 10], 16),
  flat('t8', 'station', 'its foot', [44, 49, 24, 27], 11),
  way('t9', 'station', 'Shed stair', [33, 0, 7], [33, -7, -6], 4),
  flat('t10', 'station', 'its head', [30, 35, 7, 11], 0),
  flat('t11', 'station', 'its foot', [31, 36, -10, -6], -7),
  way('t12', 'station', 'Lift pit stair', [58, 0, -6], [58, -7, 6], 4),
  flat('t13', 'station', 'its foot', [54, 60, 6, 9], -7),
  flat('t14', 'station', 'shed back door', [50, 54, 5, 9], -7),
  flat('t15', 'station', 'to the Signals', [62, 66, 62, 66], 5),
  flat('t17', 'station', 'Conductor’s office', [49, 54, 27, 34], 11, 3.5, { paint: T + '09-conductors-office' }),
  flat('t18', 'station', 'its window', [44, 49, 27, 34], 11, 4),
  way('t16', 'station', 'Yard stair', [56, 5, 14], [68, 11, 14], 3, 4, { inside: 'T-hall' }),
  // the Market
  flat('k1', 'market', 'Train stop', [-68.3, -60, -14, 14], 5.5, 5, { stop: 1 }),
  way('k2', 'market', 'Gate stair', [-52, 5.5, -6], [-52, 0, -21.5], 5),
  way('k3', 'market', 'The loud way', [-28, -2, 10.5], [-56, -12, 10.5], 7, 5),
  flat('k4', 'market', 'its foot', [-62, -56, 6, 18], -12, 5),
  way('k5', 'market', 'The quiet way, tanks and cages', [-22, -8, -20], [-34, -12, -20], 4),
  way('k6', 'market', 'Hoist stair', [-62, -12, -12], [-76, -4, -12], 4),
  way('k7', 'market', 'Back lane', [-64, 0, -25], [-76, -4, -25], 6),
  flat('k8', 'market', 'its foot', [-80, -76, -28, -19], -4),
  flat('k9', 'market', 'Cold door', [-86, -82, -2, 2], -4),
  way('k10', 'market', 'Drain tunnel', [-44, -12, 22], [-20, -11, 22], 4),
  flat('k11', 'market', 'its end', [-20, -16, 20, 27], -11),
  way('k12', 'market', 'Goldfish roof stair', [-29.5, 6, 37.1], [-29.5, 14, 24], 3, 4.5),
  // the Steps
  flat('e1', 'steps', 'Train stop', [-60, -30, 47, 56.3], 0, 5, { stop: 1 }),
  way('e2', 'steps', 'Over the stair', [-46, 0, 45], [-19, -2, 45], 4, 4, { paint: E + '09-over-the-stair' }),
  flat('e3', 'steps', 'Market back door', [-19, -9, 14, 22], -2),
  flat('e4', 'steps', 'Court gate', [-16, -8, 42, 48], -11, 5),
  flat('e5', 'steps', 'Trolley gate', [7, 11, 39, 46], -17),
  flat('e6', 'steps', 'Trolley way', [11, 18, 47, 51], -17),
  flat('e6b', 'steps', 'Trolley bend', [7, 12, 46, 51], -17),
  way('e7', 'steps', 'Court back stair', [6, -11, 60], [18, -17, 60], 4),
  way('e8', 'steps', 'Drain mouth', [-30, -7, 56], [-22, -11, 56], 4),
  flat('e9', 'steps', 'Drain door', [-32, -29, 39, 47], -6.5),
  flat('e10', 'steps', 'Tank door', [34, 38, 31, 37], -22, 5),
  // the Ward
  flat('w1', 'ward', 'Court balcony', [30, 46, 8, 13], -22, 5),
  way('w2', 'ward', 'Court stair', [42, -22, 8], [42, -32, -12], 5, 5),
  flat('w3', 'ward', 'its foot', [37, 45, -16, -12], -32),
  flat('w4', 'ward', 'Flats door', [0, 4, -31, -22], -32),
  flat('w5', 'ward', 'Surgery back door', [5, 15, -51, -46], -32),
  flat('w6', 'ward', 'Edge to the Vein', [-28, -18, -25, -14], -32, 7, { paint: W + '10-edge-to-the-vein' }),
  flat('w7', 'ward', 'Kitchen door', [-25, -21, -30, -25], -32),
  flat('w8', 'ward', 'Through the flats', [-16, -6, -40, -36], -32),
  flat('w9', 'ward', 'Tank lane', [46, 50, -22, 13], -22),
  way('w10', 'ward', 'Fire stair', [50, -22, -42], [50, -32, -62], 4),
  flat('w11', 'ward', 'its foot', [43, 52, -66, -62], -32),
  flat('w12', 'ward', 'Coffin door', [50, 58, -12, -8], -22),
  // the Vein
  flat('v1', 'vein', 'Works door', [20, 24, 17, 23], -46, 5),
  way('v2', 'vein', 'Works stair', [26, -46, 37], [46, -36, 37], 4, 4, { inside: 'V-hall' }),
  flat('v18', 'vein', 'Works back door', [-11, 24, 26.5, 28.5], -46, 4),
  flat('v3', 'vein', 'Upper ring', [46, 51, 13, 39], -36, 3, { inside: 'V-hall' }),
  flat('v4', 'vein', 'Upper ring', [24, 46, 13, 16], -36, 3, { inside: 'V-hall' }),
  flat('v5', 'vein', 'on to the red main', [14.5, 24, 13, 16], -36, 4),
  flat('v6', 'vein', 'Repair stair head', [-17, -11, 26, 35], -46),
  way('v7', 'vein', 'Repair stair', [-11, -46, 32], [19, -62, 32], 6, 5, { paint: V + '07-repair-shop' }),
  flat('v8', 'vein', 'Yard tunnel', [19, 23, 10, 35], -62),
  flat('v9', 'vein', 'Sump door', [20, 28, -8, -4], -62),
  flat('v10', 'vein', 'Sump lane', [23, 34, 20, 24], -62),
  flat('v11', 'vein', 'Sump lane', [30, 34, 6, 20], -62),
  flat('v12', 'vein', 'Boiler lane', [19, 23, 35, 50], -62),
  flat('v13', 'vein', 'Boiler door', [6, 19, 46, 50], -62),
  flat('v14', 'vein', 'Condenser lane', [-46, -27, 18, 23], -46),
  flat('v15', 'vein', 'Ledge door', [-29, -27, -1, 1], -39),
  way('v16', 'vein', 'Ledge stair', [-46, -39, -6], [-60, -46, -6], 4),
  flat('v17', 'vein', 'its foot', [-64, -60, -8, 10], -46),
  // the roofs, the second way round
  way('r1', 'roofs', 'Over the noodle house', [16, 12, -50], [-34, 12, -50], 8, 30, { roof: 1 }),
  way('r2', 'roofs', 'up to the pigeons', [-34, 12, -48], [-40, 14, -48], 4, 30, { roof: 1 }),
  flat('r3', 'roofs', 'pigeon walk', [-44, -40, -50, -44], 14, 30, { roof: 1 }),
  way('r4', 'roofs', 'West roofs', [-50, 14, -28], [-50, 14, 24], 6, 30, { roof: 1 }),
  way('r5', 'roofs', 'South roofs', [-47, 14, 21], [2, 14, 21], 6, 30, { roof: 1 }),
  way('r6', 'roofs', 'Down to the concourse', [2, 14, 21], [16, 7, 21], 4, 30, { roof: 1 }),
  way('r7', 'roofs', 'Concourse side door', [16, 7, 24], [20, 5, 24], 4),
  way('r8', 'roofs', 'East roofs', [61, 12, -42], [61, 16, -5], 4, 30, { roof: 1 }),
];

/** ways that are not walked: a jump down, a hook up, the steam */
export const LEAPS = [
  ['hook', 'S2', 'S3', 'over the rail of the gallery, 5 m'], ['hook', 's6', 'S5', 'out of the kitchen on to the roof, 12 m'], ['drop', 'S-c', 'S-b', 'off the lofts into the yard, 14 m, by umbrella'], ['drop', 'r1', 'S2', 'off the roofs over the stalls'],
  ['hook', 'T-hall', 'T-b', 'up the crane to the balconies, 11 m'], ['drop', 'K-c', 'K2', 'through the loft’s hatch on to the ramp, 14 m'], ['drop', 'K3', 'K-hall', 'down the lift hole on to the stalls, 10 m'],
  ['drop', 'E-a', 'E3', 'from the bridge on to the landing, 9 m'], ['drop', 'W1', 'W-y', 'off the plank over the red pot, 10 m, by umbrella'], ['drop', 'W-c', 'W2', 'into the row, 10 m'], ['drop', 'V4', 'V5', 'off the red main into the yard, 26 m, by umbrella'],
  ['steam', 'V5', 'K3', 'up the Well on its steam, 60 m, by umbrella'], ['hook', 'E3', 'E-a', 'up to the guns, 9 m'],
];

/** open air that nobody walks in: what is cut away so that the train's hole is seen [x0, x1, y0, y1, z0, z1] */
export const AIR = [['the mouth of the hole', 20, 45, 9, 22, -6, 14], ['over the clock yard', 14, 38, 9, 26, -32, -6], ['windows over the stair', -45, -20, -1, 3, 38, 43], ['over the rail of the balconies', 54, 72, 16, 20, 11, 12], ['the front of the bridge house', -24, -19, -3, 3, 29, 39]];

/** the train: [x, rail top, z]; bends of 10 m; where it stops (the middle of its 28 m) and on which side one gets out */
export const RAIL = { line: [[33, 11, 66], [33, 11, 8], [8, 11, -30], [-22, 11, -30], [-70, 5.5, -30], [-70, 5.5, 14], [-70, 0, 58], [-26, 0, 58]], stops: [['station', 33, 27], ['square', -6, -30], ['market', -70, 0], ['steps', -44, 58]], speed: 20, accel: 2.5, dwell: 9.8 };

/** The first of the three early looks at the upper city: Siu's Roof, level 3, a corner of Kite Village that the rest of it is
 *  shut off from. Up by a scaffold on the tower's face from the Kite Pocket (and a hoist beside it), down the same way or by umbrella. */
const FLIGHTS = 8, RISE = 68 / FLIGHTS;
export const POCKET = { id: 'P1', name: 'Siu’s Roof', level: 3, of: 'kite-village', from: 'S-k' };
for (let i = 0; i < FLIGHTS; i++) { const x = i % 2 ? 68.5 : 65.5, z = [-57, -43], [a, b] = i % 2 ? [z[0], z[1]] : [z[1], z[0]]; WAYS.push(way(`p${i + 1}`, 'roofs', i ? 'Kite scaffold' : 'Kite scaffold, foot', [x, 12 + i * RISE, a], [x, 12 + (i + 1) * RISE, b], 3, 5, { roof: 1 }), flat(`q${i + 1}`, 'roofs', 'its landing', i % 2 ? [64, 70, -43, -40] : [64, 70, -60, -57], 12 + (i + 1) * RISE, 5, { roof: 1 })); }
ROOMS.push(room('yard', 'P1', 'roofs', 'Siu’s Roof', [70, 90, -62, -38], 80, 15, { roof: 1, high: 'the kite frames, +4' }));
LEAPS.push(['drop', 'P1', 'S2', 'off the roof and down to the Square, 80 m, by umbrella'], ['hoist', 'S-k', 'P1', 'the kite hoist, 68 m, 12 s']);

/** what is bought, taken on and met: [place, what, name, x, y, z] */
export const SPOTS = [
  ['square', 'board', 'by the gate', -20, 0, -20], ['square', 'shop', 'Auntie Seven’s counter', 6, 5, -40], ['square', 'rare', 'the temple roof', 18, 6, -32], ['square', 'rare', 'the foot of the rim stair', -14, -8, -12], ['square', 'rare', 'the kite frame', 60, 12, -54],
  ['station', 'board', 'by the ticket window', 20, 5, 30], ['station', 'shop', 'the repair stall', 21, 0, -6], ['station', 'rare', 'on the roof of the train', 33, 14, 27], ['station', 'rare', 'the end of the back passage', 22, 5, 51],
  ['market', 'board', 'in the gate hall', -50, 5.5, 5], ['market', 'shop', 'the smith on the food deck', -27, -2, -8], ['market', 'rare', 'under the goldfish', -23, 6, 44], ['market', 'rare', 'the drain tunnel', -34, -11.5, 22], ['market', 'rare', 'the loft racks', -46, 14, -12],
  ['steps', 'board', 'at the head', -50, 0, 29], ['steps', 'shop', 'the barber’s landing', -34, -5, 30], ['steps', 'rare', 'the drains', -40, -7, 58], ['steps', 'rare', 'the top gallery of the court', 2, -3, 74],
  ['ward', 'board', 'at the Water Gate', 30, -22, 25], ['ward', 'shop', 'the noodle pot', 29, -32, -4], ['ward', 'rare', 'the tank lane', 48, -22, 0], ['ward', 'rare', 'the edge to the Vein', -26, -32, -23],
  ['vein', 'board', 'at the first wheel', -26, -46, 26], ['vein', 'shop', 'the repair stair', -14, -46, 33], ['vein', 'rare', 'the sluice', 42, -62, 0], ['vein', 'rare', 'the hot pipes', -60, -46, 24], ['vein', 'rare', 'the red main', 17, -36, -12],
];

/** what one sees of the next places while in this one: from [x, floor, z] to [x, y, z] */
export const VIEWS = [
  ['S2', 'the Market’s lantern and food deck, across the Well', [-6, 0, -15.5], [-21, 1, 3]], ['S2', 'the hole in the tower, and the train in it', [10, 0, -20], [33, 14, 17]], ['S2', 'the laundry of Taiping, far down', [6, 0, -15.2], [15, -20, 10]],
  ['S4', 'the stair up to the station', [26, 0, -20], [25, 5, 20]], ['T1', 'the food deck, below and across', [21.5, 0, -2], [-19, 0, 2]], ['T4', 'the roofs and foot bridges of the Square, through the hole', [36, 11, 16], [15, 13, -24]],
  ['K3', 'the rail of the Square, and Train Street', [-19, -2, -4], [20.5, 1, 0]], ['K3', 'the gauge, at the bottom of the Well', [-18.6, -2, -2], [19, -56, -4]], ['E5', 'the Well and the Market’s lights', [27, -22, 30], [27, -18, 12]],
  ['W1', 'the red pot of the court', [26, -22, 8.8], [29, -30, -7]], ['W3', 'the gauge yard and its steam', [0, -32, -14.3], [6, -61, 4]], ['W3', 'the red trunks and the gate of the Vein', [-10, -32, -18.5], [-22, -30, -16]],
  ['V1', 'the Square’s rail, 46 m up', [-19.5, -46, 12], [4, 0, -13.5]], ['V5', 'the great lantern, and the sky', [10, -62, 0], [-11, 2, 0]], ['V4', 'the court one ate in, over one’s head', [17, -36, 0], [22, -29, -2]],
];

/** The sixty paintings (docs/mockups/day): [painting, where, the hero's spot, what he looks at, why it must be repainted]. The camera stands 5 m behind
 *  him and 2.4 m up. The first one named for a leg is the one it must look like from its start. No fifth field: the painting can stand as it is. */
const shots = (dir, list) => list.map(([file, ...r]) => [dir + file, ...r]);
export const SHOTS = [
  ...shots(S, [
    ['01-covered-road', 'S1', [-56, 0, -25], [12, 3, -30]],
    ['02-the-square', 'S2', [-14, 0, -24], [16, 3, -28], 'the rail over the Well runs down the whole right side; the temple stands straight ahead, not at one’s elbow'],
    ['03-temple-court', 'S2', [5, 0, -20], [20, 3, -22]],
    ['04-teahouse-gallery', 'S3', [-11, 5, -39], [17, 6.5, -39]],
    ['05-the-rim', 'S2', [1, 0, -19], [-2, -3, 13]],
    ['06-lift-hall', 'S-e', [50, 0, -14], [61, 4, -14], 'it is a hall inside the tower: no rail and no open air at the left'],
    ['07-underdeck', 'S-a', [-15, -8, -24], [3, -6, -24], 'no ramp at its end: one comes and goes by a stair at each side'],
    ['08-stair-to-roofs', 'S-e', [54, 0, -15], [54, 9, -36], 'the stair leaves the Lift Hall, 5 m wide and 12 m up; walls at both sides, the sky in its head'],
    ['09-kite-ledge', 'S5', [22, 12, -50], [60, 16, -50], 'the drop to the Square is at the right hand; the scaffold to Siu’s Roof climbs the tower at its end'],
    ['10-quiet-hour', 'S2', [8, 0, -22], [-21, 3, -25]],
  ]),
  ...shots(T, [
    ['01-platform', 'T4', [39.6, 11, 35], [37, 13, 13]],
    ['02-train-arrives', 'T4', [39.6, 11, 19], [35, 12.5, 39]],
    ['03-concourse', 'T2', [25, 5, 28], [29, 6.5, 44], 'the stair up to the trains goes off to the left at the end, not straight on'],
    ['04-inner-balconies', 'T-b', [60, 16, 8], [66, 12, 22], 'below the rail lies the Tower Yard with its old car, not a running line'],
    ['05-tower-yard', 'T-hall', [59, 5, 29], [78, 7, 22]],
    ['06-track-edge', 's13', [-13, 11, -33.5], [14, 13, -26]],
    ['07-hole-from-below', 'T1', [25, 0, -8], [25, 8, 23]],
    ['08-on-the-train-roof', 'rail', [17, 14.3, -16], [32, 14.5, 6]],
    ['09-conductors-office', 't17', [52, 11, 30.5], [36, 12.5, 30]],
    ['10-roof-stair', 'T3', [33.5, 5, 43], [49, 12.5, 43]],
  ]),
  ...shots(K, [
    ['01-gate-hall', 'K1', [-62, 5.5, 0], [-12, 4, 0]],
    ['02-the-ramp', 'K2', [-44, 4.8, 0], [-12, 4, 0], 'the ramp goes straight and down; the great lantern hangs over the Well at its end'],
    ['03-food-deck', 'K3', [-23, -2, 8], [-22, -1, -11]],
    ['04-open-middle', 'K3', [-23, -2, 0], [-12, 4, 0]],
    ['05-lantern-loft', 'K-c', [-45, 14, -6], [-33, 17, -5]],
    ['06-chop-shop', 'K-b', [-82.5, -4, -10], [-91, -2, -10]],
    ['07-goldfish-steps', 'K4', [-23, -1.2, 16], [-23, 8, 37], 'shops on both sides: there is no open side here'],
    ['08-cloth-way', 'K5', [-56, 5, 9], [-56, 3, 29], 'a closed street between two rows of cloth, falling 5.5 m; no canal and no pipes at the right'],
    ['09-delivery-chase', 'k3', [-33, -3.8, 10.5], [-56, -9, 10.5], 'the ramp is straight and goes down, 7 m wide'],
    ['10-from-the-train-stop', 'k1', [-64, 5.5, 9], [-58, 6.5, 0], 'one looks along the Gate Hall to the lantern, not into a round yard'],
  ]),
  ...shots(E, [
    ['01-head-of-stairs', 'E1', [-58, 0, 35], [-38, 2, 34]],
    ['02-barbers-landing', 'E2', [-34, -5, 34], [-20, -4.5, 34]],
    ['03-bridge-house', 'E2', [-33, -5, 36], [-19, -1, 36]],
    ['04-long-landing', 'E3', [-18, -11, 34], [-5, -9, 34]],
    ['05-rain-river', 'E4', [-3, -11.3, 34], [27, -18, 34]],
    ['06-goods-funicular', 'E-b', [30, -17, 58], [12, -12, 60]],
    ['07-herbalists-court', 'E-hall', [-12, -11, 54], [-2, -8, 74]],
    ['08-look-back-up', 'E5', [23, -22, 34], [0, -10, 34]],
    ['09-over-the-stair', 'e2', [-25, -1.6, 45], [-40, 0.5, 40]],
    ['10-the-foot', 'E5', [22, -22, 33], [27, -18, 28.5]],
  ]),
  ...shots(W, [
    ['01-water-gate', 'W1', [25, -22, 22], [25, -19, 8]],
    ['02-dentist-row', 'W2', [29, -32, -17], [29, -29, -46]],
    ['03-noodle-court', 'W-y', [29, -32, 2], [29, -29, -13]],
    ['04-court-from-above', 'w1', [31.5, -22, 8.8], [37.5, -26, 2.5]],
    ['05-cut-flats', 'W-a', [6, -32, -38], [-5, -29, -38]],
    ['06-laundry-deck', 'W3', [20, -32, -18.5], [-22, -28, -18.5]],
    ['07-light-shaft-down', 'W3', [3, -32, -14.6], [6, -60, 4]],
    ['08-light-shaft-up', 'W-y', [29, -32, -10], [37, -26, 6]],
    ['09-blackout', 'W-y', [29, -32, -10], [28, -30, 7]],
    ['10-edge-to-the-vein', 'W3', [-13, -32, -18], [-22, -28, -17], 'walking out of the Ward the Well and its trunks are at the left hand, the tea stall at the right'],
  ]),
  ...shots(V, [
    ['01-pipe-gate', 'V1', [-22.5, -33, -12], [-23, -42, 16], 'the street goes down 14 m to the gate; one sees the gate from above, at its foot'],
    ['02-trunk-shaft-up', 'V1', [-21, -45, 12], [-19, -29, -13], 'the same without the rats'],
    ['03-trunk-shaft-down', 'V1', [-18.5, -38, -2], [-6, -60, 6], 'the Well is at the left hand, the trunk at the right'],
    ['04-warm-row', 'V2', [-22.5, -46, 16.5], [-22.5, -44, 25], 'homes on both sides; the pipe runs overhead, and the Well is behind one'],
    ['05-valve-floor', 'V3', [-13, -46, 20], [23, -43, 20]],
    ['06-on-the-pipe', 'V4', [17, -36, -9], [17, -34, 13]],
    ['07-repair-shop', 'V-a', [-50, -46, 19], [-63, -43, 19]],
    ['08-gauge-yard', 'V5', [-12, -62, 2], [19, -56, -2]],
    ['09-rats-climbing', 'V4', [14.8, -36, 2], [8, -58, -14], 'out, with its quest; instead: the jump off the red main, the umbrella opening, the gauge yard 26 m below'],
    ['10-neon-hawk', 'V-hall', [29, -46, 34], [44, -41, 18]],
  ]),
];

/** the eight missions, as the places they go through (ids above); fights in seconds, talks in seconds */
export const MISSIONS = [
  ['Dead Drop', 'square', ['S1', 'S2', 's3', 'S-hall', 's6', 's7', 's19', 'S5', 'S-k', 's8', 'S-e', 'S-y'], { fights: [25, 80, 45], talk: 100 }],
  ['Price on Your Arm', 'station', ['S-y', 'T1', 'T2', 't3', 'T-hall', 't3', 'T2', 'T3', 'T4'], { fights: [40, 120, 90], talk: 75, ride: ['station', 'market'] }],
  ['Red Pole', 'market', ['k1', 'K1', 'K2', 'K3', 'k3', 'k4', 'K-hall'], { fights: [40, 40, 150], talk: 70, other: [['quiet', ['K3', 'K4', 'e3', 'k5', 'K-hall']]] }],
  ['Eighteen Floors Down', 'steps', ['K-hall', 'k4', 'K-a', 'k10', 'E3', 'E-hall', 'E3', 'E4', 'E5'], { fights: [45, 60, 60, 45], talk: 45 }],
  ['The Surgeon', 'ward', ['E5', 'W1', 'w2', 'W-y', 'W2', 'W-hall'], { fights: [40, 160], talk: 90 }],
  ['Hawk', 'vein', ['W-hall', 'W2', 'W3', 'w6', 'V1', 'V2', 'V3', 'V-hall', 'v3', 'V4'], { fights: [45, 60, 170], talk: 45 }],
  ['The Engineer', 'vein', ['V4', 'V5'], { fights: [150], talk: 110, leap: 1 }],
  ['Forty Thousand', 'all', ['V5', 'v8', 'v7', 'V3', 'V2', 'V1', 'w6', 'W3', 'W-y', 'w2', 'W1', 'E5', 'E4', 'E3', 'E2', 'E1', 'K5', 'K1', 'k2', 'S1', 'S2', 'S4', 'T1', 'T2', 'T3', 'T4'], { fights: [30, 30, 30, 30, 30, 60], talk: 60 }],
];

// ================================================================ the whole city: 31 places (MASTER-PLAN.md, section 3)
// The same axes; heights here are over the sea of the city's foot, and the Square's floor is at 250. The six of the slice are measured from their
// volumes above; the other 25 are volumes only: [x0, x1, floor, top, z0, z1]. Ground is the footprint of a place, as in the master plan.
export const START = 250, MARGIN = 0.8;
const place = (id, name, zh, kind, side, levels, box, landmark) => ({ id, name, zh, kind, side, levels, box, landmark });
export const CITY = [
  place('square', 'Dragon Gate Square', '龍門廣場', 'hub', 'start', [1, 2], null, 'the little temple between two towers'), place('station', 'Through-Tower Station', '穿樓站', 'set', 'start', [1, 2], null, 'the hole through the tower with the train in it'), place('market', 'West Market', '西市', 'hub', 'start', [2, 3], null, 'the great lantern, hung in the Well'),
  place('steps', 'Eighteen Steps', '十八梯', 'set', 'below', [3, 4], null, 'the slit of the great stair'), place('ward', 'Taiping Ward', '太平坊', 'hub', 'below', [4, 5], null, 'the tooth, lit from inside'), place('vein', 'Dragon Vein', '龍脈', 'set', 'below', [5, 6], null, 'the great gauge, 8 m across'),
  place('pear-garden', 'Pear Garden', '梨園', 'set', 'below', [6, 7], [-50, 50, 140, 182, -45, 45], 'a stage hung in the Throat'),
  place('throats-foot', 'Throat’s Foot', '龍喉底', 'set', 'below', [7, 7], [-50, 50, 0, 45, -50, 45], 'the fallen nets and the train lamp'),
  place('temple-street', 'Temple Street', '廟街', 'hub', 'below', [7, 8], [-165, -55, 112, 170, -60, 30], 'incense coils, tips glowing'),
  place('sparrow-town', 'Sparrow Town', '雀城', 'hub', 'below', [8, 8], [55, 150, 125, 180, -50, 50], 'a thousand cages and mahjong lamps'),
  place('coffin-row', 'Coffin Row', '棺材街', 'hub', 'below', [8, 9], [60, 160, 115, 178, 60, 155], 'the nine-storey paper pagoda'),
  place('black-lotus', 'Black Lotus', '黑蓮', 'hub', 'below', [9, 9], [-50, 50, 112, 172, 55, 150], 'the violet lotus, turning'),
  place('ghost-station', 'Ghost Station', '鬼站', 'hub', 'below', [9, 10], [-50, 60, 60, 108, -140, -55], 'the clock stopped at 9:40'),
  place('furnace-ward', 'Furnace Ward', '洪爐', 'set', 'below', [10, 10], [-170, -60, 45, 108, -50, 40], 'the Great Furnace, pouring'),
  place('pump-cathedral', 'Pump Cathedral', '泵殿', 'set', 'below', [10, 11], [70, 170, 50, 112, -35, 60], 'the 30 m flywheel'),
  place('pile-forest', 'Pile Forest', '樁林', 'set', 'below', [11, 11], [55, 160, 0, 45, -50, 45], 'piles as thick as houses'),
  place('fort-ward', 'Fort Ward', '寨城', 'hub', 'below', [11, 12], [-60, 65, 0, 45, 50, 135], 'the old fort’s gate tower'),
  place('hanging-wall', 'Hanging Wall', '掛壁村', 'set', 'above', [12, 13], [90, 190, 262, 340, 85, 180], 'the Golden Carp House on four cables'),
  place('cable-cross', 'Cable Cross', '纜城', 'hub', 'above', [13, 13], [-50, 60, 300, 342, -185, -95], 'the great wheel of the cables'),
  place('rooftop-town', 'Rooftop Town', '天台城', 'hub', 'above', [13, 14], [-210, -100, 300, 335, -70, 20], 'a forest of aerials'),
  place('water-tower-village', 'Water Tower Village', '水塔村', 'hub', 'above', [14, 14], [-210, -110, 340, 385, 30, 125], 'the painted 水 on the biggest tank'),
  place('rain-works', 'Rain Works', '雨廠', 'set', 'above', [14, 15], [80, 180, 345, 395, -15, 80], 'the cloud chamber, flashing'),
  place('kite-village', 'Kite Village', '風箏村', 'hub', 'above', [15, 15], [70, 175, 330, 380, -125, -30], 'hundreds of red kites'),
  place('sky-docks', 'Sky Docks', '天港', 'set', 'above', [15, 16], [-60, 55, 350, 395, -70, 15], 'cranes and landing craft'),
  place('tea-terraces', 'Tea Terraces', '茶台', 'set', 'above', [16, 16], [-60, 50, 350, 415, -170, -80], 'the ten-metre teacup'),
  place('studio-nine', 'Studio Nine', '九號片場', 'hub', 'above', [16, 17], [-55, 55, 350, 395, 40, 130], 'a painted sky, lit from behind'),
  place('glass-market', 'Glass Market', '琉璃市', 'hub', 'above', [17, 17], [-70, 60, 405, 440, -45, 30], 'a glass floor with the city under it'),
  place('visor-barracks', 'Visor Barracks', '面甲營', 'set', 'above', [17, 18], [75, 170, 405, 450, -50, 50], 'the drone rack, opening'),
  place('the-balance', 'The Balance', '天平', 'set', 'above', [18, 18], [-190, -90, 400, 455, -65, 30], 'the gold balance beam'),
  place('cloud-terrace', 'Cloud Terrace', '雲台', 'hub', 'above', [18, 19], [-200, -90, 400, 450, 45, 135], 'the glass teahouse and its banyan'),
  place('spire-foot', 'Spire Foot', '塔腳', 'set', 'above', [19, 20], [-55, 55, 450, 500, -45, 45], 'the Spire'),
];
/** the three early looks at the upper city, each a corner shut off from the rest of its place: [name, level, whose, box, how one gets there and back] */
export const POCKETS = [
  ['Siu’s Roof', 3, 'kite-village', [70, 90, 330, 345, -62, -38], 'up the kite scaffold from the Kite Pocket, or by its hoist; down the same way, or by umbrella into the Square'],
  ['Lu’s Teahouse', 7, 'tea-terraces', [10, 50, 350, 367, -115, -80], 'up and down in the tea hoist, 88 m, from the roof over the noodle house'],
  ['The Valet Garden', 10, 'cloud-terrace', [-130, -90, 400, 415, 45, 75], 'up and down in the valets’ lift, 136 m, from the west roofs over the Market'],
];
/** the Dragon's Throat is the slice's Well, from the fort to the Spire. Until the fall the gauge yard is a deck across it */
export const THROAT = { ...WELL, y: [0, 500] };
/** who is joined to whom: [from, to, how]. The end points are worked out: where the two come nearest */
export const JOINS = [
  ['vein', 'pear-garden', 'stair'], ['vein', 'temple-street', 'stair'], ['pear-garden', 'throats-foot', 'fall'], ['throats-foot', 'fort-ward', 'gate'], ['throats-foot', 'pile-forest', 'gate'], ['throats-foot', 'ghost-station', 'ladders'],
  ['pear-garden', 'sparrow-town', 'bridge'], ['pear-garden', 'temple-street', 'bridge'], ['pear-garden', 'black-lotus', 'bridge'], ['sparrow-town', 'coffin-row', 'stair'], ['black-lotus', 'coffin-row', 'bridge'], ['ghost-station', 'temple-street', 'stair'],
  ['furnace-ward', 'temple-street', 'hoist'], ['ghost-station', 'furnace-ward', 'tunnel'], ['furnace-ward', 'throats-foot', 'slag stair'], ['pump-cathedral', 'sparrow-town', 'stair'], ['pump-cathedral', 'pile-forest', 'stair'], ['fort-ward', 'pile-forest', 'gate'], ['black-lotus', 'fort-ward', 'well'], ['coffin-row', 'pump-cathedral', 'well'], ['ward', 'sparrow-town', 'stair'],
  ['steps', 'hanging-wall', 'canyon stair'], ['market', 'rooftop-town', 'roof stair'], ['square', 'cable-cross', 'cable car'], ['square', 'kite-village', 'scaffold'], ['hanging-wall', 'rain-works', 'cable car'], ['rooftop-town', 'water-tower-village', 'stair'], ['cable-cross', 'tea-terraces', 'stair'], ['cable-cross', 'kite-village', 'cable car'],
  ['water-tower-village', 'cloud-terrace', 'lift'], ['rooftop-town', 'the-balance', 'lift'], ['kite-village', 'rain-works', 'bridge'], ['sky-docks', 'kite-village', 'gangway'], ['sky-docks', 'tea-terraces', 'bridge'], ['sky-docks', 'studio-nine', 'bridge'], ['sky-docks', 'glass-market', 'stair'], ['studio-nine', 'rain-works', 'bridge'], ['studio-nine', 'hanging-wall', 'cable car'], ['studio-nine', 'glass-market', 'stair'],
  ['rain-works', 'visor-barracks', 'stair'], ['glass-market', 'visor-barracks', 'bridge'], ['glass-market', 'the-balance', 'bridge'], ['the-balance', 'cloud-terrace', 'bridge'], ['glass-market', 'spire-foot', 'stair'], ['visor-barracks', 'spire-foot', 'guarded bridge'], ['the-balance', 'spire-foot', 'sky bridge'], ['tea-terraces', 'glass-market', 'stair'], ['cloud-terrace', 'spire-foot', 'sky bridge'],
];
/** from where in the slice one looks up at the upper city: [leg, x, floor, z] */
export const LOOK_UP = [['S2', -4, 0, -18], ['S-k', 54, 12, -50], ['T1', 25, 0, 2], ['T-hall', 66, 5, 26], ['K3', -20, -2, 0], ['K-c', -41, 14, -5], ['E1', -55, 0, 37], ['E2', -38, -4, 34], ['E-hall', -8, -11, 62], ['W-y', 23, -32, -4], ['V5', 6, -62, 0]];
