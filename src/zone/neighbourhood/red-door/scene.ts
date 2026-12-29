import type { Scenery } from '../scenery';
import { backs } from './backs';
import { cast } from './crew';
import { bench } from './masks';
import { painters } from './paint';
import { receiving } from './screen';
import { theatre } from './stage';
import { windows } from './windows';
import { passages } from './wire';

export function show(street: Scenery): void {
  backs(street);
  theatre(street);
  windows(street);
  bench(street);
  painters(street);
  passages(street);
  receiving(street);
  cast(street);
}
