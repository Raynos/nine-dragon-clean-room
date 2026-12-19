// The ten pictures of Taiping Ward, named after the mockups. The hero stands where the mockup has them; the eye
// is the painter's, a little behind. `npm`-free: node v2/src/places/shots.mjs writes all ten.
import type { P3 } from '../build';
export interface Shot { hero: P3; /** degrees, 0 north, 90 east */ heading: number; eye: P3; look: P3; fov?: number; /** the lamps are out */ dark?: boolean }
export const SHOTS: Record<string, Shot> = {
  '01-water-gate': { hero: [-45.2, 211, 100.8], heading: 270, eye: [-38.9, 213.2, 99.6], look: [-70, 210, 100.1] },
  '02-dentist-row': { hero: [-92.2, 201, 91], heading: 0, eye: [-91.2, 202.9, 96.2], look: [-92.4, 203.9, 70] },
  '03-noodle-court': { hero: [-66.2, 194, 83.2], heading: 310, eye: [-61.6, 196.1, 87.4], look: [-77, 199, 69] },
  '04-court-from-above': { hero: [-68.6, 212.2, 90.9], heading: 345, eye: [-65.9, 214.7, 94.3], look: [-75.4, 201, 72.3] },
  '05-cut-flats': { hero: [-92.2, 187, 86], heading: 0, eye: [-91.5, 188.9, 91.4], look: [-92.3, 189.4, 60] },
  '06-laundry-deck': { hero: [-90.8, 218, 65.2], heading: 190, eye: [-90.4, 219.9, 59.4], look: [-95.4, 220.8, 88] },
  '07-light-shaft-down': { hero: [-92.9, 187, 48.4], heading: 280, eye: [-88.4, 189.6, 45.8], look: [-111, 179.8, 50.4] },
  '08-light-shaft-up': { hero: [-114.4, 177.5, 53.2], heading: 80, eye: [-119.3, 179, 54.2], look: [-100, 187.5, 48.5] },
  '09-blackout': { hero: [-76, 194, 83.4], heading: 10, eye: [-74.6, 196, 88.6], look: [-74.5, 198, 66], dark: true },
  '10-edge-to-the-vein': { hero: [-83.6, 187, 32], heading: 275, eye: [-78, 189, 33.4], look: [-104, 190.2, 24] },
};
