// Open the old view using the shipped save format and the real exploration
// part. Re-open that file against the current district and play it again.
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Playing } from '../../pages/one/types';
import { Physics } from '../../src/core/physics';
import { zone as station } from '../../src/districts/first-station/zone';
import { zoneNow } from '../../src/districts/night-market/zone';
import { Mmo } from '../../src/mmo/state';
import type { Ground } from '../../src/zone/grounds';
import { Haul } from '../../src/zone/haul';
import type { Offer, Zone } from '../../src/zone/open';
import explore from '../../src/zone/open/explore';
import { SaveShelf } from './saves/shelf';

// Load real catalogue geometry from disk. No GPU texture decoder in this test.
vi.mock('../../src/look/pictures', () => ({ compressed: async () => new THREE.Texture(), pictureAt: async () => new THREE.Texture() }));
beforeAll(() => {
  const web = globalThis.fetch;
  vi.stubGlobal('fetch', async (what: string | URL | Request, how?: RequestInit) =>
    String(what).startsWith('/') ? new Response(readFileSync('.' + String(what).split('?')[0])) : web(what, how));
});
afterAll(() => vi.unstubAllGlobals());

async function open(shelf: SaveShelf, ground: Ground, phys: Physics) {
  const visit = shelf.visit(), mmo = new Mmo(), haul = new Haul(visit, visit.quests.book.get('m1')!);
  let offers: readonly Offer[] = [], writes = 0;
  const run = await explore.begin({
    place: ground.id, ground, visit, haul, mmo, game: { marks: ground.spots, scene: new THREE.Scene(), hero: {} },
    fight: { phys }, offers(all: readonly Offer[]) { offers = all; }, soon() { writes++; },
    plays(p: Playing, then: (how: 'done') => void) {
      expect(p.hands).toBe('none');
      expect(p.tick(4.99)).toBe('on');
      expect(p.tick(.02)).toBe('done');
      then('done');
      return true;
    },
  } as unknown as Zone);
  return {
    visit, view: () => mmo.pins.find(m => m.kind === 'view')!,
    loot: () => mmo.pins.filter(m => m.kind === 'loot').map(m => m.id).sort(),
    look() { offers.find(o => o.word === 'Look out')!.press(); },
    writes: () => writes, close() { run!.end(); },
  };
}

for (const [ground, save, key, old, loot] of [
  [zoneNow(), 'night-market', 'night-market.view-rail', { x: 8.7, y: 226.05, z: 83.7 }, ['wreck', 'ice', 'lane', 'shops', 'passage', 'corner']],
  [station, 'after-mission-14', 'first-station.view-front-door', { x: -75, y: 12.95, z: 11 }, ['rice', 'threshold', 'bunks']],
] as const) {
  test(ground.id + ' keeps the old discovery, its loot pins and its single payment after a move', async () => {
    const shelf = new SaveShelf(save), phys = await Physics.create();
    const finds = ground.finds!, v = finds.views[0]!, seat = v.on ?? ground.spots!['view ' + v.id]!;
    const original = { id: v.id, name: v.name, from: v.from, to: v.to, shows: v.shows, on: { at: old, facing: Math.PI } };
    try {
      const before = await open(shelf, { ...ground, finds: { ...finds, views: [original] } }, phys);
      expect(before.visit.file.isNew).toBe(false);
      expect(before.loot()).toEqual([]);
      expect(before.view().done).toBe(false);
      before.look();
      expect(before.writes()).toBe(1);
      expect(before.visit.won.finds).toContain(key);
      const expected = loot.map(id => ground.id + ' find ' + id).sort();
      expect(before.loot()).toEqual(expected);
      before.visit.keep();
      before.close();

      const after = await open(shelf, ground, phys);
      expect(after.view()).toMatchObject({ at: seat.at, name: v.name, done: true });
      expect(after.loot()).toEqual(expected);
      const { xp, level, coins } = after.visit.earner.person;
      after.look();
      expect(after.writes()).toBe(0);
      expect(after.visit.earner.person).toMatchObject({ xp, level, coins });
      expect(after.visit.won.finds.filter(k => k === key)).toHaveLength(1);
      expect(after.loot()).toEqual(expected);
      after.close();

      const fresh = await open(new SaveShelf(save), ground, phys);
      expect(fresh.view()).toMatchObject({ at: seat.at, done: false });
      expect(fresh.loot()).toEqual([]);
      fresh.look();
      expect(fresh.writes()).toBe(1);
      expect(fresh.loot()).toEqual(expected);
      expect(fresh.visit.won.finds).toContain(key);
      fresh.close();
    } finally { phys.world.free(); }
  });
}
