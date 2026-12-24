// Where hardly any floor goes on, an iron sets him down standing; on a wide roof he runs on with the swing. (24 December 2026: off the high roof in mission 16 he ran on down into the alley.)
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

/** from the street up to a ledge so deep; how far beyond the place he is set down he comes, holding nothing */
async function ends(deep: number): Promise<{ on: number; y: number }> {
  const place = new Place(await Physics.create(), { solids: [{ tone: 'floor', x: 0, y: -0.5, z: 0, hx: 20, hy: 0.5, hz: 20 }, { tone: 'floor', x: 0, y: 5.8, z: 3 + deep / 2, hx: 6, hy: 0.2, hz: deep / 2 }], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } }); place.phys.step(); place.phys.refreshQueries();
  const h = new Climber(place, { x: 0, y: 0.1, z: 0 }, 0), pad = new CodePad(), look = { yaw: Math.PI, pitch: 0 }, step = (): void => { pad.now += M.tick; h.tick(pad, look); place.phys.step(); }; h.roams = true; for (let i = 0; i < 12; i++) step();
  const land = { x: 0, y: 6, z: 3.8 }; h.hookTo({ id: 'x', x: 0, y: 7.4, z: 2.75, land }); for (let i = 0; i < 180; i++) step(); return { on: h.pos.z - land.z, y: h.pos.y };
}
it('on a ledge of a metre and a half he stands where it set him down', async () => { const e = await ends(1.5); expect(e.y, JSON.stringify(e)).toBeCloseTo(6, 0); expect(Math.abs(e.on)).toBeLessThan(0.35); });
it('on a wide roof he comes a little further than there, and stays on it', async () => { const e = await ends(9), n = await ends(1.5); expect(e.y, JSON.stringify(e)).toBeCloseTo(6, 0); expect(e.on).toBeGreaterThan(n.on); });
