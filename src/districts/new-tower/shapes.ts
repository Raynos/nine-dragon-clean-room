// The New Tower's shapes: all that is drawn and reckoned, without a picture, so that a worker can do it while he is still on the square
// (src/zone/city/shapes.ts). The gate's leaves, which a mission folds back, Mak's doors, which turn, and the men behind them are in look.ts.
import { Shape } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { bays, bridge, front, gate, walks } from './foot';
import { room } from './mak';

export const shapes: Shapes = () => {
  const s = new Shape(), wet = new Shape(), mak = new Shape(); bridge(s, wet, walks()); gate(s, wet); bays(s); front(s); room(mak);
  return { look: { shapes: { 'new-tower': s, 'mak-room': mak }, wet }, lamps: [...s.lamps, ...mak.lamps], solids: [], ground: { solids: [] }, prints: [] };
};
