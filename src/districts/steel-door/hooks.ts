// The one iron on the ledge: over the duct that runs level above the steel door, and up on it.
import type { Hook } from '../../zone/hooks';
import { city, LEDGE, TURN } from './where';

const { pipe } = LEDGE, at = city({ x: 2.4, y: pipe.y + 1.4, z: 1.12 });
export const hooks: readonly Hook[] = [{ id: 'pipe', at: [at.x, at.y, at.z], turn: TURN + 180, floor: city({ x: 0, y: pipe.y + pipe.r, z: 0 }).y, in: 0.5 }];
