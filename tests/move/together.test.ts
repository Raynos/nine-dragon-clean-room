// His feet and his body are at one place, whatever he has just climbed over. The last tick of a pull over an edge set his feet down and left his body up to 0.7 m over them; it stayed
// so, and he came to stand half a metre deep in the next floor, where he could not walk out. In the Drowned Market it stopped mission 4 in four of six walks (23 December 2026).
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

const TICKS = 260, turned = (deg: number): Solid['rot'] => ({ x: 0, y: Math.sin(deg * Math.PI / 360), z: 0, w: Math.cos(deg * Math.PI / 360) });
const box = (x: number, z: number, hx: number, high: number, hz: number, deg = 0): Solid => ({ tone: 'wall', x, y: high / 2, z, hx, hy: high / 2, hz, rot: turned(deg) });
/** a hall's floor of two thin slabs, as the market's is; counters, tanks, crates and a pillar to climb over, straight and turned */
const HALL: Solid[] = [{ tone: 'floor', x: 0, y: -0.1, z: 0, hx: 13, hy: 0.1, hz: 15 }, { tone: 'floor', x: 0, y: -0.4, z: 0, hx: 13, hy: 0.2, hz: 15 }, box(-3, 0, 0.5, 0.95, 3), box(2, 3, 2.7, 1.5, 2, 30), box(3, -3, 1.4, 2.4, 0.9, 75), box(-2, -4, 1.3, 9, 1.3, 15), box(0, 0, 0.7, 1.2, 0.7), box(-4, 4, 1.7, 2.6, 1.2, 100),
  // thin rails: over one of these the floor beyond lies far under the edge, and the last tick takes him down the most of all
  box(0, 3, 1.6, 1.25, 0.05), box(0, -3.4, 0.05, 1.5, 1.4), box(-1.4, 1.8, 0.05, 1.1, 1.2, 20), box(4.6, 0.4, 0.06, 1.8, 1.8), box(-5, -2, 1.5, 1.4, 0.05, 40)];

it('is pushed about over counters and crates four hundred times, and his body stays with his feet and over the floor', { timeout: 100_000 }, async () => {
  const phys = await Physics.create(), place = new Place(phys, { solids: HALL, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0.1, z: 8 } }); phys.step(); phys.refreshQueries();
  let seed = 7, over = 0, most = 0, low = 0, told = ''; const r = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 400; n++) {
    const h = new Climber(place, { x: r() * 12 - 6, y: 0.05 + (r() < 0.5 ? 0 : 3 + r() * 9), z: r() * 12 - 6 }, 0), pad = new CodePad(), look = { yaw: 0, pitch: 0 }, cap = (h as unknown as { cap: Parameters<Physics['removeCapsule']>[0] }).cap; let to = 0;
    if ([...HALL].some((b) => b.tone === 'wall' && Math.hypot(b.x - h.pos.x, b.z - h.pos.z) < Math.hypot(b.hx, b.hz) + 0.5 && h.pos.y < 2 * b.hy)) { phys.removeCapsule(cap); continue; }
    for (let i = 0; i < TICKS; i++) {
      pad.now += M.tick; if (i % 20 === 0) to = Math.atan2(-h.pos.x, -h.pos.z) + (r() - 0.5) * 2.4; if (i % 9 === 0) { pad.release('jump'); pad.release('dodge'); } if (r() < 0.03) pad.press('jump'); if (r() < 0.015) pad.press('dodge');
      pad.world(Math.sin(to), Math.cos(to), look); const was = h.st; h.tick(pad, look); phys.step(); if (was === 'mantle' && h.st !== 'mantle') over++;
      const b = cap.body.translation(), off = Math.hypot(b.x - h.pos.x, b.y - cap.halfH - cap.radius - h.pos.y, b.z - h.pos.z); if (off > most) { most = off; told = `${was} to ${h.st}, try ${n}, tick ${i}`; } low = Math.min(low, h.pos.y);
    }
    phys.removeCapsule(cap);
  }
  expect(over, 'he does pull himself over things').toBeGreaterThan(60); expect(most, told).toBeLessThan(0.02); expect(low).toBeGreaterThan(-0.05);
});
