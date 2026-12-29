import type { Vec } from '../../../core/hook';
import { spot } from '../../../look/street/where';

export const p = (x: number, y: number, z: number): Vec => ({ x, y, z });
export const terrace = (s: number, q: number, above = 0): Vec => p(...spot(s, q, above));
const low = (x: number, z: number) => p(x, 64.02, z);
const yard = (x: number, z: number) => p(x, 192.05, z);
export const station = { at: p(127.540183, 250.22, -52.920971), face: 150.1011 };
export const stops = {
  flats: terrace(7.75, 1.89), flap: terrace(10.98, 2.39), wicket: terrace(11.75, 2.48),
  rail: p(128.5, 250.22, -54.5),
  bench: yard(136.34, 1.73), newBench: yard(136.34, 1.73),
  case: yard(132.52, 13.97), lowPin: low(80.54, 19.25),
  dye: low(96.5, 13.99), sea: low(80.54, 19.25), trees: low(95.8, 22.77),
  slit: yard(134.18, 14.9), scar: yard(134.18, 14.9),
  ledge: p(134.5, 158, 21.25), trunk: low(94.23, 25.53),
  board: p(121.5, 124, 37), hall: p(177.397, 192.7, 48.991),
};
export type StopId = keyof typeof stops;

// The vertical name in the gorge, on the north end of the theatre
// (afar.ts). The sign itself is part of the streamed district.
const end = terrace(-1.16, 0);
export const name = p(end.x - 1.75, 224.1, end.z);
export const bearing = Math.atan2(name.x - stops.slit.x, name.z - stops.slit.z);
export const incline = Math.atan2(name.y - stops.slit.y - 1.56,
  Math.hypot(name.x - stops.slit.x, name.z - stops.slit.z));
