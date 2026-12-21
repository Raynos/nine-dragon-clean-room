// The slice as one stack on a canyon: six places along it, in its walls and on its bridges. See the stack plan in docs/plans.
// Metres. y 0 is the floor of Dragon Gate Square. The site is built straight on x and z, turned to the sun: +x is compass
// bearing 65, +z bearing 155. A volume is open space cut out of a city that is solid: what is not listed here is houses.

export const FRAME = { xBearing: 65, zBearing: 155, sunBearing: 225, sunUp: 60, city: [38, 52], box: { x: [-128, 118], y: [-66, 100], z: [-90, 122] }, offset: [-60, 45] };

/** the canyon: a street gorge bent twice. Three reaches of air [x0, x1, z0, z1]; its floor is the last four pieces of WAYS and the Gauge Yard */
export const CANYON = { reaches: [['West Reach', -62, 8, -10, 8], ['Middle Reach', -10, 8, -10, 62], ['East Reach', -10, 56, 44, 62]], line: [[-62, -1], [-1, -1], [-1, 53], [56, 53]], floor: -60, fall: 25 };

export const PLACES = {
  square: { name: 'Dragon Gate Square', zh: '龍門廣場', colour: '#e23b2e' },
  station: { name: 'Through-Tower Station', zh: '穿樓站', colour: '#3f9bff' },
  market: { name: 'West Market', zh: '西市', colour: '#20b36b' },
  steps: { name: 'Eighteen Steps', zh: '十八梯', colour: '#f2a516' },
  ward: { name: 'Taiping Ward', zh: '太平坊', colour: '#b26bff' },
  vein: { name: 'Dragon Vein', zh: '龍脈', colour: '#ff6a3d' },
  roofs: { name: 'The roofs', zh: '天台', colour: '#7fd6d0' },
  bridges: { name: 'The bridges', zh: '橋', colour: '#b9a27c' },
};

// ---- the legs of the main way. a to b along the middle; `up` says how the floor climbs, as [metres along, height]
// paint: the painting it is; mark: what stands at its end [x, y, z]; over: what hangs above [metres along, height over the floor, thickness along]
// open: the side that is open as one walks; sky: the width of the slit over it; cuts: the sun's patches [metres along, metres to the right, long, wide]
const leg = (id, place, name, paint, a, b, w, h, o = {}) => ({ kind: 'leg', id, place, name, paint, a, b, w, h, ...o });
const S = 'dragon-gate-square/', T = 'through-tower-station/', K = 'west-market/', E = 'eighteen-steps/', W = 'taiping-ward/', V = 'dragon-vein/';
export const LEGS = [
  leg('S1', 'square', 'Covered Road', S + '01-covered-road', [-112, 0, -28.5], [-52, 0, -28.5], 9, 5.5, { mark: ['the gate and its screen, red', -3, 3, -29], over: [], cuts: [[14, 0, 6, 4], [24, 0, 6, 4], [57, 1, 6, 4]] }),
  leg('S2', 'square', 'The Square', S + '02-the-square', [-52, 0, -26], [-2, 0, -26], 32, 10, { pocket: 1, sky: 14, open: 'right: the rail over the canyon', mark: ['the little temple between two towers', -1, 3, -28], over: [[12, 16.5, 4, 'foot bridge'], [38, 17, 3, 'foot bridge with homes']], cuts: [[20, -2, 12, 6], [36, -2, 10, 6]] }),
  leg('S3', 'square', 'Noodle House Gallery', S + '04-teahouse-gallery', [-50, 5, -45], [-2, 5, -45], 6, 4.3, { open: 'right: the Square below', mark: ['the lit counter', -3, 6.5, -45], cuts: [[40, 0, 6, 4]] }),
  leg('S4', 'square', 'Temple Court', S + '03-temple-court', [-2, 0, -15], [42, 0, -15], 10, 8, { open: 'right: the canyon, to its first bend', mark: ['the broken clock', 41, 5, -15], over: [[14, 5.5, 3, 'slab with homes']], cuts: [[26, 0, 6, 4]] }),
  leg('S5', 'square', 'The Kite Ledge', S + '09-kite-ledge', [-8, 12, -58], [44, 12, -58], 8, 30, { roof: 1, sky: 8, mark: ['the kite frame against the sky', 58, 16, -58], cuts: [[28, 0, 30, 7]] }),

  leg('T1', 'station', 'Train Street', T + '07-hole-from-below', [13, 0, -10], [13, 5, 34], 10, 8, { up: [[0, 0], [29, 0], [40, 5], [44, 5]], sky: 8, open: 'right: the canyon', mark: ['the lit hall under the sign, the hole with the train over it', 13, 8, 36], cuts: [] }),
  leg('T2', 'station', 'Concourse', T + '03-concourse', [8, 5, 39], [56, 5, 39], 10, 5, { open: 'right: the canyon, after its second bend', mark: ['the stair up to the trains', 54, 6.5, 37], cuts: [[26, 0, 6, 4]] }),
  leg('T3', 'station', 'Stair to the trains', T + '10-roof-stair', [53, 5, 34], [53, 11, 20], 6, 4.4, { up: [[0, 5], [2, 5], [14, 11]], mark: ['daylight at its head', 53, 12.5, 18], cuts: [] }),
  leg('T4', 'station', 'The Platform', T + '01-platform, 02-train-arrives', [60, 11, 11.9], [18, 11, 11.9], 9.8, 5, { open: 'right: the train', mark: ['the mouth of the hole, full of day', 14, 13, 11], cuts: [[10, 0, 6, 5], [28, 0, 6, 5]] }),

  leg('K1', 'market', 'Gate Hall', K + '01-gate-hall, 10-from-the-train-stop', [-95, 5, 14], [-58, 5, 14], 12, 6, { mark: ['the great lantern, hung at the canyon’s bend', -1, 4, 13], cuts: [[23.5, 2.5, 6, 4]] }),
  leg('K2', 'market', 'The Ramp', K + '02-the-ramp, 09-delivery-chase', [-58, 5, 13], [-20, -2, 13], 10, 7.5, { open: 'left: the canyon', mark: ['the great lantern, hung at the canyon’s bend', -1, 4, 13], cuts: [[18, 1, 6, 4]] }),
  leg('K3', 'market', 'Food Deck', K + '03-food-deck, 04-open-middle', [-15, -2, 8], [-15, -2, 62], 10, 8, { pocket: 1, open: 'left: the canyon', mark: ['the back door and its green lamp', -15, 0.5, 63], cuts: [[14, -2, 5, 5], [34, -2, 5, 5]] }),
  leg('K4', 'market', 'Goldfish Steps', K + '07-goldfish-steps', [-20, -2, 56], [-60, 6, 56], 8, 7, { mark: ['the goldfish on its landing', -62, 9, 55], cuts: [[16, 0, 6, 4]] }),
  leg('K5', 'market', 'Cloth Way', K + '08-cloth-way', [-88, 5, 20], [-88, 0, 72], 8, 5, { up: [[0, 5], [30, 2], [35, 2], [52, 0]], mark: ['the gate at the head of the stair', -88, 2.5, 74], cuts: [[14, 0, 5, 5], [36, 0, 5, 5]] }),

  leg('E1', 'steps', 'Head of the Stairs', E + '01-head-of-stairs', [-96, 0, 82.5], [-66, 0, 82.5], 21, 10, { pocket: 1, sky: 10, mark: ['the slit of the great stair', -60, 0.5, 79], over: [[22, 7, 3, 'bridge with homes']], cuts: [[12, 0, 8, 6]] }),
  leg('E2', 'steps', 'Upper Flights', E + '02-barbers-landing', [-66, 0, 79], [-26, -10, 79], 10, 9, { sky: 7, up: [[0, 0], [16, -4.5], [24, -4.5], [40, -10]], mark: ['the lit front of the bridge house', -25, -3.5, 79], over: [[8, 8, 4, 'bridge with gunners'], [26, 8, 4, 'bridge with homes']], cuts: [[20, 0, 6, 4]] }),
  leg('E3', 'steps', 'Long Landing', E + '04-long-landing', [-26, -10, 70], [4, -10, 70], 16, 7, { pocket: 1, open: 'left: the canyon', mark: ['the cracked wall and its glass', 3, -8, 69], cuts: [[27, 0, 6, 5]] }),
  leg('E4', 'steps', 'Lower Flights', E + '05-rain-river, 08-look-back-up', [4, -10, 69], [44, -20, 69], 10, 9, { sky: 7, up: [[0, -10], [16, -14.5], [24, -14.5], [40, -20]], mark: ['the water tank on its legs', 60, -16.5, 69], over: [[10, 8, 4, 'bridge with gunners'], [30, 8, 4, 'bridge with homes']], cuts: [[20, 0, 6, 4]] }),
  leg('E5', 'steps', 'The Foot', E + '10-the-foot', [44, -20, 70], [64, -20, 70], 16, 9, { pocket: 1, open: 'left: the canyon', mark: ['the white tooth over the gate', 50, -15, 63], cuts: [[8, 2, 6, 5]] }),

  leg('W1', 'ward', 'Water Gate', W + '01-water-gate', [50, -20, 62], [50, -20, 12], 10, 6, { open: 'both, on the bridge over the canyon', mark: ['the lamp over the court', 50, -17, 11.5], cuts: [[3, 2, 5, 5], [20, 2, 4, 4]] }),
  leg('W2', 'ward', 'Dentist Row', W + '02-dentist-row', [42, -30, -10], [42, -30, -52], 8, 9, { mark: ['the white glass front of the surgery', 42, -27, -53], over: [[14, 5.5, 4, 'slab bridge with homes'], [30, 6.5, 3, 'slab bridge']], cuts: [[36, -2, 4, 4], [40, 2, 4, 4]] }),
  leg('W3', 'ward', 'Laundry Deck', W + '06-laundry-deck, 07-light-shaft-down', [38, -30, -14.5], [-22, -30, -14.5], 9, 7, { open: 'left: the canyon, from its first bend on', mark: ['the three red trunks', -24, -27, -14.5], cuts: [[2, -2.5, 4, 4, 'T-c'], [36, 2.5, 6, 4, 'S2']] }),

  leg('V1', 'vein', 'Pipe Gate', V + '01-pipe-gate, 03-trunk-shaft-down', [-22, -30, -14.5], [-62, -44, -14.5], 9, 7, { open: 'left: the canyon', mark: ['the red gate between two trunks', -64, -41, -14.5], cuts: [[23.5, 2.5, 6, 4]] }),
  leg('V2', 'vein', 'Warm Row', V + '04-warm-row, 02-trunk-shaft-up', [-66.5, -44, -19], [-66.5, -44, 20], 9, 7, { open: 'left: the canyon’s closed end', mark: ['the first red wheel', -66.5, -42, 19], cuts: [[36.5, 2.5, 5, 4]] }),
  leg('V3', 'vein', 'Valve Floor', V + '05-valve-floor', [-62, -44, 14], [-10, -44, 14], 12, 8.5, { open: 'left: the canyon', pocket: 1, mark: ['the bend, and the light in it', -2, -42, 16], cuts: [[10, 2, 8, 4]] }),
  leg('V4', 'vein', 'The Red Main', V + '06-on-the-pipe', [-10, -35, 53], [46, -35, 53], 6, 12, { open: 'both: it runs down the middle of the canyon', mark: ['the burst joint, steaming', 45, -34, 53], cuts: [[36, -1, 6, 4]] }),
  leg('V5', 'vein', 'Gauge Yard', V + '08-gauge-yard', [-10, -60, 53], [56, -60, 53], 22, 18, { pocket: 1, mark: ['the great gauge on the cracked wall', 55, -54, 52], cuts: [[3, -2, 6, 6], [6, 8, 6, 4]] }),
];

