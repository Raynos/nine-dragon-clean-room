// Irons on Hum Street for his line, hung by hand: over the ribs lie other ribs, so the rule for the whole city finds nothing here. Two hang on the
// beam over the gap and swing him across, one for each way, so that the nearer one always leads on; one brings him up on Auntie Kiu's roof.
import type { Hook } from '../../zone/hooks';
import { BEAM, KIU, ROOF } from './ends';
import { FLOOR, spot } from './where';

export const hooks: readonly Hook[] = [
  { id: 'gap-south', at: spot(BEAM.south, BEAM.out, BEAM.ring), turn: 21, floor: FLOOR, in: 4.5, hangs: .6 },
  { id: 'gap-north', at: spot(BEAM.north, BEAM.out, BEAM.ring), turn: 159, floor: FLOOR, in: 4.5, hangs: .6 },
  { id: 'kiu-roof', at: spot((KIU.from + KIU.shop) / 2 + 2.3, KIU.front + .3, ROOF + 1.35), turn: 90, floor: FLOOR + ROOF, in: 1.6 },
];
