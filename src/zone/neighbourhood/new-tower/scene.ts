import type { Scenery } from '../scenery';
import { sorting } from './arch';
import { sample } from './bench';
import { tracing } from './folds';
import { hands } from './hands';
import { rounds } from './post';
import { snag } from './tail';
import { brothers } from './trial';
import { washing } from './washer';

export function show(street: Scenery) {
  sample(street);
  brothers(street);
  sorting(street);
  tracing(street);
  rounds(street);
  washing(street);
  snag(street);
  hands(street);
}