// ---- rooms and yards beside the main way. at: [x0, x1, z0, z1]; high: the level above its floor to drop or shoot from
const room = (kind, id, place, name, at, y, h, o = {}) => ({ kind, id, place, name, at, y, h, ...o });
export const ROOMS = [
  room('hall', 'S-hall', 'square', 'Noodle House', [-42, -10, -72, -48], 0, 10, { paint: S + '04-teahouse-gallery', high: 'the gallery, +5', fight: 'Dead Drop: two waves, out by the kitchen' }),
  room('camp', 'S-a', 'square', 'Underdeck', [-40, -14, -30, -10], -8, 6.5, { cuts: [[-28, -27, 8, 5, 'S2']], paint: S + '07-underdeck', high: 'crates and the duct, +3' }),
  room('camp', 'S-b', 'square', 'Goods Yard', [-92, -74, -56, -38], 0, 26, { sky: 1, cuts: [[-80, -52, 7, 6]], high: 'the loading deck, +4' }),
  room('camp', 'S-c', 'square', 'Pigeon Roofs', [-90, -72, -38, -22], 14, 20, { roof: 1, cuts: [[-81, -30, 14, 12]], high: 'the lofts, +3' }),
  room('elite', 'S-e', 'square', 'Lift Hall', [42, 60, -26, -8], 0, 8, { paint: S + '06-lift-hall', high: 'the lift truss, +5' }),
  room('yard', 'S-y', 'square', 'Clock Yard', [14, 34, -38, -20], 0, 8, { paint: S + '10-quiet-hour', high: 'the slab, +5' }),
  room('yard', 'S-k', 'square', 'Kite Pocket', [44, 62, -66, -50], 12, 30, { roof: 1, paint: S + '09-kite-ledge', high: 'the frame, +4', fight: 'Dead Drop: the last ambush' }),

  room('yard', 'S-temple', 'square', 'Temple roof', [-2, 10, -39, -20], 6, 14, { high: 'the bell gable, +3' }),
  room('yard', 'S-tea', 'square', 'The Second Latch', [-74, -62, -41, -37], 0, 3.9, { high: 'the tea chests, +1' }),
  room('yard', 'S-switch', 'square', 'Switch House', [-57, -40, -46, -24], -8, 7, { high: 'the breaker cage, +3.25' }),
  room('yard', 'S-relay', 'square', 'Feeder vault', [-78, -57, -37, -24], -8, 7, { high: 'the maintenance rack, +3.25' }),

  room('hall', 'T-hall', 'station', 'Tower Yard', [62, 92, 26, 54], 5, 30, { sky: 1, cuts: [[76, 40, 16, 12]], paint: T + '05-tower-yard', high: 'old car, +4; roof walk, +6', fight: 'Price on Your Arm: ground, stair, roof' }),
  room('camp', 'T-a', 'station', 'Freight Hall', [62, 80, 60, 78], 5, 8, { high: 'the crane rail, +4' }),
  room('camp', 'T-b', 'station', 'Inner Balconies', [64, 82, 10, 26], 16, 20, { cuts: [[73, 17, 8, 6]], paint: T + '04-inner-balconies', high: 'the upper ring, +4' }),
  room('camp', 'T-c', 'station', 'Car Shed', [22, 40, -8, 10], -7, 6, { high: 'the pit bridge, +3' }),
  room('elite', 'T-e', 'station', 'Signal Works', [98, 114, 30, 48], 5, 8, { high: 'the cable gallery, +4' }),

  room('hall', 'K-hall', 'market', 'The Open Middle', [-62, -34, 8, 36], -12, 8.5, { paint: K + '04-open-middle', high: 'the ring deck, +4.5', fight: 'Red Pole: Iron Han' }),
  room('camp', 'K-a', 'market', 'Car Deck', [-60, -42, 52, 70], -12, 7, { paint: K + '09-delivery-chase', high: 'the half deck, +3' }),
  room('camp', 'K-b', 'market', 'Chop Shop', [-86, -68, -14, 4], -4, 8, { cuts: [[-78, -5, 6, 5]], paint: K + '06-chop-shop', high: 'car hoists, +3' }),
  room('camp', 'K-c', 'market', 'Lantern Loft', [-56, -38, 22, 40], 14, 20, { roof: 1, cuts: [[-47, 31, 14, 12]], paint: K + '05-lantern-loft', high: 'the drying racks, +3' }),
  room('elite', 'K-e', 'market', 'Cold Store', [-108, -90, -14, 4], -4, 6.5, { high: 'the meat rails, +3' }),
  room('yard', 'K-y', 'market', 'Goldfish Landing', [-76, -60, 48, 62], 6, 6, { paint: K + '07-goldfish-steps', high: '' }),

  room('hall', 'E-hall', 'steps', 'Herbalists’ Court', [-22, 6, 88, 116], -10, 16, { sky: 1, cuts: [[-8, 102, 10, 6]], paint: E + '07-herbalists-court', high: 'three galleries, +4, +8', fight: 'Eighteen Floors Down: people to free' }),
  room('camp', 'E-a', 'steps', 'Bridge House', [-24, -6, 62, 86], -2, 5, { paint: E + '03-bridge-house', high: 'the house itself' }),
  room('camp', 'E-b', 'steps', 'Funicular Yard', [14, 32, 78, 96], -14.5, 8, { paint: E + '06-goods-funicular', high: 'the trolley way, +4' }),
  room('camp', 'E-c', 'steps', 'Rain Drains', [-60, -44, 90, 106], -5, 5.5, { high: 'the pipe bridge, +3' }),
  room('elite', 'E-e', 'steps', 'Tank Works', [68, 86, 62, 78], -20, 9, { paint: E + '10-the-foot', high: 'round the tank, +5' }),

  room('hall', 'W-hall', 'ward', 'The Surgery', [28, 56, -80, -52], -30, 9, { paint: W + '09-blackout', high: 'the glass gallery, +4.5', fight: 'The Surgeon: Red Mask in a power cut', cuts: [[32, -58, 4, 4], [44, -76, 4, 4], [53, -76, 4, 4]] }),
  room('yard', 'W-y', 'ward', 'Noodle Court', [26, 48, -10, 12], -30, 16, { paint: W + '03-noodle-court, 04-court-from-above', high: 'the Water Gate’s balcony, +10', cuts: [[36, -8, 4, 4, 'T-c']] }),
  room('camp', 'W-a', 'ward', 'Cut Flats', [0, 18, -44, -28], -30, 7, { paint: W + '05-cut-flats', high: 'the cut floor above, +3.5' }),
  room('camp', 'W-b', 'ward', 'Shared Kitchen', [-32, -14, -44, -28], -30, 7, { high: 'the store deck, +3.5' }),
  room('camp', 'W-c', 'ward', 'Over the Row', [56, 72, -40, -20], -20, 7, { paint: W + '08-light-shaft-up', high: 'water tanks, +3' }),
  room('elite', 'W-e', 'ward', 'Coffin Homes', [70, 86, -6, 10], -20, 7, { high: 'the upper bunks, +3' }),

  room('yard', 'W-archive', 'ward', 'Flood Archive', [4, 22, -80, -64], -30, 7, { high: 'the return crank, +3' }),
  room('yard', 'W-records', 'ward', 'Submerged records', [4, 22, -80, -64], -38, 7, { high: 'the floating files, +3' }),

  room('hall', 'V-hall', 'vein', 'Pipe Works', [-44, -16, 22, 50], -44, 13, { paint: V + '10-neon-hawk', high: 'two rings, +4 and +9', fight: 'Hawk: up through his crew' }),
  room('camp', 'V-a', 'vein', 'Condensers', [-72, -54, 34, 52], -44, 7, { paint: V + '07-repair-shop', high: 'the hot pipes, +3' }),
  room('camp', 'V-b', 'vein', 'Family Ledge', [-50, -34, -39, -23], -37, 6, { high: 'the bunks, +3' }),
  room('camp', 'V-c', 'vein', 'The Sump', [62, 78, 44, 61], -60, 8, { high: 'the sluice, +4' }),
  room('elite', 'V-e', 'vein', 'Boiler Room', [10, 28, 70, 88], -60, 9, { high: 'the boiler tops, +5' }),
];

