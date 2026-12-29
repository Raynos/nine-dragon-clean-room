import { expect, test } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import type { Zone } from '../../src/zone/open';
import explore from '../../src/zone/open/explore';
import { Pad } from '../bot';
import { SaveShelf } from './saves/shelf';

const open = (save: string, hero: { umbrella: boolean }, inside = false) => explore.begin({
  place: inside ? 'riverside' : 'city', inside, game: { hero }, ground: {},
  visit: new SaveShelf(save).visit(),
} as unknown as Zone);

test.each(['new-player','after-mission-2'])('a cold start never borrows Kang’s umbrella early (%s)', async save => {
  const hero = { umbrella: false };
  await open(save, hero);
  expect(hero.umbrella).toBe(false);
});

test('a neighbouring card cannot re-enable glide during a hands-full task', async () => {
  const hero = { umbrella: false };
  await open('all-over', hero, true);
  expect(hero.umbrella).toBe(false);
});

test.each(['after-mission-6','after-mission-14','all-over'])('on an unclaimed roof the first ordinary jump can glide (%s)', async save => {
  const spawn = { x:14.5, y:99.18, z:-155 };
  const phys = await Physics.create();
  const place = new Place(phys, { solids: [{...spawn, y:98.65, hx:2, hy:.5, hz:2, tone:'wall'}], spawn, labels:[], anchors:[], updrafts:[] });
  const hero = new Climber(place,spawn);
  hero.umbrella = false;
  await open(save, hero);
  expect(hero.umbrella).toBe(true);
  // A held jump, without the free city's automatic rescue or a lethal drop.
  const pad = new Pad();
  const frame = () => { hero.tick(pad, { yaw: Math.PI, pitch: 0 }); phys.step(); pad.now += M.tick; };
  for(let i=0;i<6;i++) frame();
  expect(hero.grounded).toBe(true);
  pad.push(0,1); pad.press('jump');
  for(let i=0;i<84 && hero.st!=='glide';i++) frame();
  expect(hero.st).toBe('glide');
  expect(hero.pos.y).toBeGreaterThan(98);
});
