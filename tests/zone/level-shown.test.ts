// The level that stands over a place with a name of its own, and its warning: both are of the gangs in that place, whoever comes. ("Level 4" stood over the tower for level 20, and "Gangs a level above you" under "Levels 16 to 18".)
import { expect, it } from 'vitest';
import { levelsIn, warnsIn, warnsOf } from '../../src/mmo/hud/city-map';
import { CARDS } from '../../src/zone/city/district';
import { zone } from '../../src/districts/last-roof/zone';

const none = (): boolean => false;
it('warns a beginner at the door of the tower as the street before it does, and nobody of its own level', () => {
  const district = CARDS.find((c) => c.id === zone.id)!.partOf!; expect(zone.levels).toEqual([20, 20]);
  for (const warns of [(his: number) => warnsOf(district, none, his), (his: number) => warnsIn(zone, none, his)]) { expect(warns(1)).toBe(true); expect(warns(20)).toBe(false); }
});
it('says on arrival what stands on the map, in red for whoever is far below it', () => {
  const tower = { id: 'new-tower', levels: [16, 18] as const }; expect(levelsIn(tower, none)).toEqual([16, 18]);
  expect([1, 7, 12, 13, 18].map((his) => warnsIn(tower, none, his))).toEqual([true, true, true, false, false]);
  expect(warnsOf('new-tower', none, 2), 'the map only calls it a way').toBe(false);
});
it('goes by a part\'s own levels, not by those of the floors far above it', () => {
  const stair = { id: 'tower-stair', levels: [3, 5] as const }; expect(levelsIn(stair, none)).toEqual([3, 5]); expect([1, 2, 4].map((his) => warnsIn(stair, none, his))).toEqual([false, false, false]);
  expect(warnsIn({ id: 'tea-terraces', levels: [17, 19] }, none, 1)).toBe(true);
});
