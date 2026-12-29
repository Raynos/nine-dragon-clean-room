import type { Scenery } from '../scenery';
import { moons } from './moons';
import { people } from './shift';
import { papers } from './paper';

export function show(street: Scenery) {
  papers(street);
  moons(street);
  people(street);
}
