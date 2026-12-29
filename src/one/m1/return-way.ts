// Before boarding, the landing can be a floor or eight above him. The market has two
// ways back. Give him the open turn of the flight he is on, keeping the offer at the car.
import type { Vec } from '../../core/hook';

interface Turn { at: Vec & { sees?: true }; words: string }
const turn = (x: number, y: number, z: number, words: string, visible = true): Turn => ({
  at: { x, y: y + .05, z, ...(visible && { sees: true as const }) }, words,
});
const NET = 'Cross the net to the striped canvas by the iron stair';
const IRON = 'Take the iron stair up to Dragon Gate';
const RED = 'Climb the red stair to Dragon Gate';
const OUT = 'Back onto the square, then through the gate to the car';

/** Under the red arch east of the car. Eight three-metre flights, in pairs.
 *  Aiming across the turn before he clears the end of its rail would pin him against it. */
function redStair({ x, y, z }: Vec): Turn {
  const east = 87.43, west = 90.57;
  if (y >= 249.55 && x < 13.65) return turn(10.3, 250, west, OUT);
  if (y < 228 && (x < 11.15 || x > 20.5 || z < 85.6 || z > 92.4)) return turn(11.75, 226, 89, 'Take the red stair by the market gates', false);
  if (x >= 18.4 && z < west - .4) return turn(18.9, 226 + 3 * Math.round((y - 226) / 3), west, RED);
  if (x <= 13.1 && z > east + .4) return turn(12.6, 226 + 3 * Math.round((y - 226) / 3), east, RED);
  // The two sides of the stair overlap in height exactly at a turn.
  const out = z < 89, pair = Math.min(3, Math.max(0, Math.round((y - 226 - (out ? 1.5 : 4.5)) / 6)));
  return out ? turn(18.9, 229 + 6 * pair, east, RED) : turn(12.6, 232 + 6 * pair, west, RED);
}

function ironStair({ x, y, z }: Vec): Turn | undefined {
  if (y >= 249.55 && z < 104) return;
  if (y < 230.95 || (x > 8.12 && z > 115.1 && y < 231.5)) {
    if (y < 226.5 && (z < 108.1 || z > 110.4 || Math.abs(x - 8.8) > .47)) return turn(8.8, 226, 108.65, 'Take the iron stair under the canvas', false);
    return turn(8.8, 231.55, 121.45, IRON);
  }
  if (y < 232.1 && z < 120.7 && x <= 9.5) {
    if (x > 8.12 && z > 115.1) return turn(8.8, 231.55, 121.45, IRON);
    if (x > 8.12) return turn(7.35, 231.55, z, NET);
    if (x < 6.9) return turn(7.35, 231.55, 119.15, NET);
    return turn(7.35, 231.55, 121.45, IRON);
  }
  if (z > 120.25 && y < 237.4) {
    if (z < 121.1 && x > 6.55) return turn(x, 231.55, 121.45, IRON);
    if (x > -6.4) return turn(-6.75, 237.1, 121.45, IRON);
  }
  if (x < -6.05 && z > 106.55) return turn(-6.75, 242.1, 106.25, IRON);
  if (x < 8.25) return turn(8.55, 250, 106.25, IRON);
  return turn(8.55, 250, 103, OUT);
}

/** Elsewhere the normal route finder takes over, including the ditch around the opening. */
export function wayUp(p: Vec): Turn | undefined {
  const { x, y, z } = p;
  if (x < -31 || x > 33 || z < 56 || z > 148 || y < 225) return;
  if (x >= 11 && x <= 20.5 && z >= 85.6 && z <= 92.4 && y < 250.5) return redStair(p);
  if (x >= -5 && x < 9.3 && z >= 105.5 && z < 107 && y > 242 && y < 250.5) return ironStair(p);
  if (x > 7.85 && x < 9.3 && z >= 104 && z < 105.5 && y > 249.5 && y < 250.5) return ironStair(p);
  if (y >= 248.5) return;
  // These rails only open at the west corners. Let the normal pathfinder lead around
  // the other three sides to that opening instead of pointing across the light well.
  if (x > -9 && x < 11 && z > 104 && z < 124 && (x < -7.5 || x > 9.5 || z < 105.5 || z > 122.5)) {
    const gallery = 'Follow the gallery to the iron stair';
    if (Math.abs(y - 237.1) < .45) return turn(-6.75, 237.1, 121.45, gallery, false);
    if (Math.abs(y - 242.1) < .45) return turn(-6.75, 242.1, 106.25, gallery, false);
  }
  if (y < 230.95 && z < 102) return redStair(p);
  if (y < 230.95 || (x >= -7.55 && x <= 9.55 && z >= 105.45 && z <= 122.55)) return ironStair(p);
  return;
}
