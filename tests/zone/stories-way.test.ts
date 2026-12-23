import { expect, it } from 'vitest';
import { story as duck } from '../../src/one/stories/dragon-gate/the-goddess-wants-duck';
import { story as tank } from '../../src/one/stories/kitchen-line/the-man-in-the-tank';
import { Way, type Corner } from '../../src/zone/stories/way';

const L: readonly Corner[] = [{ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }, { x: 10, y: 0, z: 10, hook: 'Hook' }, { x: 10, y: 8, z: 12 }], at = (x: number, y: number, z: number) => ({ x, y, z });

it('the mark stands at the corner he has still to pass, wherever he is', () => {
  const way = new Way(L); expect(way.next(at(0, 0, 0))).toBe(L[1]); expect(way.next(at(5, 0, 2))).toBe(L[1]); expect(way.next(at(9, 0, 0.5))).toBe(L[2]); expect(way.next(at(11, 0, 5))).toBe(L[2]); expect(way.next(at(10, 0, 9.5))).toBe(L[3]); expect(way.next(at(10, 8, 12))).toBe(L[3]);
  // (he has fallen down again, or was never on it)
  expect(way.next(at(4, 0, 0))).toBe(L[1]); expect(way.next(at(-30, 0, 0))).toBe(L[0]);
});
it('the hook is named only where it is meant', () => { const way = new Way(L); expect(way.hooks(at(10, 0, 9))).toBe(L[2]); expect(way.hooks(at(10, 0, 5))).toBeNull(); expect(way.hooks(at(10, 7.5, 12))).toBeNull(); });
it('from the kettle it goes round the pier to the foot of the iron, and not through it', () => {
  // (the pier, as a stranger found it)
  const way = new Way(tank.ways!.tank), inside = (x: number, z: number): boolean => x > -182.4 && x < -175.6 && z > -11.7 && z < -4.9;
  for (let i = 1; i < 4; i++) { const a = way.corners[i - 1], b = way.corners[i]; for (let k = 0; k <= 1; k += 0.02) expect(inside(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k), `leg ${i} at ${k}`).toBe(false); }
  expect(way.hooks(at(-181, way.corners[0].y, -13.5))?.hook).toBe('Hook');
  // (from the yard behind he sees the foot itself: the ledge over it is nearer, and no use to him)
  expect(way.next(at(-160, way.corners[0].y, -30))).toBe(way.corners[3]);
  expect(way.over(at(-160, way.corners[0].y, -30))).toBe(false); const roof = tank.places['roof-tank']; expect(way.over(roof)).toBe(true); expect(way.over({ ...roof, z: roof.z - 6 })).toBe(true);
});
it('from the keeper it goes round the temple to the lane behind it, and Kam is found round the same pier', () => {
  // (the temple's walls; the felt floors have the same two legs as clear)
  const temple = (x: number, z: number): boolean => x > -6 && x < 9 && z > 130 && z < 143, pier = (x: number, z: number): boolean => x > -182.4 && x < -175.6 && z > -11.7 && z < -4.9;
  for (const [way, inside] of [[new Way(duck.ways!.climb), temple], [new Way(tank.ways!.line), pier]] as const) for (let i = 1; i < way.corners.length; i++) { const a = way.corners[i - 1], b = way.corners[i]; for (let k = 0; k <= 1; k += 0.02) expect(inside(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k), `leg ${i} at ${k}`).toBe(false); }
});
