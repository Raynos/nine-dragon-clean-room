/** The Dragon's Throat and the nine small Wells. */
import type { Vec2, Well, WellSection } from './types';

/**
 * An irregular ring of eight points. `bump` scales the radius at each point,
 * starting in the east and turning towards the south.
 */
function ring(y: number, cx: number, cz: number, rx: number, rz: number, bump: readonly number[]): WellSection {
  return {
    y,
    poly: bump.map((k, i): Vec2 => {
      const a = (i / bump.length) * Math.PI * 2;
      return [+(cx + Math.cos(a) * rx * k).toFixed(2), +(cz + Math.sin(a) * rz * k).toFixed(2)];
    }),
  };
}

const ROUGH_A = [1, 1.08, 0.94, 1.1, 1, 1.05, 0.96, 1.12];
const ROUGH_B = [1.05, 1.12, 1, 0.98, 1.04, 1.12, 0.95, 1.02];
const ROUND = [1, 1, 1, 1, 1, 1, 1, 1];
/** Corners on the diagonals: a square shaft. */
const SQUARE = [1, 1.3, 1, 1.3, 1, 1.3, 1, 1.3];

const shift = (y: number, dx: number, dz: number, poly: readonly Vec2[]): WellSection =>
  ({ y, poly: poly.map((p): Vec2 => [p[0] + dx, p[1] + dz]) });

const CARP: readonly Vec2[] = [[62, 101], [104, 98], [148, 102], [186, 100], [188, 123], [148, 125], [102, 122], [61, 125]];
const LOTUS: readonly Vec2[] = [[200, 28], [216, 25], [221, 48], [218, 68], [222, 97], [204, 100], [200, 75], [204, 50]];

export const WELLS: readonly Well[] = [
  {
    id: 'throat', name: "Dragon's Throat", zh: '龍喉', spire: true,
    landmark: { name: 'The Spire', at: [62, 495, -78] }, updraft: "the Throat's breath",
    sections: [
      ring(0, 46, -52, 20, 18, ROUGH_A), ring(20, 46, -52, 18, 17, ROUGH_B), ring(45, 45, -52, 16, 15, ROUGH_A),
      ring(80, 48, -55, 15, 14, ROUGH_B), ring(115, 51, -57, 14, 15, ROUGH_A), ring(150, 49, -60, 16, 13, ROUGH_B),
      ring(185, 52, -62, 13, 14, ROUGH_A), ring(215, 55, -64, 17, 15, ROUGH_B), ring(245, 56, -66, 15, 13, ROUGH_A),
      ring(270, 55, -65, 18, 16, ROUGH_B), ring(325, 58, -68, 14, 13, ROUGH_A), ring(350, 60, -71, 16, 14, ROUGH_B),
      ring(400, 60, -74, 13, 14, ROUGH_A), ring(440, 61, -76, 17, 15, ROUGH_B), ring(500, 61, -76, 18, 17, ROUGH_A),
    ],
  },
  {
    id: 'engine-well', name: 'Engine Well', zh: '機井', spire: false,
    landmark: { name: 'the 30 m flywheel, turning', at: [60, 63, 104] }, updraft: 'pump steam',
    sections: [ring(5, 55, 137, 14, 14, ROUND), ring(40, 56, 137, 13, 13, ROUND), ring(75, 55, 139, 14, 13, ROUND)],
  },
  {
    id: 'coffin-well', name: 'Coffin Well', zh: '棺井', spire: false,
    landmark: { name: 'a nine-storey paper pagoda, lit inside', at: [155, 160, 188] },
    sections: [ring(85, 155, 187, 13, 12, SQUARE), ring(130, 157, 186, 12, 11, SQUARE), ring(175, 154, 188, 12, 12, SQUARE)],
  },
  {
    id: 'lotus-cut', name: 'Lotus Cut', zh: '蓮峽', spire: false,
    landmark: { name: 'the violet-black lotus neon, turning', at: [213, 178, 30] }, updraft: 'clinic exhaust',
    sections: [shift(130, 0, 0, LOTUS), shift(172, 2, -3, LOTUS), shift(215, -1, 2, LOTUS)],
  },
  {
    id: 'carp-canyon', name: 'Carp Canyon', zh: '金鯉峽', spire: true,
    landmark: { name: 'the Golden Carp House', at: [122, 285, 110] }, updraft: 'kitchen heat',
    sections: [shift(200, 1, 0, CARP), shift(255, 0, -1, CARP), shift(310, 2, -4, CARP)],
  },
  {
    id: 'tank-well', name: 'Tank Well', zh: '水塔井', spire: true,
    landmark: { name: 'the painted 水 on the biggest tank', at: [62, 398, 226] },
    sections: [ring(285, 102, 190, 14, 11, ROUGH_A), ring(330, 84, 189, 12, 10, ROUGH_B), ring(385, 62, 186, 14, 11, ROUGH_A)],
  },
  {
    id: 'crane-well', name: 'Crane Well', zh: '鶴井', spire: true,
    landmark: { name: 'the gold balance-beam crown', at: [184, 490, 196] }, updraft: 'wind',
    sections: [ring(375, 155, 162, 14, 11, ROUND), ring(412, 153, 160, 13, 12, ROUGH_B), ring(450, 152, 159, 14, 12, ROUND)],
  },
  {
    id: 'lantern-well', name: 'Lantern Well', zh: '燈井', spire: false,
    landmark: { name: 'the giant incense coils, tips glowing', at: [-95, 150, 25] }, updraft: 'furnace heat',
    sections: [ring(60, -95, 25, 15, 19, ROUND), ring(120, -96, 24, 14, 17, ROUGH_B), ring(188, -94, 27, 14, 16, ROUGH_A)],
  },
  {
    id: 'vein-well', name: 'Vein Well', zh: '脈井', spire: false,
    landmark: { name: 'the Dial, an 8 m brass pressure gauge', at: [-176, 222, -38] }, updraft: 'steam vents, firing in turn',
    sections: [ring(181, -154, -38, 13, 12, ROUGH_A), ring(230, -156, -40, 12, 11, ROUGH_B), ring(285, -153, -38, 13, 12, ROUGH_A)],
  },
  {
    id: 'rain-well', name: 'Rain Well', zh: '雨井', spire: true,
    landmark: { name: 'the neon teacup (茶)', at: [-120, 372, -108] },
    sections: [ring(330, -76, -113, 13, 11, ROUGH_A), ring(372, -74, -112, 12, 12, ROUGH_B), ring(420, -76, -111, 13, 12, ROUGH_A)],
  },
];
