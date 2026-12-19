// The pictures of Dragon Vein, in the order the quests walk it: in from Taiping, down the street, up the pipe, back to
// the Dial, and out to the sky. node v2/src/places/shots.mjs --place=dragon-vein writes them all.
import type { Shot } from '../taiping-ward/cameras';
export const SHOTS: Record<string, Shot> = {
  '01-from-taiping': { hero: [-113, 187, 26], heading: 0, eye: [-111.4, 189.8, 31.4], look: [-116, 193.4, -10], fov: 64 },
  '02-the-bridge': { hero: [-113, 187, 12], heading: 0, eye: [-111, 189.6, 17], look: [-117.4, 194, -16], fov: 66 },
  '03-the-gauge-yard': { hero: [-114, 187, -3], heading: 320, eye: [-110.4, 190, 2.4], look: [-125, 194.6, -24], fov: 66 },
  '04-trunk-street': { hero: [-131, 187, -13], heading: 270, eye: [-125.4, 189.6, -11.6], look: [-150, 190.6, -15], fov: 64 },
  '05-first-wheel': { hero: [-140.6, 187, -17.4], heading: 330, eye: [-135.6, 189.4, -13], look: [-146, 190.6, -20], fov: 64 },
  '06-warm-row': { hero: [-146, 187, -8.6], heading: 200, eye: [-143.4, 189.6, -12.8], look: [-150.4, 188.4, 0], fov: 62 },
  '07-into-the-light': { hero: [-158.6, 187, -14], heading: 270, eye: [-152.4, 189.4, -12.6], look: [-176, 198, -10], fov: 68 },
  '08-up-the-well': { hero: [-168, 187, 3], heading: 290, eye: [-163.4, 188.2, 6.4], look: [-178, 212, -8], fov: 80 },
  '09-the-way-up': { hero: [-180.6, 187, 5.6], heading: 270, eye: [-174.4, 190, 5.6], look: [-190, 191, -1], fov: 66 },
  '10-climb': { hero: [-157, 187, -15.4], heading: 0, eye: [-160.6, 189.2, -10], look: [-155, 196.4, -24], fov: 66 },
  '11-on-the-vein': { hero: [-153, 199.9, -26], heading: 90, eye: [-158.6, 202.2, -24.6], look: [-130, 201.4, -26], fov: 64 },
  '12-under-the-dial': { hero: [-130, 199.9, -23], heading: 60, eye: [-133.6, 201.6, -18.4], look: [-124.4, 203, -29], fov: 66, foes: [[-122.6, 199.9, -25.6]] },
  '13-drop-home': { hero: [-118.6, 199.9, -25], heading: 100, eye: [-121.8, 203, -23], look: [-111, 190, -25.4], fov: 66 },
  '14-the-bath': { hero: [-107.6, 187, -12.2], heading: 90, eye: [-112.4, 189.5, -10.4], look: [-99, 188.4, -14], fov: 62 },
  '15-second-corner': { hero: [-166, 213.8, -17.4], heading: 80, eye: [-171.4, 216.4, -15.4], look: [-160, 215.2, -17.6], fov: 64 },
  '16-down-the-well': { hero: [-163.4, 221, -5], heading: 180, eye: [-162.6, 224.6, -10], look: [-176, 203, 2], fov: 72 },
  '17-the-tunnel': { hero: [-187.4, 245, 14.6], heading: 180, eye: [-187.8, 245, 9.2], look: [-187.6, 252.6, 26], fov: 66 },
  '18-out-in-the-market': { hero: [-187.6, 262, 42], heading: 180, eye: [-188.6, 262.6, 34.6], look: [-190, 265, 52], fov: 68 },
  '19-the-mouth': { hero: [-189.6, 262, 45.6], heading: 10, eye: [-192.6, 264.8, 50], look: [-186.8, 261, 33], fov: 64 },
  '20-all-of-it': { hero: [-125, 187, -14], heading: 270, eye: [-110.5, 211.6, 1.6], look: [-139, 189, -19], fov: 80 },
};
