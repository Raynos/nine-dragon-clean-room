// The fixed pictures of the Covered Road and the Square. node v2/src/places/shots.mjs --place=dragon-gate-square
import type { Shot } from '../taiping-ward/cameras';

// (loaded by plain node too, so it repeats two numbers of plan.ts: the heart, and the street's slope)
const HEART = [55, 262, 12] as const, roadY = (x: number): number => 262 - ((x - 105) * 10) / 145;

const heart = (heading: number, look: [number, number, number]): Shot => { const a = (heading * Math.PI) / 180; return { hero: [...HEART], heading, eye: [HEART[0] - Math.sin(a) * 5 + Math.cos(a) * 0.9, HEART[1] + 2.5, HEART[2] + Math.cos(a) * 5 + Math.sin(a) * 0.9], look, fov: 60 }; };
export const SHOTS: Record<string, Shot> = {
  '01-first-step': { hero: [240, roadY(240), 0], heading: 270, eye: [245.4, roadY(245) + 2.5, 0.9], look: [200, 260.5, 0] },
  '02-half-way': { hero: [165, roadY(165), 0], heading: 270, eye: [170.4, roadY(170) + 2.5, 0.9], look: [125, 266, 0] },
  '03-mouth': { hero: [106, 262, 0], heading: 270, eye: [111.6, 264.2, 1.1], look: [60, 267.5, -1], fov: 60 },
  '04-heart-east': heart(88, [105, 266, 6]),
  '05-heart-north': heart(345, [42, 268, -38]),
  '06-heart-west': heart(268, [5, 267.5, 12]),
  '07-heart-south': heart(200, [38, 265.5, 60]),
  '08-rim': { hero: [55.2, 266, -49.4], heading: 80, eye: [50.6, 268.6, -47.2], look: [66, 268.4, -47.6], fov: 60 },
  '10-train-street': { hero: [33, 262, -36], heading: 358, eye: [33.9, 264.5, -30.6], look: [31, 266.5, -60], fov: 60 },
  '11-lantern-arcade': { hero: [14, 262, 22], heading: 257, eye: [19.4, 264.4, 20], look: [0, 264.5, 25.4], fov: 60 },
  '12-south-road': { hero: [30.4, 262, 43], heading: 190, eye: [31.8, 264.7, 37.6], look: [28.6, 261.5, 56], fov: 60 },
  '13-clock-yard': { hero: [31.6, 262, -27], heading: 355, eye: [33.4, 264.5, -21.6], look: [30, 268, -46], fov: 60 },
  '14-hook-roof': { hero: [66.2, 270, -47.2], heading: 110, eye: [61.6, 272.6, -48.6], look: [84, 265, -42], fov: 60 },
  '15-tea-stall': { hero: [89, 262, -27], heading: 268, eye: [94.6, 264.4, -25.8], look: [60, 266.5, -30], fov: 60 },
  '09-all-of-it': { hero: [...HEART], heading: 270, eye: [112, 306, 62], look: [44, 260, -8], fov: 62 },
};