// ---- everything else one walks on: doors, side stairs, platforms. a to b with a width, or a flat piece `at`
const way = (id, place, name, a, b, w, h = 4, o = {}) => ({ kind: 'way', id, place, name, a, b, w, h, ...o });
const flat = (id, place, name, at, y, h = 4, o = {}) => ({ kind: 'way', id, place, name, at, y, h, ...o });
/** a bridge deck across the canyon, with a hole in it [x0, x1, z0, z1]: four pieces round the hole */
const deck = (id, name, [x0, x1, z0, z1], y, hole) => (hole ? [[x0, hole[0], z0, z1], [hole[1], x1, z0, z1], [hole[0], hole[1], z0, hole[2]], [hole[0], hole[1], hole[3], z1]] : [[x0, x1, z0, z1]]).map((at, i) => flat(i ? `${id}${'abc'[i - 1]}` : id, 'bridges', name, at, y, 4, { span: id }));
export const WAYS = [
  // the Square
  way('s1', 'square', 'Red stair', [-20, 0, -40], [-10, 5, -40], 4, 4.8, { inside: 'S2' }),
  flat('s2', 'square', 'its head', [-10, -6, -42, -38], 5, 4, { inside: 'S2' }),
  flat('s3', 'square', 'Noodle house door', [-29, -23, -48, -42], 0, 4),
  flat('s4', 'square', 'Goods door', [-86, -80, -38, -33], 0, 4),
  flat('s5', 'square', 'Side door', [-74, -42, -54, -50], 0, 4),
  flat('s6', 'square', 'Kitchen', [-10, 3, -66, -54], 0, 4.5),
  way('s7', 'square', 'Kitchen stair', [3, 0, -64.3], [14, 6, -64.3], 3.4),
  flat('s18', 'square', 'its turn', [14, 18, -70, -62.6], 6, 4.5),
  way('s19', 'square', 'Kitchen stair, up', [14, 6, -68], [3, 12, -68], 3.2, 4.5),
  flat('s20', 'square', 'its head', [-1, 3, -70, -62], 12, 20, { roof: 1 }),
  way('s8', 'square', 'Kite stair', [54, 12, -50], [54, 0, -26], 5, 4.5),
  way('s10', 'square', 'Rim stair', [-48, 0, -8], [-33, -8, -8], 4, 5),
  flat('s12', 'square', 'its head', [-52, -48, -10, -6], 0),
  flat('s13', 'square', 'Train stop', [-46, -18, -20.6, -15.7], 11, 5, { stop: 1 }),
  way('s14', 'square', 'Stop stair', [-46, 11, -18], [-66, 0, -18], 4, 4, { inside: 'S2' }),
  flat('s15', 'square', 'its foot', [-70, -66, -24, -16], 0),
  flat('s16', 'square', 'Underdeck landing', [-33, -29, -10, -6], -8),
  way('s21', 'square', 'Counterweight stair', [-92, 0, -51], [-105, 7, -51], 4),
  flat('s22', 'square', 'Laundry landing', [-109, -105, -53, -42], 7),
  way('s23', 'square', 'Laundry stair', [-105, 7, -44], [-92, 14, -44], 4),
  flat('s24', 'square', 'Pigeon run', [-92, -86, -46, -38], 14),
  way('s25', 'square', 'Fuse cupboard stair', [-74, 0, -43], [-57, -8, -43], 4),
  flat('s26', 'square', 'Bell porch', [-2, 5, -48, -42], 5),
  way('s27', 'square', 'Bell stair', [3, 5, -42], [3, 6, -39], 4),
  way('s28', 'square', 'Serving stair', [-17, 0, -58], [-17, 5, -48], 3, 4, { inside: 'S-hall' }),
  // the Station
  flat('t1', 'station', 'Stair head', [50, 56, 16.8, 20], 11),
  flat('t3', 'station', 'Yard gate', [56, 62, 35, 43], 5, 4.6),
  flat('t5', 'station', 'Yard to Freight', [66, 72, 54, 60], 5),
  flat('t4', 'station', 'Back passage', [82, 86, 54, 70], 5),
  flat('t2', 'station', 'Back passage', [80, 82, 64, 70], 5),
  flat('t8', 'station', 'the platform’s end', [60, 64, 8, 14], 11),
  way('t6', 'station', 'Balcony stair', [62, 11, 14], [62, 16, 24], 4),
  flat('t7', 'station', 'its head', [60, 64, 24, 26], 16),
  way('t9', 'station', 'Shed stair', [20, 0, 14], [20, -7, 1], 4),
  flat('t11', 'station', 'its foot', [18, 22, -4, 1], -7),
  way('t12', 'station', 'Lift pit stair', [46, 0, -8], [46, -7, 5], 4),
  flat('t14', 'station', 'shed back door', [40, 48, 5, 9], -7),
  flat('t15', 'station', 'to the Signals', [92, 98, 34, 40], 5),
  flat('t17', 'station', 'Conductor’s office', [30, 37, 16.8, 22], 11, 3.5, { paint: T + '09-conductors-office' }),
  way('t16', 'station', 'Yard stair', [64, 5, 28], [76, 11, 28], 3, 4, { inside: 'T-hall' }),
  flat('t18', 'station', 'Signal balcony', [40, 60, 16, 20], 16, 6, { roof: 1 }),
  flat('t19', 'station', 'Signal stairs landing', [56, 60, 20, 26], 16),
  way('t23', 'station', 'Maintenance footbridge', [58, 11, 16.8], [58, 5, 35], 3.5, 4,
    { up: [[0, 11], [5.2, 11], [16.2, 5], [18.2, 5]] }),
  flat('t22', 'station', 'Ticket desk', [18, 22, 26, 34], 5),
  way('t20', 'station', 'West stair', [22, 5, 27.5], [34, 11, 27.5], 3),
  flat('t21', 'station', 'West landing', [34, 38, 22, 29], 11),
  // the Market
  flat('k1', 'market', 'Train stop', [-99.3, -95, -4, 24], 5, 5, { stop: 1 }),
  way('k2', 'market', 'Back door stair', [-12, -2, 8], [-12, -8, -3], 4),
  way('k3', 'market', 'The loud way', [-20, -2, 47], [-40, -12, 47], 5, 5, { up: [[0, -2], [7, -4], [20, -12]] }),
  flat('k4', 'market', 'its foot', [-46, -40, 36, 52], -12, 5),
  way('k5', 'market', 'The quiet way, over the cages', [-27, -8, -3.5], [-46, -12, -3.5], 3, 4),
  way('k6', 'market', 'Hoist stair', [-65, -4, -4], [-65, -12, 12], 3),
  flat('k6b', 'market', 'its head', [-68, -63, -8, -4], -4),
  flat('k6c', 'market', 'its foot', [-67, -62, 12, 17], -12),
  way('k7', 'market', 'Back lane', [-76, 0, -24], [-76, -4, -14], 5),
  flat('k9', 'market', 'Cold door', [-90, -86, -8, -4], -4),
  way('k11', 'market', 'Fishmongers’ stair', [-84, 2, 52.5], [-76, 6, 52.5], 5, 5),
  way('k10', 'market', 'Drain tunnel', [-42, -12, 66], [-26, -10, 66], 4),
  // the Steps
  flat('e1', 'steps', 'Train stop', [-99.3, -96, 62, 94], 0, 5, { stop: 1 }),
  way('e2', 'steps', 'Over the stair', [-66, 0, 86], [-24, -2, 86], 4, 4, { paint: E + '09-over-the-stair' }),
  flat('e4', 'steps', 'Court gate', [-14, -6, 78, 88], -10, 5),
  flat('e5', 'steps', 'Trolley gate', [21, 27, 74, 78], -14.5),
  way('e7', 'steps', 'Court back stair', [6, -10, 90], [14, -14.5, 90], 4),
  flat('e6', 'steps', 'Drain steps, head', [-76, -72, 93, 98], 0),
  way('e9', 'steps', 'Drain steps', [-72, 0, 95.5], [-60, -5, 95.5], 4),
  way('e8', 'steps', 'Drain mouth', [-44, -5, 100], [-22, -10, 100], 4),
  flat('e10', 'steps', 'Tank door', [64, 68, 66, 73], -20, 5),
  way('e11', 'steps', 'Herbalists’ stair', [-16, -10, 113], [0, -2, 113], 4, 5, { inside: 'E-hall' }),
  flat('e12', 'steps', 'Medicine gallery', [0, 6, 96, 116], -2, 7, { inside: 'E-hall' }),
  // the Ward
  way('w2', 'ward', 'Court stair', [53, -20, 12], [53, -30, -8], 4, 5, { up: [[0, -20], [16.5, -30], [20, -30]] }),
  flat('w3', 'ward', 'its foot', [48, 55, -12, -8], -30),
  flat('w9', 'ward', 'Tank lane', [55, 59, -20, 26], -20),
  flat('w12', 'ward', 'Coffin door', [59, 70, 0, 4], -20),
  way('w10', 'ward', 'Fire stair', [64, -20, -40], [64, -30, -60], 4),
  flat('w11', 'ward', 'its foot', [56, 66, -64, -60], -30),
  flat('w4', 'ward', 'Flats door', [5, 11, -28, -19], -30),
  flat('w7', 'ward', 'Kitchen door', [-21, -16, -28, -19], -30),
  flat('w8', 'ward', 'Through the flats', [-14, 0, -38, -34], -30),
  flat('w5', 'ward', 'Surgery back door', [12, 18, -58, -44], -30),
  flat('w5b', 'ward', 'Surgery back door', [18, 28, -58, -54], -30),
  flat('w19', 'ward', 'Court arcade', [48, 51, -8, 12], -30, 16),
  way('w20', 'ward', 'Noodle court stair', [29, -30, 10], [46, -20, 10], 4, 5, { inside: 'W-y' }),
  flat('w21', 'ward', 'Noodle house gallery', [46, 51, 8, 12], -20),
  flat('w13', 'ward', 'Archive entrance', [22, 28, -74, -68], -30),
  way('w14', 'ward', 'Records stair', [4, -30, -73], [-10, -38, -73], 4),
  flat('w15', 'ward', 'Floodgate landing', [-14, -10, -75, -64], -38),
  flat('w16', 'ward', 'Floodgate', [-10, 4, -68, -64], -38),
  flat('w17', 'ward', 'Pump room', [-22, -14, -70, -58], -38),
  way('w18', 'ward', 'Dry stair', [-20, -38, -58], [-20, -30, -44], 4),
  // the Vein
  flat('v1', 'vein', 'Works door', [-30, -23, 20, 22], -44, 5),
  flat('v18', 'vein', 'Works back door', [-54, -44, 38, 42], -44),
  flat('v14', 'vein', 'Condenser lane', [-71, -65, 20, 34], -44),
  way('v2', 'vein', 'Works stair', [-42, -44, 47.5], [-22, -35, 47.5], 4, 4, { inside: 'V-hall' }),
  flat('v3', 'vein', 'Upper ring', [-22, -16, 23, 50], -35, 3, { inside: 'V-hall' }),
  flat('v5', 'vein', 'on to the red main', [-16, -10, 46, 56], -35, 4),
  flat('v15', 'vein', 'Ledge door', [-44, -40, -23, -19], -37),
  way('v16', 'vein', 'Ledge stair', [-50, -37, -31], [-63, -44, -31], 4),
  flat('v17', 'vein', 'its foot', [-70, -63, -33, -19], -44),
  flat('v10', 'vein', 'Sump lane', [56, 62, 50, 55], -60),
  flat('v11', 'vein', 'Sump lane', [48, 72, 64, 68], -60),
  flat('v9', 'vein', 'Sump door', [68, 72, 61, 64], -60),
  flat('v13', 'vein', 'Boiler door', [16, 22, 64, 70], -60),
  flat('v19', 'vein', 'Repair landing', [-14, -10, 20, 22], -44),
  // the roofs, the second way round
  way('r1', 'roofs', 'Over the noodle house', [-8, 12, -58], [-72, 12, -58], 8, 30, { roof: 1 }),
  way('r2', 'roofs', 'up to the pigeons', [-70, 12, -54], [-70, 14, -38], 4, 30, { roof: 1 }),
  flat('r3', 'roofs', 'pigeon walk', [-72, -60, -38, -28], 14, 30, { roof: 1 }),
  way('r4', 'roofs', 'West roofs', [-68, 14, -28], [-68, 14, 34], 4, 30, { roof: 1 }),
  flat('r4b', 'roofs', 'to the loft', [-66, -56, 26, 34], 14, 30, { roof: 1 }),
  way('r5', 'roofs', 'South roofs', [-38, 14, 31], [-10, 14, 31], 5, 30, { roof: 1 }),
  way('r5b', 'roofs', 'Roof bridge over the canyon', [-10, 14, 31], [18, 14, 31], 4, 30, { roof: 1 }),
  way('r6', 'roofs', 'Down to the concourse', [18, 14, 31], [34, 5, 31], 4, 5),
  flat('r7', 'roofs', 'Concourse side door', [34, 38, 29, 34], 5),
  way('k12', 'market', 'Goldfish roof stair', [-67, 6, 48], [-67, 14, 34], 4, 5),
  flat('r8a', 'roofs', 'Kite gate', [62, 66, -56, -50], 12, 30, { roof: 1 }),
  way('r8', 'roofs', 'East roofs', [64, 12, -50], [64, 16, 10], 4, 30, { roof: 1 }),

  // the bridges over the canyon: no open drop of more than 25 m, and from each a way up in sight
  ...deck('a1', 'Car-park bridge', [-62, -46, -10, 8], -12, [-58, -53, -5, -1]),
  ...deck('a2', 'Cage bridge', [-46, -27, -10, 8], -20, [-38, -31, -4, 2]),
  ...deck('a3', 'Duct bridge', [-27, -10, -10, 8], -8, [-23, -18, -6, -2]),
  way('a4', 'bridges', 'Cage stair', [-46, -12, 6], [-32, -20, 6], 4),
  ...deck('a5', 'Gate bridge', [-62, -50, -10, 8], -36),
  ...deck('a6', 'Trunk bridge', [-50, -28, -10, 8], -40, [-39, -34, -4, 3]),
  way('a7', 'bridges', 'Gate steps', [-43, -40, -8], [-50, -36, -8], 4),
  flat('a9', 'bridges', 'Warm Row gate', [-75, -71, -17, -13], -44),
  way('a10', 'bridges', 'Warm Row stair', [-73, -44, -13], [-73, -36, 1], 4),
  flat('a11', 'bridges', 'Gate landing', [-75, -62, 1, 5], -36),
  ...deck('a8', 'Laundry bridge', [-28, -10, -10, 8], -30, [-23, -17, -2, 2]),
  flat('a12', 'bridges', 'Cage service balcony', [-38, -28, -6, 3], -30, 5, { district: 'ward' }),
  way('a13', 'bridges', 'Laundry return stair', [-27, -20, 7], [-10, -30, 7], 2, 4, { district: 'ward' }),
  way('a14', 'bridges', 'Car-park stair', [-46, -20, 1], [-60, -12, 1], 4, 4, { district: 'market' }),
  way('a15', 'bridges', 'Cage return stair', [-38, -30, -3], [-55, -20, -3], 4, 4, { district: 'ward' }),
  flat('a16', 'bridges', 'Cage escape', [-62, -55, -5, -1], -20, 4, { district: 'ward' }),
  way('a17', 'bridges', 'Garage fire stair', [-62, -20, -3], [-76, -12, -3], 4, 4, { district: 'ward' }),
  flat('a18', 'bridges', 'Garage stair landing', [-80, -76, -5, 16], -12, 4, { district: 'ward' }),
  flat('a19', 'bridges', 'Garage lane', [-76, -67, 12, 16], -12, 4, { district: 'ward' }),
  ...deck('b1', 'Bend bridge', [-10, 8, -10, 10], -14, [-3, 4, -6, -1]),
  way('b2', 'bridges', 'Bend steps', [-8.5, -8, -5], [-8.5, -14, 6], 3),
  flat('b2a', 'bridges', 'Duct return landing', [-10, -7, -9, -5], -8),
  ...deck('b3', 'Lantern bridge', [-10, 8, 10, 28], -20, [-4, 1, 15, 23]),
  way('b4', 'bridges', 'Lantern steps', [6.5, -14, 10], [6.5, -20, 21], 3),
  ...deck('c0', 'Drying deck', [-10, 8, 28, 62], -10, [-2, 4, 38, 48]),
  way('b5', 'bridges', 'Drying steps', [-8.5, -20, 10], [-8.5, -10, 28], 3, 4, { up: [[0, -20], [16.5, -10], [18, -10]] }),
  flat('c0e', 'bridges', 'Drying racks', [-7, 8, 25, 28], -10),
  way('c0f', 'bridges', 'Drying stair', [-10, -2, 32], [5, -10, 32], 2, 4, { up: [[0, -2], [13, -10], [15, -10]] }),
  way('c0g', 'bridges', 'South drying stair', [-10, -2, 58], [4, -10, 58], 2),
  ...deck('c1', 'Tank bridge', [8, 26, 44, 62], -16, [12, 20, 50, 58]),
  way('c2', 'bridges', 'Tank steps', [8, -10, 46], [19, -16, 46], 4),
  ...deck('c3', 'Tea bridge', [26, 44, 44, 62], -12),
  way('c4', 'bridges', 'Tea steps', [19, -16, 60], [26, -12, 60], 4),
  ...deck('c5', 'Water Gate bridge', [55, 60, 44, 62], -20),
  ...deck('c5a', 'Water Gate stalls', [44, 45, 44, 62], -20),
  way('c6', 'bridges', 'Tea house stair', [28, -12, 50], [42, -3.5, 50], 2, 5, { district: 'steps' }),
  flat('c7', 'bridges', 'Tea house landing', [42, 45, 48, 58], -3.5, 4, { district: 'steps' }),
  way('c8', 'bridges', 'Tea house stair, up', [42, -3.5, 56], [28, 5, 56], 4, 5, { district: 'steps' }),
  flat('c9', 'bridges', 'Concourse tea door', [24, 28, 44, 58], 5, 4, { district: 'steps' }),
  ...deck('d1', 'Trunk landing', [-10, 8, -10, 10], -30, [-3, 4, 0, 6]),
  ...deck('d2', 'Valve bridge', [-10, 8, 10, 34], -44),
  ...deck('d3', 'Main’s head', [-10, 8, 34, 62], -35, [-8, -2, 38, 47]),
  ...deck('d4', 'Sump bridge', [8, 24, 44, 62], -40, [13, 20, 50, 56]),
  way('d5', 'bridges', 'Sump steps', [8, -35, 60], [17, -40, 60], 4),
  flat('d6', 'bridges', 'Gauge service deck', [24, 45, 44, 50], -35),
  flat('d7', 'bridges', 'Gauge service deck', [24, 31, 56, 62], -35),
  flat('d8', 'bridges', 'Gauge service deck', [40, 45, 56, 62], -35),
  way('d9', 'bridges', 'Signal stair', [10, -35, 49], [21, -29, 49], 3),
  flat('d10', 'bridges', 'Pipe signal box', [21, 24, 46, 50], -29),
  flat('d11', 'bridges', 'Signal stair foot', [8, 10, 46, 50], -35),
  flat('d12', 'bridges', 'Valve gallery', [-10, 0, 10, 34], -30, 5, { district: 'ward' }),
  flat('d13', 'bridges', 'Lantern service bay', [0, 8, 15, 24], -30, 5, { district: 'ward' }),
  way('d14', 'bridges', 'Pressure stair', [6, -30, 24], [6, -35, 34], 4),
  flat('d15', 'bridges', 'Pipe signal balcony', [21, 24, 40, 46], -29),
  way('d16', 'bridges', 'Signal return stair', [24, -29, 42], [35, -35, 42], 4),
  flat('d17', 'bridges', 'Gauge service door', [35, 39, 40, 44], -35),
  flat('d18', 'bridges', 'Sump bypass', [8, 11, 62, 66], -40),
  way('d19', 'bridges', 'Sump return stair', [11, -40, 64], [24, -35, 64], 4),
  flat('d20', 'bridges', 'Sump bypass door', [24, 29, 62, 66], -35),
  way('d21', 'bridges', 'Water pressure stair', [43, -35, 44], [43, -20, 19], 4),
  flat('d22', 'bridges', 'Pressure stair landing', [41, 45, 15, 19], -20),
  way('v7', 'vein', 'Repair stair', [-12, -44, 22], [-12, -60, 50], 4, 5, { paint: V + '07-repair-shop' }),
  flat('v6', 'vein', 'its foot', [-14, -10, 50, 56], -60),
  // the canyon's floor
  flat('f1', 'vein', 'The dry channel', [-62, 8, -10, 8], -54, 5),
  way('f2', 'vein', 'The dry channel', [-1, -54, 8], [-1, -60, 42], 18, 5),
  way('f3', 'vein', 'Channel stair', [-44, -54, 6], [-62, -44, 6], 4),
  flat('f4', 'vein', 'Settling trough', [-62, -44, 4, 8], -60),
  way('f5', 'vein', 'Settling stair', [-62, -60, 6], [-73, -54, 6], 4),
  flat('f6', 'vein', 'Settling landing', [-77, -73, -4, 8], -54),
  flat('f7', 'vein', 'Return sluice', [-73, -62, -4, 4], -54),
  way('f8', 'vein', 'Flue stair', [-77, -54, 0], [-95, -44, 0], 4),
  flat('f9', 'vein', 'Flue landing', [-99, -95, -2, 12], -44),
  flat('f10', 'vein', 'Heating lane', [-95, -71, 8, 12], -44),
  way('f11', 'vein', 'East channel stair', [8, -54, 6], [25, -44, 6], 4),
  flat('f12', 'vein', 'Pipe landing', [25, 29, 4, 16], -44),
  flat('f13', 'vein', 'Pipe gallery', [8, 25, 12, 16], -44),
];

