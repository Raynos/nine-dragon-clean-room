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
  '08-rim': { hero: [64.6, 266, -49.4], heading: 330, eye: [68.6, 268.4, -46.6], look: [56, 264, -62], fov: 60 },
  '10-train-street': { hero: [33, 262, -36], heading: 358, eye: [33.9, 264.5, -30.6], look: [31, 266.5, -60], fov: 60 },
  '11-lantern-arcade': { hero: [14, 262, 22], heading: 257, eye: [19.4, 264.4, 20], look: [0, 264.5, 25.4], fov: 60 },
  '12-south-road': { hero: [30.4, 262, 43], heading: 190, eye: [31.8, 264.7, 37.6], look: [28.6, 261.5, 56], fov: 60 },
  '13-clock-yard': { hero: [43.4, 262, 40], heading: 350, eye: [41.6, 264.5, 45], look: [38, 267, -50], fov: 60 },
  '09-all-of-it': { hero: [...HEART], heading: 270, eye: [112, 306, 62], look: [44, 260, -8], fov: 62 },
};
