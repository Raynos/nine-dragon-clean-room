// Service tackle is bolted to the rail, outside the brake, the hook and the path of the gust.
// These are the places to stand, not centres of posts. North is towards the travel stop.
import { ROAD } from '../../../districts/engine-row/where';
import { stops as watch } from '../../../districts/engine-watch/site';
import { Y } from '../../../districts/wheel-makers/where';

export const foot = (x: number, z: number, y = ROAD) => ({ x, y: y + .05, z });
export const stops = {
  tea: foot(-226.72, -124.83),
  first: foot(-224.04, -122.42), second: foot(-224.06, -117.88), third: foot(-224.16, -113.12),
  cloth: foot(-231.08, -119.47), hub: foot(-233.18, -119.33),
  // The links face the gap between the travel sign and the washing pole.
  order: foot(-226.97, -150.08), links: foot(-224.18, -143.09), knot: foot(-224.04, -132.44),
  kitchen: foot(-225.55, -136.48), drum: foot(-224.19, -127.42), door: foot(-227.16, -143.03),
  five: foot(-227.47, -119.74), three: foot(-224.56, -160.12),
  flag: foot(-227.93, -93.17), bench: foot(-227.49, -122.4),
  hoop: foot(-193.72, -122.66, Y), rise: foot(-186.08, -129.66, Y),
  outside: foot(-213.12, -129.36, 431), high: foot(-186.32, -126.9, 461.5),
  top: watch.sunset,
};
export type Site = keyof typeof stops;
export const shades = ['first', 'second', 'third'] as const;
// The first post clears the canopy pole opposite the stove. Its cord comes
// back to the chalk mark, so a reader need never lean over the rail.
export const posts = shades.map((id, i) => ({
  x: [-223.067, -223.115, -223.188][i], y: ROAD, z: stops[id].z - (i === 0 ? .606 : 0),
}));
export const axle = { x: -233.2, y: ROAD + .896, z: -120.441 };
export const stations = ['kitchen', 'drum', 'door', 'five', 'three'] as const;
export type Station = typeof stations[number];
export const racks: Record<Station, readonly [number, number, number, number]> = {
  kitchen: [-224.166, -136.48, 1.29, -90],
  drum: [-223.238, -127.42, 1.13, -90],
  door: [-228.53, -143.03, 1.18, 90],
  five: [-228.928, -120.69, 1.163, 0],
  three: [-223.55, -160.12, 1.107, -90],
};
export const guests = {
  fung: foot(-226.488, -92.73), aunt: foot(-226.79, -127.01),
  child: foot(-226.84, -125.82), points: foot(-226.49, -125.73),
};
