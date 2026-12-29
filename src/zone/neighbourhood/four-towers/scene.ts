import type { Scenery } from '../scenery';
import { edge } from './edge';
import { kitchensAt } from './kitchens';
import { front } from './road';
import { shift } from './staff';

export function show(street: Scenery): void {
  front(street);
  kitchensAt(street);
  shift(street);
  edge(street);
}
