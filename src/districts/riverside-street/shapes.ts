// The street's shapes: all of it stands still, so that a worker can draw it (src/zone/city/shapes.ts).
import type { Solid } from '../../core/place';
import { streetShapes } from '../../look/street/look';
import type { Shapes } from '../../zone/city/shapes';
import { byHand, paving } from './houses';
import { PLAN } from './plan';
import { TABLES } from './tables';
import { GATE, HER, HERS, LONG, MASTS, RAIL, ROAD, on, type V2 } from './where';

interface Flat { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }
const RAD = Math.PI / 180, box = ([x, z]: V2, low: number, high: number, wide: number, deep: number, turn: number): Flat => ({ x, y: ROAD + (low + high) / 2, z, hx: wide / 2, hy: (high - low) / 2, hz: deep / 2, yaw: turn * RAD });
const between = (a: V2, b: V2): V2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], side = (x: number): V2 => { const a = GATE.turn * RAD; return [GATE.at[0] + x * Math.cos(a), GATE.at[1] - x * Math.sin(a)]; };
/** what of ours one bumps into. The strip before her house is ours too: the city leaves a gap there */
export const solidsOf = (): Flat[] => [
  box(between(RAIL[0], RAIL[1]), 0, 1.1, 7.8, 0.1, 69.5), /* (the wall left and right of the gate, and over it) */ box(side(-1.5), 0, 3.4, 0.5, 0.4, GATE.turn), box(side(1.8), 0, 3.4, 1.1, 0.4, GATE.turn), box(side(0), GATE.high + 0.2, 3.4, 2.5, 0.4, GATE.turn), ...MASTS.map(([x, y, z]) => box([x, z], y - ROAD, y - ROAD + 3, 0.2, 0.2, 0)), ...TABLES.map(([l, w]) => box(on(l, w), 0, 0.76, 0.95, 0.95, 0)),
];
const floor = (): Flat => box(on((HER[0] + LONG) / 2, (HERS - 4.6) / 2 - 0.5), -0.3, 0, LONG - HER[0], 2.3, -20.5);
const solid = ({ yaw, ...b }: Flat, tone: Solid['tone']): Solid => ({ tone, ...b, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } });
export const shapes: Shapes = () => { const { look, lamps, prints, solids } = streetShapes(PLAN, byHand), own = solidsOf(); paving(look.wet); return { look, lamps, prints, solids: [...solids, ...own.filter((q) => q.hy > 0.5)], ground: { solids: [...own.map((q) => solid(q, 'wall')), solid(floor(), 'floor')] } }; };
