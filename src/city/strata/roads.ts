/** Roads, 250-320 m: where the four streets come in and heroes start. */
import { at, box, drum, mark, prism } from '../make';
import type { District, Vec3 } from '../types';

const S = at('dragon-gate-square');
const N = at('through-tower-station');
const M = at('west-market');
const E = at('eighteen-steps');

/** The six-turn car park spiral: centre (-190, 32), radius 21, 8 points a turn, from the north. */
export const SPIRAL: readonly Vec3[] = Array.from({ length: 49 }, (_, i): Vec3 => {
  const a = -Math.PI / 2 + (i / 8) * Math.PI * 2;
  return [+(-190 + Math.cos(a) * 21).toFixed(2), +(254 + (i / 8) * 7.5).toFixed(3), +(32 + Math.sin(a) * 21).toFixed(2)];
});

export const ROADS: readonly District[] = [
  {
    id: 'dragon-gate-square', n: 7, name: 'Dragon Gate Square', zh: '龍門廣場', stratum: 'roads',
    heights: [255, 290], levels: [1, 2], route: 'descent', slice: 1,
    volumes: [
      prism(254, 290, [[1, -20], [18, -47], [38, -48.2], [41, -54], [71, -55], [75, -48.5], [92, -48], [110, -20], [106, 42], [60, 54], [2, 48]]),
      // The covered East road: starts at the gate's 250 m.
      prism(250, 284, [[110, -20], [170, -16], [250, -14], [250, 18], [175, 34], [106.5, 34]]),
      prism(254, 288, [[110, -20], [92, -48], [112, -96], [176, -104], [196, -60], [170, -16]]),
      prism(254, 292, [[1, -20], [18, -47], [38, -48.2], [38, -92], [22, -122], [-12, -123.5], [-14, -48]]),
      prism(254, 300, [[1, -20], [2, 48], [-56, 44], [-56, -22], [-14, -48]]),
      prism(254, 304, [[2, 48], [60, 54], [60, 84], [4, 86]]),
    ],
    streets: [
      S.street('east-road', 'Covered East road', 11, [[250, 250, 0], [215, 252, 4], [180, 255, 11], [145, 258, 8], [112, 260, 2], [94, 260, 0]], { covered: true }),
      S.street('rim-balcony', 'Teahouse balcony', 5, [[24, 260, -34], [8, 264, -22], [7, 269, 4], [12, 275, 34], [36, 281, 46], [64, 283, 48], [94, 284, 40], [101, 285, 16], [102, 285, -22]]),
      S.street('delivery-yard', 'Delivery yard', 5, [[145, 258, 8], [152, 260, 26]], { covered: true }),
      S.street('porters-lane', 'Porters’ lane', 4, [[180, 255, 11], [192, 262, 24], [170, 268, 24], [140, 272, 26], [116, 277, 22], [101, 285, 16]]),
      S.street('toll-lane', 'Toll lane', 6, [[96, 260, -24], [120, 262, -40], [130, 266, -72], [160, 271, -84], [178, 273, -58], [169, 265, -32], [164, 262, -8], [180, 255, 11]]),
      S.street('bounty-alley', 'Bounty alley', 3.5, [[120, 262, -40], [146, 267, -50], [178, 273, -58]]),
      // The road-level ways to the neighbours.
      S.street('rim-row', 'Rim Row', 7, [[8, 264, -22], [2, 266, -50], [17, 268, -78], [4, 270, -98], [6, 270, -116]]),
      S.street('gutter-cut', 'Gutter cut', 3, [[17, 268, -78], [-6, 273, -74], [-10, 275, -46], [8, 264, -22]]),
      S.street('arcade-east', 'Lantern Arcade', 8, [[7, 269, 4], [-20, 268, 16], [-40, 265.5, 4], [-54, 264, 6.4]]),
      S.street('awning-walk', 'Awning walk', 3, [[12, 275, 34], [-12, 281, 40], [-34, 278, 30], [-54, 274, 24]]),
      S.street('dyers-row', 'Dyers’ Row', 7, [[36, 281, 46], [42, 283, 64], [30, 285, 82]]),
      S.street('undercroft', 'The undercroft', 6, [[40, 260, 34], [24, 259, 58], [18, 257.5, 81]]),
      S.street('bridge-foot', 'Bridge foot', 5, [[160, 271, -84], [154, 274, -98]]),
    ],
    places: [
      S.place('square', 'Dragon Gate Square', 260, 62, [[14, -20], [28, -41], [39, -47.8], [42, -53.5], [70, -54.5], [75, -46], [90, -38], [100, -10], [96, 26], [60, 38], [20, 32]]),
      S.place('rim-terrace', 'Rim terrace', 268, 40, [[20, -90], [35, -86], [36, -66], [34, -54], [14, -62], [17, -78]], 'throat'),
      S.place('arcade-court', 'Arcade court', 267, 30, [[-44, 14], [-26, 12.4], [-24, 20], [-24, 41], [-46, 38]]),
    ],
    landmark: mark('fook-tak', 'The cinnabar roof of the Fook Tak temple', [56, 276, 24], [box(42, 70, 16, 32, 260, 270), box(45, 67, 19, 29, 270, 276)], '福德廟'),
    machine: { name: 'The Throat Lift’s hub station', at: [64, 260, -42] },
    levelFrom: [250, 250, 0], levelTo: [24, 260, -34],
  },
  {
    id: 'through-tower-station', n: 8, name: 'Through-Tower Station', zh: '穿樓站', stratum: 'roads',
    heights: [255, 320], levels: [1, 2], route: 'descent', slice: 1,
    volumes: [
      prism(250, 304, [[-40, -250], [35, -250], [52, -215], [50, -160], [30, -128], [-26, -124], [-72, -140], [-84, -190], [-66, -236]]),
      // The housing tower goes on up past the Roads.
      prism(304, 322, [[-72, -140], [-26, -124], [14, -132], [14, -206], [-50, -214], [-84, -190]]),
      prism(322, 336, [[-34, -212], [14, -206], [14, -132], [-27, -126], [-30, -142]]),
      prism(256, 300, [[52, -215], [98, -206], [104, -146], [46, -150], [50, -160]]),
      prism(258, 302, [[98, -206], [104, -146], [140, -120], [196, -136], [206, -200], [150, -222]]),
      prism(256, 300, [[-84, -190], [-66, -236], [-118, -230], [-130, -178], [-112, -148], [-72, -140]]),
    ],
    streets: [
      N.street('north-road', 'North road', 10, [[0, 250, -250], [6, 252, -230], [24, 256, -206], [28, 260, -174], [12, 264, -146], [-22, 267, -138]]),
      N.street('tower-stair', 'Tower stair', 6, [[-22, 267, -138], [-54, 272, -150], [-62, 277, -184], [-48, 282, -216], [-20, 286, -206]]),
      N.street('roof-stair', 'Roof stair', 4, [[-48, 282, -216], [-72, 290, -200], [-74, 299, -172], [-50, 307, -148], [-16, 314, -142], [6, 322, -152], [4, 332, -176]]),
      N.street('laundry-lane', 'Laundry lane', 4, [[24, 256, -206], [54, 262, -202], [84, 269, -190], [80, 276, -164], [46, 271, -156], [12, 264, -146]]),
      N.street('fare-dodgers', 'Fare-dodgers’ lane', 3, [[84, 269, -190], [60, 279, -184], [34, 288, -196], [29, 294, -178], [44, 286, -162], [62, 280, -173], [81, 273.8, -172]]),
      N.street('freight-lane', 'Freight lane', 6, [[84, 269, -190], [116, 272, -200], [156, 277, -206], [186, 283, -180], [176, 289, -148], [140, 284, -140], [112, 279, -156], [80, 276, -164]]),
      N.street('customs-alley', 'Customs alley', 3, [[116, 272, -200], [132, 281, -174], [140, 284, -140]]),
      // The road-level ways to the neighbours.
      N.street('viaduct-lane', 'Viaduct lane', 7, [[-62, 277, -184], [-92, 273, -198], [-123, 269, -188]]),
      N.street('customs-bridge', 'Customs bridge landing', 5, [[147, 280, -125], [140, 284, -140]]),
    ],
    places: [
      N.place('platform', 'Monorail platform', 286, 7, [[-24, -206], [-8, -206], [-8, -158], [-24, -158]]),
      N.place('tower-yard', 'Tower yard', 267, 30, [[-38, -146], [-12, -146], [-10, -129], [-36, -130]]),
    ],
    landmark: mark('through-tower', 'The tower with a lit hole through its middle', [-16, 328, -182], [
      box(-38, 6, -202, -162, 227, 284), box(-38, -25, -202, -162, 284, 294), box(-7, 6, -202, -162, 284, 294), box(-38, 0, -202, -162, 294, 331),
    ], '穿樓'),
    machine: { name: 'The tower’s stairwells and roof stair', at: [-50, 307, -148] },
    levelFrom: [0, 250, -250], levelTo: [4, 332, -176],
  },
  {
    id: 'west-market', n: 9, name: 'West Market', zh: '西市', stratum: 'roads',
    heights: [250, 300], levels: [2, 3], route: 'descent', slice: 1,
    volumes: [
      prism(250, 288, [[-250, -28], [-212, -46], [-130, -72], [-112, -10], [-118, 48], [-156, 84], [-228, 78], [-250, 30]]),
      prism(288, 300, [[-222, 0], [-160, 0], [-158, 66], [-222, 66]]),
      prism(262, 300, [[-212, -46], [-130, -72], [-140, -104], [-216, -92]]),
      prism(252, 294, [[-228, 78], [-156, 84], [-138, 120], [-142, 192], [-206, 200], [-236, 140]]),
      prism(254, 298, [[-56, -22], [-56, 44], [-118, 48], [-112, -10]]),
      prism(256, 300, [[-130, -178], [-112, -148], [-118, -104], [-140, -104], [-172, -99], [-176, -160], [-150, -188]]),
    ],
    streets: [
      M.street('gate-road', 'West road', 10, [[-250, 250, 0], [-236, 251, -4], [-206, 254, -12], [-178, 257, -14], [-150, 260, -10], [-128, 263, -18], [-122, 267, -46]]),
      M.street('spiral', 'The spiral', 8, SPIRAL),
      M.street('spiral-foot', 'Spiral foot', 8, [[-178, 257, -14], [-190, 254, 11]]),
      M.street('hawkers-lane', 'Hawkers’ lane', 4, [[-150, 260, -10], [-138, 263, 16], [-142, 267, 44], [-158, 269, 46], SPIRAL[18]]),
      M.street('lantern-lane', 'Lantern-makers’ lane', 4, [[-142, 267, 44], [-150, 273, 66], [-180, 278, 68], SPIRAL[28]]),
      M.street('roofs', 'Stepped roofs', 5, [[-122, 267, -46], [-138, 272, -70], [-164, 278, -72], [-192, 285, -66], [-204, 292, -78], [-182, 297, -86]]),
      M.street('station-way', 'Station way', 5, [SPIRAL[34], [-152, 285.5, 30], [-137, 285, 22]]),
      M.street('wholesale-row', 'Wholesale row', 6, [[-180, 278, 68], [-178, 274, 92], [-160, 268, 120], [-162, 262, 160], [-192, 258, 180], [-216, 264, 146], [-206, 272, 108], [-198, 279, 80], [-180, 278, 68]]),
      M.street('car-breakers', 'Car-breakers’ lane', 3.5, [[-160, 268, 120], [-186, 270, 134], [-216, 264, 146]]),
      // The road-level ways to the neighbours.
      M.street('arcade-west', 'Lantern Arcade, west', 8, [[-58, 264, 5.6], [-82, 262, -8], [-104, 264, 8], [-138, 263, 16]]),
      M.street('awning-roofs', 'Awning roofs', 3, [[-58, 274, 24], [-76, 277, 36], [-98, 272, 30], [-104, 264, 8]]),
      M.street('viaduct-street', 'Viaduct street', 7, [[-135, 268.5, -176], [-140, 266.6, -162], [-134, 266.4, -134], [-150, 268, -112], [-138, 272, -70]]),
      M.street('tinkers-row', 'Tinkers’ Row', 6, [[-162, 262, 160], [-146, 259, 172]]),
    ],
    places: [
      M.place('night-market', 'Night market', 260, 40, [[-160, -18], [-138, -22], [-134, 4], [-156, 8]]),
      M.place('engine-shed', 'Engine shed under the viaduct', 266.5, 18, [[-170, -156], [-140.5, -161], [-135, -136], [-166, -130]]),
    ],
    landmark: mark('kowloon-sign', 'The 15 m rotating 九龍城 sign', [-236, 278, 12], [box(-239, -233, 11, 13, 263, 278)], '九龍城'),
    machine: { name: 'The six-turn spiral ramp and a car lift', at: [-190, 254, 11] },
    levelFrom: [-250, 250, 0], levelTo: [-182, 297, -86],
  },
  {
    id: 'eighteen-steps', n: 10, name: 'Eighteen Steps', zh: '十八梯', stratum: 'roads',
    heights: [210, 300], levels: [2, 4], route: 'descent', slice: 1,
    volumes: [
      prism(210, 256, [[-66, 113], [-20, 110], [12, 120], [16, 172], [-12, 202], [-66, 190]]),
      prism(230, 288, [[-12, 202], [16, 172], [62, 188], [62, 250], [-44, 250], [-66, 190]]),
      prism(256, 300, [[12, 120], [42, 110], [64, 126], [62, 188], [16, 172]]),
      prism(212, 262, [[-66, 113], [-66, 190], [-44, 250], [-120, 238], [-128, 168], [-84, 160]]),
      prism(256, 306, [[4, 86], [60, 84], [62, 108], [62.5, 124.8], [42, 110], [12, 120]]),
    ],
    streets: [
      E.street('south-road', 'South road', 10, [[0, 250, 250], [0, 251, 236]]),
      E.street('steps-up', 'Eighteen Steps, upper', 9, [[0, 251, 236], [26, 259, 230], [38, 267, 208], [26, 275, 188], [40, 283, 168], [26, 291, 146], [42, 298, 126]]),
      E.street('steps-down', 'Eighteen Steps, lower', 9, [[0, 251, 236], [-22, 244, 222], [-34, 236, 200], [-22, 229, 176], [-42, 222, 160], [-28, 215, 136], [-40, 211, 120]]),
      E.street('funicular-walk', 'Funicular walk', 4, [[26, 275, 188], [48, 280, 196], [48, 270, 226], [26, 259, 230]]),
      E.street('herbalists', 'Herbalists’ landing', 4, [[40, 283, 168], [55, 285, 158], [56, 292, 136], [42, 298, 126]]),
      E.street('back-steps', 'Back steps', 4, [[-34, 236, 200], [-64, 240, 206], [-92, 246, 220], [-108, 240, 196], [-96, 230, 174], [-64, 224, 164], [-42, 222, 160]]),
      E.street('cobblers', 'Cobblers’ lane', 3.5, [[-64, 240, 206], [-48, 247, 226], [-22, 244, 222]]),
      // The road-level ways to the neighbours.
      E.street('dyers-stair', 'Dyers’ stair', 7, [[30, 285.5, 88], [45, 289, 101], [42, 298, 126]]),
      E.street('dye-vats', 'Dye vats', 5, [[18, 257, 88], [20, 257.5, 112], [17, 257.2, 132], [24, 257, 160], [20, 256, 190], [16, 254, 214], [0, 251, 236]]),
      E.street('tinkers-landing', 'Tinkers’ landing', 5, [[-122, 250, 190], [-115, 249, 214], [-92, 246, 220]]),
    ],
    places: [
      E.place('mid-landing', 'The long landing', 222, 45, [[-54, 150], [-34, 150], [-32, 168], [-52, 170]]),
    ],
    landmark: mark('red-lanterns', 'Red lanterns down the whole stair', [8, 278, 206], [drum(8, 206, 1.5, 251, 278, 6)]),
    machine: { name: 'The stair; a goods funicular beside it', at: [48, 270, 226] },
    levelFrom: [0, 250, 250], levelTo: [-40, 211, 120],
  },
];
