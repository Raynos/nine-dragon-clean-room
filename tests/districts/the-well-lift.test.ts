// Mrs Yiu's platform in The Well: one walks to it over the gangway, and a jump does not take anybody over its edge.
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { DROPS, PLATFORM, liftSolids } from '../../src/districts/the-well/lift';
import { LIFT } from '../../src/districts/the-well/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

const Y = 50, up = (s: Solid): Solid => ({ ...s, y: s.y + Y });
/** the crooked bridge as far as it matters: 2.4 m wide, along its own line there */
const yaw = Math.atan2(18, 18), bridge: Solid = { x: -6, y: -0.55, z: 12, hx: 1.2, hy: 0.55, hz: 9, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, tone: 'floor' };
const place = async (solids: Solid[]): Promise<Place> => { const p = new Place(await Physics.create(), { solids: solids.map(up), anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: Y, z: 0 } }); p.phys.step(); p.phys.refreshQueries(); return p; };
/** he runs that way for so long, and jumps now and then */
function runs(p: Place, from: readonly [number, number], out: readonly [number, number], secs: number, jumps: 0 | 1 | 2) {
  const h = new Climber(p, { x: from[0], y: Y + 0.05, z: from[1] }, 0), pad = new CodePad(), look = { yaw: Math.atan2(out[0], out[1]) + Math.PI, pitch: 0 };
  for (let t = 0, n = 0; t < secs; t += M.tick, n++) { pad.now += M.tick; if (n > 10) pad.world(out[0], out[1], look); if ((jumps && n % 60 === 16) || (jumps > 1 && n % 60 === 34)) pad.press('jump'); else if (n % 5 === 0) pad.release('jump'); h.tick(pad, look); p.phys.step(); if (h.pos.y < Y - 5) break; }
  return h.pos;
}
it('stands inside the guides', () => { expect(PLATFORM.half).toBeLessThan(LIFT.half - 0.4); });
it('is reached from the bridge on foot', async () => {
  const p = await place([bridge, ...liftSolids()]), { from, to } = PLATFORM, l = Math.hypot(to[0] - from[0], to[1] - from[1]), at = runs(p, from, [(to[0] - from[0]) / l, (to[1] - from[1]) / l], 3, 0); expect(at.y).toBeGreaterThan(Y - 0.1); expect(at.z).toBeLessThan(2);
});
it('lets nobody over its edge by a jump', { timeout: 60_000 }, async () => {
  const over = async (solids: Solid[]): Promise<number> => { const p = await place(solids); let n = 0; for (const { a, b, out } of DROPS) for (const jumps of [1, 2] as const) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const; if (runs(p, [m[0] - out[0] * 1.2, m[1] - out[1] * 1.2], out, 2.4, jumps).y < Y - 3) n++; } return n; };
  expect(await over(liftSolids())).toBe(0); expect(await over(liftSolids().filter((s) => !s.edge)), 'the trial is worth something').toBeGreaterThan(3);
});
