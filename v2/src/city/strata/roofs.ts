/** Roofs, 320-400 m. */
import { at, box, drum, mark, prism } from '../make';
import type { District } from '../types';

const K = at('kite-village');
const T = at('tea-terraces');
const W = at('water-tower-village');

export const ROOFS: readonly District[] = [
  {
    id: 'kite-village', n: 4, name: 'Kite Village', zh: '風箏村', stratum: 'roofs',
    heights: [330, 385], levels: [16, 17], route: 'climb',
    volumes: [
      prism(330, 374, [[-22, -60], [4, -124], [62, -136], [62, -38], [24, -34], [-14, -28]]),
      prism(336, 385, [[62, -136], [112, -138], [150, -96], [142, -30], [96, -16], [84, -38], [62, -38]]),
      prism(346, 385, [[112, -138], [150, -96], [198, -110], [196, -172], [132, -182]]),
    ],
    streets: [
      // A helix twice round the Throat's rim.
      K.street('kite-ring', 'Kite ring', 4, [
        [34, 334, -44], [26, 337, -70], [38, 340, -98], [66, 343, -102], [90, 346, -84], [92, 348, -58], [72, 350, -46],
        [44, 353, -44], [14, 356, -50], [4, 360, -84], [26, 364, -114], [62, 368, -120], [98, 372, -104], [114, 377, -68], [102, 382, -38],
      ]),
      K.street('loft-lane', 'Pigeon loft lane', 3.5, [[4, 360, -84], [-12, 352, -62], [-8, 344, -40], [14, 338, -38], [34, 334, -44]]),
      K.street('string-steps', 'String steps', 4, [[90, 346, -84], [120, 350, -96], [138, 358, -72], [132, 367, -44], [114, 377, -68]]),
      K.street('far-lofts', 'Far lofts', 4, [[120, 350, -96], [150, 354, -120], [180, 360, -134], [164, 368, -160], [136, 374, -150], [118, 376, -126], [98, 372, -104]]),
    ],
    places: [
      K.place('kite-platform', 'The kite platform', 364, 20, [[16, -122], [40, -126], [44, -104], [18, -102]]),
    ],
    landmark: mark('red-kites', 'Hundreds of red kites over the Throat', [30, 384, -112], [drum(30, -116, 1, 364, 384, 6)]),
    machine: { name: 'Bamboo scaffold stairs; the Throat’s updraft', at: [30, 364, -112] },
    levelFrom: [34, 334, -44], levelTo: [102, 382, -38],
  },
  {
    id: 'tea-terraces', n: 5, name: 'Tea Terraces', zh: '茶台', stratum: 'roofs',
    heights: [320, 390], levels: [17, 18], route: 'climb',
    volumes: [
      prism(328, 390, [[-112, -58], [-58, -54], [-32, -70], [-32, -136], [-72, -164], [-116, -152]]),
      prism(320, 366, [[-112, -58], [-116, -152], [-176, -162], [-196, -100], [-168, -52]]),
      prism(338, 390, [[-72, -164], [-116, -152], [-176, -162], [-166, -210], [-88, -216]]),
    ],
    streets: [
      // Terraces climbing round the Rain Well.
      T.street('terrace-stair', 'Terrace stair', 6, [
        [-92, 331, -108], [-104, 335, -90], [-80, 340, -82], [-54, 345, -90], [-48, 350, -116], [-60, 355, -142], [-92, 360, -144], [-106, 365, -120], [-104, 371, -92], [-78, 377, -70], [-48, 383, -80],
      ]),
      T.street('west-terraces', 'West terraces', 6, [[-104, 335, -90], [-130, 330, -80], [-156, 325, -74], [-176, 328, -100], [-162, 334, -130], [-136, 341, -148], [-118, 347, -168], [-98, 352, -190], [-128, 360, -200], [-156, 368, -184], [-140, 376, -166], [-112, 382, -172]]),
      T.street('eave-lane', 'Eave lane', 4, [[-54, 345, -90], [-40, 350, -74]]),
      T.street('east-eave', 'East eave', 4, [[-54, 345, -90], [-38, 338, -100], [-38, 333, -118]]),
      T.street('tea-lane', 'Tea lane', 3.5, [[-130, 330, -80], [-140, 338, -104], [-126, 347, -126], [-106, 356, -140], [-92, 360, -144]]),
      T.street('upper-tea', 'Upper tea lane', 3.5, [[-92, 360, -144], [-90, 370, -168], [-112, 382, -172]]),
    ],
    places: [
      T.place('low-roofs', 'Low roofs', 330.5, 16, [[-96, -124], [-76, -130], [-58, -124], [-56, -102], [-74, -97], [-94, -101]], 'rain-well'),
    ],
    landmark: mark('teacup', 'The ten-metre neon teacup', [-120, 372, -108], [drum(-120, -108, 5, 356, 372, 8)], '茶'),
    machine: { name: 'Roofs a mantle apart; rain-chain ladders', at: [-106, 365, -120] },
    levelFrom: [-40, 350, -74], levelTo: [-112, 382, -172],
  },
  {
    id: 'water-tower-village', n: 6, name: 'Water Tower Village', zh: '水塔村', stratum: 'roofs',
    heights: [330, 400], levels: [16, 16], route: 'climb',
    volumes: [
      prism(330, 388, [[26, 148], [75, 138], [112, 150], [114, 206], [82, 236], [28, 228]]),
      prism(345, 400, [[112, 150], [146, 126], [186, 136], [186, 204], [150, 218], [114, 206]]),
      prism(336, 380, [[75, 138], [112, 150], [146, 126], [168, 92], [162, 58], [112, 56], [86, 94]]),
    ],
    streets: [
      W.street('tank-ring', 'Tank ring', 5, [
        [36, 334, 202], [34, 338, 172], [56, 343, 160], [84, 346, 162], [98, 352, 182], [86, 359, 210], [56, 365, 216], [38, 372, 198], [40, 379, 172], [62, 385, 162],
      ]),
      W.street('pipe-head', 'Pipe head', 4, [[56, 343, 160], [44, 335, 154]]),
      W.street('tank-street', 'Tank street', 6, [[98, 352, 182], [116, 361, 192], [134, 370, 190], [142, 375, 178]]),
      W.street('north-lane', 'North catwalk', 4, [[84, 346, 162], [96, 350, 132], [112, 355, 102], [134, 359, 76], [152, 362, 64]]),
      W.street('bucket-lane', 'Bucket lane', 4, [[152, 362, 64], [154, 367, 94], [148, 372, 124], [152, 375, 146]]),
      W.street('high-tanks', 'High tanks', 4, [[174, 375, 166], [180, 383, 188], [160, 391, 206], [134, 396, 198], [124, 399, 176]]),
    ],
    places: [
      W.place('crane-yard', 'Crane yard', 375, 18, [[138, 146], [172, 144], [178, 170], [166, 182], [140, 180]], 'crane-well'),
    ],
    landmark: mark('water-tank', 'The tank cluster, a painted 水 on the biggest', [62, 398, 226], [drum(62, 226, 6, 372, 388, 8)], '水'),
    machine: { name: 'The cable car’s top station; tank ladders', at: [84, 346, 162] },
    levelFrom: [36, 334, 202], levelTo: [124, 399, 176],
  },
];

