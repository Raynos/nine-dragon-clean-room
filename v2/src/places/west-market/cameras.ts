// The pictures of West Market, in the order you walk it. The hero stands where a player would; the eye is a little
// behind, at head height. node v2/src/places/shots.mjs --place=west-market writes them all.
import type { Shot } from '../taiping-ward/cameras';
export const SHOTS: Record<string, Shot> = {
  '01-arcade-mouth': { hero: [-6, 262, 26.6], heading: 257, eye: [0.4, 264.2, 25.1], look: [-60, 266.4, 39.6], fov: 62 },
  '02-half-way': { hero: [-74, 262, 43], heading: 257, eye: [-67.8, 264.2, 41.4], look: [-140, 267, 59], fov: 62 },
  '03-gate': { hero: [-133, 262, 57], heading: 257, eye: [-126.6, 264.2, 55.4], look: [-160, 267.4, 63.4], fov: 66 },
  '04-under-the-sign': { hero: [-158, 262, 63.5], heading: 257, eye: [-152, 264.3, 62.2], look: [-180, 266, 66], fov: 72 },
  '05-steps': { hero: [-163.6, 262, 64], heading: 15, eye: [-166.6, 264.2, 69], look: [-156, 269, 40], fov: 70 },
  '06-street': { hero: [-180, 262, 70.4], heading: 268, eye: [-174, 264.2, 69.6], look: [-214, 264.4, 73], fov: 70 },
  '07-ramp-mouth': { hero: [-181, 262, 57.6], heading: 270, eye: [-175.4, 264.2, 59], look: [-196, 266, 54], fov: 70 },
  '08-open-middle': { hero: [-184, 262, 41], heading: 265, eye: [-178.4, 264.4, 42.4], look: [-200, 266.6, 37], fov: 74 },
  '09-tinkers-row': { hero: [-226.4, 262, 57], heading: 355, eye: [-225.2, 264.2, 62.4], look: [-227, 265, 30], fov: 70 },
  '10-cloth-way': { hero: [-209, 262, 13.6], heading: 88, eye: [-214.6, 264.2, 14.6], look: [-180, 265, 13], fov: 70 },
  '11-from-the-platform': { hero: [-149.6, 274, 46], heading: 225, eye: [-146.8, 276.4, 43.2], look: [-166, 267.4, 63], fov: 72 },
  '12-quiet-end': { hero: [-151.6, 274, 53.6], heading: 250, eye: [-147, 276.2, 51.6], look: [-178, 264, 62], fov: 74 },
  '13-home': { hero: [-149, 274, 53.6], heading: 70, eye: [-153, 276.2, 54.6], look: [-60, 277, 24], fov: 64 },
  '15-vein-gate': { hero: [-199.6, 262, 35], heading: 308, eye: [-196, 264, 37.6], look: [-203, 263.4, 29], fov: 62 },
  '16-way-down': { hero: [-207, 262, 75], heading: 180, eye: [-210.5, 264.4, 69], look: [-205.4, 266, 84], fov: 62 },
  '14-all-of-it': { hero: [-170, 262, 66], heading: 0, eye: [-120, 322, 122], look: [-194, 260, 36], fov: 58 },
};
