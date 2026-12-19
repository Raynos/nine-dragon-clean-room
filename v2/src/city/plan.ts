/**
 * The plan of Nine Dragon City: docs/v2/DISTRICTS.md as exact geometry.
 *
 * NORTH IS -Z, east is +X, up is +Y, in metres, in a 500 m cube: x and z from
 * -250 to 250, y from 0 to 500. Data lives beside this file: strata/*.ts (the
 * 24 Districts), wells.ts, links.ts, rides.ts. Anything inside the cube that
 * is not a Well, a street, a view cut or open sky is solid Mass.
 */
import { M } from '../metrics';
import { wellAt } from './geom';
import { box, drum, end } from './make';
import { overlooks } from './overlooks';
import { LINKS, CONNECTIONS } from './links';
import { RIDES } from './rides';
import { gapFor } from './open';
import { BACK } from './strata/back-lanes';
import { FLOOR } from './strata/floor';
import { HEIGHTS, SPIRE_TIP } from './strata/heights';
import { MAZE } from './strata/maze';
import { METRO } from './strata/metro';
import { OLD_STREETS } from './strata/old-streets';
import { ROADS } from './strata/roads';
import { ROOFS } from './strata/roofs';
import { FACES, SKIES } from './skies';
import { WELLS } from './wells';
import type {
  AnchorVolume, ChaseLeg, CityPlan, CityState, Fall, LinkEnd, Net, Stratum, ViewCut,
} from './types';

export const STRATA: readonly Stratum[] = [
  { id: 'floor', name: 'Floor', y0: 0, y1: 40, undercity: true },
  { id: 'metro', name: 'Metro', y0: 40, y1: 110, undercity: true },
  { id: 'old-streets', name: 'Old Streets', y0: 110, y1: 180, undercity: false },
  { id: 'maze', name: 'Maze', y0: 180, y1: 250, undercity: false },
  { id: 'roads', name: 'Roads', y0: 250, y1: 320, undercity: false },
  { id: 'roofs', name: 'Roofs', y0: 320, y1: 400, undercity: false },
  { id: 'heights', name: 'Heights', y0: 400, y1: 500, undercity: false },
];

/** The story's five states of the Throat, in order. Weather is calm in all. */
export const STORY = {
  /** To level 7: the nets are up. */
  netsUp: { netsCut: false, fansOn: true, fortCleared: false, liftRuns: true, trainRuns: false, lanternUpdraft: true, craneGlide: true },
  /** Level 7 to 11: the nets have fallen on the fans. */
  fallen: { netsCut: true, fansOn: false, fortCleared: false, liftRuns: true, trainRuns: false, lanternUpdraft: true, craneGlide: true },
  /** Level 11 to 12: the bowl is cleared, the 9:40 runs. */
  returned: { netsCut: true, fansOn: true, fortCleared: false, liftRuns: true, trainRuns: true, lanternUpdraft: true, craneGlide: true },
  /** The fort is done: lift and fans are dead until the hero walks up to the square. */
  fortDone: { netsCut: true, fansOn: false, fortCleared: true, liftRuns: false, trainRuns: true, lanternUpdraft: true, craneGlide: true },
  /** Dragon Gate Square reached on foot: everything runs, for good. */
  climbedOut: { netsCut: true, fansOn: true, fortCleared: true, liftRuns: true, trainRuns: true, lanternUpdraft: true, craneGlide: true },
} as const satisfies Record<string, CityState>;

const THROAT = WELLS[0];
const net = (y: number, exit: LinkEnd): Net => ({ id: `net-${y}`, y, poly: wellAt(THROAT, y)!, exit });

const NETS: readonly Net[] = [
  net(325, end('kite-village/kite-ring', [35, 337, -69])),
  net(245, end('dragon-gate-square/square', [50, 260, -47])),
  net(185, end('pear-garden/net-walk', [36, 190.5, -66])),
  net(115, end('sparrow-town/net-walk', [32, 126.5, -56])),
  net(45, end('throats-foot/ledge', [26, 45, -60])),
];

