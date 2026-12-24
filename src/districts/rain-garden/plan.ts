// What stands in the rain garden. The earth, the lawns, the pillars and the houses in the north are the city's own; ours is made out of this list (../quarter.ts), and beside it what only this place has (jars.ts, drops.ts).
import type { Solid } from '../../core/place';
import type { Quarter } from '../quarter';
import { LAWN, garden } from './jars';
import { BENCHES, GATE, JARS, LANTERNS, SAND, WAY, Y } from './where';

const box = (x: number, z: number, high: number, half: number): Solid => ({ tone: 'wall', x, y: Y + high / 2, z, hx: half, hy: high / 2, hz: half });
const solids = (): Solid[] => { const t = GATE.turn * Math.PI / 180; return [...JARS.map((j) => box(j.x, j.z, j.high + LAWN, j.r * .86)), ...LANTERNS.map(([x, z]) => box(x, z, .66, .15)), box(SAND.x, SAND.z + .1, .8, .5), ...[-1, 1].map((e) => box(GATE.x + e * Math.cos(t) * (GATE.half + .07), GATE.z - e * Math.sin(t) * (GATE.half + .07), 3, .1))]; };
export const QUARTER: Quarter = {
  plan: { id: 'rain-garden', seed: 911, bare: true, way: WAY.map(([x, z]) => ({ at: [x, Y, z], free: 1.2 })), yard: 4, fronts: [] }, y: Y, ground: [], rails: [], ends: [], lamps: [], lines: [], goods: [], benches: BENCHES,
  things: [['rice-tub', 247.3, -9.2, 0], ['back-basket', 247.4, -8.2, 30], ['rope-coils', 233.8, -28.8, 0]], more: garden, also: solids,
};
