// D11, The Foundry: where its workers live, west of the round tower. (The ten lines of the district are in ../foundry.)
// What is true only here: the slag is wheeled home while it still glows, and everybody's washing, soup and feet are warmed by it.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { COUNTER, GATE, Y } from './where';

/** shut until it was walked by keys from end to end */ export const STANDS = false;
const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
export const card: Card = {
  ...(STANDS ? { open: true } : { waits: true }), id: 'foundry-homes', partOf: 'foundry', number: 11, name: 'The Foundry', stops: { stop: 'Foundry Homes' },
  box: { min: { x: -186, y: Y - 2, z: 104 }, max: { x: GATE.x, y: Y + 12, z: 175 } },
  walk: [{ min: { x: -186, y: Y - 1, z: 104 }, max: { x: -161.6, y: Y + 9, z: 148 } }, { min: { x: -184, y: Y - 1, z: 146 }, max: { x: GATE.x, y: Y + 9, z: 175 } }],
  ways: [{ at: { x: -166, y: Y, z: 104.2 }, facing: Math.PI, wide: 8, high: 3.6, over: 6, to: 'slag-road' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(-164.2, 118, 0), stop: spot(-164.2, 108, 0), tea: spot(COUNTER[0] + 1.5, COUNTER[1], -90), 'tea-keeper': spot(COUNTER[0] - .8, COUNTER[1], 90), view: spot(-164.4, 144, 180), 'find 1': spot(-180.6, 143.4, -90), 'find 2': spot(-129.4, 171.4, 45), 'find 3': spot(-181.2, 169.2, -90) },
};