// Leave open stairwells in the decks. The end of each run meets a landing
// edge, with no duplicate slab inside the run. The Red Main occupies the
// centre of the bridge at the same level, so trim its footprint too.
function trim(span, run, a, b, c, d) {
  for (const v of WAYS.filter((piece) => piece.span === span || piece.id === span)) {
    const [x0, x1, z0, z1] = v.at;
    const p = Math.max(a, x0), q = Math.min(b, x1), s = Math.max(c, z0), t = Math.min(d, z1);
    if (p >= q || s >= t) continue;
    const pieces = [[x0, p, z0, z1], [q, x1, z0, z1], [p, q, z0, s], [p, q, t, z1]];
    const area = ([x0, x1, z0, z1]) => (x1 - x0) * (z1 - z0);
    const left = pieces.filter((at) => area(at) > 0).sort((a, b) => area(b) - area(a));
    if (!left.length) throw new Error(`${run} replaced all of ${v.id}`);
    v.at = left[0];
    left.slice(1).forEach((at, i) => WAYS.push({ ...v, id: `${v.id}-${run}-${i + 1}`, at }));
  }
}
for (const [span, run] of [
  ['a1', 'a14'], ['a2', 'a4'], ['a3', 'k2'], ['a6', 'a7'], ['b1', 'b2'],
  ['b3', 'b4'], ['b3', 'b5'], ['c1', 'c2'], ['c1', 'c4'],
  ['c0', 'c0f'], ['c0', 'c0g'], ['c3', 'c6'], ['a8', 'a13'], ['d3', 'V4'], ['d4', 'd5'], ['f1', 'f3'],
]) {
  const r = [...WAYS, ...LEGS].find((v) => v.id === run);
  const half = r.w / 2, x = r.a[0] === r.b[0] ? half : 0, z = x ? 0 : half;
  trim(span, run, Math.min(r.a[0], r.b[0]) - x, Math.max(r.a[0], r.b[0]) + x,
    Math.min(r.a[2], r.b[2]) - z, Math.max(r.a[2], r.b[2]) + z);
}
trim('a8', 'lookout', -17, -14, -10, -4);

