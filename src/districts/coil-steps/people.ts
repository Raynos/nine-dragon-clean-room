import type { People } from '../../zone/people';
import { tender } from './where';

export const people: People = {
  work: true,
  stands: [
    { id: 'ah-so', is: 'coil-so', name: 'Ah So, coil winder', voice: 'shop',
      at: tender, hours: [6, 20], does: 'grips', facing: Math.PI,
      dye: { coat: [.11, .28, .24], trim: [.83, .55, .21], legs: [.064, .055, .04] } },
    { id: 'uncle-chung', is: 'coil-chung', name: 'Uncle Chung, rewinder', voice: 'porter',
      at: tender, hours: [20, 6], does: 'over', facing: Math.PI,
      dye: { coat: [.35, .115, .048], trim: [.09, .18, .23], legs: [.032, .053, .073] } },
  ],
  rounds: [],
};
