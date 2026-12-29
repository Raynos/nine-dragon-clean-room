import { court, cross, link, named, type Bay } from '../../zone/rooms/street/courts';
import { MOON_GATES, rim, Y } from '../station-road-end/where';

export const area = 'moon-yard';
const common = { area, owner: 'station-road', length: 13.7, depth: 6, walk: 2.7 };
export const academy: Bay = { ...common, wing: 'school', at: [202.5, Y + .04, 154.8], turn: 90,
  rows: ['rsf', 'rfr', 'sfr', 'frs'], ports: [] };
export const makers: Bay = { ...common, wing: 'paper', at: [182.5, Y + .04, 154.8], turn: -90,
  rows: ['hrr', 'shs', 'trh'], ports: [] };
export const wings = [academy, makers];

// Facing east, the left jamb lies a little farther along the curve.
const crossings = MOON_GATES.map(({ z, width, level }) => {
  const reach = (k: number) => rim(z + k * width / 2) + .075 - academy.at[0];
  return cross(academy, level, academy.at[2] - z, width, [reach(1), reach(-1)], 'station-road-end', 1.28);
});
export const bridges = [...crossings, link(makers, academy, 154.92, 0, 2.37),
  link(makers, academy, 159.86, 1, 2.34)];

export const rooms = [
  ...named(academy, ['ticket six-bars coupling', 'railway buffers train', 'milk-can staff pulley', 'brake banner shutter']),
  ...named(makers, ['paste cane water', 'shadow lamp rack', 'cakes sieve family']),
];
export const street = court(wings, bridges, rooms, 24, 'Station Road', [1, 3], { cakes: 'cakes' });
export const { card, work } = street;
// The two bearings reach a little beyond the deck. The floor polygon
// remains on the walkways, including the two gaps along the light well.
card.box.min.z = 137.44;
card.box.max.z = 170.81;

// A fitted workbench stands against the rail. The cut register and
// goods can change with the station story without losing its base.
export const pastry = {
  size: { width: 1.85, height: .88, depth: .54 },
  centre: { x: 186.8, y: makers.at[1] + 6.8, z: 142.12 },
  approach: { x: 186.8, y: makers.at[1] + 6.85, z: 143.08 },
};
