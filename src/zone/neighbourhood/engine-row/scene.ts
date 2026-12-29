import type { Scenery } from '../scenery';
import { counter } from './counter';
import { mirrors } from './mirrors';
import { signal } from './signal';
import { yard } from './yard';

export function show(street: Scenery): void {
  counter(street);
  yard(street);
  signal(street);
  mirrors(street);
}
