// What of Station Road's own stands in an enemy's way or bears him, for the walking floors that are felt out ahead (src/zone/city/bake.ts): all of it but the
// unseen edges over the railing, which hold only him.
import type { Solid } from '../../core/place';
import { backTreads, isBackSlope } from './bridge';
import { shapes } from './shapes';

export const floors = (): Solid[] => [...(shapes({ phone: false }).ground.solids as Solid[]).filter((q) => !q.edge && !isBackSlope(q)), ...backTreads()];

// East Cliff hall has four 42 cm treads. Across the three open lines of
// the doorway, the half-metre grid skips from 250.56 to 251.12. Sample
// the third and fourth treads on their granite, clear of both piers.
export const lanes = [{
  min: { x: 189.49, y: 250.70, z: 11.49 },
  max: { x: 190.01, y: 251.49, z: 12.51 },
  dx: -.18, dz: 0,
}];
