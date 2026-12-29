import { LANDING, spot } from '../../../districts/hum-street/where';

/** s is the distance from the north grating. Only the landing stands eight cm proud. */
export function at(s: number, out: number, up = 0) {
  const [x, y, z] = spot(s, out, up);
  return { x, y, z };
}

export const stops = {
  // Stay clear of the tuning set, the Street Wire handset and the repair keeper.
  radio: at(2.29, 1.4, .05), vane: at(7.83, 1.35, .05),
  clip: at(11.65, 2.44, .05), grate: at(-2.25, 2.37, .05),
  pair: at(-5.39, 3.35, LANDING.up + .05), speaker: at(-.12, 1.43, .05),
};
