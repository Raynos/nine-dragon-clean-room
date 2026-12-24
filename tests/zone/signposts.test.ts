// Names on the map: each dungeon's way in has its own, and one sees it in the street as well.
import { expect, it } from 'vitest';
import { Mmo } from '../../src/mmo/state';
import { CARDS } from '../../src/zone/city/district';
import type { Zone } from '../../src/zone/open';
import signposts from '../../src/zone/open/signposts';

it('says over the way into each dungeon what it is, and how strong one should be', async () => {
  for (const [id, name, level] of [['the-drains', 'The Drains', 12], ['golden-carp', 'The Golden Carp', 15], ['last-roof', 'Under the Last Roof', 20]] as const) {
    const card = CARDS.find((c) => c.id === id)!, at = card.joins![0]!.at, mmo = new Mmo(), run = await signposts.begin({ game: { hero: { pos: { ...at } } }, mmo, visit: { quests: { done: () => false } } } as unknown as Zone); run.tick(1);
    const mark = mmo.pins.find((m) => m.id === `${id}/mouth`); expect(mark, id).toMatchObject({ name, level }); expect(mark!.over).toBeGreaterThan(1); run.end(); expect(mmo.pins).toHaveLength(0);
  }
});
