// Water that runs, rises and slows him by its depth (K15): the numbers.
import { expect, it } from 'vitest';
import { Flood, wade, type Wader } from '../../src/kit/flood';
import { M } from '../../src/metrics';
import { box, floor, Hands, yard } from '../move/hands';

const V = (x: number, y: number, z: number) => ({ x, y, z }), pit = () => new Flood([{ id: 'pit', x0: -5, x1: 5, z0: -5, z1: 5, floor: 0, top: 0.1 }]);
const run = (f: Flood, secs: number, b: Wader[] = []): void => { for (let i = 0, n = Math.round(secs / M.tick); i < n; i++) f.tick(M.tick, b); };

it('rises at the speed it is given, stops there, says so once, and runs off again', () => {
  const f = pit(); let there = 0; f.rise('pit', 1.1, 0.02, () => there++);
  run(f, 10); expect(f.height(V(0, 0, 0))).toBeCloseTo(0.3, 3); expect(f.rate('pit')).toBeCloseTo(0.02); expect(there).toBe(0);
  run(f, 60); expect(f.height(V(0, 0, 0))).toBe(1.1); expect(f.rate('pit')).toBe(0); expect(there).toBe(1);
  f.rise('pit', 0, 0.5); run(f, 3); expect(f.height(V(0, 0, 0)), 'all of it gone').toBeNull(); expect(f.depth(V(0, 0, 0))).toBe(0); expect(there).toBe(1);
  f.rise('pit', 1, 0.1); run(f, 2); f.halt('pit'); run(f, 5); expect(f.height(V(0, 0, 0))).toBeCloseTo(0.2, 3);
  expect(() => f.rise('pit', 2, 0)).toThrow(/never/); expect(() => f.rise('sea', 2, 1)).toThrow(/sea/);
});
it('knows its height at any place: past its edge, on a step over it, on a slope, and on two streets one over the other', () => {
  const f = new Flood([
    { id: 'low', x0: -5, x1: 5, z0: -5, z1: 5, floor: 0, top: 1 }, { id: 'high', x0: -5, x1: 0, z0: -5, z1: 5, floor: 6, top: 6.5 },
    { id: 'stair', x0: 10, x1: 14, z0: 0, z1: 20, floor: 5, top: 5.1, falls: { x: 0, z: 0.5 }, runs: { x: 0, z: 2 } }]);
  expect(f.height(V(6, 0, 0))).toBeNull();
  expect(f.depth(V(3, 0, 0))).toBe(1); expect(f.depth(V(3, 0.4, 0))).toBeCloseTo(0.6); expect(f.height(V(3, 3, 0)), 'he is over it').toBe(1); expect(f.depth(V(3, 3, 0))).toBe(0);
  expect(f.height(V(-2, 6, 0))).toBe(6.5); expect(f.height(V(-2, 0, 0)), 'under the upper street').toBe(1);
  expect(f.height(V(12, 5, 10))).toBeCloseTo(5.1); expect(f.height(V(12, 10, 0))).toBeCloseTo(10.1); expect(f.height(V(12, 0, 20))).toBeCloseTo(0.1);
  expect(f.depth(V(12, 10, 0))).toBeCloseTo(0.1); expect(f.runs(V(12, 5, 10))).toEqual({ x: 0, z: 2 }); expect(f.runs(V(3, 0, 0))).toEqual({ x: 0, z: 0 });
});
it('slows whoever is in it, the more the deeper, and never lets go of him for good', () => {
  let last = 2; for (let d = 0; d <= 3; d += 0.05) { expect(wade(d)).toBeLessThanOrEqual(last); expect(wade(d)).toBeGreaterThan(0.4); last = wade(d); }
  expect(wade(0)).toBe(1); expect(wade(0.05), 'a wet street is only wet').toBe(1); expect(wade(0.5)).toBeLessThan(0.8); expect(wade(1)).toBeLessThan(0.6);
  const f = pit(), in_: Wader = { pos: V(0, M.bodySkin, 0) }, out: Wader = { pos: V(9, M.bodySkin, 0) }; f.rise('pit', 1, 1); run(f, 1.5, [in_, out]);
  expect(in_.wade).toBeCloseTo(0.58); expect(out.wade).toBe(1); Object.assign(in_.pos, { x: 9 }); run(f, 0.02, [in_]); expect(in_.wade, 'out of it he is himself again').toBe(1);
});
it('is the same water he swims in, and running water takes him along by its depth', () => {
  const f = new Flood([{ id: 'main', x0: -2, x1: 2, z0: -10, z1: 10, floor: 0, top: 0, runs: { x: 0, z: -3 } }]);
  expect(f.belts[0].speed).toBe(0); f.rise('main', 3, 1); run(f, 0.5); const knee = f.belts[0].speed!; run(f, 3);
  expect(knee).toBeGreaterThan(0.3); expect(knee).toBeLessThan(1); expect(f.belts[0].speed!).toBeCloseTo(2.1); expect(f.waters[0].top).toBe(3);
  expect(f.belts[0]).toMatchObject({ a: { x: 0, y: 0, z: 10 }, b: { x: 0, y: 0, z: -10 }, half: 2 });
});
it('lets him out of it as quickly as off dry ground: up a wall of holds, and by the hook', async () => {
  // (water that slowed everything would drown him in a fight he cannot leave)
  const hook = { id: 'a', x: 0, y: 6, z: 8, land: { x: 0, y: 5, z: 8 } }, deep = wade(1.1), up = async (wet: number): Promise<{ climbed: number; flew: number; walked: number }> => {
    const a = new Hands(await yard([floor(0), box(0, 10, -3, 5, 10, 2)]), { x: 0, y: 0, z: -0.6 }, { holds: [{ id: 'h', x: 0, z: -1, nx: 0, nz: 1, half: 2, y0: 0, y1: 20 }] });
    a.hero.wade = wet; a.hero.teleport({ x: 0, y: 1, z: -0.6 }); a.stick(0, -1); expect(a.run(1, () => a.hero.st === 'climb'), 'takes hold').toBe(true); const y0 = a.hero.pos.y; a.run(1); const climbed = a.hero.pos.y - y0;
    const b = new Hands(await yard([floor(0), box(0, 2.5, 8, 2, 2.5, 1.5)], { anchors: [hook] }), { x: 0, y: 0, z: 0 }); b.hero.wade = wet; b.look.yaw = Math.PI; b.look.pitch = 0.4; b.run(0.1); expect(!!b.hero.hook).toBe(true);
    const t0 = b.pad.now; b.pad.tap('grapple'); expect(b.run(4, () => b.hero.grounded && b.hero.pos.y > 4.5), 'up on the block').toBe(true);
    const flew = b.pad.now - t0, c = new Hands(await yard([floor(0)]), { x: 0, y: 0, z: 0 }); c.hero.wade = wet; c.stick(0, 1); c.run(1); return { climbed, flew, walked: c.hero.pos.z };
  };
  const dry = await up(1), wet = await up(deep); expect(dry.climbed).toBeGreaterThan(0.8); expect(wet.climbed).toBeCloseTo(dry.climbed, 3); expect(wet.flew).toBeCloseTo(dry.flew, 1); expect(wet.walked / dry.walked, 'and his legs are slowed').toBeLessThan(0.7);
}, 60_000);
