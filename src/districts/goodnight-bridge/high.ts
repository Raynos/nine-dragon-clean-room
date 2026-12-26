// Where Goodnight Bridge stands high enough to be seen from all over the gorge: the studio, and the three painted gate houses over the street. Only places and paints; tall.ts draws them.
import type { Paint } from '../../look/parts/shape';
import { p } from '../../look/things/make';
import type { Box } from '../../zone/city/district';
import { OVER as EAST } from '../goodnight-bridge-east/where';
import { OVER as END } from '../goodnight-bridge-end/where';
import { DECK, GATE, MID } from './where';

export interface High { house: { x: number; half: number; from: number; to: number; ceiling: number; over: number; roof: number; top?: number }; seed: number; paint: Paint }
/** by the piece of the bridge it stands on */
export const GATES = {
  bridge: { house: GATE, seed: 311, paint: p('wood-planks', [.98, .15, .08], { grime: .5, wet: .35 }) },
  east: { house: EAST, seed: 421, paint: p('wood-planks', [.92, .62, .22], { grime: .6, wet: .35 }) },
  end: { house: END, seed: 433, paint: p('wood-planks', [.3, .56, .5], { grime: .6, wet: .35 }) },
} as const satisfies Record<string, High>;
/** what they stand in place of: the city's plain boxes there */
export const COVERS: readonly Box[] = [{ min: { x: -34.6, y: 344, z: MID - 9.8 }, max: { x: 34.5, y: 392, z: MID + 10.4 } }, ...Object.values(GATES).map(({ house: { x, half } }): Box => ({ min: { x: x - half - .5, y: DECK + .05, z: MID - 10.4 }, max: { x: x + half + .5, y: 368, z: MID + 10.4 } }))];
