import { Group } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Rides } from '../../src/core/rides';
import { Stand } from '../../src/kit/stand';
import { Party } from '../../src/one/m4/fights';
import { CityKing } from '../../src/rides/city-king';
import { CityTrain } from '../../src/rides/city-train';
import { OneOnOne } from '../../src/duel/one';
import { lends } from '../../src/moves/lent';
import { Moves } from '../../src/moves/moves';
import { ring } from '../combat/ring';

test('returning a borrowed lesson releases its listeners and leaves the school in place', async () => {
  const { fight } = await ring();
  const school = fight.moves = new Moves(fight, { does: id => id === 'stop' });
  const baseline = fight.heard;
  for (let i = 0; i < 4; i++) {
    const done = lends(fight, 'slide');
    expect(fight.moves).not.toBe(school);
    const again = lends(fight, 'slide');
    again();
    expect(fight.moves).not.toBe(school);
    done(); done();
    expect(fight.moves).toBe(school);
    expect(fight.heard).toBe(baseline);
  }
});

test('each new Zhen attempt replaces the previous listeners and the last one releases both', async () => {
  const { fight } = await ring();
  const baseline = fight.heard;
  const duel = new OneOnOne(fight, 'first', {
    floor: new Group(), y: 50,
    start: () => ({ at: { x: 1, y: 50, z: 2 }, facing: Math.PI }),
  });
  const active = fight.heard;
  expect(active).toBeGreaterThan(baseline);
  for (let i = 0; i < 5; i++) {
    duel.again();
    expect(fight.heard).toBe(active);
  }
  duel.end();
  expect(fight.heard).toBe(baseline);
});

test('the rail king returns the train to its original fight', async () => {
  const { fight } = await ring();
  const train = new CityTrain(fight.phys, new Rides(fight.phys, []), fight);
  const school = fight.moves = new Moves(fight, { does: () => false });
  const baseline = fight.heard;
  const king = new CityKing(train, fight, 3);
  expect(fight.moves).not.toBe(school);
  king.end();
  expect(fight.moves).toBe(school);
  expect(fight.heard).toBe(baseline);
});

test('dismiss the stand as soon as the line breaks', async () => {
  const { fight } = await ring();
  const baseline = fight.heard;
  const stand = new Stand(fight, { at: fight.hero.pos, out: 0, wide: 4 });
  stand.end();
  expect(fight.heard).toBe(baseline);
});

test('the party in the queue leaves no listener outside the hall', async () => {
  const { fight } = await ring();
  const baseline = fight.heard;
  const party = new Party({ fight } as Game);
  party.clear();
  expect(fight.heard).toBe(baseline);
});