/** ways that are not walked: a jump down, a hook up, the steam */
export const LEAPS = [
  ['hook', 'S2', 'S3', 'over the rail of the gallery, 5 m'], ['hook', 's6', 'S5', 'out of the kitchen on to the roof, 12 m'], ['drop', 'S-c', 'S-b', 'off the lofts into the yard, 14 m, by umbrella'],
  ['hook', 'T-hall', 'T-b', 'up the crane to the balconies, 11 m'], ['drop', 'K3', 'b3', 'over the rail on to the Lantern bridge, 18 m'], ['drop', 'E-a', 'E3', 'from the bridge house on to the landing, 8 m'], ['hook', 'E3', 'E-a', 'up to the guns, 8 m'],
  ['drop', 'W1', 'W-y', 'off the balcony over the red pot, 10 m, by umbrella'], ['drop', 'W-c', 'W2', 'into the row, 10 m'], ['drop', 'V4', 'V5', 'off the red main into the yard, 25 m, by umbrella'],
  ['steam', 'V5', 'V4', 'back up on the burst joint’s steam, 25 m, by umbrella'],
];

/** open air that nobody walks in [what, x0, x1, y0, y1, z0, z1] */
export const AIR = [['open edge of the Square stop', -46, -18, 11, 16, -17, -13], ['the mouth of the hole', 8, 18, 8, 17, -2, 17], ['over the stair', -66, -26, -1, 3, 82, 85], ['over the rail of the balconies', 64, 82, 16, 20, 25, 27], ['the front of the bridge house', -28, -23, -4, 3, 74, 84]];
/** houses left standing in the canyon over the streets: its broken roof [what, x0, x1, y0, y1, z0, z1] */
export const HOMES = [['homes on a bridge', -46, -38, 20, 30, -10, 8], ['homes on a bridge', -24, -18, 28, 36, -10, 8], ['homes on a bridge', -10, 8, 19, 27, 17, 24], ['homes on a bridge', 20, 27, 17, 25, 44, 62], ['homes on a bridge', 41, 47, 24, 32, 44, 62]];

/** the train: [x, rail top, z]; where it stops (the middle of its 28 m) */
export const RAIL = { line: [[90, 11, 5], [6, 11, 5], [-16, 11, -13.6], [-48, 11, -13.6], [-101, 5.6, -13.6], [-101, 5, -5], [-101, 5, 24], [-101, 0, 64], [-101, 0, 106]], stops: [['station', 40, 5], ['square', -32, -13.6], ['market', -101, 10], ['steps', -101, 80]], speed: 20, accel: 2.5, dwell: 9.8 };

/** The first of the three early looks at the upper city: Siu's Roof, level 3, a corner of Kite Village that the rest of it is
 *  shut off from. The hoist beside the kite scaffold carries players in both directions. */
WAYS.push(flat('q0', 'roofs', 'Kite scaffold landing', [62, 68, -59, -56], 12, 5, { roof: 1 }));
const FLIGHTS = 8, RISE = 68 / FLIGHTS;
for (let i = 0; i < FLIGHTS; i++) { const x = i % 2 ? 66.5 : 63.5, z = [-73, -59], [a, b] = i % 2 ? [z[0], z[1]] : [z[1], z[0]]; WAYS.push(way(`p${i + 1}`, 'roofs', i ? 'Kite scaffold' : 'Kite scaffold, foot', [x, 12 + i * RISE, a], [x, 12 + (i + 1) * RISE, b], 3, 5, { roof: 1 }), flat(`q${i + 1}`, 'roofs', 'its landing', i % 2 ? [62, 68, -59, -56] : [62, 68, -76, -73], 12 + (i + 1) * RISE, 5, { roof: 1 })); }
ROOMS.push(room('yard', 'P1', 'roofs', 'Siu’s Roof', [68, 88, -78, -54], 80, 15, { roof: 1, high: 'the kite frames, +4' }));
LEAPS.push(['hoist', 'S-k', 'P1', 'the kite hoist, 68 m, 12 s']);

