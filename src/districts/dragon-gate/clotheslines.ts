import { WELL } from './plan';

const [x0, x1, z0, z1] = WELL;
/** Shared endpoints for the wire geometry, its pegs and the transverse waves. */
export const CLOTHESLINES = [
  { name: 'upper', seed: 24, a: [x0 + 1.4, 243.6, 114], b: [x1 - 1.4, 243.8, 114.8] },
  { name: 'lower', seed: 26, a: [5.4, 240.4, z0 + 1.4], b: [4.6, 240.5, z1 - 1.4] },
] as const;
