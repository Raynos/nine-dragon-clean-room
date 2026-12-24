// What the great floor (floor.ts) and the square before it in the north (square.ts) are both made of: paints, solids, lanterns and railings. City metres come in,
// the hall's own metres go out.
import type { Solid } from '../core/place';
import { LIES } from '../kit/wreck-hall';
import { rail } from '../look/parts/parts';
import type { Paint, Shape, V3 } from '../look/parts/shape';
import { turned } from '../look/things/make';

export type RGB = readonly [number, number, number];
/** city metres into the hall's */ export const X = (x: number): number => x - LIES.x, Z = (z: number): number => z - LIES.z;
/** the floor's edges, in the city's metres: its columns stand 1 m inside them */
export const EDGE = { west: -30.2, east: 32.2, north: 82.8, south: 145.2 } as const;
export const RAW: Paint = { scan: 'concrete-stained', tint: [0.95, 0.93, 0.9], wet: 0.6, grime: 0.9 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.8, 0.74, 0.7], wet: 0.8, grime: 0.9 };
export const RED: Paint = { scan: 'plaster-pink', tint: [1.05, 0.18, 0.11], wet: 0.9, grime: 0.5 }, GOLD: Paint = { scan: 'plaster-pink', tint: [1.1, 0.62, 0.16], wet: 0.8, grime: 0.5 }, TILE: Paint = { scan: 'tile-white', tint: [0.42, 0.66, 0.56], wet: 0.7, grime: 0.6 }, WOOD: Paint = { scan: 'wood-planks', tint: [0.5, 0.36, 0.24], wet: 0.4, grime: 0.8 }, CORD: Paint = { scan: 'plain', tint: [0.02, 0.02, 0.022], wet: 0.5 };
export const SHAFT: Paint = { scan: 'concrete-stained', tint: [0.46, 0.4, 0.37], wet: 0.6, grime: 0.95 };

export const rgb = ([r, g, b]: RGB): [number, number, number] => [r, g, b];
/** from corner to corner in the city's metres, given in the hall's */
export const solid = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Solid['tone'] = 'wall'): Solid => ({ tone, x: X((x0 + x1) / 2), y: (y0 + y1) / 2, z: Z((z0 + z1) / 2), hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
/** a lantern of paper, so wide */
export function paper(s: Shape, [x, y, z]: V3, wide: number, tint: RGB): void {
  turned(s, [x, y, z], Array.from({ length: 9 }, (_, i) => { const a = (0.08 + 0.84 * i / 8) * Math.PI; return [Math.sin(a) * wide / 2, (0.43 - Math.cos(a) * 0.43) * wide] as const; }), { scan: 'plain', tint: rgb(tint), glow: 0.1 }, 12, { paints: Array.from({ length: 8 }, (_, j) => (j < 1 || j > 6 ? CORD : { scan: 'plain', tint: rgb(tint), glow: 0.045 + 0.075 * Math.sin((j + 0.5) / 8 * Math.PI) ** 2 })) });
  s.box([x - wide * 0.16, y + wide * 0.84, z - wide * 0.16], [x + wide * 0.16, y + wide * 0.9, z + wide * 0.16], CORD); s.box([x - wide * 0.14, y - wide * 0.02, z - wide * 0.14], [x + wide * 0.14, y + wide * 0.04, z + wide * 0.14], CORD);
}
/** a wall to the hip with an iron rail on it, from here to there, and what holds him there */
export function edge(s: Shape, x0: number, z0: number, x1: number, z1: number): Solid {
  const along = x0 === x1, h = 0.14; s.box([X(x0) - (along ? h : 0), -1, Z(z0) - (along ? 0 : h)], [X(x1) + (along ? h : 0), 0.55, Z(z1) + (along ? 0 : h)], RAW, { bevel: 0.03 }); rail(s, [[X(x0), 0.55, Z(z0)], [X(x1), 0.55, Z(z1)]], { high: 0.62, every: 1.7, paint: IRON });
  return solid(x0 - (along ? h : 0), x1 + (along ? h : 0), -0.5, 1.17, z0 - (along ? 0 : h), z1 + (along ? 0 : h));
}