/** what is bought, taken on and met: [place, what, name, x, y, z] */
export const SPOTS = [
  ['square', 'start', 'Covered Road', -104, 0, -28.5, 'spawn'],
  ['square', 'resident', 'Mei at her shutter', -89.5, 0, -32, 'mei'],
  ['square', 'activity', 'Counterweight rack', -89, 0, -41, 'rack'],
  ['square', 'signal', 'The radio over Mei’s shop', -88, 14, -32, 'radio'],
  ['square', 'shortcut', 'Drop ladder above the yard', -83, 14, -37, 'ladder'],
  ['square', 'puzzle', 'Fuse cupboard', -74.8, 0, -43, 'fuse'],
  ['square', 'dungeon', 'Switch House', -55, -8, -43, 'switch-house'],
  ['square', 'puzzle', 'Feeder rack', -73, -8, -33, 'feeder'],
  ['square', 'boss', 'Dimming Sun', -49, -8, -32, 'dimming-sun'],
  ['square', 'story', 'Qiao’s table', -26, 0, -58, 'qiao'],
  ['square', 'story', 'Kitchen door', -5, 0, -63, 'kitchen'],
  ['square', 'story', 'Clock Yard', 24, 0, -28, 'clock'],
  ['square', 'story', 'Kite ambush', 49, 12, -57, 'kite'],
  ['station', 'story', 'Through-Tower Station', 13, 0, 6, 'station'],
  ['station', 'resident', 'Pang on the platform', 46, 11, 11, 'pang'],
  ['station', 'activity', 'Dispatch switch', 72, 5, 44, 'dispatch'],
  ['market', 'story', 'Ling by the tanks', -15, -2, 51, 'ling'],
  ['market', 'boss', 'Iron Han', -48, -12, 21, 'han'],
  ['market', 'activity', 'Kite scales', -68, 6, 54, 'scales'],
  ['market', 'vista', 'Siu’s Roof', 78, 80, -65, 'siu'],
  ['steps', 'resident', 'Fei at the key bowl', -86, 0, 85.8, 'fei'],
  ['steps', 'chase', 'Freight chase start', -80, 0, 79, 'chase-1'],
  ['steps', 'chase', 'Over the barricade', -46, -4.5, 79, 'chase-2'],
  ['steps', 'chase', 'Bridge house door', -28, -9.3125, 76, 'chase-3'],
  ['steps', 'chase', 'Long landing', -20, -10, 70, 'chase-4'],
  ['steps', 'chase', 'Goods brake', 24, -14.5, 69, 'chase-5'],
  ['steps', 'chase', 'Bottom bridge', 49, -20, 69, 'chase-6'],
  ['ward', 'dungeon', 'Flood Archive', 18, -30, -71, 'flood-archive'],
  ['ward', 'puzzle', 'Return crank', 9, -38, -68, 'crank'],
  ['ward', 'story', 'Dr Fong’s clinic', 41.64, -30, -57.84, 'clinic'],
  ['ward', 'boss', 'Red Mask', 42, -30, -70, 'red-mask'],
  ['ward', 'activity', 'Battery relay', 44, -30, 5, 'battery'],
  ['vein', 'boss', 'Neon Hawk', -30, -44, 34, 'hawk'],
  ['vein', 'story', 'Burst joint', 42, -35, 53, 'joint'],
  ['vein', 'story', 'Ma at the gauges', 46, -60, 48, 'ma'],
  ['vein', 'activity', 'Return line', -46.8, -44, 16.5, 'return-line'],
  ['square', 'board', 'by the gate', -49, 0, -36], ['square', 'shop', 'Auntie Seven’s counter', -20, 5, -46], ['square', 'rare', 'the temple roof', 2, 6, -30], ['square', 'rare', 'the Underdeck’s duct', -37, -8, -27], ['square', 'rare', 'the kite frame', 58, 12, -62],
  ['station', 'board', 'by the ticket window', 16, 5, 36], ['station', 'shop', 'the repair stall', 16, 0, 2], ['station', 'rare', 'on the balcony above the train', 52, 16, 18], ['station', 'rare', 'the end of the back passage', 84, 5, 68],
  ['market', 'board', 'in the gate hall', -70, 5, 18], ['market', 'shop', 'the smith on the food deck', -18, -2, 30], ['market', 'rare', 'under the goldfish', -72, 6, 58], ['market', 'rare', 'the drain tunnel', -34, -11, 66], ['market', 'rare', 'the loft racks', -54, 14, 24],
  ['steps', 'board', 'at the head', -70, 0, 74], ['steps', 'shop', 'the barber’s landing', -46, -4.5, 82], ['steps', 'rare', 'the drains', -50, -5, 102], ['steps', 'rare', 'the top gallery of the court', 2, -2, 112],
  ['ward', 'board', 'at the Water Gate', 54, -20, 40], ['ward', 'shop', 'the noodle pot', 37, -30, 0], ['ward', 'rare', 'the tank lane', 57, -20, -10], ['ward', 'rare', 'the edge to the Vein', -20, -30, -17],
  ['vein', 'board', 'at the first wheel', -70, -44, 16], ['vein', 'shop', 'the repair stair', -13, -44, 18], ['vein', 'rare', 'the sluice', 75, -60, 48], ['vein', 'rare', 'the hot pipes', -69, -44, 48], ['vein', 'rare', 'the red main', 42, -35, 52],
];

/** what one sees along the canyon of where one was and where one goes: from [x, floor, z] to [x, y, z] */
export const VIEWS = [
  ['S2', 'the Market’s ramp across the canyon, and the great lantern at the bend', [-30, 0, -11.5], [-30, 0.5, 9.5]], ['S2', 'the great lantern at the bend', [-12, 0, -11.5], [-1, 4, 13]], ['S2', 'the hole in the tower, with the train in it', [-14, 0, -20], [17, 13, 6]], ['S2', 'the Cage bridge and the red trunks under it', [-38, 0, -10.3], [-37, -19, 7]],
  ['S4', 'Train Street, going up into the tower', [12, 0, -16], [13, 6, 33]], ['T1', 'the food deck, across and below', [9, 0, 10], [-12, -1, 24]], ['T2', 'the Water Gate on its bridge, 25 m down', [50, 5, 43.7], [50, -17, 55]], ['T2', 'the stairs, across the canyon', [12, 5, 43], [2, -8, 64]], ['T4', 'the roofs and foot bridges of the Square, through the hole', [24, 11, 10], [-4, 14, -10]],
  ['K2', 'the Square’s rail, across the canyon', [-36, 1, 9], [-30, 1, -11]], ['K3', 'Train Street, where one was', [-11, -2, 26], [9, 2, 14]], ['K3', 'the Drying deck and the Long Landing, where one goes', [-11, -2, 40], [-3, -9, 63]],
  ['E3', 'the concourse, where one was', [-4, -10, 63], [14, 7, 43]], ['E3', 'the Food Deck’s lights over one’s head', [-5, -10, 64], [-10.5, -1, 44]], ['E5', 'the Water Gate on its bridge', [50, -20, 68], [50, -17, 46]], ['W1', 'the stairs one came down', [47, -20, 46], [40, -14, 61]], ['W1', 'the red pot of the court', [46.5, -20, 13], [38, -28, 0]],
  ['W3', 'the dry channel and the Trunk bridge', [-15.5, -30, -10.25], [-20, -52, 3]], ['W3', 'the gate of the Vein', [-18, -30, -14.5], [-50, -38, -14.5]], ['V1', 'the Laundry bridge, where one was', [-36, -34.9, -11], [-26, -28.5, -8]], ['V3', 'the Valve floor’s way out: the bend', [-30, -44, 10], [-4, -42, 8]], ['V4', 'the Main’s head and the works it came from', [30, -35, 53], [-9, -33.5, 53]], ['V5', 'the burst joint, and the steam up to it', [20, -60, 48], [42, -36, 52]],
];

