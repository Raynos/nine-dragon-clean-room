import type { Scenery } from '../scenery';
import { brass } from './brass';
import { moons } from './moons';
import { marked } from './marked';
import { people } from './shift';
import { rail } from './pinwheel';
import { papers } from './paper';
import { traveller } from './traveller';

export function show(street: Scenery) {
  papers(street);
  rail(street);
  moons(street);
  people(street);
  marked(street);
  brass(street);
  traveller(street);
}
