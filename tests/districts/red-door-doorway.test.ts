// The red door in the city: shut it holds him, open one walks through the wall into the hall, and what the plain city had there is in nobody's way.
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Physics } from '../../src/core/physics';
import { inCity, RED_DOOR, RedDoor, STOOP } from '../../src/districts/red-door/doorway';
import { hooks } from '../../src/districts/red-door/hooks';
import { lampsNow } from '../../src/districts/red-door/lamps';
import { onTerrace } from '../../src/one/m3/where';
import { RED } from '../one/kang-stair';

const phys = await Physics.create();
/** the city there: its wall, the raft it stands on, its unseen door and a column of it */
const city = phys.addStatic([{ x: -5.34, y: 1.37, z: -.31, hx: 12, hy: 1.37, hz: .31 }, { x: -5.34, y: -1.3, z: -7.01, hx: 12.3, hy: 1.3, hz: 7.3 }, { x: -.7, y: 1.75, z: .74, hx: .06, hy: 1.85, hz: .68 }, { x: -1.09, y: 1.8, z: .34, hx: .25, hy: 1.9, hz: .3 }].map(inCity));
const hero = { pos: { ...RED_DOOR.to(0, 0, 2) } }, game = { fight: { phys }, hero } as unknown as Game;
/** m that one gets from 3 m before the sill, straight in, at that height */
const far = (x: number, y = 1.2): number => { const o = RED_DOOR.to(x, y, 3), d = RED_DOOR.dir(0, -1); return phys.cast(o.x, o.y, o.z, d.x, 0, d.z, 14)?.t ?? 14; };
const steps = (lives: { tick?(dt: number): void }): void => { lives.tick?.(1 / 60); phys.world.step(); phys.world.step(); };

it('hangs where the fights think it hangs', () => { const { x, y, z } = RED_DOOR.at; expect(Math.hypot(x - RED.at.x, y - RED.at.y, z - RED.at.z)).toBeLessThan(.03); expect(Math.sin(RED_DOOR.out - RED.out)).toBeCloseTo(0, 2); });
it('shuts and opens, and its stoop is as it is drawn', () => {
  phys.world.step(); expect(far(-.7)).toBeLessThan(1.7);
  const door = new RedDoor(false), lives = door.begin(game) as { tick(dt: number): void; stop(): void }; steps(lives);
  for (const x of [-.9, -.7, 0, .9]) expect(far(x), `shut, ${x}`).toBeCloseTo(2.965, 1);
  for (let z = .1; z < 2.6; z += .2) { const p = RED_DOOR.to(0, 2, z), h = phys.cast(p.x, p.y, p.z, 0, -1, 0, 4)!; expect(2 - h.t, `the stoop at ${z.toFixed(1)}`).toBeCloseTo(onTerrace(z), 1); }
  door.shows('door', 'lies'); steps(lives); for (const x of [-.9, 0, .9]) expect(far(x), `open, ${x}`).toBeCloseTo(13, 1); expect(far(-1.3), 'the wall beside it').toBeLessThan(3.1);
  { const p = RED_DOOR.to(0, 2, -5), h = phys.cast(p.x, p.y, p.z, 0, -1, 0, 4)!; expect(2 - h.t, 'the floor of the hall').toBeCloseTo(0, 1); }
  door.shows('door', 'gone'); door.shows('new door', '1'); steps(lives); expect(far(0), 'the new one').toBeCloseTo(2.965, 1);
  door.shows('door', 'rests'); steps(lives); expect(far(0)).toBeCloseTo(2.965, 1); lives.stop(); phys.world.step(); expect(far(-.7), 'the city as it was').toBeLessThan(1.7); expect(city.numColliders()).toBe(4);
});
// (the plain city's canopy lay 47 cm higher: when that went, the iron over the door held no more and the lamp hung in the air, and nobody could end the round. 23 December 2026)
it('bears the iron over the door and the lamp up there on its canopy', () => {
  const lid = inCity(STOOP.at(-1)!), top = lid.y + lid.hy, on = ({ x, z }: { x: number; z: number }): boolean => { const a = RED_DOOR.out, dx = x - lid.x, dz = z - lid.z; return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < lid.hx - .3 && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < lid.hz - .3; };
  const iron = hooks.find((h) => h.id === 'canopy')!, t = iron.turn * Math.PI / 180, lamp = lampsNow(false)[0]!.lamps.find((l) => l.id === 'canopy')!; expect(Math.abs(iron.floor - top)).toBeLessThan(.08); expect(Math.abs(lamp.at.y - top)).toBeLessThan(.08);
  expect(on({ x: iron.at[0] + Math.sin(t) * iron.in!, z: iron.at[2] + Math.cos(t) * iron.in! })).toBe(true); expect(on(lamp.at)).toBe(true);
});
