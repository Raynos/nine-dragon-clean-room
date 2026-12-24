// The level that stands over a place with a name of its own: in a district whose gangs keep their levels it is the written one, with that district's warning. ("Level 4" stood over the tower for level 20.)
import { expect, it } from 'vitest';
import { foesOf, SHEETS, warns } from '../../src/mmo/hud/city-map';
import { CARDS } from '../../src/zone/city/district';
import { zone } from '../../src/districts/last-roof/zone';

it('warns a beginner at the door of the tower as the street before it does, and nobody of its own level', () => {
  const district = CARDS.find((c) => c.id === zone.id)!.partOf!; expect(SHEETS[district]?.fixed).toBe(true); expect(zone.levels).toEqual([20, 20]);
  expect(warns(foesOf(district, () => false, 1))).toBe(true); expect(warns(foesOf(district, () => false, 20))).toBe(false);
});
