// The First Station's shapes: all that is drawn and reckoned, without a picture, so that a worker does it while he is still somewhere else
// (src/zone/city/shapes.ts). The art out of the catalogue, the enamel plates and the zone are in look.ts.
import { Set4 } from '../../one/m4/build';
import type { Shapes } from '../../zone/city/shapes';
import { floors } from './floors';
import { parts } from './hall';
import { FLOOR as F } from './where';

/** the kitchen at the head of the tables: its gear is art, and solid here */
const KITCHEN = { x: -65.6, y: F + 0.5, z: -1.3, hx: 2.1, hy: 0.5, hz: 0.45, tone: 'wall' } as const;
export const shapes: Shapes = () => {
  const sets = parts(false, true).map((part) => { const s = new Set4(); part(s); return s; });
  return { look: { shapes: Object.fromEntries(sets.map((s, i) => [`part ${i}`, s.shape])) }, lamps: sets.flatMap((s) => s.shape.lamps), solids: sets.flatMap((s) => s.light), prints: [], ground: { solids: [...sets.flatMap((s) => s.solids), ...floors(), KITCHEN] } };
};