const cut = (id: string, from: string, a: ViewCut['a'], b: ViewCut['b'], target = SPIRE_TIP, half = 5): ViewCut => ({
  id, from, half, target, a: [a[0], a[1] + M.pivotTall, a[2]], b: [b[0], b[1] + M.pivotTall, b[2]],
});

const VIEW_CUTS: readonly ViewCut[] = [
  cut('square-west', 'dragon-gate-square/square', [30, 260, -8], [30, 260, 14]),
  cut('square-middle', 'dragon-gate-square/square', [46, 260, -10], [46, 260, 12]),
  cut('square-south', 'dragon-gate-square/square', [26, 260, 12], [92, 260, 12]),
  cut('north-road', 'through-tower-station/north-road', [0, 250, -249], [2.4, 250.8, -242]),
  cut('west-road', 'west-market/gate-road', [-249, 250, 0], [-206, 254, -12]),
  cut('south-road', 'eighteen-steps/south-road', [0, 250, 249], [0, 251, 237]),
  cut('canyon-floor', 'hanging-wall/low-lanes', [73, 201, 113], [98, 201, 111.4]),
  cut('canyon-rim-west', 'hanging-wall/rim-walk', [74, 247, 130], [98, 254, 128]),
  cut('canyon-rim-east', 'hanging-wall/rim-walk', [158, 262, 128], [184, 265.7, 131.7]),
  // The broken walls the old fort is seen through, on the way out of Throat's Foot.
  cut('crack-ledge', 'throats-foot/ledge', [20, 45, -46], [23, 45, -53], [12, 24, 43], 4),
  cut('crack-tunnel', 'throats-foot/tunnel', [76, 14, -12], [66, 14.5, -16.8], [18, 22, 46], 3),
];

const CHASE: readonly ChaseLeg[] = [
  { id: 'bowl', name: 'The bowl', uses: 'sprint', path: [[34, 1, -40], [50, 1, -56], [66, 1, -64]], jade: [1] },
  { id: 'car', name: 'The car', uses: 'hooks', path: [[66, 1, -64], [72, 6, -70], [80, 15, -78], [82, 15, -92]], jade: [2] },
  { id: 'gallery', name: 'Pipe gallery', uses: 'street', path: [[82, 15, -92], [58, 20, -98], [32, 25, -92]], jade: [1] },
  { id: 'shutter', name: 'The shutter', uses: 'street', path: [[32, 25, -92], [16, 25, -78]], jade: [0] },
  { id: 'wall', name: 'The wall', uses: 'hooks', path: [[16, 25, -78], [19, 35.5, -73], [22, 45, -66]], jade: [0, 1] },
];

