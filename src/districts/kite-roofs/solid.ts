// What of ours one stands on or bumps into: for the shapes, and for the test that flies through it.
import type { Solid } from '../../core/place';
import { NET } from './where';

/** The net along the cliff, from the engine house to where the street turns away, from the towers' feet to under the street. A step off the lip ends here */
export const NETS = [{ x0: 161.6, x1: 167.4, z0: -178.4, z1: -140 }, { x0: 161.6, x1: 169.4, z0: -140, z1: -113.2 }] as const;
export const solidsOf = (): Solid[] => NETS.map(({ x0, x1, z0, z1 }): Solid => ({ tone: 'wall', x: (x0 + x1) / 2, y: NET - .06, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: .06, hz: (z1 - z0) / 2 }));
