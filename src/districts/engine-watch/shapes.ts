// The old tower, its treads and parapet remain the floor. Only the loose roof kit gives way.
import type { Shapes } from '../../zone/city/shapes';
import { Frame } from '../meal-rail/kit';
import { hoist } from './hoist';
import { landing, tea } from './landing';
import { service } from './room';

export const shapes: Shapes = ({ phone }) => {
  const f = new Frame(phone);
  landing(f);
  service(f);
  tea(f);
  hoist(f);
  return {
    look: { shapes: { 'engine-watch': f.s }, wet: f.wet },
    prints: [], lamps: f.s.lamps, solids: f.shade, ground: { solids: f.bodies },
  };
};
