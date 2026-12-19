// The pictures of Train Street and the Station, in the order you walk it. The hero stands where a player would; the eye
// is a little behind, at head height. node v2/src/places/shots.mjs --place=through-tower-station writes them all.
import type { Shot } from '../taiping-ward/cameras';
export const SHOTS: Record<string, Shot> = {
  '01-square-end': { hero: [29, 262, -53], heading: 0, eye: [30, 263.9, -47.5], look: [31, 268.5, -160], fov: 58 },
  '02-half-way': { hero: [28, 262, -88], heading: 0, eye: [27.4, 263.9, -82.6], look: [31, 269, -165], fov: 58 },
  '03-forecourt': { hero: [33, 262, -126], heading: 345, eye: [36, 263.9, -120.6], look: [22, 271, -165], fov: 68 },
  '04-toll-yard': { hero: [10, 262, -138], heading: 270, eye: [15.4, 264, -137.4], look: [-10, 264.4, -139.5], fov: 62 },
  '05-hall': { hero: [34.5, 262, -158], heading: 0, eye: [35.6, 263.8, -153], look: [29, 268, -185], fov: 64 },
  '06-back-court': { hero: [20, 262, -190], heading: 20, eye: [16.6, 263.9, -185.4], look: [34, 266, -222], fov: 64 },
  '07-rim-roof': { hero: [39.6, 266.2, -70], heading: 350, eye: [40.4, 268.2, -64.6], look: [31, 268, -160], fov: 60 },
  '08-from-the-platform': { hero: [27, 268, -158.6], heading: 180, eye: [27.6, 269.8, -163.6], look: [31, 264, -60], fov: 60 },
};
