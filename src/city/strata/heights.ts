/** Heights, 400-500 m: the only open sky. */
import { at, box, drum, mark, prism } from '../make';
import type { District, Vec3 } from '../types';

const F = at('spire-foot');
const C = at('cloud-terrace');
const B = at('the-balance');

/**
 * The Spire's tip: the beacon at the end of the jib that carries the gold
 * pendulum. The jib leans out over the Dragon's Throat, so the tip is in line
 * with the whole shaft and is not hidden by the boss platform (480 m).
 */
export const SPIRE_TIP: Vec3 = [62, 495, -78];

export const HEIGHTS: readonly District[] = [
  {
    id: 'spire-foot', n: 1, name: 'Spire Foot', zh: '塔腳', stratum: 'heights',
    heights: [430, 500], levels: [19, 20], route: 'climb',
    volumes: [
      prism(430, 500, [[40, -98], [42, -50], [64, -44], [122, -48], [146, -88], [142, -130], [112, -154], [72, -152], [46, -130]]),
      prism(436, 486, [[146, -88], [142, -130], [176, -168], [226, -150], [232, -90], [190, -62]]),
    ],
    streets: [
      F.street('lip-walk', 'Lip walk', 5, [[72, 440, -52], [90, 440, -58], [98, 440, -74]]),
      F.street('under-lip', 'Under the lip', 5, [[112, 440, -136], [90, 435, -147], [62, 432, -142], [50, 432, -124]]),
      F.street('astronomers-stair', 'Astronomer’s stair', 5, [[124, 440, -122], [136, 447, -102], [134, 454, -78], [112, 461, -60], [102, 467, -76], [112, 474, -94]]),
      F.street('west-lip', 'West lip', 4, [[50, 440, -104], [47, 440, -100]]),
      F.street('glass-mile', 'Glass mile', 6, [[136, 447, -102], [152, 449, -113], [180, 454, -142], [210, 460, -128], [214, 467, -100], [186, 473, -82], [160, 466, -90], [144, 458, -92], [134, 454, -78]]),
    ],
    places: [
      F.place('plaza', 'The glass plaza', 440, 60, [[80, -84], [84, -62], [108, -64], [132, -90], [132, -124], [108, -142], [76, -138], [54, -118], [48, -97], [66, -94]]),
    ],
    landmark: mark('the-spire', 'The Spire', SPIRE_TIP, [
      drum(82, -104, 13, 440, 452), drum(82, -104, 11, 452, 466), drum(82, -104, 9, 466, 480), drum(82, -104, 13, 480, 481.5),
    ], '塔'),
    machine: { name: 'The lift’s top station; the Throat’s breath', at: [72, 440, -52] },
    levelFrom: [72, 440, -52], levelTo: [82, 481.5, -104],
  },
  {
    id: 'cloud-terrace', n: 2, name: 'Cloud Terrace', zh: '雲台', stratum: 'heights',
    heights: [400, 450], levels: [17, 18], route: 'climb',
    volumes: [
      prism(400, 450, [[-114, -74], [-60, -68], [-10, -82], [-8, -132], [-60, -152], [-112, -142]]),
      prism(406, 446, [[-112, -142], [-60, -152], [-54, -206], [-122, -212], [-170, -174]]),
      prism(400, 438, [[-114, -74], [-112, -142], [-170, -174], [-192, -116], [-160, -78]]),
      prism(402, 440, [[-160, -78], [-114, -74], [-104, -10], [-120, 52], [-196, 56], [-212, -20], [-192, -116]]),
    ],
    streets: [
      C.street('garden-walk', 'Garden walk', 5, [[-94, 404, -110], [-100, 408, -90], [-76, 412, -84], [-50, 416, -94], [-50, 420, -120], [-72, 424, -140], [-98, 427, -132], [-120, 430, -112], [-138, 433, -94]]),
      C.street('glasshouse-path', 'Glasshouse path', 5, [[-72, 424, -140], [-80, 430, -166]]),
      C.street('stepping-gardens', 'Stepping-stone gardens', 4, [[-120, 430, -112], [-150, 422, -118], [-160, 414, -144], [-138, 412, -172], [-116, 420, -192], [-96, 430, -186]]),
      C.street('east-walk', 'East walk', 5, [[-50, 416, -94], [-30, 426, -88], [-14, 436, -98]]),
      C.street('low-arbour', 'Low arbour', 4, [[-50, 420, -120], [-30, 411, -132], [-13, 403, -118]]),
      C.street('cloud-steps', 'Cloud steps', 3.5, [[-138, 433, -94], [-168, 424, -108], [-176, 414, -124], [-160, 414, -144]]),
      C.street('south-gardens', 'South gardens', 5, [[-138, 433, -94], [-140, 428, -66], [-128, 422, -30], [-132, 416, 10], [-160, 411, 38], [-188, 406, 14], [-192, 410, -30], [-182, 416, -66], [-168, 424, -108]]),
      C.street('orchid-lane', 'Orchid lane', 3.5, [[-128, 422, -30], [-156, 426, -16], [-174, 419, -34], [-192, 410, -30]]),
    ],
    places: [
      C.place('glass-teahouse', 'The Glass Teahouse garden', 430, 20, [[-104, -162], [-74, -164], [-66, -190], [-84, -202], [-106, -194]]),
    ],
    landmark: mark('teahouse-dome', 'The Glass Teahouse dome, a banyan inside', [-86, 448, -180], [drum(-86, -180, 9, 430, 444, 10), drum(-86, -180, 5, 444, 448, 8)]),
    machine: { name: 'A garden funicular', at: [-50, 420, -120] },
    levelFrom: [-13, 403, -118], levelTo: [-14, 436, -98],
  },
  {
    id: 'the-balance', n: 3, name: 'The Balance', zh: '天衡', stratum: 'heights',
    heights: [410, 490], levels: [18, 19], route: 'climb',
    volumes: [
      prism(410, 472, [[116, 120], [190, 116], [238, 148], [234, 218], [160, 234], [108, 206]]),
      prism(472, 490, [[164, 172], [220, 168], [226, 214], [168, 222]]),
      prism(428, 470, [[138, 26], [188, 22], [220, 70], [190, 116], [132, 119.5]]),
      // Tower roots beside Water Tower Village.
      prism(390, 410, [[190, 120], [236, 150], [232, 214], [190, 210]]),
      prism(414, 452, [[108, 206], [116, 120], [60, 118], [24, 140], [20, 210], [64, 232], [112, 226]]),
    ],
    streets: [
      // A helix round the Crane Well.
      B.street('lobby-ring', 'Lobby ring', 7, [[134, 414, 164], [140, 418, 140], [168, 421, 136], [184, 425, 156], [180, 429, 184], [152, 433, 194], [126, 437, 184], [120, 441, 158], [130, 445, 134], [158, 448, 126]]),
      B.street('north-gallery', 'North gallery', 6, [[158, 448, 126], [160, 446, 98], [168, 444, 64], [164, 446, 34]]),
      B.street('gold-walk', 'Gold walk', 6, [[158, 448, 126], [192, 453, 130], [214, 458, 154], [212, 463, 182], [188, 468, 208], [206, 475, 208], [214, 482, 190], [196, 489, 180]]),
      B.street('gondola-walk', 'Gondola walk', 5, [[184, 425, 156], [212, 431, 170], [218, 438, 196], [190, 445, 222], [156, 442, 220], [126, 437, 184]]),
      B.street('service-stair', 'Service stair', 4, [[184, 425, 156], [204, 417, 140], [222, 409, 156], [220, 400, 180], [202, 394, 196]]),
      B.street('clerks-terrace', 'Clerks’ terrace', 4, [[160, 446, 98], [186, 452, 90], [200, 456, 68], [182, 450, 44], [164, 446, 34]]),
      B.street('counting-house', 'Counting-house row', 6, [[126, 437, 184], [100, 434, 192], [70, 428, 206], [40, 422, 186], [38, 417, 156], [66, 420, 136], [98, 430, 140], [120, 441, 158]]),
      B.street('audit-lane', 'Audit lane', 3.5, [[70, 428, 206], [62, 437, 176], [84, 436, 160], [98, 430, 140]]),
    ],
    places: [
      B.place('atrium', 'Tianheng atrium', 458, 14, [[202, 140], [222, 144], [226, 164], [206, 166]]),
    ],
    landmark: mark('balance-beam', 'The gold balance-beam crown', [184, 490, 196], [box(176, 188, 192, 200, 474, 490)], '天衡'),
    machine: { name: 'Window-washer gondolas', at: [140, 418, 140] },
    levelFrom: [134, 414, 164], levelTo: [196, 489, 180],
  },
];
