// Measured gaps on the straight eastern lip (x 43). The terrace benches,
// its lamps and the passage to the New Tower keep their places.
export const MAIL = [
  { z: 194.3, width: 2.76, level: 0 },
  { z: 213.2, width: 2.66, level: 1 },
  { z: 232.35, width: 2.92, level: 0 },
] as const;
export function gateRail(a: number, b: number, x: number, z: number): (readonly [number, number, number, number])[] {
  if (a !== 43 || x !== 43 || b !== 185 || z !== 236) return [[a, b, x, z]];
  const out: [number, number, number, number][] = [];
  let at = b;
  for (const q of MAIL) {
    out.push([a, at, x, q.z - q.width / 2]);
    at = q.z + q.width / 2;
  }
  out.push([a, at, x, z]);
  return out;
}
