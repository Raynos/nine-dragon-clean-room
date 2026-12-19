/** Metro, 40-110 m: the upper half of the Undercity. */
import { at, box, drum, mark, prism } from '../make';
import type { District } from '../types';

const G = at('ghost-station');
const U = at('furnace-ward');
const C = at('pump-cathedral');

export const METRO: readonly District[] = [
  {
    id: 'ghost-station', n: 19, name: 'Ghost Station', zh: '鬼站', stratum: 'metro',
    heights: [60, 110], levels: [9, 10], route: 'descent',
    volumes: [
      prism(60, 102, [[-64, -100], [-10, -126], [44, -120], [44, -22], [-40, -22], [-70, -55]]),
      prism(68, 110, [[44, -120], [110, -122], [152, -96], [148, -36], [96, -20], [44, -22]]),
      prism(74, 106, [[110, -122], [152, -96], [196, -104], [204, -150], [150, -164]]),
      prism(72, 106, [[-10, -126], [44, -120], [110, -122], [128, -141], [110, -190], [10, -200], [-30, -160]]),
    ],
    streets: [
      G.street('platform-west', 'West platform', 8, [[-56, 66, -60], [-20, 68, -64], [22, 70, -58]]),
      G.street('rim', 'Throat rim', 4, [[22, 70, -58], [28, 74, -82], [52, 78, -86], [74, 82, -70], [76, 81, -44], [57, 80, -32], [32, 75, -34], [22, 70, -58]]),
      G.street('platform-east', 'East platform', 8, [[74, 82, -70], [105, 84, -72], [140, 88, -78]]),
      G.street('dead-market', 'Dead market', 5, [[105, 84, -72], [114, 92, -96], [84, 97, -110], [42, 99, -108], [4, 94, -112], [-24, 86, -104], [-38, 76, -84], [-20, 68, -64]]),
      G.street('exit-a', 'Exit A', 5, [[84, 97, -110], [118, 104, -108]]),
      G.street('exit-b', 'Exit B hall', 5, [[-56, 66, -60], [-52, 74, -42], [-36, 82, -30]]),
      G.street('mezzanine', 'Mezzanine', 5, [[76, 81, -44], [100, 90, -32], [130, 96, -50], [140, 88, -78]]),
      G.street('track-bed', 'Track bed', 6, [[-20, 68, -64], [-38, 63, -74], [-58, 60.5, -84]]),
      G.street('depot', 'Depot sidings', 6, [[140, 88, -78], [160, 84, -108], [184, 80, -128], [160, 78, -146], [140, 86, -130], [114, 92, -96]]),
      G.street('sleepers-row', 'Sleepers’ row', 6, [[42, 99, -108], [50, 96, -136], [84, 92, -156], [66, 87, -182], [24, 83, -178], [0, 80, -152], [4, 94, -112]]),
      G.street('signal-lane', 'Signal lane', 3.5, [[84, 92, -156], [110, 88, -148], [140, 86, -130]]),
    ],
    places: [
      G.place('market-hall', 'Platform market', 84, 14, [[92, -84], [118, -84], [122, -62], [94, -60]]),
    ],
    landmark: mark('station-clock', 'The station clock, stopped at 9:40', [96, 95, -88], [box(94, 98, -89, -87, 92, 98)]),
    machine: { name: 'Dead escalators; a lift station', at: [57, 80, -32] },
    levelFrom: [118, 104, -108], levelTo: [-58, 60.5, -84],
  },
  {
    id: 'furnace-ward', n: 20, name: 'Furnace Ward', zh: '洪爐', stratum: 'metro',
    heights: [45, 110], levels: [10, 11], route: 'descent',
    volumes: [
      prism(45, 98, [[-152, -32], [-85, -36], [-60, -10], [-58, 62], [-88, 99], [-140, 92], [-166, 30]]),
      // The chimney stack: climbs past Temple Street's feet.
      prism(60, 124, [[-152, -32], [-166, 30], [-212, 24], [-206, -34]]),
      prism(48, 86, [[-140, 92], [-88, 99], [-92, 142], [-138, 138]]),
      prism(50, 94, [[-138, 138], [-92, 142], [-48, 150], [-44, 206], [-110, 216], [-150, 190]]),
    ],
    streets: [
      U.street('foundry-row', 'Foundry row', 7, [[-116, 60, 25], [-140, 64, 12], [-168, 69, -4], [-192, 74, 2]]),
      U.street('gantry', 'Bucket gantry', 3.5, [[-192, 74, 2], [-196, 82, -20], [-172, 88, -24], [-146, 92, -18], [-112, 93, -26], [-80, 88, -20], [-66, 80, 8], [-64, 73, 28], [-66, 66, 44], [-78, 60, 48]]),
      U.street('chimney-stair', 'Chimney stair', 4, [[-146, 92, -18], [-164, 99, -2], [-186, 106, 10], [-200, 114, -4], [-190, 120, -22]]),
      U.street('slag-lane', 'Slag lane', 5, [[-96, 60, 54], [-100, 55, 78], [-118, 52, 106], [-108, 57, 130]]),
      U.street('smith-street', 'Smith street', 5, [[-118, 52, 106], [-128, 58, 84], [-146, 65, 52], [-140, 64, 12]]),
      U.street('the-pour', 'The pour', 5, [[-100, 55, 78], [-78, 49, 72], [-64, 47, 38], [-70, 46, 5], [-92, 46, -20], [-126, 48, -18]]),
      U.street('casting-row', 'Casting row', 6, [[-108, 57, 130], [-98, 60, 156], [-66, 64, 164], [-64, 70, 192], [-102, 75, 202], [-132, 80, 184], [-126, 74, 156], [-108, 57, 130]]),
    ],
    places: [
      U.place('furnace-court', 'Furnace court', 60, 22, [[-118, 2], [-96, -6], [-74, 0], [-70, 30], [-76, 52], [-98, 58], [-118, 46]], 'lantern-well'),
    ],
    landmark: mark('great-furnace', 'The Great Furnace', [-96, 56, 25], [drum(-96, 25, 8, 46, 59, 8)]),
    machine: { name: 'Slag-bucket cranes', at: [-112, 93, -26] },
    levelFrom: [-78, 60, 48], levelTo: [-126, 48, -18],
  },
  {
    id: 'pump-cathedral', n: 21, name: 'Pump Cathedral', zh: '泵殿', stratum: 'metro',
    heights: [35, 110], levels: [13, 13], route: 'climb',
    volumes: [
      prism(35, 92, [[24, 94], [60, 84], [104, 94], [106, 182], [60, 200], [24, 186]]),
      prism(62, 110, [[106, 108], [150, 118], [194, 158], [188, 216], [140, 224], [106, 182]]),
      prism(44, 90, [[24, 94], [24, 186], [-20, 182], [-38, 168], [-40, 104], [-20, 92]]),
      prism(72, 110, [[150, 118], [194, 158], [240, 150], [238, 84], [178, 78]]),
    ],
    streets: [
      C.street('engine-ring', 'Engine ring', 5, [[34, 40, 137], [40, 40, 116], [60, 41, 112], [80, 42, 128], [78, 42, 156], [52, 41, 164], [34, 40, 137]]),
      C.street('flywheel-stair', 'Flywheel stair', 5, [[80, 42, 128], [98, 51, 116], [86, 59, 100], [58, 65, 94], [34, 70, 106], [31, 75, 128]]),
      C.street('catwalk', 'Flywheel catwalk', 4, [[31, 75, 128], [32, 75, 154], [54, 76, 170], [84, 78, 160], [92, 78, 136]]),
      C.street('aisle', 'East aisle', 7, [[92, 78, 136], [114, 80, 138], [138, 83, 152], [148, 85, 170]]),
      C.street('drain-lane', 'Clinic drain', 4, [[114, 80, 138], [132, 90, 130], [152, 98, 138], [172, 105, 158]]),
      C.street('valve-vault', 'Valve vault', 4, [[172, 85, 190], [180, 89, 204], [160, 95, 218], [132, 99, 206], [118, 91, 182], [114, 80, 158], [114, 80, 138]]),
      C.street('sump-walk', 'Sump walk', 4, [[52, 41, 164], [60, 46, 184], [86, 54, 178], [99, 63, 164], [100, 71, 148], [92, 78, 136]]),
      C.street('boiler-row', 'Boiler row', 5, [[34, 70, 106], [8, 66, 112], [-20, 61, 110], [-28, 55, 140], [-10, 50, 166], [12, 47, 160], [23, 45, 150], [34, 40, 137]]),
      C.street('soot-lane', 'Soot lane', 3, [[-20, 61, 110], [-2, 56, 134], [-10, 50, 166]]),
      C.street('filter-walk', 'Filter walk', 4, [[152, 98, 138], [176, 94, 118], [210, 88, 104], [226, 94, 128], [206, 101, 146], [172, 105, 158]]),
    ],
    places: [
      C.place('loft', 'Coffin loft', 85, 20, [[136, 170], [158, 166], [176, 176], [178, 196], [164, 208], [138, 204]], 'coffin-well'),
    ],
    landmark: mark('flywheel', 'The 30 m flywheel, turning', [60, 70, 104], [box(45, 75, 102, 106, 43, 63)]),
    machine: { name: 'Pistons, 20 m each stroke', at: [55, 42, 137] },
    levelFrom: [34, 40, 137], levelTo: [172, 105, 158],
  },
];
