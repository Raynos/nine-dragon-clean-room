/**
 * Where the Mass opens to the sky. Each opening has its own shape, so you know where you are by the sky you
 * see. Only the Throat runs the full height; every other one starts over its own streets, leans aside as it
 * rises, and is crossed by whatever streets it meets. The Floor and the Metro keep the Throat's coin alone.
 */
import type { Sky, Vec2, WellSection } from './types';

type Ring = readonly Vec2[];
/** A cut at height y: the ring moved by (dx, dz) and scaled, wider towards the top, so the sky is more than a sliver. */
const at = (y: number, dx: number, dz: number, poly: Ring, kx = 1, kz = kx): WellSection => {
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cz = poly.reduce((s, p) => s + p[1], 0) / poly.length;
  return { y, poly: poly.map((p): Vec2 => [cx + (p[0] - cx) * kx + dx, cz + (p[1] - cz) * kz + dz]) };
};
const ring = (cx: number, cz: number, rx: number, rz: number, bump: readonly number[]): Ring =>
  bump.map((b, i): Vec2 => [cx + Math.cos((i / bump.length) * 2 * Math.PI) * rx * b, cz + Math.sin((i / bump.length) * 2 * Math.PI) * rz * b]);

/** Over Carp Canyon: a ribbon 115 m long, 13 m wide, with a kink at each end. */
const RIBBON: Ring = [[70, 102], [104, 107], [146, 101], [182, 106], [182, 119], [146, 114], [104, 120], [70, 115]];
/** Over the square: torn edges. */
const TORN: Ring = [[32, -20], [46, -9], [58, -27], [70, -11], [90, -21], [83, 1], [93, 17], [70, 11], [57, 25], [47, 8], [28, 13], [38, -4]];
/** Up past the Vein Well: a crack that turns twice on the way. */
const CRACK: Ring = [[-178, -42], [-160, -49], [-142, -38], [-126, -45], [-124, -34], [-142, -26], [-160, -37], [-177, -30]];
const SLOT: Ring = [[14, 91], [40, 86], [68, 92], [68, 102], [40, 97], [15, 102]];
/** The hidden one, over one corner of Parlour street: a slit 26 m long and 5 m wide where it starts. */
const BLADE: Ring = [[119, -74], [132, -74.6], [145, -74], [145, -69], [132, -69.4], [119, -69]];
const OVAL: Ring = ring(62, 186, 14, 11, [1, 1.08, 0.94, 1.1, 1, 1.05, 0.96, 1.12]);
const ROUND: Ring = ring(152, 159, 14, 12, [1, 1, 1, 1, 1, 1, 1, 1]);
const SQUARE: Ring = ring(-76, -111, 13, 12, [1, 1.3, 1, 1.3, 1, 1.3, 1, 1.3]);
const BOWL: Ring = ring(168, -36, 24, 20, [1, 0.9, 1.1, 1.05, 0.95, 1.1, 1, 0.9, 1.05, 1]);

export const SKIES: readonly Sky[] = [
  { id: 'carp-ribbon', name: 'The Ribbon', shape: 'a long ribbon', spire: true, sections: [at(306, 0, 0, RIBBON), at(350, 0, 4, RIBBON, 1, 1.3), at(400, -3, 9, RIBBON, 1, 1.7), at(500, -6, 13, RIBBON, 1.05, 2.4)] },
  { id: 'square-gap', name: 'The Torn Roof', shape: 'a jagged gap with the Spire in it', spire: true, sections: [at(318, 0, 0, TORN, 1.2), at(360, 3, 2, TORN, 1.4), at(410, 6, -3, TORN, 1.7), at(500, 8, -4, TORN, 2)] },
  { id: 'tank-mouth', name: 'Tank Well’s mouth', shape: 'a leaning oval, dripping', spire: true, sections: [at(382, 0, 0, OVAL), at(415, -7, -6, OVAL, 1.2), at(500, -12, -11, OVAL, 1.7)] },
  { id: 'crane-mouth', name: 'Crane Well’s mouth', shape: 'a clean round', spire: true, sections: [at(448, 0, 0, ROUND), at(500, -2, -3, ROUND, 1.5)] },
  { id: 'rain-mouth', name: 'Rain Well’s mouth', shape: 'a square with rain in it', spire: true, sections: [at(418, 0, 0, SQUARE), at(500, 0, 2, SQUARE, 1.6)] },
  { id: 'kite-bowl', name: 'The Kite Bowl', shape: 'a wide bowl with kites in it', spire: true, sections: [at(368, 0, 0, BOWL), at(405, 2, -2, BOWL, 1.4), at(500, 4, -4, BOWL, 2)] },
  { id: 'market-crack', name: 'The Crooked Crack', shape: 'a crooked crack', spire: false, sections: [at(282, 0, 0, CRACK, 1.1, 1.3), at(322, -5, 9, CRACK, 1.2, 1.7), at(368, 2, 2, CRACK, 1.3, 2.3), at(500, -3, 8, CRACK, 1.5, 3.4)] },
  { id: 'steps-slot', name: 'The Bright Slot', shape: 'a bright slot, dead ahead as you climb', spire: false, sections: [at(310, 0, 0, SLOT), at(360, 0, -4, SLOT, 1, 1.5), at(500, 2, -9, SLOT, 1.3, 3)] },
  { id: 'parlour-blade', name: 'The Blade', shape: 'a thin blade of light, a long way up', spire: false, sections: [at(150, 0, 0, BLADE), at(300, 0, 57, BLADE, 1.15, 1.3), at(500, 0, 133, BLADE, 1.7, 2.6)] },
];

/** Openings in the city's outer face: the gates, and a few balconies over nothing. Boxes by their corners. */
export const FACES: readonly { readonly id: string; readonly name: string; readonly on: string; readonly from: readonly [number, number, number]; readonly to: readonly [number, number, number] }[] = [
  { id: 'north-gate', name: 'North gate', on: 'through-tower-station/north-road', from: [-9, 250, -250], to: [11, 300, -238] },
  { id: 'east-gate', name: 'East gate', on: 'dragon-gate-square/east-road', from: [226, 250, -9], to: [250, 278, 11] },
  { id: 'south-gate', name: 'South gate', on: 'eighteen-steps/south-road', from: [-11, 250, 236], to: [11, 305, 250] },
  { id: 'west-gate', name: 'West gate', on: 'west-market/gate-road', from: [-250, 250, -10], to: [-236, 305, 10] },
  { id: 'cliff-balcony', name: 'The cliffside balcony', on: 'hanging-wall/delivery-lane', from: [236, 222, 82], to: [250, 250, 106] },
  { id: 'gas-balcony', name: 'The gasmen’s balcony', on: 'dragon-vein/gas-main', from: [-250, 245, -82], to: [-228, 270, -58] },
  { id: 'kite-window', name: 'The north window', on: 'through-tower-station/tower-stair', from: [-60, 280, -250], to: [-38, 308, -213] },
];
