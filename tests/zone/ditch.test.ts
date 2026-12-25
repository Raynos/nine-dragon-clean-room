// The ditch round the opening of Dragon Gate Square: three of its four corners have no steps, and the arrow sent him from there over its inner edge, 18 m down (mission 3, 25 December 2026). Now up over the railing beside him.
import { expect, it } from 'vitest';
import { OVER, outOfDitch } from '../../src/districts/dragon-gate/ditch';
import { BEAM } from '../../src/districts/dragon-gate/opening';
import { FLOOR, isHole } from '../../src/districts/dragon-gate/plan';
import { Mmo } from '../../src/mmo/state';
import { Wide, WIDE } from '../../src/ways/wide';
import part from '../../src/zone/open/road';
import { all, gap, nav, ways } from './follows';

const Y = BEAM[1], /** Red Door's landing, where mission 3 leads */ GOAL = { x: 136.05, y: 187.23, z: 22.32 }, /** where he was sent over the edge, and one in each other corner without steps */ BARE = [[10.6, 123.3], [10.7, 117], [5, 123.4], [-3, 123.4], [-8.2, 121], [-8.3, 116], [-8.2, 109], [-5, 104.3]] as const;
it('leads him on to the deck behind the railing beside him, some steps off and never at a column', () => {
  for (const [x, z] of BARE) { const at = outOfDitch({ x, y: Y, z })!; expect(at, `${x}, ${z}`).toBeTruthy(); expect([at.y, isHole(at.x, at.z)]).toEqual([FLOOR, false]); expect(gap(at, { x, y: Y, z }), `${x}, ${z}`).toBeLessThan(4); expect(Math.abs(at.x - 1) < 1 || Math.abs(at.z - 114) < 1, `a column at ${at.x}, ${at.z}`).toBe(false); expect(all.nearest(at, 0.8), 'a floor there').toBeTruthy(); }
});
it('says nothing to whoever has the steps on his side, is on the deck, on the galleries or in the air over the opening', () => {
  for (const [x, y, z] of [[10.7, Y, 107], [10.7, Y, 112.5], [10, Y + 0.34, 105], [12.2, FLOOR, 113], [-9.5, FLOOR, 104], [-8.2, 242.1, 113], [1, Y, 114], [6, 231.55, 121.4]] as const) expect(outOfDitch({ x, y, z }), `${x}, ${y}, ${z}`).toBeNull();
});
it('and that is what the arrow and the tracker show him, but in a beat of a mission the beat\'s own goal', async () => {
  for (const id of ways.ids) all.gates(id, ways.gates(id));
  const shows = async (x: number, z: number, played: boolean) => {
    const hero = { pos: { x, y: Y, z }, grounded: true, st: 'move' }, mmo = new Mmo(); mmo.log('test', [{ id: 'm3', name: 'Q', kind: 'main', state: 'running', lines: [], at: GOAL }]); const round = new Wide(nav, ways, WIDE.reach); while (!round.tick(hero.pos as never));
    const run = (await part.begin({ game: { hero }, mmo, fight: { nav: { far: nav, trips: all.trips } }, visit: { quests: { done: () => false } }, played, asks: null } as never))!; for (let i = 0; i < 90; i++) run.tick!(1 / 60); return mmo.roads[0];
  };
  for (const [x, z] of BARE) { const r = await shows(x, z, false); expect([r?.says, r?.at.y], `${x}, ${z}`).toEqual([OVER, FLOOR]); } expect((await shows(10.7, 107, false))?.says).not.toBe(OVER); expect((await shows(10.6, 123.3, true))?.says).not.toBe(OVER);
}, 60_000);
