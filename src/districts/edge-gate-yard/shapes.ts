// The freight yard's shapes, for a worker (src/zone/city/shapes.ts). What moves is in ./look.ts, for it is asked anew for every picture.
import { Shape } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { box, stair } from './box';
import { deck, paving } from './dressing';
import { line } from './line';
import { solids } from './solids';
import { yardStair } from '../yard-stair/open';

export const shapes: Shapes = () => {
  const yard = new Shape(), out = new Shape(), wet = new Shape(); deck(yard, yardStair()); box(yard); stair(yard); line(out); paving(wet);
  return { look: { shapes: { yard, 'line out': out }, wet }, lamps: [...yard.lamps, ...out.lamps], prints: [], solids: [], ground: { solids: solids(yardStair()) } };
};
