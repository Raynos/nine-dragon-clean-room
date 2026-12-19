// The hand-built places that have people: each one's own list, as its layout exports it (places/<name>/plan.ts, LIFE). A
// place has to be in the city as well (ground/sunny.ts). Add a place here and it is lived in.
import { LIFE as square, roadY } from '../places/dragon-gate-square/plan';
import { LIFE as steps } from '../places/eighteen-steps/plan';
import { LIFE as vein } from '../places/dragon-vein/plan';
import { LIFE as ward } from '../places/taiping-ward/plan';
import { LIFE as station } from '../places/through-tower-station/plan';
import { LIFE as market } from '../places/west-market/plan';
import type { At, LifeSpot, LifeWay, PlaceLife, SpotWho } from './spots';

/**
 * People out on the balconies of the homes (the B and the P in a layout's walls): they wave to who comes by. Given the middle
 * of its slab, on top (`beside`: so far to their right of it, where a plant hangs in the middle). As it is dressed (look/modules.ts) the front stands 0.95 m out from the wall and the floor 0.16 higher.
 */
const N = Math.PI, E = Math.PI / 2, S = 0, W = -Math.PI / 2, OUT = 0.6 - 0.675, UP = 0.16;
const homes = (place: string, list: readonly (readonly [slab: At, facing: number, who: SpotWho])[], beside = 0): LifeSpot[] => list.map(([[x, y, z], facing, who], i) => ({ id: `${place}/home-${i}`, at: [x + Math.sin(facing) * OUT - Math.cos(facing) * beside, y + UP, z + Math.cos(facing) * OUT + Math.sin(facing) * beside], facing, doing: 'lean', who, dry: true }));

/** a loop for bicycles: x and z, the floor found by `y` */
const ride = (id: string, people: number, y: (x: number) => number, line: readonly (readonly [x: number, z: number])[]): LifeWay => ({
  id, who: 'bicycles', loop: true, people,
  points: line.flatMap(([x, z], i): At[] => { const [u, v] = line[(i + 1) % line.length], n = Math.max(1, Math.ceil(Math.hypot(u - x, v - z) / 7)); return Array.from({ length: n }, (_, k) => { const a = x + ((u - x) * k) / n; return [a, y(a), z + ((v - z) * k) / n]; }); }),
});

