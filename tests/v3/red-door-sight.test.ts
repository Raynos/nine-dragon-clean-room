import { afterEach, expect, test } from 'vitest';
import hours from '../../story/city-hours.json';
import { settle } from '../../src/zone/city/district';
import { streetLife } from '../../src/zone/street-life';
import type { Offer, Zone } from '../../src/zone/open';
import { SaveShelf } from './saves/shelf';
import { aim, sight } from '../../src/zone/neighbourhood/red-door/sight';
import { bearing, incline, stops } from '../../src/zone/neighbourhood/red-door/stops';
import { programme } from '../../src/zone/neighbourhood/red-door/programme';
import { turn } from '../../src/zone/neighbourhood/work';

afterEach(() => settle(() => false));

test('the two cuts share one line and looking away does not move the programme', () => {
  for (const laps of [-3, -1, 0, 1, 5]) {
    const yaw = bearing + Math.PI + 2 * Math.PI * laps;
    expect(aim(yaw, incline)).toBeNull();
    expect(aim(yaw, incline + .33)).toContain('Lower');
    expect(aim(yaw, incline - .33)).toContain('up');
    expect(aim(yaw + .5, incline)).toContain('right');
    expect(aim(yaw - .5, incline)).toContain('left');
  }
});

test('no sight reading through a film, a held old offer or an unloaded street', () => {
  settle(id => id === hours.rent);
  const visit = new SaveShelf().visit(), life = streetLife(visit);
  const cam = { yaw: bearing, pitch: incline };
  const hero = { grounded: true, pos: { ...stops.slit } };
  const lines: string[] = [];
  const offers: Offer[] = [];
  let calm = true, paid = 0, film = false;
  const o = {
    visit, game: { cam, hero, sound() {} }, get film() { return film; },
    mmo: { note(q: {text: string}) { lines.push(q.text); } }, get calm() { return calm; },
    offers(q: Offer[]) { offers.splice(0, offers.length, ...q); },
    near() { return true; }, soon() { paid++; },
  } as unknown as Zone;
  const handle = sight(o,life);
  handle.tick!(1);
  offers[0].press();
  expect(lines[0]).toContain('gold rim');
  expect(life.read(programme.id)).toBeUndefined();
  cam.yaw += Math.PI;
  handle.tick!(.2);
  const first = offers[0];
  calm = false;
  first.press();
  calm = true;
  film = true;
  first.press();
  film = false;
  hero.grounded = false;
  first.press();
  hero.grounded = true;
  settle(id => id === hours.rent || id === hours.stair);
  first.press();
  expect(life.read(programme.id)).toBeUndefined();
  handle.tick!(.2);
  const stale = offers[0];
  expect(stale).not.toBe(first);
  handle.end!();
  stale.press();
  expect(life.read(programme.id)).toBeUndefined();
  expect(offers).toHaveLength(0);
  const again = sight(o,life);
  again.tick!(.2);
  const fresh = offers[0];
  fresh.press(); fresh.press();
  expect(turn(life,programme,0)).toMatchObject({step:'paper',at:'trunk'});
  expect(paid).toBe(1);
  expect(lines.at(-1)).toContain('trunk');
  again.end!();
  expect(offers).toHaveLength(0);
});
