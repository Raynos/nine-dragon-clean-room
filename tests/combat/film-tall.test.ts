// Is the attacker in the picture? Measured on one screen; a file each, so they run side by side (filming.ts).
// No limit in seconds (0): the pictures are counted instead.
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { SCREENS, compare, film } from './filming';

it('tall: the attacker shows past the hero far more often than with the plain camera, and the lens is never in a wall', () => compare(0), 0);
it('a lens in a wall that is not cut away is noticed', async () => {
  const [, aspect, fps] = SCREENS[0], cam = SpringCamera.prototype as unknown as { cutAway(f: unknown): void }, cut = cam.cutAway, seeds = [1, 2, 3];
  const share = async (): Promise<number> => { let solid = 0, all = 0; for (const place of ['lane', 'wall']) { const f = await film(place, aspect, fps, seeds, true); solid += f.solid; all += f.all; } return solid / all; };
  const good = await share(); expect(good).toBeLessThan(0.005);
  cam.cutAway = function (this: SpringCamera, f: unknown) { cut.call(this, f); this.near = 0.1; };
  try { const bad = await share(); console.info(`not cut away ${(bad * 100).toFixed(2)} %, as it is ${(good * 100).toFixed(2)} %`); expect(bad).toBeGreaterThan(0.005); } finally { cam.cutAway = cut; }
}, 0);
