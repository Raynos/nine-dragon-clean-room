import { afterEach, expect, test } from 'vitest';
import hours from '../../story/city-hours.json';
import { settle } from '../../src/zone/city/district';
import { streetLife } from '../../src/zone/street-life';
import { Open, type Base, type Offer, type Zone } from '../../src/zone/open';
import { zone } from '../../src/districts/mask-yard/zone';
import part from '../../src/zone/open/red-door';
import { SaveShelf } from './saves/shelf';
import { aim } from '../../src/zone/neighbourhood/red-door/sight';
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
    inside: true, place: 'mask-yard', visit, game: { cam, hero, sound() {} }, get film() { return film; },
    mmo: { note(q: {text: string}) { lines.push(q.text); } }, get calm() { return calm; },
    offers(q: Offer[]) { offers.splice(0, offers.length, ...q); },
    near() { return true; }, soon() { paid++; },
  } as unknown as Zone;
  expect(part.places).toEqual([o.place]);
  expect(part.begin({...o, inside:undefined})).toBeUndefined();
  const handle = part.begin(o)!;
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
  const again = part.begin({...o, beside:true})!;
  again.tick!(.2);
  const fresh = offers[0];
  fresh.press(); fresh.press();
  expect(turn(life,programme,0)).toMatchObject({step:'paper',at:'trunk'});
  expect(paid).toBe(1);
  expect(lines.at(-1)).toContain('trunk');
  again.end!();
  expect(offers).toHaveLength(0);
});

test('at the rings the loaded district offers a direction, at the old bundle it still offers Open', async () => {
  const visit = new SaveShelf().visit();
  const hero = { grounded: true, pos: { x:134.215, y:192.079, z:14.931 } };
  const cam = { yaw:5.289, pitch:.019 };
  const base = {
    place:'city', visit, game:{ hero, cam, marks:{} },
    fight:{ fighting:false, fighter:{down:false}, foes:[] }, mmo:{marks:[], tasks:[]},
  } as unknown as Base;
  const at = zone.finds!.hidden!.find(x=>x.id==='bridge')!.on!.at;
  const world = await Open.begin(base, [part,{
    id:'bundle', places:[zone.id],
    begin(o) { o.offers([{id:'find bridge',at,word:'Open',reach:1.5,press(){}}]); },
  }]);
  settle(id=>id===hours.rent);
  const wait = async () => { world.tick(.2); await Promise.resolve(); world.tick(.2); };
  const prompt = () => world.playing.use!()?.word;
  try {
    world.enters(zone);
    await wait();
    expect(prompt()).toContain('Turn');
    Object.assign(cam,{yaw:bearing+Math.PI,pitch:incline});
    await wait();
    expect(prompt()).toBe('Sight through the flats');
    Object.assign(hero.pos,at);
    await wait();
    expect(prompt()).toBe('Open');
    world.enters(null);
    await wait();
    expect(prompt()).toBeUndefined();
  } finally { world.end(); }
});
