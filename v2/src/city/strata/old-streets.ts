/** Old Streets, 110-180 m. */
import { at, box, drum, mark, prism } from '../make';
import type { District } from '../types';

const S = at('sparrow-town');
const T = at('temple-street');
const C = at('coffin-row');
const B = at('black-lotus');

export const OLD_STREETS: readonly District[] = [
  {
    id: 'sparrow-town', n: 15, name: 'Sparrow Town', zh: '雀城', stratum: 'old-streets',
    heights: [120, 180], levels: [8, 9], route: 'descent',
    volumes: [
      prism(120, 172, [[-22, -62], [4, -112], [50, -126], [52, -8], [2, -4], [-20, -26]]),
      prism(126, 180, [[50, -126], [106, -132], [146, -92], [138, -20], [92, -2], [52, -8]]),
      prism(134, 174, [[106, -132], [146, -92], [190, -100], [196, -160], [140, -178]]),
      prism(130, 172, [[146, -92], [138, -20], [176, -6], [214, -40], [190, -100]]),
    ],
    streets: [
      // A helix twice round the Throat.
      S.street('tile-helix', 'Tile helix', 5, [
        [32, 126, -28], [18, 128, -58], [28, 131, -88], [56, 134, -92], [80, 138, -78], [82, 142, -48], [62, 145, -36],
        [38, 149, -32], [12, 153, -44], [8, 157, -78], [36, 161, -104], [76, 164, -100], [96, 168, -68], [94, 172, -40],
      ]),
      S.street('net-walk', 'Net-menders’ walk', 3, [[18, 128, -58], [32, 126.5, -56]]),
      S.street('parlour-street', 'Parlour street', 7, [[80, 138, -78], [106, 140, -82], [132, 146, -72], [128, 152, -42], [108, 160, -22], [94, 172, -40]]),
      S.street('tile-bridge', 'Tile bridge', 3.5, [[8, 157, -78], [52, 161, -75], [96, 168, -68]], { bridge: true }),
      S.street('cricket-lane', 'Cricket lane', 3.5, [[12, 153, -44], [-12, 146, -52], [-14, 138, -30], [4, 131, -14], [32, 126, -28]]),
      S.street('exit-stairs', 'Exit stairs lane', 4, [[56, 134, -92], [86, 131, -114], [120, 128, -112]]),
      S.street('bookies-row', 'Bookies’ row', 5, [[106, 140, -82], [140, 146, -104], [172, 154, -118], [164, 161, -146], [134, 160, -138], [104, 156, -118], [76, 164, -100]]),
      S.street('cage-row', 'Birdcage row', 4, [[128, 152, -42], [156, 149, -34], [190, 144, -42], [196, 150, -70], [166, 154, -82], [132, 146, -72]]),
    ],
    places: [
      S.place('sparrow-court', 'Sparrow court', 140, 26, [[98, -94], [118, -94], [120, -74], [100, -70]]),
    ],
    landmark: mark('sparrow-neon', 'The green 雀 neon across the Throat', [66, 152, -42], [box(64, 68, -43, -41, 148, 156)], '雀'),
    machine: { name: 'A lift station; balconies a grapple apart', at: [62, 145, -36] },
    levelFrom: [94, 172, -40], levelTo: [120, 128, -112],
  },
  {
    id: 'temple-street', n: 16, name: 'Temple Street', zh: '廟街', stratum: 'old-streets',
    heights: [110, 175], levels: [7, 8], route: 'descent', slice: 2,
    volumes: [
      prism(110, 160, [[-153, -24], [-120, -50], [-60, -48], [-32, -20], [-30, 52], [-58, 94], [-130, 98], [-164, 52], [-165, 40]]),
      prism(128, 175, [[-153, -24], [-165, 40], [-164, 52], [-206, 46], [-210, -28]]),
      // The bell tower: stands up beside Taiping Ward and Pear Garden.
      prism(126, 194, [[-32, -16], [-9, -9], [-4, 20], [-31, 22]]),
      prism(118, 164, [[-130, 98], [-58, 94], [-44, 140], [-62, 196], [-136, 200], [-166, 150]]),
      prism(116, 166, [[-120, -50], [-60, -48], [-44, -96], [-70, -146], [-136, -140], [-150, -90]]),
    ],
    streets: [
      // A helix round the Lantern Well.
      T.street('temple-street', 'Temple Street', 9, [
        [-62, 118, -6], [-94, 121, -22], [-126, 126, -10], [-142, 131, 20], [-132, 137, 56], [-102, 142, 72], [-70, 147, 66], [-48, 151, 42],
      ]),
      T.street('exit-c-lane', 'Behind the temple', 4, [[-40, 115, 16], [-52, 118, 18]]),
      T.street('food-lane', 'Food lane', 5, [[-126, 126, -10], [-110, 121, -38], [-80, 116, -40], [-54, 113, -30], [-42, 114, -6], [-40, 115, 16]]),
      T.street('incense-steps', 'Incense steps', 5, [[-48, 151, 42], [-38, 155, 12], [-24, 162, 2]]),
      T.street('bell-stair', 'Bell tower stair', 3.5, [[-24, 162, 2], [-12, 168, 10], [-18, 174, -8], [-28, 180, 4], [-20, 186, 14]]),
      T.street('fortune-lane', 'Fortune-tellers’ lane', 4, [[-142, 131, 20], [-172, 141, 32], [-194, 151, 14], [-188, 160, -12]]),
      T.street('south-lane', 'Candle lane', 4, [[-102, 142, 72], [-98, 149, 90], [-68, 156, 86]]),
      T.street('joss-lane', 'Joss paper lane', 4, [[-132, 137, 56], [-140, 133, 78], [-110, 126, 88], [-72, 121, 82], [-54, 118, 42]]),
      T.street('wick-makers', 'Wick-makers’ row', 5, [[-98, 149, 90], [-92, 145, 112], [-112, 139, 140], [-140, 134, 160], [-116, 128, 184], [-82, 124, 178], [-70, 130, 146], [-70, 126, 118], [-72, 121, 82]]),
      T.street('bone-readers', 'Bone-readers’ cut', 3, [[-112, 139, 140], [-88, 132, 150], [-70, 130, 146]]),
      T.street('moon-temple-lane', 'Moon temple lane', 5, [[-110, 121, -38], [-112, 128, -62], [-130, 134, -92], [-118, 141, -124], [-84, 147, -126], [-66, 141, -98], [-72, 131, -70], [-80, 116, -40]]),
    ],
    places: [
      T.place('temple-court', 'Temple court', 118, 20, [[-78, -8], [-52, -12], [-46, 16], [-50, 46], [-76, 48]]),
    ],
    landmark: mark('coils', 'The giant incense coils, tips glowing', [-95, 150, 25], [drum(-95, 25, 4, 138, 150, 8)]),
    machine: { name: 'The Lantern Well’s updraft', at: [-95, 118, 25] },
    levelFrom: [-68, 156, 86], levelTo: [-54, 113, -30],
  },
  {
    id: 'coffin-row', n: 17, name: 'Coffin Row', zh: '棺材街', stratum: 'old-streets',
    heights: [115, 180], levels: [13, 14], route: 'climb',
    volumes: [
      prism(115, 162, [[92, 150], [130, 138], [152, 140], [154, 234], [108, 238], [86, 202]]),
      prism(124, 180, [[152, 140], [202, 146], [226, 190], [208, 238], [154, 234]]),
      prism(118, 166, [[92, 150], [86, 202], [108, 238], [60, 240], [4, 214], [0, 160], [40, 140]]),
    ],
    streets: [
      // A helix twice round the Coffin Well.
      C.street('coffin-street', 'Coffin street', 7, [
        [131, 118, 192], [134, 121, 168], [156, 125, 162], [180, 130, 172], [182, 134, 200], [160, 138, 216],
        [130, 142, 212], [110, 147, 190], [120, 152, 160], [146, 156, 148], [182, 160, 154], [204, 166, 180], [198, 171, 212], [170, 175, 226],
      ]),
      C.street('stack-lane', 'Stack lane', 4, [[131, 118, 192], [106, 120, 202], [114, 126, 226], [140, 132, 226], [160, 138, 216]]),
      C.street('paper-lane', 'Paper-offering lane', 4, [[180, 130, 172], [204, 136, 168], [214, 144, 192], [204, 152, 216], [182, 158, 224]]),
      C.street('widows-stair', 'Widows’ stair', 3.5, [[182, 158, 224], [192, 164, 224], [198, 171, 212]]),
      C.street('north-alley', 'North alley', 4, [[182, 160, 154], [180, 158, 146]]),
      C.street('joss-mill-lane', 'Joss mill lane', 5, [[98, 147, 190], [72, 143, 196], [40, 137, 214], [16, 131, 196], [20, 126, 168], [50, 122, 158], [80, 120, 170], [94, 119, 192], [106, 120, 202]]),
      C.street('urn-lane', 'Urn lane', 3, [[40, 137, 214], [44, 129, 188], [50, 122, 158]]),
    ],
    places: [
      C.place('matrons-yard', 'The Matron’s yard', 147, 24, [[94, 178], [114, 176], [116, 198], [104, 206], [92, 200]]),
    ],
    landmark: mark('paper-pagoda', 'A nine-storey paper pagoda, lit inside', [155, 160, 188], [drum(155, 188, 4, 132, 160, 6)]),
    machine: { name: 'Coffin hoists you can ride', at: [142, 121, 186] },
    levelFrom: [131, 118, 192], levelTo: [170, 175, 226],
  },
  {
    id: 'black-lotus', n: 18, name: 'Black Lotus', zh: '黑蓮', stratum: 'old-streets',
    heights: [130, 185], levels: [14, 14], route: 'climb',
    volumes: [
      prism(130, 178, [[162, 8], [206, 2], [210, 60], [208, 126], [172, 128], [156, 70]]),
      prism(130, 185, [[206, 2], [242, 8], [249, 60], [244, 120], [208, 126], [210, 60]]),
    ],
    streets: [
      B.street('lowest-ledge', 'Lowest ledge', 7, [[209, 131, 38], [210, 131, 64], [209, 132, 92]]),
      B.street('clinic-row', 'Clinic row', 6, [[209, 132, 92], [206, 134, 110], [186, 138, 106], [180, 143, 80], [186, 149, 50], [180, 155, 24], [202, 161, 13], [230, 167, 18], [237, 172, 46], [234, 177, 82], [228, 181, 110]]),
      B.street('theatre-walk', 'Theatre walk', 4, [[186, 149, 50], [192, 156, 64], [210, 157, 66], [230, 160, 64], [237, 172, 46]], { bridge: true }),
      B.street('drain-lane', 'Drain lane', 4, [[186, 138, 106], [176, 134, 116]]),
      B.street('stretcher-lane', 'Stretcher lane', 3.5, [[180, 143, 80], [166, 147, 66], [168, 152, 40], [180, 155, 24]]),
      B.street('implant-lane', 'Implant lane', 4, [[206, 134, 110], [228, 139, 108], [240, 147, 92], [239, 155, 74], [230, 160, 64]]),
      B.street('south-alley', 'South alley', 4, [[180, 143, 80], [172, 148, 100], [180, 152, 120]]),
    ],
    places: [
      B.place('theatre', 'The glass operating theatre', 157, 8, [[200, 58], [220, 57], [221, 74], [201, 75]], 'lotus-cut'),
    ],
    landmark: mark('lotus-neon', 'The violet-black lotus neon, turning', [213, 178, 30], [drum(213, 30, 2.5, 171, 178, 8)]),
    machine: { name: 'A stretcher lift; ledges a hook apart', at: [209, 132, 92] },
    levelFrom: [209, 131, 38], levelTo: [228, 181, 110],
  },
];
