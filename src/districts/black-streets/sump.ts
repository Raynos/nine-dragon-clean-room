// A single bay between arches 14 and 15. Work, fittings and lamps all
// use the midpoint of the two inner faces, 6 cm clear of the back wall.
import type { Lamp, V3 } from '../../look/parts/shape';
import gorge from './gorge.json';

export const SINKER = 14;
const edge = (n: number, u: number) => {
  const [x, z, turn] = gorge.east[n - gorge.first.east]!, a = turn! * Math.PI / 180;
  return [x! + u * Math.cos(a) - 4.14 * Math.sin(a), z! - u * Math.sin(a) - 4.14 * Math.cos(a)] as const;
};
const [ax, az] = edge(SINKER, 2), [bx, bz] = edge(SINKER + 1, -2);
const angle = Math.atan2(az - bz, bx - ax), s = Math.sin(angle), c = Math.cos(angle);
export const bay = { x: (ax + bx) / 2, z: (az + bz) / 2, turn: angle * 180 / Math.PI,
  width: Math.hypot(ax - bx, az - bz), rows: gorge.rows };
export const onSill = (y: number, u: number, out: number): V3 =>
  [bay.x + u * c + out * s, y, bay.z - u * s + out * c];

export const sumpRows = [1, 3] as const;
export const stations = sumpRows.map((j) => {
  const [x, y, z] = onSill(bay.rows[j]!, 0, 1.12);
  return { x, y: y + .04, z };
});
// Two storm lamps that the sinker left down on the stone, below the
// shutters. They burn oil through the outage, like the one on his belt.
export const oil = { height: .41, out: .32, colour: [1, .56, .24] as V3 };
export const sumpLamps = (): Lamp[] => sumpRows.map(j => ({
  at: onSill(bay.rows[j]! + oil.height, 0, oil.out), colour: oil.colour,
  power: 10.5, reach: 5.3, kind: 'lamp', inside: true,
}));

// The float pauses at each notch. During the short stroke to the next
// notch the catch cannot engage. Read and draw from one city clock so
// that skipping a frame, pausing and returning never advance the count.
export const SUMP = 'black-streets.sump', NAME = "The Sinker's Weight";
export const groove = (k: number): number => 1.08 + k * .355;
export interface Reading { level: number; catch: number }
export function reading(t: number, upper: boolean): Reading {
  const cycle = 1.95, rest = 1.5, n = t / cycle + (upper ? .75 : 0);
  const tick = Math.floor(n), dt = (n - tick) * cycle;
  const level = (k: number) => 2 - Math.abs(2 - k % 4);
  const a = level(tick), b = level(tick + 1);
  const f = Math.max(0, Math.min(1, (dt - rest) / (cycle - rest)));
  return { level: a + (b - a) * f * f * (3 - 2 * f), catch: dt <= rest ? a + 1 : 0 };
}
