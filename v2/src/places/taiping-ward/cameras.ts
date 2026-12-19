// The pictures of Taiping Ward, in the order it is walked. The hero stands where the player would; the eye is a little
// behind. node v2/src/places/shots.mjs --place=taiping-ward writes them all.
import type { P3 } from '../build';
export interface Shot { hero: P3; /** degrees, 0 north, 90 east */ heading: number; eye: P3; look: P3; fov?: number; /** the lamps are out */ dark?: boolean; /** where somebody waits, with a green visor */ foes?: readonly P3[] }
export const SHOTS: Record<string, Shot> = {
  '01-water-gate': { hero: [-41, 211, 103], heading: 345, eye: [-37.4, 213.6, 108.4], look: [-56, 208.6, 80], fov: 70 },
  '02-the-plank': { hero: [-54, 211, 95.4], heading: 325, eye: [-51.6, 213.6, 100], look: [-72, 198, 68], fov: 62 },
  '03-down-the-stair': { hero: [-42, 207.5, 87], heading: 340, eye: [-40.2, 212.8, 93.4], look: [-54, 199.6, 64], fov: 64 },
  '04-foot-of-the-stair': { hero: [-45, 194, 54], heading: 235, eye: [-40.6, 196.2, 50.8], look: [-74, 197, 72], fov: 64 },
  '05-noodle-court': { hero: [-68, 194, 80], heading: 320, eye: [-64, 196.2, 84.6], look: [-78, 197, 66], fov: 62 },
  '06-across-to-the-teeth': { hero: [-84, 194, 79.6], heading: 280, eye: [-77.8, 196.2, 81], look: [-116, 199.4, 73], fov: 62 },
  '07-first-chalk': { hero: [-112, 194, 65], heading: 325, eye: [-108, 196.3, 70], look: [-116.4, 195.6, 52], fov: 62 },
  '08-chalk-street': { hero: [-113, 194, 57.4], heading: 0, eye: [-112.2, 196.4, 63], look: [-114.4, 193, 30], fov: 60 },
  '09-the-last-number': { hero: [-113, 187, 27.6], heading: 310, eye: [-110.4, 189.2, 32.4], look: [-116, 189, 20], fov: 64 },
  '10-tea-and-the-pipes': { hero: [-104, 187, 21.4], heading: 340, eye: [-99, 189.4, 25.6], look: [-112, 192, 2], fov: 66 },
  '11-kitchen-row': { hero: [-104, 194, 97.4], heading: 90, eye: [-110, 196.1, 97], look: [-76, 196, 99], fov: 62 },
  '12-light-shaft': { hero: [-97, 194, 58.4], heading: 0, eye: [-96, 197.2, 62.4], look: [-97, 183, 47], fov: 66 },
  '13-home': { hero: [-70, 194, 78], heading: 110, eye: [-76, 196.2, 76], look: [-42, 204, 84], fov: 64 },
  '14-blackout': { hero: [-70.6, 194, 81.4], heading: 320, eye: [-67, 196.1, 85.6], look: [-82, 196.6, 70], fov: 60, dark: true, foes: [[-78, 194, 76], [-84.6, 194, 80], [-73.4, 194, 75], [-88, 194, 76.4]] },
  '15-all-of-it': { hero: [-41, 211, 98], heading: 0, eye: [-116, 258, 126], look: [-76, 196, 68], fov: 62 },
};