export const LIVES: readonly PlaceLife[] = [
  {
    ...square,
    lanes: [{ id: 'dragon-gate-square/freight', many: 8, stops: [5, 7], points: [[80, 268.5, -36], [90.5, 270, -20], [91, 269.5, 4], [88, 270, 22], [85.5, 270.6, 36], [81.6, 267.2, 45], [66, 268.5, 40], [49.6, 267.2, 45], [40, 268.5, 30], [38, 269, 2], [44, 269, -30], [62, 268.5, -40]] }],
    spots: [...square.spots, ...homes('dragon-gate-square', [
      [[91.2, 269.4, -49.33], S, 'granny'], [[16.3, 269.2, -49.33], S, 'girl'], [[14.5, 265.4, 49.33], N, 'auntie'], [[49.6, 265.4, 49.33], N, 'granny'], [[81.6, 265.4, 49.33], N, 'girl'],
      [[104.33, 265.7, -13.3], W, 'child'], [[104.33, 265.6, 15.3], W, 'auntie'], [[5.67, 265.5, 30.6], E, 'old man'],
    ])],
    round: [{ at: [100.8, 262, 14], r: 1.4 }, { at: [92.1, 262, -30], r: 0.45 }],
    // up the Covered Road and round the square, on the right; all of it found clear of everybody's spot (tests/town/square.test.ts)
    ways: [...square.ways, ride('dragon-gate-square/bikes', 4, (x) => (x > 105 ? roadY(x) : 262), [
      [100, 3.5], [140, 3.5], [184, 3.5], [188, 2], [188, -1.5], [184, -3.5], [140, -3.5], [112, -4.5], [100, -4.5], [97, -9], [93, -12.5], [89, -12.5], [85, -13.5], [81, -15.5], [73, -16], [65, -15.5], [57, -14], [49, -13], [46.5, -9], [48.5, -5],
      [49.5, -1], [49, 3], [47.5, 7], [50, 11], [52.5, 9], [56.5, 5.5], [60.5, 4.5], [68.5, 7], [72.5, 4.5], [76.5, 0.5], [84.5, -1.5], [88.5, 0], [92.5, 2.5], [96.5, 4],
    ])],
    // the wind is from the west and a little from the south: they stand over the square, and who comes up the road sees them over the temple
    kites: [
      { id: 'dragon-gate-square/kite-dragon', kind: 'dragon', hand: [4, 270.5, 33], up: [33, 290, 5] },
      { id: 'dragon-gate-square/kite-goldfish', kind: 'goldfish', hand: [22, 270.3, 51.4], up: [42, 286, 24], who: 'child' },
      { id: 'dragon-gate-square/kite-swallow', kind: 'swallow', hand: [46, 270.3, 51.4], up: [66, 289, 20], who: 'auntie' },
      { id: 'dragon-gate-square/kite-blue', kind: 'blue swallow', hand: [80, 270.3, 51.4], up: [95, 285, 33] },
      { id: 'dragon-gate-square/kite-diamond', kind: 'diamond', hand: [56, 263.3, 23], up: [70, 277, 13], who: 'child' },
    ],
    birds: [
      { id: 'dragon-gate-square/birds-gate', at: [97.5, 262, -0.6], wide: 2.3, many: 14 },
      { id: 'dragon-gate-square/birds-middle', at: [55.5, 262, 14], wide: 3, many: 16 },
      { id: 'dragon-gate-square/birds-temple', at: [45.4, 262, 0.4], wide: 1.7, many: 8 },
    ],
  },
  {
    ...station,
    lanes: [{ id: 'through-tower-station/freight', many: 4, points: [[16, 272.5, -152], [30, 273.5, -154], [44, 273, -149], [46, 272.5, -134], [40, 273, -125], [25, 273.5, -124], [14, 272.5, -135]] }],
    // Train Street, both sides, the first and second floors over the shops; and one over the forecourt
    spots: [...station.spots, ...homes('through-tower-station', [
      [[24.68, 266.2, -58.35], E, 'granny'], [[24.68, 269.7, -70.4], E, 'man'], [[24.68, 266.2, -83], E, 'girl'], [[24.68, 269.7, -99.8], E, 'auntie'], [[24.68, 266.2, -111.4], E, 'man'],
      [[37.33, 266.2, -99.4], W, 'granny'], [[37.33, 269.7, -112.7], W, 'girl'], [[49.13, 269, -138.4], W, 'auntie'],
    ])],
    // down Train Street and round its forecourt
    ways: [...station.ways, ride('through-tower-station/bikes', 3, () => 262, [[33.5, -46], [33.5, -58], [34, -62], [34, -114], [34.5, -118], [36, -122], [36, -126], [32, -129.5], [28.5, -127], [26.5, -123], [27.5, -117], [28.5, -111], [28, -99], [28, -55], [28.5, -47], [30, -43]])],
    birds: [{ id: 'through-tower-station/birds-court', at: [41, 262, -138], wide: 2.4, many: 12 }],
  },
  {
    ...market,
    lanes: [{ id: 'west-market/freight', many: 6, points: [[-212, 274, 49], [-200, 274, 47.5], [-186, 274, 47.5], [-172, 273.6, 49], [-167, 273, 58], [-170, 272.5, 72], [-186, 272, 77], [-204, 272.5, 75], [-213, 273, 61]] }],
    spots: [...market.spots, ...homes('west-market', [
      // over the street, over Cloth Way, over the terrace, and over the Arcade where it runs in
      [[-216.11, 265.4, 83.33], N, 'auntie'], [[-202.43, 265.4, 83.33], N, 'child'], [[-180.92, 265.4, 83.33], N, 'granny'], [[-168, 265.4, 83.33], N, 'girl'], [[-149.28, 265.4, 83.33], N, 'auntie'],
      [[-204.04, 265.4, 8.68], S, 'girl'], [[-191.44, 265.4, 8.68], S, 'old man'], [[-158.29, 277.5, 8.68], S, 'granny'], [[-144.07, 277.5, 8.68], S, 'child'],
      [[-162.68, 265.83, 23.94], W, 'auntie'], [[-162.68, 269.67, 13.71], W, 'man'], [[-147.76, 269.67, 50.67], S, 'granny'],
    ]),
    // who has come to the platform to meet somebody, and has a wave for everybody; near enough together for an upright phone
    ...([[-150.4, 31.5, 'granny'], [-149.7, 30.8, 'child'], [-150.6, 35.2, 'auntie'], [-149.9, 36, 'girl']] as const).map(([x, z, who], i): LifeSpot => ({ id: `west-market/meet-${i}`, at: [x, 274, z], facing: E, doing: 'stand', group: i < 2 ? 'meet-a' : 'meet-b', who, always: true, greets: true }))],
    round: [{ at: [-184, 262, 76.5], r: 1.1 }, { at: [-214, 262, 76.8], r: 0.75 }, { at: [-177, 262, 60.5], r: 0.75 }],
    // round the ramp, inside the strollers' way
    ways: [...market.ways, ride('west-market/bikes', 4, () => 262, [
      [-167, 62.5], [-170, 65], [-174.5, 65.8], [-190, 66], [-193, 67.5], [-210, 67.5], [-214, 65.5], [-216, 60], [-216, 53.5], [-217.5, 47], [-218.3, 39], [-217.5, 32], [-217.5, 25], [-214, 21.6], [-208.5, 19.6], [-205.5, 16.4], [-199, 15], [-188, 14.1],
      [-183.5, 16], [-180.5, 16.4], [-177, 14.2], [-170, 14], [-166.7, 15.6], [-165.4, 22], [-165.8, 32], [-165.6, 40], [-166, 46], [-166, 59],
    ])],
    kites: [
      { id: 'west-market/kite-swallow', kind: 'swallow', hand: [-206, 270.3, 85.2], up: [-187, 288, 62] },
      { id: 'west-market/kite-dragon', kind: 'dragon', hand: [-181, 270.3, 85.2], up: [-160, 291, 58], who: 'girl' },
      { id: 'west-market/kite-blue', kind: 'blue swallow', hand: [-200, 270.3, 5], up: [-181, 287, 17], who: 'auntie' },
      { id: 'west-market/kite-diamond', kind: 'diamond', hand: [-193.5, 263.3, 38], up: [-186.5, 281, 33], who: 'child' },
      { id: 'west-market/kite-terrace', kind: 'swallow', hand: [-154.6, 275.3, 17.6], up: [-140, 293, 1], who: 'child' },
    ],
    birds: [
      { id: 'west-market/birds-middle', at: [-197, 262, 40.8], wide: 2.3, many: 14 },
      { id: 'west-market/birds-terrace', at: [-158.4, 274, 14], wide: 1.8, many: 9 },
    ],
  },
  {
    ...steps,
    lanes: [{ id: 'eighteen-steps/freight', many: 8, points: [[-46, 275, 222], [-46, 268, 200], [-47, 258, 178], [-46, 248, 158], [-45, 243, 138], [-42.5, 239, 125], [-38.5, 242.5, 126], [-38, 250, 142], [-40, 258, 162], [-43, 264.5, 184], [-42, 272, 206], [-42, 278, 220]] }],
    // at the head, over each landing's bay, at the foot, and two on the stair itself
    spots: [...steps.spots, ...homes('eighteen-steps', [
      [[-31.81, 253.16, 209.32], N, 'auntie'], [[-31.63, 244.76, 182.82], N, 'granny'], [[-31.8, 243.95, 178.68], S, 'man'], [[-25.68, 236.4, 159.2], W, 'girl'], [[-31.82, 235.16, 162.32], N, 'old man'],
      [[-31.59, 225.56, 137.82], N, 'auntie'], [[-31.83, 216.16, 118.83], N, 'granny'], [[-33.67, 236.31, 147.63], W, 'man'], [[-33.67, 248.43, 170.99], W, 'girl'],
    ])],
    round: [{ at: [-48, 265, 241.9], r: 0.75 }, { at: [-35, 220, 133.45], r: 1.2 }, { at: [-33.5, 240, 183], r: 1.4 }],
    // between who goes up and who goes down
    kites: [{ id: 'eighteen-steps/kite-swallow', kind: 'swallow', hand: [-46.2, 250.3, 207.4], up: [-38, 274, 186], who: 'child' }],
    birds: [{ id: 'eighteen-steps/birds-long', at: [-40, 230, 157.6], wide: 1.6, many: 9 }],
  },
  {
    ...ward,
    lanes: [{ id: 'taiping-ward/freight', many: 6, stops: [3], points: [[-108, 202.5, 70], [-97, 202, 62], [-84, 204.5, 60.5], [-77.9, 206.3, 54.6], [-66, 205, 58.5], [-54, 203, 66], [-53, 202, 78], [-62, 202, 88], [-82, 202, 90], [-102, 202, 84]] }],
    // round the court, low enough to be seen from it; over the stair, over the arcade's roof, and two on the chalk street
    spots: [...ward.spots, ...homes('taiping-ward', [
      [[-84.7, 211.64, 50.67], S, 'man'], [[-64, 211.64, 50.67], S, 'auntie'], [[-77.87, 204.55, 50.67], S, 'granny'], [[-53.64, 204.62, 48.67], S, 'girl'],
      [[-36.67, 204.62, 64.52], W, 'girl'], [[-36.67, 211.69, 84.9], W, 'old man'], [[-117.33, 211.69, 73.72], E, 'auntie'], [[-117.33, 211.69, 89.11], E, 'child'],
      [[-78.78, 204.5, 103.33], N, 'auntie'], [[-86.75, 204.5, 103.33], N, 'child'], [[-95.24, 211.5, 103.33], N, 'man'],
      [[-108.67, 201, 36.61], W, 'girl'], [[-117.33, 197.6, 44.05], E, 'granny'],
    ], 0.6)],
    // before the noodle tables, and those of the loft
    birds: [{ id: 'taiping-ward/birds-court', at: [-93, 194, 74.5], wide: 1.8, many: 11 }, { id: 'taiping-ward/birds-loft', at: [-76, 201, 54], wide: 1.5, many: 8 }],
    // (the bench where they wait at the tooth-puller's: round its end, not over it)
    round: [{ at: [-116.3, 194, 88.5], r: 1.25 }],
  },
  {
    ...vein,
    lanes: [
      { id: 'dragon-vein/freight-well', many: 6, stops: [3], points: [[-170, 197, 0], [-169, 209, -2], [-169, 223, 0], [-165.2, 240.6, -2.7], [-169, 250, 0], [-176, 257, -1], [-182, 250, 0], [-182.4, 236, -1], [-182, 222, 0], [-182, 208, 0], [-177, 197, 2]] },
      { id: 'dragon-vein/freight-yard', many: 3, points: [[-127, 208, -21], [-118, 209, -23], [-111.5, 208, -16], [-114, 207, -6], [-124, 208, -5.5], [-128.5, 208, -13]] },
    ],
    spots: [
      ...vein.spots,
      // over Trunk Street, over the foot of the Well and its stair, and round the yard
      ...homes('dragon-vein', [
        [[-138.36, 197.5, -8.68], N, 'girl'], [[-158.27, 190.5, -8.68], N, 'child'], [[-144.27, 199.9, -8.68], N, 'granny'], [[-160.68, 194, 1.03], W, 'auntie'], [[-189.32, 209.13, 1.55], E, 'old man'],
        [[-171.91, 224.13, -19.32], S, 'auntie'], [[-160.68, 239.44, -2.72], W, 'girl'], [[-106.67, 204.5, -0.48], W, 'auntie'], [[-107.75, 197.5, -29.32], S, 'man'], [[-135.32, 197.5, 2.65], E, 'child'],
      ], 0.6),
      // on a stool by her door and who stops there; two at the rail of the pipe's top; who warms himself at the steam; the last corner's lamp seller
      { id: 'dragon-vein/door', at: [-143, 187, -18.8], facing: S, doing: 'sit', on: 'stool', group: 'door', who: 'granny', always: true }, { id: 'dragon-vein/door-by', at: [-143.5, 187, -17.5], facing: 2.8, doing: 'talk', group: 'door', who: 'man' },
      { id: 'dragon-vein/rail-1', at: [-146, 199.9, -22.55], facing: S, doing: 'lean', group: 'rail', who: 'man' }, { id: 'dragon-vein/rail-2', at: [-144.9, 199.9, -22.55], facing: S, doing: 'lean', group: 'rail', who: 'girl' },
      { id: 'dragon-vein/warm-1', at: [-168.3, 187, 3.4], facing: -2.1, doing: 'talk', group: 'steam', who: 'man' }, { id: 'dragon-vein/warm-2', at: [-168.9, 187, 4.4], facing: -2.5, doing: 'talk', group: 'steam', who: 'auntie' },
      { id: 'dragon-vein/lamps', at: [-189.1, 242, 6.1], facing: E, doing: 'sit', on: 'stool', group: 'lamps', who: 'old man', always: true },
    ],
    // round and round the steam
    ways: [...vein.ways, { id: 'dragon-vein/round-steam', loop: true, who: 'children', people: 3, points: [[-169, 187, -4], [-168.6, 187, 1], [-172, 187, 4.4], [-177, 187, 4.4], [-180.6, 187, 0.5], [-180, 187, -4.5], [-175, 187, -6.6]] }],
    birds: [{ id: 'dragon-vein/birds-yard', at: [-119.4, 187, -5], wide: 1.6, many: 9 }],
    round: [{ at: [-164, 187, -21.4], r: 0.9 }, { at: [-154.6, 187, -9], r: 0.9 }],
  },
];
