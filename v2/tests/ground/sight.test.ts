// Quests 1 and 2 with the marker hidden: see sight.ts. The gate for every hand-built place the first ten minutes go through.
import { describe, expect, it } from 'vitest';
import { bakeGround } from '../../src/ground/bake';
import { HandCity } from '../../src/ground/city';
import { FlatNav } from '../../src/ground/flat-nav';
import { SUNNY } from '../../src/ground/sunny';
import { Build } from '../../src/places/build';
import type { P3 } from '../../src/places/build';
import type { PlaceDef } from '../../src/places/types';
import { BLIND, say, sight, STRETCHES } from './sight';

/** a yard 60 m long, with a stall at its far end; and the same with a wall across all but one side */
const yard = (wall: boolean): PlaceDef => ({
  id: 'yard', name: 'Yard', zh: '院', box: { min: [-20, 96, -40], max: [20, 112, 40] },
  build: () => { const b = new Build(); b.box('floor', [-20, 20], [98, 100], [-40, 40]); b.box('wall', [-1, 1], [102, 104], [-33, -31]); if (wall) b.box('wall', [-20, 14], [100, 110], [0, 1]); return b; },
  spawn: { at: [0, 100, 30], yaw: 0 }, spots: { 'yard:start': [0, 100, 30], 'yard:stall': [0, 100, -30] } as Record<string, P3>, roads: [], courts: [],
});
const look = async (wall: boolean, built?: { near: number; up: readonly [number, number] }) => {
  const c = new HandCity([yard(wall)]);
  return sight(c, new FlatNav(await bakeGround(c)), { from: 'yard:start', to: 'yard:stall', what: 'the stall', built });
};

describe('the next thing to go to', () => {
  it('is seen across open ground, as somebody standing there and as a thing that is built', async () => {
    for (const built of [undefined, { near: 5, up: [1.2, 5] as const }]) {
      const s = await look(false, built);
      expect([s.atStart, s.walk, s.blind], say(s)).toEqual([true, true, 0]);
    }
  }, 180_000);
  it('is not seen through a wall, and the blind walk is counted up to its end', async () => {
    for (const built of [undefined, { near: 5, up: [1.2, 5] as const }]) {
      const s = await look(true, built);
      expect([s.atStart, s.walk], say(s)).toEqual([false, true]);
      expect(s.blind, say(s)).toBeGreaterThan(20);
      expect(s.blind, say(s)).toBeLessThan(s.far - 20);
    }
  }, 180_000);
});

// Waits for the Districts: each stretch is tested as soon as both its ends are built, and says so until then.
const city = SUNNY.length ? new HandCity(SUNNY) : null;
let ground: Promise<FlatNav> | null = null;
describe('the first two quests with the marker hidden', () => {
  for (const s of STRETCHES) {
    const there = !!city?.knows(s.from) && city.knows(s.to);
    it.skipIf(!there)(`${s.what}${there ? '' : ' (its ground is not built yet)'}`, async () => {
      const r = sight(city!, await (ground ??= bakeGround(city!).then((d) => new FlatNav(d))), s);
      console.info(say(r));
      expect(r.walk, say(r)).toBe(true);
      expect(r.atStart, say(r)).toBe(true);
      expect(r.blind, say(r)).toBeLessThanOrEqual(BLIND);
    }, 120_000);
  }
});
