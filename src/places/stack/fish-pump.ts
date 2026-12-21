import { world } from '../../ground/atlas';
import { vec } from '../../ground/city';
import type { P3 } from '../build';

const at = (p: P3) => vec(world(p));
export const FISH_PUMP = {
  gauge: at([-58.3, 5.66, 56.15]),
  valves: {
    intake: { at: at([-54.9, 4.98, 55.45]), text: 'Bleed the intake' },
    outlet: { at: at([-43.8, 2.76, 57.06]), text: 'Open the return valve' },
    prime: { at: at([-36.7, 1.34, 55.36]), text: 'Prime the emergency pump' },
  },
  gang: at([-23.2, -1.36, 56.1]),
  crew: [at([-21.3, -1.74, 54.3]), at([-22, -1.6, 57.5]), at([-26.4, -.72, 55.75])],
} as const;
