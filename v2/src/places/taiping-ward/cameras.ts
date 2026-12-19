// The ten pictures of Taiping Ward, named after the mockups. The hero stands where the mockup has them; the eye
// is the painter's, a little behind. node v2/src/places/shots.mjs writes all ten.
import type { P3 } from '../build';
export interface Shot { hero: P3; /** degrees, 0 north, 90 east */ heading: number; eye: P3; look: P3; fov?: number; /** the lamps are out */ dark?: boolean; /** where somebody waits, with a green visor */ foes?: readonly P3[] }
export const SHOTS: Record<string, Shot> = {
  '01-water-gate': { hero: [-46, 211, 99.5], heading: 285, eye: [-40.7, 213.9, 100.1], look: [-64, 209.4, 92.2], fov: 56 },
  '02-dentist-row': { hero: [-92.2, 201, 91], heading: 0, eye: [-91.2, 202.9, 96.2], look: [-92.4, 203.9, 70] },
  '03-noodle-court': { hero: [-66.2, 194, 83.2], heading: 310, eye: [-61.6, 196.1, 87.4], look: [-77, 199, 69] },
  '04-court-from-above': { hero: [-65.2, 211, 90.6], heading: 320, eye: [-61.6, 214.2, 92.6], look: [-73.6, 202.6, 74], fov: 58 },
  '05-cut-flats': { hero: [-85.4, 187, 91.6], heading: 0, eye: [-85.2, 188.8, 96.8], look: [-86.4, 189.6, 72], fov: 56 },
  '06-laundry-deck': { hero: [-90.8, 218, 65.2], heading: 190, eye: [-90.4, 219.9, 59.4], look: [-95.4, 220.8, 88] },
  '07-light-shaft-down': { hero: [-91.9, 187, 48.8], heading: 280, eye: [-89.2, 190.4, 47.9], look: [-112, 172.4, 49.6], fov: 60 },
  '08-light-shaft-up': { hero: [-110.4, 179.1, 54.6], heading: 85, eye: [-119.4, 178.9, 52.4], look: [-101, 189, 49.2], fov: 74 },
  '09-blackout': { hero: [-65.2, 194, 84.2], heading: 285, eye: [-60.2, 196, 86], look: [-80, 197, 79.4], dark: true, foes: [[-71.6, 194, 81.4], [-74.4, 194, 85], [-79, 194, 82.6], [-76.4, 194, 79.2]] },
  '10-edge-to-the-vein': { hero: [-84.6, 187, 31.6], heading: 280, eye: [-79.2, 188.9, 32.3], look: [-104, 190, 25.4] },
};
