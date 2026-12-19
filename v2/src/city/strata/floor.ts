/** Floor, 0-40 m: the bottom of the Undercity. */
import { at, box, drum, mark, prism } from '../make';
import type { District } from '../types';

const F = at('throats-foot');
const P = at('pile-forest');
const W = at('fort-ward');

export const FLOOR: readonly District[] = [
  {
    id: 'throats-foot', n: 22, name: "Throat's Foot", zh: '龍喉底', stratum: 'floor',
    heights: [0, 40], levels: [10, 12], route: 'descent', slice: 2,
    volumes: [
      prism(0, 30, [[-2, -44], [4, -92], [44, -110], [88, -104], [106, -76], [106, -24], [84, -4], [20, -4]]),
      // The grate ledge at 45 m, where Exit C opens: 6 m over the stratum.
      prism(30, 46, [[6, -88], [42, -88], [40, -34], [8, -34]]),
      prism(0, 34, [[106, -76], [106, -24], [140, -10], [206, -30], [210, -96], [150, -116], [88, -104]]),
    ],
    streets: [
      F.street('tunnel', 'Keeper’s tunnel', 5, [[66, 1, -50], [92, 5, -48], [97, 10, -24], [76, 14, -12], [55, 15, -22]], { covered: true }),
      F.street('gallery', 'Pipe gallery', 4, [[66, 1, -72], [90, 8, -76], [82, 15, -92], [58, 20, -98], [32, 25, -92], [16, 25, -78]]),
      F.street('ledge', 'Grate ledge', 4, [[18, 45, -72], [26, 45, -60], [20, 45, -46]]),
      F.street('grate-walk', 'Grate walk', 4, [[25, 45, -60], [35, 45, -59]], { bridge: true }),
      F.street('west-tunnel', 'West tunnel', 5, [[28, 1, -54], [12, 3, -58], [1, 4, -48]], { covered: true }),
      F.street('drain', 'Drain mouth', 4, [[46, 1, -30], [41, 1, -18], [40, 1, -8]], { covered: true }),
      F.street('spoil-lane', 'Spoil lane', 5, [[90, 8, -76], [118, 8, -84], [152, 12, -96], [186, 16, -78], [184, 10, -44], [148, 5, -32], [118, 6, -36], [92, 5, -48]]),
      F.street('wreck-cut', 'Wreck cut', 3.5, [[152, 12, -96], [150, 8, -64], [148, 5, -32]]),
    ],
    places: [
      F.place('bowl', 'The bowl', 1, 24, [[18, -60], [24, -82], [46, -88], [70, -80], [76, -58], [68, -34], [46, -26], [24, -36]], 'throat'),
    ],
    landmark: mark('sign-heap', 'The heap of fallen signs, still lit', [34, 9, -72], [drum(34, -72, 5, 1, 9, 6)]),
    machine: { name: 'Vent fans and the lift’s bottom station', at: [46, 1, -52] },
    levelFrom: [40, 1, -10], levelTo: [58, 20, -98],
  },
  {
    id: 'pile-forest', n: 23, name: 'Pile Forest', zh: '樁林', stratum: 'floor',
    heights: [0, 40], levels: [11, 12], route: 'descent',
    volumes: [
      prism(0, 40, [[-150, -74], [-90, -104], [-25, -88], [-6, -50], [-10, 24], [-60, 30], [-145, 26]]),
      prism(0, 28, [[-150, -74], [-145, 26], [-152, 112], [-208, 104], [-228, 10], [-206, -62]]),
      prism(2, 34, [[-145, 26], [-100, 28], [-99, 124], [-152, 112]]),
      prism(0, 30, [[-152, 112], [-99, 124], [-92, 180], [-110, 226], [-190, 222], [-214, 170], [-208, 104]]),
      prism(0, 36, [[-90, -104], [-25, -88], [-4, -130], [-34, -194], [-120, -190], [-138, -130]]),
    ],
    streets: [
      P.street('pile-walk', 'Pile walk', 6, [[-12, 4, -46], [-45, 6, -40], [-80, 3, -52], [-118, 8, -38], [-146, 14, -20], [-175, 10, 0]]),
      P.street('ossuary-loop', 'Ossuary loop', 5, [[-175, 10, 0], [-202, 14, 30], [-188, 20, 70], [-162, 16, 94], [-126, 10, 86], [-112, 7, 50], [-122, 6, 10], [-118, 8, -38]]),
      P.street('rungs', 'The rungs', 3.5, [[-45, 6, -40], [-50, 16, -66], [-85, 26, -84], [-122, 32, -64], [-135, 36, -30], [-110, 30, 0], [-80, 22, 14], [-45, 12, 10], [-28, 5, -10]]),
      P.street('damp-lane', 'Damp lane', 4, [[-45, 6, -40], [-28, 5, -10], [-22, 3, 14]]),
      P.street('chant-lane', 'Chant lane', 4, [[-80, 3, -52], [-96, 2, -20], [-74, 1, 4], [-28, 5, -10]]),
      P.street('back-wall', 'Back wall lane', 4, [[-126, 10, 86], [-104, 9, 80]]),
      P.street('cantor-steps', 'Cantor steps', 3, [[-146, 14, -20], [-172, 22, -38], [-198, 24, -20], [-206, 18, 8], [-202, 14, 30]]),
      P.street('tooth-lane', 'Tooth lane', 3, [[-112, 7, 50], [-134, 16, 48], [-150, 22, 66], [-188, 20, 70]]),
      P.street('bone-lane', 'Bone lane', 5, [[-162, 16, 94], [-172, 11, 124], [-194, 6, 160], [-170, 3, 196], [-132, 5, 204], [-112, 10, 176], [-118, 12, 140], [-126, 10, 86]]),
      P.street('wick-lane', 'Wick lane', 3, [[-194, 6, 160], [-156, 13, 158], [-118, 12, 140]]),
      P.street('seep-lane', 'Seep lane', 4, [[-85, 26, -84], [-92, 22, -116], [-112, 16, -144], [-84, 10, -172], [-44, 6, -164], [-26, 9, -126], [-50, 16, -66]]),
    ],
    places: [
      P.place('ossuary', 'The ossuary', 10, 22, [[-190, -12], [-166, -16], [-158, 6], [-172, 18], [-190, 10]]),
    ],
    landmark: mark('ossuary-lamps', 'Ossuary lamps hung on the piles', [-178, 22, 2], [drum(-178, 2, 2.5, 10, 26, 6)]),
    machine: { name: 'Rungs and grapple rings up the piles', at: [-135, 36, -30] },
    levelFrom: [-135, 36, -30], levelTo: [-104, 9, 80],
  },
  {
    id: 'fort-ward', n: 24, name: 'Fort Ward', zh: '寨城', stratum: 'floor',
    heights: [0, 40], levels: [12, 12], route: 'both',
    volumes: [
      prism(0, 40, [[-95, 46], [-40, 38], [16, 44], [22, 100], [18, 166], [-50, 174], [-93, 162]]),
      prism(0, 34, [[22, 100], [46, 95], [88, 108], [98, 136], [90, 166], [60, 176], [18, 166]]),
      prism(0, 14, [[24, 20], [46, 22], [46, 95], [22, 100]]),
      prism(0, 32, [[-50, 174], [18, 166], [60, 176], [56, 226], [-20, 236], [-70, 214], [-93, 162]]),
    ],
    streets: [
      W.street('breach-hall', 'Breach hall', 6, [[-90, 8, 80], [-72, 6, 84], [-56, 4, 100]], { covered: true }),
      W.street('hall-of-jacks', 'Hall of jacks', 8, [[-40, 4, 112], [-38, 6, 136], [-14, 8, 144], [0, 6, 122], [10, 5, 132]], { covered: true }),
      W.street('wall-walk', 'Wall walk', 4, [[-72, 6, 84], [-82, 16, 108], [-80, 25, 144], [-44, 34, 162], [2, 29, 156], [10, 24, 116], [6, 25, 70], [-28, 28, 50], [-72, 22, 58], [-82, 16, 108]]),
      W.street('tower-stair', 'Gate tower stair', 4, [[0, 6, 122], [-10, 12, 106], [-6, 18, 90], [6, 25, 70]]),
      W.street('load-gallery', 'Load-count gallery', 4, [[-44, 34, 162], [-56, 22, 146], [-56, 14, 128], [-40, 4, 112]]),
      // Outside the walls: never waits for the fort.
      W.street('culvert', 'The culvert', 5, [[35, 2, 28], [35, 2, 62], [37, 3, 92], [38, 5, 112]], { covered: true }),
      W.street('engine-court', 'Engine court', 6, [[30, 5, 135], [38, 5, 112], [60, 6, 108], [82, 7, 124], [78, 7, 156], [48, 5, 162], [30, 5, 135]]),
      W.street('outworks', 'The outworks', 5, [[48, 5, 162], [44, 6, 188], [20, 9, 214], [-20, 13, 218], [-48, 18, 198], [-10, 12, 184], [44, 6, 188]]),
    ],
    places: [
      W.place('first-court', 'First courtyard', 4, 18, [[-62, 96], [-34, 92], [-28, 118], [-58, 122]]),
      W.place('engine-foot', 'Foot of the Engine Well', 5, 24, [[38, 124], [54, 120], [72, 126], [74, 148], [56, 156], [38, 150]], 'engine-well'),
    ],
    landmark: mark('gate-tower', 'The stone gate tower', [20, 36, 142], [box(13, 24, 136, 148, 0, 36)]),
    machine: { name: 'Wall stairs; the Engine Well at its gate', at: [55, 5, 137] },
    levelFrom: [-90, 8, 80], levelTo: [10, 5, 132],
  },
];
