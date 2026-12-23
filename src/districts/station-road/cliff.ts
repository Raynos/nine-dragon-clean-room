// The rock behind Station Road: the city draws its hill in one plain grey. A thin face of the shared rock (look/green/face.ts) lies
// close before it, so that nothing reaches into the cliff stair's landings; what is solid stays the city's own.
import type { Face } from '../../look/green/face';

/** the mouth of the railway's tunnel stays open */
const MOUTH = { z0: -3.6, z1: 2.2, y0: 277.4, y1: 284.8 } as const;
/** its line at 251 m, from south to north, measured in city 54ab8281 */
export const ROCK: Face = {
  line: [[208.5, 28], [207.25, 24], [206, 20], [204.75, 16], [203.5, 12], [202, 8], [200.75, 4], [199.25, 0], [197.75, -4], [196, -8], [194.5, -12], [192.75, -16], [192, -20], [190.5, -24], [189.75, -28], [188.75, -32], [187.75, -36], [187.25, -40], [186, -44], [184, -48], [181.25, -52]],
  foot: 251, lean: [.061, 0], low: 250, high: 296, seed: 24, open: ([, y, z], top) => z > MOUTH.z0 && z < MOUTH.z1 && top > MOUTH.y0 && y < MOUTH.y1,
};
