// K14: on a phone held upright both mouths of a fork come into the picture, and nobody loses the camera for it.
import { expect, it } from 'vitest';
import { FOV_TALL } from '../../src/actors/camera';
import { FORK, RAGS, TOP } from '../../src/drains/ground';
import { Round, ROUND } from '../../src/drains/round';
import { M } from '../../src/metrics';

const HALF = Math.atan(Math.tan((FOV_TALL * Math.PI) / 360) * (390 / 844)), STEP = 1 / 60;
/** how far to the side of the picture's middle the cloths of the first fork lie, seen from an arm's length behind him (rad) */
const off = (yaw: number, boom: number, x: number, z: number): number => { const e = { x: FORK.x - Math.sin(yaw) * M.boomTall * boom, z: FORK.z - Math.cos(yaw) * M.boomTall * boom }; return Math.abs(Math.atan2(x - e.x, z - e.z) - yaw); };
const mouths = RAGS.filter((r) => r.across === 'z' && r.at.z > 8 && r.at.z < 9);

it('shows both mouths of the first fork to him who stands there, and comes back', () => {
  const p = { x: FORK.x, y: TOP, z: FORK.z }, r = new Round(), seen = new Set<number>(); let yaw = 0;
  for (let t = 0; t < 8; t += STEP) { const o = r.tick(STEP, p, 0, t, true); yaw += o.turn; for (const { at } of mouths) if (off(yaw, o.boom, at.x, at.z) < HALF - 0.02) seen.add(at.x); }
  expect([...seen].sort((a, b) => a - b)).toEqual([-5.7, 5.7]); expect(yaw).toBeCloseTo(0, 5);
  // as the camera was, neither was in the picture
  for (const { at } of mouths) expect(off(0, 1, at.x, at.z)).toBeGreaterThan(HALF);
  // and not a second time
  for (let t = 0; t < 8; t += STEP) expect(r.tick(STEP, p, 0, t, true).turn).toBe(0);
});
it('never turns the picture under a man who walks, under a thumb that looks, or on a wide screen', () => {
  const p = { x: FORK.x, y: TOP, z: FORK.z };
  for (const [speed, hands, tall] of [[3, 9, true], [0, 0, true], [0, 9, false]] as const) { const r = new Round(); for (let t = 0; t < 8; t += STEP) { const o = r.tick(STEP, p, speed, hands, tall); expect(o.turn).toBe(0); if (!tall) expect(o.boom).toBe(1); } }
  const r = new Round(); let yaw = 0; for (let t = 0; t < 1.6; t += STEP) yaw += r.tick(STEP, p, 0, 9, true).turn; expect(yaw).toBeGreaterThan(0.05);
  for (let t = 0; t < 8; t += STEP) expect(r.tick(STEP, p, 0, 0, true).turn).toBe(0);
  expect(ROUND.back).toBeGreaterThan(1);
});
