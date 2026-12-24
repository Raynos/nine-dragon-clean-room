// The level that stands over a place with a name of its own: in a district whose gangs keep their levels it is the written one, with that district's warning. ("Level 4" stood over the tower for level 20.)
import { expect, it } from 'vitest';
import { foesIn, foesOf, SHEETS, warns } from '../../src/mmo/hud/city-map';
import { CARDS } from '../../src/zone/city/district';
import { zone } from '../../src/districts/last-roof/zone';

it('warns a beginner at the door of the tower as the street before it does, and nobody of its own level', () => {
  const district = CARDS.find((c) => c.id === zone.id)!.partOf!; expect(SHEETS[district]?.fixed).toBe(true); expect(zone.levels).toEqual([20, 20]);
  expect(warns(foesOf(district, () => false, 1))).toBe(true); expect(warns(foesOf(district, () => false, 20))).toBe(false);
});
it('says it on arrival too: red in a place that keeps its levels inside a matched district, and "matched" in a part of a matched one', () => {
  const none = (): boolean => false, carp = { id: 'golden-carp', fixed: true as const, levels: [15, 17] };
  expect(warns(foesIn(carp, none, 1))).toBe(true); expect(foesIn(carp, none, 15)).toBe(null);
  expect(foesIn({ id: 'tea-terraces', in: 'cloud-gardens', levels: [17, 19] }, none, 1)).toBe('meets'); expect(warns(foesIn({ id: 'mill-roofs', in: 'four-towers', levels: [16, 18] }, none, 1))).toBe(true);
});
it('tells a beginner at the foot of the new tower that its men are matched to him: mission 2 leads him through, and the map only calls it a way', () => {
  const none = (): boolean => false; expect(foesOf('new-tower', none, 2)).toBe(null); expect(foesIn({ id: 'new-tower', levels: [16, 18] }, none, 2)).toBe('meets'); expect(foesIn({ id: 'new-tower', levels: [16, 18] }, none, 16)).toBe(null);
});
it('says nothing on the stair up that tower, whose men are of his level, though the floors above are far over it', () => {
  const none = (): boolean => false, stair = { id: 'tower-stair', in: 'new-tower', levels: [3, 5] }; expect(foesOf('new-tower', none, 4, true)).toBe('bites'); expect(foesIn(stair, none, 4)).toBe(null); expect(foesIn(stair, none, 2)).toBe(null);
});
