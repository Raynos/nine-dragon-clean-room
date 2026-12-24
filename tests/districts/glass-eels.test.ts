// The glass eels of the flooded hall: at home until he has fed them, then round his feet as long as he wades in the hall, and never beyond its walls.
import { expect, it } from 'vitest';
import { COMES, feedAt, GATHERS, GlassEels, LEAVES, shellsAt, WITH } from '../../src/districts/drowned-market/glass-eels';
import { AT, RING } from '../../src/districts/drowned-market/where';

const run = (e: GlassEels, him: { x: number; y: number; z: number }, secs: number): void => { for (let t = 0; t < secs; t += 1 / 60) e.tick(1 / 60, him); };
it('leaves them at home until he has fed them', () => { const e = new GlassEels(true); run(e, feedAt(), 20); expect(e.come).toBe(0); e.end(); });
it('brings them to his feet, and they come after him through the hall', () => {
  const e = new GlassEels(true), him = { ...feedAt() }; e.tells(2); run(e, him, GATHERS + .5); expect(e.come).toBe(1); const dx = AT.x - him.x, dz = AT.z - him.z, d = Math.hypot(dx, dz);
  for (let s = 0; s < 14; s += 3 / 60) { him.x += dx / d * 3 / 60; him.z += dz / d * 3 / 60; e.tick(1 / 60, him); } expect(COMES).toBeGreaterThan(3); expect(Math.hypot(e.mid.x - him.x, e.mid.z - him.z)).toBeLessThan(1.5); e.end();
});
it('lets go of him when he climbs out of the hall, and never swims through its wall', () => {
  const e = new GlassEels(true); e.tells(2); run(e, { x: AT.x + 32, y: AT.y, z: AT.z }, 12); expect(Math.hypot(e.mid.x - AT.x, e.mid.z - AT.z)).toBeLessThan(WITH + .1); expect(e.come).toBe(1);
  run(e, { x: AT.x + 20, y: AT.y + RING.y, z: AT.z }, LEAVES + .5); expect(e.come).toBe(0); e.end();
});
it('takes the shells a few steps from where they are thrown', () => { const a = shellsAt(), b = feedAt(), d = Math.hypot(a.x - b.x, a.z - b.z); expect(d).toBeGreaterThan(3); expect(d).toBeLessThan(9); });
