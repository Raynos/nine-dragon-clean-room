// D6, Hum Street: the wire bridge, over which the ribs' electricity goes to Red Door. It is the street's second way: from the stair under its northern end over the gorge to the stair above Red Door. (The ten lines are in ../hum-street.)
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { BAY, CORNER, D, HALF, HUM, LONG, on, RED, START, Y } from './where';

const RAD = Math.PI / 180, mark = (s: number, a: number, turn: number): Mark => { const [x, y, z] = on(s, a, .05); return { at: { x, y, z }, facing: Math.atan2(D[0], D[1]) + turn * RAD }; };
const flat = (s: number, a: number): [number, number] => { const [x, , z] = on(s, a); return [x, z]; }, W = HALF + .2;
export const card: Card = {
  id: 'wire-bridge', partOf: 'hum-street', number: 6, name: 'Hum Street',
  box: { min: { x: 68, y: Y - 2, z: START - .1 }, max: { x: 123.4, y: Y + 6.5, z: -38.6 } },
  // (it lies slantwise, and beside it are both stairs' own boxes)
  floor: [[CORNER[0] - W, START], [CORNER[0] + W, START], [CORNER[0] + W, CORNER[1] - .8], flat(LONG, -W), flat(LONG, W), flat(BAY.s1 + .2, W), flat(BAY.s1 + .2, BAY.out + .2), flat(BAY.s0 - .2, BAY.out + .2), flat(BAY.s0 - .2, W), [CORNER[0] - W, CORNER[1] + .8]],
  walk: [{ min: { x: 67.6, y: Y - .6, z: START - .6 }, max: { x: 123.8, y: Y + 7, z: -38 } }],
  ways: [{ at: { x: HUM.x, y: Y, z: HUM.z }, facing: HUM.facing, wide: 2 * HALF, high: 3, to: 'hum-stair' }, { at: { x: RED.x, y: Y, z: RED.z }, facing: RED.facing, wide: 2 * HALF, high: 3, to: 'stair-to-red-door' }],
  spots: { /** where he gets up after he was beaten */ rise: mark(4, 0, 0), balcony: mark(37.4, 3.2, 90), middle: mark(30, 0, 0), end: mark(64, 0, 180) },
  open: true, stops: {},
};
