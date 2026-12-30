import type { Offshore } from '../ferry';

// Negative codes belong to the stationary city. Leave -.75 to the
// sloping roofs and -1 to the stepped skyline.
export const PODIUM = -.25, FLATS = -.625;

/** Fit the office or apartment block on top of a low shopping arcade.
 * The larger footprint has already been set back from the street.
 * Leave the lift core, roof height and bearing exactly where they were. */
export function podium(house: Offshore, footprint: { wide:number; deep:number }): [Offshore, Offshore] {
  const floors = 2+Math.floor(4*(house.seed*19%1));
  const high = Math.min(3.4*floors, house.high-13.6);
  const base: Offshore = { ...house, wide:footprint.wide, deep:footprint.deep, high, part:PODIUM };
  const wing: Offshore = {
    ...house, part:FLATS, pier:-1, base:high, high:house.high-high,
    wide:Math.min(house.wide,base.wide-2.8),
    deep:Math.min(house.deep,base.deep-3.6),
  };
  return [base,wing];
}
