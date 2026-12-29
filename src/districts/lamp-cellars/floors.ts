// The six flights between the two food streets are already solid. Across
// 4.32 m the grid sometimes misses two consecutive nosings. Three rises
// (0.526 m) look like a wall. Feel the first, third, fifth, seventh and
// ninth treads under the middle of each flight. From there the grid
// already finds alternate treads. The landings stay on their own lines.
import type { Solid } from '../../core/place';
import type { Lane } from '../../ground/feel';

export const floors = (): Solid[] => [];
export const lanes: Lane[] = [1, -1].flatMap((dir) => {
  const east = dir > 0, base = east ? 13.6 : 17.92, row = east ? 87 : 90;
  return Array.from({ length: 5 }, (_, i) => {
    const x = (east ? 13.5 : 18) + dir * .5 * i;
    const tread = base + dir * (2 * i + .5) * 4.32 / 19;
    return { min: { x, y: 99.8, z: row }, max: { x, y: 120.2, z: row + .5 }, dx: tread - x, dz: 0 };
  });
});