const landsIn = end;
const FALLS: readonly Fall[] = [
  { id: 'throat-nets-325', well: 'throat', when: { netsCut: false }, from: [61, 438, -75], lands: NETS[0].exit, waysUp: ['kite-village/kite-ring'] },
  { id: 'throat-nets-245', well: 'throat', when: { netsCut: false }, from: [56, 300, -66], lands: NETS[1].exit, waysUp: ['dragon-gate-square/rim-balcony'] },
  { id: 'throat-nets-185', well: 'throat', when: { netsCut: false }, from: [56, 240, -66], lands: NETS[2].exit, waysUp: ['pear-garden/costume-lane'] },
  { id: 'throat-nets-115', well: 'throat', when: { netsCut: false }, from: [52, 180, -62], lands: NETS[3].exit, waysUp: ['sparrow-town/tile-helix'] },
  { id: 'throat-grate-45', well: 'throat', when: { netsCut: false }, from: [51, 110, -57], lands: NETS[4].exit, waysUp: ['foot-ghost-ladders'] },
  { id: 'throat-hostile', well: 'throat', when: STORY.fallen, from: [61, 438, -75], lands: landsIn('throats-foot/bowl', [46, 1, -52]), waysUp: ['foot-chain-ladders', 'foot-ghost-ladders', 'exit-c'] },
  { id: 'throat-returned', well: 'throat', when: STORY.returned, from: [61, 438, -75], lands: landsIn('throats-foot/bowl', [46, 1, -52]), waysUp: ['foot-chain-ladders', 'foot-ghost-ladders', 'exit-c', 'foot-ghost-rise', 'throat-lift:throats-foot:ghost-station'] },
  { id: 'throat-fort-done', well: 'throat', when: STORY.fortDone, from: [61, 438, -75], lands: landsIn('throats-foot/bowl', [46, 1, -52]), waysUp: ['foot-chain-ladders', 'foot-ghost-ladders', 'exit-c'] },
  { id: 'throat-open', well: 'throat', when: STORY.climbedOut, from: [61, 438, -75], lands: landsIn('throats-foot/bowl', [46, 1, -52]), waysUp: ['foot-chain-ladders', 'foot-ghost-ladders', 'exit-c', 'foot-ghost-rise', 'throat-lift:throats-foot:ghost-station'] },
  { id: 'engine', well: 'engine-well', when: {}, from: [55, 75, 138], lands: landsIn('fort-ward/engine-foot', [55, 5, 137]), waysUp: ['engine-pistons', 'engine-steam', 'engine-stairs'] },
  { id: 'coffin', well: 'coffin-well', when: {}, from: [155, 170, 187], lands: landsIn('pump-cathedral/loft', [155, 85, 187]), waysUp: ['coffin-hoists', 'coffin-ladders'] },
  { id: 'lotus', well: 'lotus-cut', when: {}, from: [212, 214, 90], lands: landsIn('black-lotus/lowest-ledge', [209, 132, 92]), waysUp: ['lotus-hooks', 'lotus-rise'] },
  { id: 'carp', well: 'carp-canyon', when: {}, from: [84, 285, 108], lands: landsIn('hanging-wall/low-lanes', [86, 201, 112]), waysUp: ['hanging-wall/scaffold-street', 'carp-heat'] },
  { id: 'tank', well: 'tank-well', when: {}, from: [62, 384, 186], lands: landsIn('hanging-wall/cable-station', [102, 285, 190]), waysUp: ['cable-car:hanging-wall:water-tower-village', 'tank-scaffold'] },
  { id: 'crane', well: 'crane-well', when: {}, from: [152, 449, 160], lands: landsIn('water-tower-village/crane-yard', [155, 375, 162]), waysUp: ['crane-ladders', 'crane-wind'] },
  { id: 'lantern', well: 'lantern-well', when: {}, from: [-94, 187, 26], lands: landsIn('furnace-ward/furnace-court', [-95, 60, 25]), waysUp: ['lantern-rise', 'lantern-ladders'] },
  { id: 'vein', well: 'vein-well', when: {}, from: [-153, 284, -38], lands: landsIn('dragon-vein/vein-foot', [-154, 181, -38]), waysUp: ['vein-steam', 'vein-ladders'] },
  { id: 'rain', well: 'rain-well', when: {}, from: [-76, 419, -111], lands: landsIn('tea-terraces/low-roofs', [-76, 330.5, -113]), waysUp: ['garden-funicular', 'rain-chains'] },
];

/** An anchor hangs this far over the ledge it lands the hero on. */
export const HOOK_OVER = 2;

/** A hook point needs an anchor within reach of it: one volume at each. */
const ANCHORS: readonly AnchorVolume[] = [
  ...LINKS.filter((l) => l.kind === 'hooks').flatMap((l) =>
    l.path.slice(1).map((p, i): AnchorVolume => ({
      id: `${l.id}/${i + 1}`, district: i + 2 === l.path.length ? l.b.district : l.a.district,
      centre: [p[0], p[1] + HOOK_OVER, p[2]], radius: 2.5, serves: l.id,
    }))),
  ...CHASE.filter((c) => c.uses === 'hooks').flatMap((c) =>
    c.path.slice(1).map((p, i): AnchorVolume => ({
      id: `chase/${c.id}/${i + 1}`, district: 'throats-foot', centre: [p[0], p[1] + HOOK_OVER, p[2]], radius: 2.5, serves: `chase/${c.id}`,
    }))),
];