const shots = (dir, list) => list.map(([file, ...r]) => [dir + file, ...r]);
export const SHOTS = [
  ...shots(S, [
    ['01-covered-road', 'S1', [-104, 0, -27.5], [-3, 3, -29]],
    ['02-the-square', 'S2', [-46, 0, -24], [-1, 3, -28], 'the rail over the canyon runs down the whole right side; the temple stands straight ahead, not at one’s elbow'],
    ['03-temple-court', 'S4', [4, 0, -14.5], [41, 5, -15], 'a street of its own behind the temple, with the canyon open at the right'],
    ['04-teahouse-gallery', 'S3', [-44, 5, -45], [-3, 6.5, -45]],
    ['05-the-rim', 'S2', [-20, 0, -13], [-30, 0.5, 9.5], 'the ramp and a lit street opposite the rail across the canyon'],
    ['06-lift-hall', 'S-e', [48, 0, -17], [59, 4, -17], 'it is a hall inside the tower: no rail and no open air at the left'],
    ['07-underdeck', 'S-a', [-34, -8, -20], [-15, -6, -20], 'no ramp at its end: one comes by a stair and goes out on to the Duct bridge'],
    ['08-stair-to-roofs', 'S-e', [54, 0, -19], [54, 10.5, -44], 'the stair leaves the Lift Hall, 5 m wide and 12 m up; walls at both sides, the sky in its head'],
    ['09-kite-ledge', 'S5', [-2, 12, -58], [58, 16, -58], 'the drop to the Square is at the right hand; the scaffold to Siu’s Roof climbs the tower at its end'],
    ['10-quiet-hour', 'S2', [-10, 0, -30], [-45, 3, -26]],
  ]),
  ...shots(T, [
    ['01-platform', 'T4', [54, 11, 13], [16, 13, 11]],
    ['02-train-arrives', 'T4', [40, 11, 14], [20, 12.5, 6]],
    ['03-concourse', 'T2', [14, 5, 39], [54, 6.5, 37], 'the stair up to the trains goes off to the left at the end, not straight on'],
    ['04-inner-balconies', 'T-b', [73, 16, 21], [74, 12, 40], 'below the rail lies the Tower Yard with its old car, not a running line'],
    ['05-tower-yard', 'T-hall', [68, 5, 40], [89, 7, 40]],
    ['06-track-edge', 's13', [-40, 11, -17.5], [-21, 12.5, -14.5], 'look towards the waiting carriage through the open platform edge'],
    ['07-hole-from-below', 'T1', [13, 0, -6], [13, 8, 36]],
    ['08-on-the-train-roof', 'rail', [10, 14.2, 3], [-9, 14, -6]],
    ['09-conductors-office', 't17', [32.8, 11, 18.5], [30.8, 12.5, 17]],
    ['10-roof-stair', 'T3', [53, 5, 33.5], [53, 12.5, 20]],
  ]),
  ...shots(K, [
    ['01-gate-hall', 'K1', [-92, 5, 14], [-1, 4, 13]],
    ['02-the-ramp', 'K2', [-54, 4.3, 13], [-1, 4, 13], 'the ramp goes straight and down; the great lantern hangs in the canyon’s bend at its end'],
    ['03-food-deck', 'K3', [-15, -2, 14], [-15, 0.5, 63]],
    ['04-open-middle', 'K3', [-13, -2, 22], [-1, 4, 13]],
    ['05-lantern-loft', 'K-c', [-50, 14, 31], [-38.5, 17, 31]],
    ['06-chop-shop', 'K-b', [-76, -4, -5], [-85, -2, -5]],
    ['07-goldfish-steps', 'K4', [-22, -1.6, 56], [-62, 9, 55], 'shops on both sides: there is no open side here'],
    ['08-cloth-way', 'K5', [-88, 4.4, 26], [-88, 2.5, 74], 'a closed street between two rows of cloth, falling 5 m; no canal and no pipes at the right'],
    ['09-delivery-chase', 'k3', [-26, -3.7143, 47], [-44, -9, 47], 'the ramp is straight and goes down, 5 m wide'],
    ['10-from-the-train-stop', 'k1', [-96, 5, 12], [-60, 6.5, 14], 'one looks along the Gate Hall to the lantern, not into a round yard'],
  ]),
  ...shots(E, [
    ['01-head-of-stairs', 'E1', [-90, 0, 81], [-60, 0.5, 79]],
    ['02-barbers-landing', 'E2', [-44, -4.5, 80], [-25, -3.5, 79]],
    ['03-bridge-house', 'E2', [-44, -4.5, 78], [-24, -1.5, 79]],
    ['04-long-landing', 'E3', [-20, -10, 70], [3, -8, 69]],
    ['05-rain-river', 'E4', [8, -11.1, 69], [44, -17, 69]],
    ['06-goods-funicular', 'E-b', [26, -14.5, 90], [15, -11, 82]],
    ['07-herbalists-court', 'E-hall', [-8, -10, 94], [-8, -7, 114]],
    ['08-look-back-up', 'E5', [48, -20, 69], [6, -9, 69]],
    ['09-over-the-stair', 'e2', [-36, -1.4, 85.5], [-52, 0.5, 80]],
    ['10-the-foot', 'E5', [48, -20, 72], [50, -15, 63]],
  ]),
  ...shots(W, [
    ['01-water-gate', 'W1', [50, -20, 58], [50, -17, 11.5], 'it is a covered bridge with homes on it: the canyon lies at both hands'],
    ['02-dentist-row', 'W2', [42, -30, -12], [42, -27, -53]],
    ['03-noodle-court', 'W-y', [30, -30, 5], [44, -27, -6]],
    ['04-court-from-above', 'W1', [46.5, -20, 13], [38, -28, 0]],
    ['05-cut-flats', 'W-a', [12, -30, -36], [1, -27, -36]],
    ['06-laundry-deck', 'W3', [32, -30, -14.5], [-24, -27, -14.5]],
    ['07-light-shaft-down', 'a8b', [-20, -30, -2.2], [-20, -52, 2.5], 'one looks through the gap in the Laundry bridge on to the dry channel, 24 m down'],
    ['08-light-shaft-up', 'W-y', [34, -30, -2], [40, -16, 10]],
    ['09-blackout', 'W-hall', [42, -30, -59], [42, -27, -79]],
    ['10-edge-to-the-vein', 'W3', [-12, -30, -14], [-24, -27, -14.5], 'walking out of the Ward the canyon and its trunks are at the left hand, the tea stall at the right'],
  ]),
  ...shots(V, [
    ['01-pipe-gate', 'V1', [-26, -31.4, -14.5], [-64, -41, -14.5], 'the street goes down 14 m to the gate; one sees the gate from above, at its foot'],
    ['02-trunk-shaft-up', 'a6', [-45, -40, -1], [-36.5, -18, -1], 'the same without the rats, from the Trunk bridge, up through the gap in the Cage bridge'],
    ['03-trunk-shaft-down', 'a6b', [-37, -40, -4.4], [-37, -53, 2.5], 'from the Trunk bridge: the dry channel is 14 m down, not a bottomless shaft'],
    ['04-warm-row', 'V2', [-66.5, -44, -14], [-66.5, -42, 19], 'homes on both sides; the pipe runs overhead, and the canyon’s closed end is at the left'],
    ['05-valve-floor', 'V3', [-56, -44, 14], [-2, -42, 16]],
    ['06-on-the-pipe', 'V4', [-4, -35, 53], [45, -34, 53]],
    ['07-repair-shop', 'V-a', [-60, -44, 43], [-71, -41, 43]],
    ['08-gauge-yard', 'V5', [-4, -60, 53], [55, -54, 52]],
    ['09-rats-climbing', 'V4', [34, -35, 55.8], [34, -54, 62], 'out, with its quest; instead: the jump off the red main, the umbrella opening, the gauge yard 25 m below'],
    ['10-neon-hawk', 'V-hall', [-36, -44, 28], [-20, -39, 44]],
  ]),
];

/** the eight missions, as the places they go through (ids above); fights in seconds, talks in seconds */
export const MISSIONS = [
  ['Dead Drop', 'square', ['S1', 'S2', 's3', 'S-hall', 's6', 's7', 's19', 'S5', 'S-k', 's8', 'S-e', 'S-y'], { fights: [25, 80, 45], talk: 100 }],
  ['Price on Your Arm', 'station', ['S-y', 'S4', 'T1', 'T2', 't3', 'T-hall', 't3', 'T2', 'T3', 'T4'], { fights: [40, 120, 90], talk: 75, ride: ['station', 'market'] }],
  ['Red Pole', 'market', ['k1', 'K1', 'K2', 'K3', 'k3', 'k4', 'K-hall'], { fights: [40, 40, 150], talk: 70, other: [['quiet', ['K3', 'k2', 'a3', 'k5', 'a1', 'K-hall']]] }],
  ['Eighteen Floors Down', 'steps', ['K-hall', 'k4', 'K-a', 'k10', 'E3', 'E-hall', 'E3', 'E4', 'E5'], { fights: [45, 60, 60, 45], talk: 45 }],
  ['The Surgeon', 'ward', ['E5', 'W1', 'w2', 'W-y', 'W2', 'W-hall'], { fights: [40, 160], talk: 90 }],
  ['Hawk', 'vein', ['W-hall', 'W2', 'W3', 'V1', 'V2', 'V3', 'V-hall', 'v3', 'V4'], { fights: [45, 60, 170], talk: 45 }],
  ['The Engineer', 'vein', ['V4', 'V5'], { fights: [150], talk: 110, leap: 1 }],
  ['Forty Thousand', 'all', ['V5', 'v7', 'V3', 'V2', 'V1', 'W3', 'W-y', 'w2', 'W1', 'E5', 'E4', 'E3', 'E2', 'E1', 'K5', 'K1', 'K2', 'K3', 'k2', 'S-a', 's10', 'S2', 'S4', 'T1', 'T2', 'T3', 'T4'], { fights: [30, 30, 30, 30, 30, 60], talk: 60 }],
];

