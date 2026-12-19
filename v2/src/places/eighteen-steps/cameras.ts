// The pictures of Eighteen Steps, in the order it is walked, then back up. The hero stands where the player would; the
// eye is a little behind. node v2/src/places/shots.mjs --place=eighteen-steps writes them all.
import type { Shot } from '../taiping-ward/cameras';
export const SHOTS: Record<string, Shot> = {
  '01-off-the-train': { hero: [-41.4, 265, 236.8], heading: 0, eye: [-39.4, 268.4, 241.6], look: [-40.2, 247, 190], fov: 64 },
  '02-the-head': { hero: [-41.6, 249, 200], heading: 0, eye: [-39.6, 252.2, 205], look: [-40.4, 238, 170], fov: 64 },
  '03-old-yeung': { hero: [-41.6, 247.2, 194.4], heading: 10, eye: [-43.4, 250.6, 199.4], look: [-39, 238, 172], fov: 62 },
  '04-barbers-landing': { hero: [-38, 240, 182], heading: 70, eye: [-43, 242.4, 184.6], look: [-27, 241.6, 178.6], fov: 62 },
  '05-run-for-it': { hero: [-41, 236.6, 172.8], heading: 0, eye: [-39.6, 241.8, 178], look: [-39.4, 229, 152], fov: 64 },
  '06-the-long-landing': { hero: [-41.6, 230, 160], heading: 45, eye: [-45.6, 232.5, 162.6], look: [-30, 231.6, 153.6], fov: 64 },
  '07-over-the-bay': { hero: [-45, 230, 157], heading: 270, eye: [-39.6, 232.8, 157.6], look: [-70, 227, 163], fov: 62 },
  '08-cobbler': { hero: [-37, 220.5, 136.4], heading: 80, eye: [-42.4, 222.9, 138], look: [-26, 222.1, 134.4], fov: 62 },
  '09-under-the-bridge': { hero: [-40.6, 218.4, 130], heading: 0, eye: [-39.2, 222.2, 134.4], look: [-40.6, 214.6, 112], fov: 62 },
  '10-the-foot': { hero: [-41, 211, 116.8], heading: 0, eye: [-36.6, 213.6, 122], look: [-42, 214.6, 111], fov: 66 },
  '11-back-up': { hero: [-40, 211, 117], heading: 180, eye: [-39, 212.8, 112.9], look: [-41.4, 224, 146], fov: 66 },
  '12-the-hooks': { hero: [-36, 230, 160.6], heading: 180, eye: [-39, 232.4, 155.4], look: [-35.4, 236, 178], fov: 62 },
  '13-fight': { hero: [-40, 230, 161.4], heading: 0, eye: [-37.4, 232.4, 166], look: [-41.6, 230.4, 151], fov: 60, foes: [[-43, 230, 155], [-37.6, 230, 154], [-40.6, 230, 152.8]] },
  '14-all-of-it': { hero: [-40, 229, 157], heading: 0, eye: [-128, 286, 214], look: [-40, 234, 172], fov: 56 },
  '15-home': { hero: [-40, 219, 131.4], heading: 180, eye: [-38, 220.6, 126.4], look: [-44, 247, 200], fov: 62 },
  '16-platform': { hero: [-46, 265, 241], heading: 260, eye: [-39, 268, 237], look: [-66, 265, 246], fov: 66 },
};
