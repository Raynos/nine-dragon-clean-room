// What the rooms on ring 1 have and no other room has: the Drum's pipes leak into every one of them. A hand of black water stands on the floor, boards lie in it on bricks, a line on the
// walls shows how high it once stood, and a pipe drips into a pail.
import { BARE, BRASS, STEEL, WOOD, between, dye, plain } from '../../look/things/make';
import type { Look } from '../../look/things/thing';

const own = (name: string, size: readonly [number, number, number], draw: Look['draw']): Look => ({ kind: 'own', name, taste: [], use: 'none', size, draw });
const WATER = plain([0.025, 0.075, 0.075], { wet: 1 }), SLIME = plain([0.05, 0.085, 0.05], { wet: 0.8 }), CHALKY = plain([0.34, 0.36, 0.3]);
/** m: how high it stands. (His soles are in it: the boards are only drawn, he walks on the floor) */
const DEEP = 0.035;

/** the water over a floor of that size, what it left on the four walls, and rings where it drips */
export const flood = (wide: number, deep: number, line: number): Look => own('standing water', [wide, deep, line], (s, r: () => number) => {
  const w = wide / 2 - 0.01, d = deep / 2 - 0.01; s.quad([-w, DEEP, d], [w, DEEP, d], [w, DEEP, -d], [-w, DEEP, -d], WATER);
  for (const [turn, half, off] of [[0, w, -d], [180, w, -d], [90, d, -w], [-90, d, -w]] as const) s.at([0, 0, 0], turn, () => {
    // (left out where the door is: the wall at +z has it in its middle)
    for (const [a, b] of turn === 180 ? [[-half, -0.62], [0.62, half]] as const : [[-half, half]] as const) {
      const n = Math.max(2, Math.round((b - a) / 0.35)), top = Array.from({ length: n + 1 }, () => line * between(r, 0.86, 1)); for (let i = 0; i < n; i++) { const x0 = a + (b - a) * i / n, x1 = a + (b - a) * (i + 1) / n; s.quad([x0, 0.02, off + 0.006], [x1, 0.02, off + 0.006], [x1, top[i + 1]!, off + 0.006], [x0, top[i]!, off + 0.006], SLIME); s.quad([x0, top[i]!, off + 0.007], [x1, top[i + 1]!, off + 0.007], [x1, top[i + 1]! + 0.012, off + 0.007], [x0, top[i]! + 0.012, off + 0.007], CHALKY); }
    }
  });
});
/** two boards side by side on bricks, a hand over the water: the way one crosses such a room */
export const planks = (long: number): Look => own('boards on bricks', [0.62, long, 0.1], (s, r: () => number) => {
  for (const x of [-0.16, 0.16]) { const t = between(r, 0.5, 0.75), z = between(r, -0.06, 0.06); s.box([x - 0.145, 0.05, -long / 2 + z], [x + 0.145, 0.078, long / 2 + z], dye(BARE, t), { bevel: 0.006 }); }
  for (const z of [-long * 0.36, long * 0.36]) s.box([-0.3, 0, z - 0.06], [0.3, 0.05, z + 0.06], plain([0.2, 0.09, 0.06], { wet: 0.7 }));
});
/** a pipe down the corner that nobody turns off any more, a rag round its joint, a pail under it that is full */
export const leak = (high: number): Look => own('a pipe that leaks', [0.36, 0.36, high], (s) => {
  s.tube([[0, 0.5, 0], [0, high, 0]], 0.045, STEEL, 9); s.tube([[0, 0.5, 0], [0.03, 0.42, 0.05], [0.05, 0.4, 0.09]], 0.045, STEEL, 9); s.tube([[0, 1.2, 0], [0, 1.32, 0]], 0.062, dye(WOOD, 1.4), 9, true); s.tube([[-0.09, 1.72, 0.05], [0.09, 1.72, 0.05]], 0.012, BRASS, 6, true); s.tube([[0, 1.72, 0], [0, 1.72, 0.06]], 0.02, BRASS, 6);
  s.tube([[0.05, 0.4, 0.09], [0.05, 0.27, 0.09]], 0.004, plain([0.4, 0.55, 0.55], { wet: 1, glow: 0.05 }), 4); s.tube([[0.05, 0, 0.09], [0.05, 0.27, 0.09]], 0.12, dye(STEEL, 1.3), 14); s.tube([[0.05, 0.255, 0.09], [0.05, 0.26, 0.09]], 0.11, WATER, 14, true);
});