// ================================================================ the whole city: 31 places (project/archive/v2/MASTER-PLAN.md, section 3)
// The city's own axes point the same way; its middle is nought, heights are over the sea at its foot, and the Square's floor is at 250. The slice
// stands off the middle by FRAME.offset. Its six places are measured from their volumes above; the other 25 are volumes only: [x0, x1, floor, top,
// z0, z1]. Ground is the footprint of a place, as in the master plan.
export const START = 250, MARGIN = 0.8;
const place = (id, name, zh, kind, side, levels, box, landmark) => ({ id, name, zh, kind, side, levels, box, landmark });
export const CITY = [
  place('square', 'Dragon Gate Square', '龍門廣場', 'hub', 'start', [1, 2], null, 'the little temple between two towers'), place('station', 'Through-Tower Station', '穿樓站', 'set', 'start', [1, 2], null, 'the hole through the tower with the train in it'), place('market', 'West Market', '西市', 'hub', 'start', [2, 3], null, 'the great lantern, hung at the canyon’s bend'),
  place('steps', 'Eighteen Steps', '十八梯', 'set', 'below', [3, 4], null, 'the slit of the great stair'), place('ward', 'Taiping Ward', '太平坊', 'hub', 'below', [4, 5], null, 'the tooth, lit from inside'), place('vein', 'Dragon Vein', '龍脈', 'set', 'below', [5, 6], null, 'the great gauge, 8 m across'),
  place('pear-garden', 'Pear Garden', '梨園', 'set', 'below', [6, 7], [60, 160, 140, 182, 70, 160], 'a stage hung over a shaft that is shut'),
  place('throats-foot', 'Throat’s Foot', '龍喉底', 'set', 'below', [7, 7], [100, 200, 0, 45, 105, 200], 'the fallen nets and the train lamp'),
  place('temple-street', 'Temple Street', '廟街', 'hub', 'below', [7, 8], [-60, 50, 112, 170, 20, 110], 'incense coils, tips glowing'),
  place('sparrow-town', 'Sparrow Town', '雀城', 'hub', 'below', [8, 8], [70, 165, 125, 180, -60, 40], 'a thousand cages and mahjong lamps'),
  place('coffin-row', 'Coffin Row', '棺材街', 'hub', 'below', [8, 9], [165, 250, 115, 178, 60, 172], 'the nine-storey paper pagoda'),
  place('black-lotus', 'Black Lotus', '黑蓮', 'hub', 'below', [9, 9], [40, 152, 112, 172, 165, 250], 'the violet lotus, turning'),
  place('ghost-station', 'Ghost Station', '鬼站', 'hub', 'below', [9, 10], [-70, 40, 60, 108, -90, -5], 'the clock stopped at 9:40'),
  place('furnace-ward', 'Furnace Ward', '洪爐', 'set', 'below', [10, 10], [-190, -80, 45, 108, -20, 70], 'the Great Furnace, pouring'),
  place('pump-cathedral', 'Pump Cathedral', '泵殿', 'set', 'below', [10, 11], [150, 250, 50, 112, -25, 70], 'the 30 m flywheel'),
  place('pile-forest', 'Pile Forest', '樁林', 'set', 'below', [11, 11], [80, 185, 0, 45, -10, 85], 'piles as thick as houses'),
  place('fort-ward', 'Fort Ward', '寨城', 'hub', 'below', [11, 12], [-60, 65, 0, 45, 100, 185], 'the old fort’s gate tower'),
  place('hanging-wall', 'Hanging Wall', '掛壁村', 'set', 'above', [12, 13], [100, 200, 262, 340, 90, 185], 'the Golden Carp House on four cables'),
  place('cable-cross', 'Cable Cross', '纜城', 'hub', 'above', [13, 13], [-60, 50, 300, 342, -215, -125], 'the great wheel of the cables'),
  place('rooftop-town', 'Rooftop Town', '天台城', 'hub', 'above', [13, 14], [-235, -125, 302, 337, -75, 15], 'a forest of aerials'),
  place('water-tower-village', 'Water Tower Village', '水塔村', 'hub', 'above', [14, 14], [-250, -150, 340, 385, 40, 135], 'the painted 水 on the biggest tank'),
  place('rain-works', 'Rain Works', '雨廠', 'set', 'above', [14, 15], [130, 230, 345, 395, -30, 65], 'the cloud chamber, flashing'),
  place('kite-village', 'Kite Village', '風箏村', 'hub', 'above', [15, 15], [5, 110, 330, 380, -100, -5], 'hundreds of red kites'),
  place('sky-docks', 'Sky Docks', '天港', 'set', 'above', [15, 16], [-125, -10, 350, 395, 60, 145], 'cranes and landing craft'),
  place('tea-terraces', 'Tea Terraces', '茶台', 'set', 'above', [16, 16], [-115, -5, 350, 415, -125, -35], 'the ten-metre teacup'),
  place('studio-nine', 'Studio Nine', '九號片場', 'hub', 'above', [16, 17], [0, 110, 350, 395, 45, 135], 'a painted sky, lit from behind'),
  place('glass-market', 'Glass Market', '琉璃市', 'hub', 'above', [17, 17], [0, 130, 405, 440, -60, 15], 'a glass floor with the city under it'),
  place('visor-barracks', 'Visor Barracks', '面甲營', 'set', 'above', [17, 18], [140, 235, 405, 450, -75, 25], 'the drone rack, opening'),
  place('the-balance', 'The Balance', '天平', 'set', 'above', [18, 18], [-235, -135, 400, 455, -70, 25], 'the gold balance beam'),
  place('cloud-terrace', 'Cloud Terrace', '雲台', 'hub', 'above', [18, 19], [-200, -90, 400, 450, 60, 150], 'the glass teahouse and its banyan'),
  place('spire-foot', 'Spire Foot', '塔腳', 'set', 'above', [19, 20], [-50, 60, 450, 500, 30, 120], 'the Spire'),
];
/** each part's own canyons, courts and shafts [what, whose, x0, x1, bottom, top, z0, z1]: no two of them stand over each other, at any height */
export const COURTS = [
  ['the fall, shut until the story opens it; its way back is the hoist beside it', 'pear-garden', 136, 154, 45, 140, 130, 148],
  ['the court of incense', 'temple-street', 8, 32, 112, 170, 28, 62], ['the casting hall', 'furnace-ward', -165, -135, 45, 108, 0, 30], ['the lane under the walls', 'fort-ward', -30, 36, 0, 45, 128, 144], ['the cage gorge', 'sparrow-town', 90, 106, 125, 180, -50, 30], ['the lotus court', 'black-lotus', 70, 100, 112, 172, 195, 225],
  ['the cable gulf', 'cable-cross', -20, 12, 300, 342, -200, -145], ['the kite gorge', 'kite-village', 60, 76, 330, 380, -85, -25], ['the landing basin', 'sky-docks', -112, -78, 350, 395, 112, 138], ['the steps of tea', 'tea-terraces', -70, -30, 350, 415, -112, -80],
  ['the glass nave', 'glass-market', 112, 126, 405, 440, -50, 10], ['the beam’s well', 'the-balance', -200, -170, 400, 455, -60, -30], ['the Spire’s forecourt', 'spire-foot', 5, 40, 450, 500, 70, 105],
];
/** the three early looks at the upper city, each a corner shut off from the rest of its place: [name, level, whose, box, how one gets there and back] */
export const POCKETS = [
  ['Siu’s Roof', 3, 'kite-village', [8, 28, 330, 345, -33, -9], 'up and back by the kite hoist from the Kite Pocket'],
  ['Lu’s Teahouse', 7, 'tea-terraces', [-100, -60, 350, 367, -70, -35], 'up and down in the tea hoist, 88 m, from the roof over the noodle house'],
  ['The Valet Garden', 10, 'cloud-terrace', [-145, -105, 400, 415, 60, 90], 'up and down in the valets’ lift, 136 m, from the west roofs over the Market'],
];
/** who is joined to whom: [from, to, how]. The end points are worked out: where the two come nearest */
export const JOINS = [
  ['vein', 'pear-garden', 'stair'], ['vein', 'temple-street', 'stair'], ['pear-garden', 'throats-foot', 'fall'], ['throats-foot', 'pear-garden', 'hoist'], ['throats-foot', 'fort-ward', 'gate'], ['throats-foot', 'pile-forest', 'gate'], ['throats-foot', 'ghost-station', 'ladders'],
  ['pear-garden', 'sparrow-town', 'bridge'], ['pear-garden', 'temple-street', 'bridge'], ['pear-garden', 'black-lotus', 'bridge'], ['sparrow-town', 'coffin-row', 'stair'], ['black-lotus', 'coffin-row', 'bridge'], ['ghost-station', 'temple-street', 'stair'],
  ['furnace-ward', 'temple-street', 'hoist'], ['ghost-station', 'furnace-ward', 'tunnel'], ['furnace-ward', 'fort-ward', 'slag stair'], ['pump-cathedral', 'sparrow-town', 'stair'], ['pump-cathedral', 'pile-forest', 'stair'], ['fort-ward', 'pile-forest', 'gate'], ['black-lotus', 'fort-ward', 'stair'], ['coffin-row', 'pump-cathedral', 'stair'], ['ward', 'sparrow-town', 'stair'],
  ['steps', 'hanging-wall', 'canyon stair'], ['market', 'rooftop-town', 'roof stair'], ['square', 'cable-cross', 'cable car'], ['square', 'kite-village', 'scaffold'], ['hanging-wall', 'rain-works', 'cable car'], ['rooftop-town', 'water-tower-village', 'stair'], ['cable-cross', 'tea-terraces', 'stair'], ['cable-cross', 'kite-village', 'cable car'],
  ['water-tower-village', 'cloud-terrace', 'lift'], ['rooftop-town', 'the-balance', 'lift'], ['kite-village', 'rain-works', 'bridge'], ['sky-docks', 'water-tower-village', 'gangway'], ['sky-docks', 'tea-terraces', 'bridge'], ['sky-docks', 'studio-nine', 'bridge'], ['studio-nine', 'kite-village', 'gangway'], ['sky-docks', 'cloud-terrace', 'stair'], ['studio-nine', 'rain-works', 'bridge'], ['studio-nine', 'hanging-wall', 'cable car'], ['studio-nine', 'glass-market', 'stair'],
  ['rain-works', 'visor-barracks', 'stair'], ['glass-market', 'visor-barracks', 'bridge'], ['glass-market', 'the-balance', 'bridge'], ['the-balance', 'cloud-terrace', 'bridge'], ['glass-market', 'spire-foot', 'stair'], ['visor-barracks', 'spire-foot', 'guarded bridge'], ['the-balance', 'spire-foot', 'sky bridge'], ['tea-terraces', 'glass-market', 'stair'], ['cloud-terrace', 'spire-foot', 'sky bridge'],
];
/** from where in the slice one looks up at the upper city: [leg, x, floor, z] */
export const LOOK_UP = [['S2', -20, 0, -22], ['S4', 24, 0, -13], ['S-k', 54, 12, -60], ['T1', 10, 0, 8], ['T-hall', 80, 5, 40], ['K3', -12, -2, 24], ['K-c', -47, 14, 31], ['E1', -84, 0, 82], ['E2', -46, -4.5, 79], ['E-hall', -8, -10, 102], ['W1', 47, -20, 54], ['V5', 31, -60, 61]];
