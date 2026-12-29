// A broken line down the face of the cliff. Anchor each bridge rail to
// the exact lip of the old road. Do not square off the inclined ends.
type Pair = readonly [number, number];
export const LIP_NORTH: readonly Pair[] = [[-229.3, -213.6], [-228, -210], [-226.3, -204.6], [-225.9, -200.5], [-225.4, -193], [-225.25, -187.3]];
const lip = (z: number): Pair => {
  const i = LIP_NORTH.findIndex(p => p[1] > z), a = LIP_NORTH[i - 1]!, b = LIP_NORTH[i]!;
  return [a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]), z];
};
export const WIND = [
  { z: -206.9, half: 1.21, level: 0 as const },
  { z: -196.48, half: 1.25, level: 1 as const },
].map(q => ({ ...q, start: lip(q.z - q.half), end: lip(q.z + q.half) }));
export const rails = [
  [...LIP_NORTH.slice(0, 2), WIND[0]!.start],
  [WIND[0]!.end, ...LIP_NORTH.slice(2, 4), WIND[1]!.start],
  [WIND[1]!.end, ...LIP_NORTH.slice(4)],
] as const;
