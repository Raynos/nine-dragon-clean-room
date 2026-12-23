// Where the cliff's face stands behind Coffin Row (cliff.json, measured out of the city's land every 1.5 m).
import cliff from './cliff.json';

/** where the rock's face stands (x) at that height and place along it */
export function rockAt(y: number, z: number): number {
  const { y: [y0, dy], z: [z0, dz], x } = cliff as unknown as { y: [number, number]; z: [number, number]; x: number[][] }, a = Math.min(x.length - 1.001, Math.max(0, (y - y0) / dy)), b = Math.min(x[0]!.length - 1.001, Math.max(0, (z - z0) / dz)), i = Math.floor(a), j = Math.floor(b), t = a - i, u = b - j;
  return (x[i]![j]! * (1 - u) + x[i]![j + 1]! * u) * (1 - t) + (x[i + 1]![j]! * (1 - u) + x[i + 1]![j + 1]! * u) * t;
}
