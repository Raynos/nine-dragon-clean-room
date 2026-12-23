// How big the things are that stand in the street of shut stalls, and so what is solid of them.
import type { Solid } from '../../core/place';
import { LANE_PROPS } from '../../look/catalogue/lane';
import { WEST_MARKET } from '../../look/catalogue/west-market';
import { BENCHES, CORN, LANES, Y } from './plan';

const solid = (size: readonly number[], x: number, z: number, turn: number): Solid => { const t = turn * Math.PI / 360; return { tone: 'wall', x, y: Y + size[1]! / 2, z, hx: size[0]! * .45, hy: size[1]! / 2, hz: size[2]! * .45, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
export const stood = (): Solid[] => [solid([CORN[3], 1.1, .9], CORN[0], CORN[1], CORN[2]), ...LANES.map(([name, x, z, turn]) => solid(LANE_PROPS[name].size, x, z, turn)), ...BENCHES.map(([x, z, turn]) => solid(WEST_MARKET['market-bench'].size, x, z, turn))];
