/** Maze, 180-250 m. */
import { at, box, drum, mark, prism } from '../make';
import type { District } from '../types';

const G = at('pear-garden');
const T = at('taiping-ward');
const V = at('dragon-vein');
const H = at('hanging-wall');

export const MAZE: readonly District[] = [
  {
    id: 'pear-garden', n: 11, name: 'Pear Garden', zh: '梨園', stratum: 'maze',
    heights: [190, 245], levels: [6, 7], route: 'descent', slice: 2,
    volumes: [
      prism(190, 236, [[-80, -72], [-40, -114], [20, -120], [46, -104], [44, -18], [-10, -13], [-70, -26]]),
      prism(202, 245, [[44, -50], [74, -52], [80, -18], [44, -18]]),
      prism(204, 245, [[-80, -72], [-70, -26], [-100, -24], [-106, -76]]),
    ],
    streets: [
      G.street('opera-street', 'Opera street', 7, [[35, 215, -64], [12, 214, -60], [-18, 210, -68], [-50, 206, -60], [-76, 208, -50], [-92, 214, -42]]),
      G.street('wall-stair', 'Wall stair', 4, [[35, 215, -64], [28, 221, -86], [18, 228, -104], [-25, 232, -102], [-52, 228, -88], [-82, 222, -70], [-92, 214, -42]]),
      G.street('lift-way', 'Lift way', 5, [[35, 215, -64], [30, 214, -42], [46, 214, -36], [64, 215, -40]]),
      G.street('costume-lane', 'Costume lane', 4, [[-18, 210, -68], [-30, 202, -92], [-2, 196, -104], [22, 192, -90]]),
      G.street('stagehands-alley', 'Stagehands’ alley', 4, [[-50, 206, -60], [-42, 199, -34], [-10, 195, -24], [18, 203, -24], [46, 214, -36]]),
      G.street('mask-lane', 'Mask-makers’ lane', 3.5, [[-92, 214, -42], [-86, 224, -34], [-92, 234, -54], [-98, 240, -70]]),
    ],
    places: [
      G.place('stage', 'The stage, slung over the Throat', 215, 16, [[33, -72], [47, -73], [47, -57], [34, -56]], 'throat'),
      G.place('pear-court', 'Pear court', 206, 14, [[-64, -74], [-40, -76], [-36, -50], [-62, -46]]),
    ],
    landmark: mark('proscenium', 'The gold proscenium hanging in the Throat', [40, 229, -74], [box(34, 46, -75, -73.5, 215, 229)]),
    machine: { name: 'Zigzag stairs down the wall; a lift station', at: [64, 215, -40] },
    levelFrom: [-25, 232, -102], levelTo: [40, 215, -64],
  },
  {
    id: 'taiping-ward', n: 12, name: 'Taiping Ward', zh: '太平坊', stratum: 'maze',
    heights: [185, 240], levels: [4, 5], route: 'descent', slice: 1,
    volumes: [
      prism(185, 230, [[-124, 34], [-70, 24], [-22, 30], [-8, 70], [-25, 107], [-80, 111], [-126, 96]]),
      prism(194, 240, [[-126, 96], [-80, 111], [-84, 156], [-134, 150]]),
      prism(200, 240, [[-22, 30], [18, 36], [26, 86], [-8, 70]]),
      prism(200, 238, [[-124, 34], [-126, 96], [-172, 90], [-168, 40]]),
    ],
    streets: [
      T.street('noodle-street', 'Noodle street', 5, [
        [-96, 187, 54], [-70, 190, 46], [-40, 194, 52], [-20, 199, 74], [-40, 204, 96], [-72, 208, 100], [-100, 212, 84], [-94, 217, 60], [-64, 222, 58], [-36, 226, 70],
      ]),
      T.street('dentists-alley', 'Dentists’ alley', 3, [[-70, 190, 46], [-58, 198, 72], [-72, 208, 100]]),
      T.street('through-alley', 'Through-building alley', 3, [[-100, 212, 84], [-110, 216, 112], [-110, 224, 142], [-92, 231, 142], [-90, 230, 116], [-74, 227, 92], [-64, 222, 58]]),
      T.street('laundry-lane', 'Laundry lane', 4, [[-20, 199, 74], [0, 206, 62], [14, 214, 54], [2, 222, 42], [-18, 226, 50], [-36, 226, 70]]),
      T.street('pipe-mouth', 'Pipe-mouth lane', 4, [[-100, 212, 84], [-132, 208, 78], [-156, 204, 66], [-146, 214, 50], [-118, 220, 48], [-94, 217, 60]]),
      T.street('rooftop-hop', 'Rooftop hop', 3, [[14, 214, 54], [20, 224, 74], [4, 232, 70], [-2, 236, 56]]),
    ],
    places: [
      T.place('noodle-court', 'Mr. Ho’s noodle court', 194, 12, [[-48, 42], [-28, 42], [-26, 60], [-46, 62]]),
    ],
    landmark: mark('hundred-signs', 'A wall of a hundred dentist signs (牙醫)', [-60, 215, 84], [box(-64, -57, 82, 86, 203, 215)], '牙醫'),
    machine: { name: 'Stair shafts through buildings', at: [-110, 224, 142] },
    levelFrom: [-36, 226, 70], levelTo: [-96, 187, 54],
  },
  {
    id: 'dragon-vein', n: 13, name: 'Dragon Vein', zh: '龍脈', stratum: 'maze',
    heights: [180, 250], levels: [5, 6], route: 'descent', slice: 1,
    volumes: [
      prism(180, 237, [[-196, -76], [-150, -96], [-114, -72], [-106, 0], [-112, 22], [-190, 26], [-206, -20]]),
      prism(194, 250, [[-196, -76], [-206, -20], [-242, -14], [-240, -92]]),
      prism(206, 250, [[-150, -96], [-196, -76], [-240, -92], [-226, -136], [-148, -144]]),
    ],
    streets: [
      // A helix round the Vein Well.
      V.street('trunk-street', 'Trunk street', 6, [
        [-138, 181, -38], [-134, 186, -62], [-156, 191, -74], [-182, 196, -58], [-188, 201, -26], [-174, 206, -2], [-144, 211, 2], [-120, 216, -20], [-120, 221, -52], [-138, 226, -80], [-168, 231, -90],
      ]),
      V.street('lantern-landing', 'Lantern landing', 4, [[-138, 181, -38], [-122, 183, -20], [-116, 187, 10]]),
      V.street('valve-lane', 'Valve lane', 4, [[-138, 181, -38], [-142, 182, -16], [-168, 183, -14], [-190, 184, -6]]),
      V.street('family-ledge', 'Family ledge', 3, [[-188, 201, -26], [-214, 208, -30], [-228, 216, -54], [-214, 224, -76], [-186, 228, -86], [-168, 231, -90]]),
      V.street('gas-main', 'Gas main road', 5, [[-168, 231, -90], [-196, 237, -104], [-222, 242, -94], [-232, 246, -70], [-230, 246.5, -42]]),
      V.street('meter-lane', 'Meter lane', 3.5, [[-168, 231, -90], [-160, 238, -118], [-182, 243, -130], [-206, 244, -120], [-222, 242, -94]]),
    ],
    places: [
      V.place('vein-foot', 'Foot of the Vein Well', 181, 22, [[-172, -52], [-152, -56], [-138, -50], [-136, -28], [-154, -20], [-172, -26]], 'vein-well'),
      V.place('gauge-yard', 'Gauge yard', 206, 14, [[-184, -10], [-166, -10], [-162, 14], [-182, 18]]),
    ],
    landmark: mark('the-dial', 'The Dial, an 8 m brass pressure gauge', [-176, 222, -38], [box(-178, -176, -42, -34, 214, 222)]),
    machine: { name: 'Ladder shafts; the Vein Well’s steam', at: [-154, 181, -38] },
    levelFrom: [-230, 246.5, -42], levelTo: [-190, 184, -6],
  },
  {
    id: 'hanging-wall', n: 14, name: 'Hanging Wall', zh: '掛壁村', stratum: 'maze',
    heights: [190, 285], levels: [14, 15], route: 'climb',
    volumes: [
      prism(190, 285, [[66, 98], [190, 98], [190, 168], [130, 176], [68, 170]]),
      prism(240, 285, [[68, 170], [130, 176], [130, 212], [67, 208]]),
      prism(196, 278, [[190, 62], [247, 58], [249, 166], [190, 168]]),
    ],
    streets: [
      H.street('low-lanes', 'Low lanes', 6, [[72, 201, 113], [104, 201, 111], [142, 201, 114], [178, 202, 111], [198, 205, 112]]),
      H.street('coffin-lane', 'Hearse lane', 6, [[94, 192, 150], [124, 194, 156], [156, 197, 152], [182, 201, 138], [198, 205, 112]]),
      H.street('scaffold-street', 'Scaffold street', 5, [
        [198, 205, 112], [210, 211, 132], [198, 217, 152], [166, 221, 148], [130, 225, 142], [96, 229, 138], [74, 235, 148], [84, 242, 162], [114, 248, 164], [150, 254, 160], [182, 260, 156], [208, 265, 146], [220, 269, 120], [214, 273, 92], [206, 275, 76],
      ]),
      H.street('rim-walk', 'Rim walk', 4, [[74, 235, 148], [72, 246, 130], [98, 254, 128], [126, 258, 130], [158, 262, 128], [186, 266, 132], [208, 265, 146]]),
      H.street('top-lane', 'Top lane', 5, [[114, 248, 164], [98, 257, 176], [76, 265, 186], [76, 273, 204], [98, 280, 206], [118, 285, 198]]),
      H.street('bridge-lane', 'Rope-maker’s lane', 4, [[98, 280, 206], [80, 282, 194], [74, 283, 170]]),
      H.street('delivery-lane', 'Delivery lane', 4, [[198, 205, 112], [228, 214, 116], [240, 224, 94], [232, 234, 70], [204, 241, 66]]),
    ],
    places: [
      H.place('cable-station', 'Cable car station', 285, 16, [[90, 176], [116, 178], [122, 204], [92, 203]], 'tank-well'),
    ],
    landmark: mark('carp-neon', 'The Golden Carp House', [122, 285, 110], [
      box(104, 142, 103, 119, 238, 285), box(112, 134, 105, 117, 230, 238),
    ], '金鯉樓'),
    machine: { name: 'Scaffold ladders; the cable car’s bottom station', at: [100, 285, 190] },
    levelFrom: [94, 192, 150], levelTo: [118, 285, 198],
  },
];