/** The plan as drawn by hand, before the back lanes. */
export const BARE: CityPlan = {
  size: 500,
  strata: STRATA,
  districts: [...HEIGHTS, ...ROOFS, ...ROADS, ...MAZE, ...OLD_STREETS, ...METRO, ...FLOOR],
  wells: WELLS,
  skies: SKIES,
  faces: FACES,
  links: LINKS,
  connections: CONNECTIONS,
  rides: RIDES,
  gates: [
    { id: 'north', district: 'through-tower-station', street: 'through-tower-station/north-road', at: [0, 250, -250], width: 10 },
    { id: 'east', district: 'dragon-gate-square', street: 'dragon-gate-square/east-road', at: [250, 250, 0], width: 11 },
    { id: 'south', district: 'eighteen-steps', street: 'eighteen-steps/south-road', at: [0, 250, 250], width: 10 },
    { id: 'west', district: 'west-market', street: 'west-market/gate-road', at: [-250, 250, 0], width: 10 },
  ],
  nets: NETS,
  dungeons: [
    {
      id: 'old-fort', name: 'The Old Fort', district: 'fort-ward', level: 12,
      body: [{ y0: 0, y1: 40, poly: [[-95, 46], [-40, 38], [16, 44], [22, 100], [18, 166], [-50, 174], [-93, 162]] }],
      entrance: end('fort-ward/breach-hall', [-90, 8, 80]), exit: end('fort-ward/engine-court', [30, 5, 135]),
    },
    {
      id: 'golden-carp-house', name: 'The Golden Carp House', district: 'hanging-wall', level: 15,
      body: [box(104, 142, 103, 119, 238, 285), box(112, 134, 105, 117, 230, 238)],
      entrance: end('hanging-wall/rim-walk', [126, 258, 130]), exit: end('hanging-wall/rim-walk', [126, 258, 130]),
    },
    {
      id: 'the-spire', name: 'The Spire', district: 'spire-foot', level: 20,
      body: [drum(82, -104, 13, 440, 452), drum(82, -104, 11, 452, 466), drum(82, -104, 9, 466, 480)],
      entrance: end('spire-foot/plaza', [96, 440, -98]), exit: end('spire-foot/plaza', [96, 440, -98]),
    },
  ],
  anchors: ANCHORS,
  viewCuts: VIEW_CUTS,
  overlooks: [],
  falls: FALLS,
  chase: CHASE,
  spireTip: SPIRE_TIP,
  skyline: [
    [418, 432, 426, 410, 420, 412, 436, 444, 430, 416],
    [430, 446, 440, 428, 416, 430, 452, 458, 440, 424],
    [424, 438, 432, 420, 412, 424, 438, 446, 452, 434],
    [412, 426, 422, 408, 404, 410, 420, 434, 446, 438],
    [406, 416, 424, 412, 402, 404, 408, 422, 436, 428],
    [410, 424, 434, 420, 408, 402, 406, 426, 444, 432],
    [420, 436, 446, 432, 416, 406, 412, 438, 456, 440],
    [428, 448, 456, 440, 422, 414, 426, 452, 466, 448],
    [422, 440, 450, 434, 420, 418, 430, 456, 462, 444],
    [414, 428, 436, 424, 412, 414, 422, 440, 448, 430],
  ],
};

const WITH_BACK: CityPlan = {
  ...BARE,
  districts: BARE.districts.map((d) => ({
    ...d,
    streets: [...d.streets, ...(BACK.lanes[d.id] ?? []).map((l) => ({ ...l, id: `${d.id}/${l.id}`, district: d.id, gap: gapFor(l.open, l.width), back: true }))],
    places: [...d.places, ...(BACK.courts[d.id] ?? []).map((c) => ({ ...c, id: `${d.id}/${c.id}`, district: d.id, back: true }))],
  })),
};
export const PLAN: CityPlan = { ...WITH_BACK, overlooks: overlooks(WITH_BACK) };
