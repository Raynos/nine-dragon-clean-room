import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Group, Scene } from 'three/webgpu';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { Place } from '../../src/core/place';
import { CaseView } from '../../src/districts/lost-luggage/case-view';
import { LEFT, at, claim, recut, shelf, stops, within } from '../../src/districts/lost-luggage/casework';
import { card, work } from '../../src/districts/lost-luggage/site';
import type { Mark, Task } from '../../src/mmo/state';
import type { Packed } from '../../src/page/city-file';
import { columns, standing } from '../../src/zone/city/bake';
import { whose } from '../../src/zone/city/district';
import { edgesOf } from '../../src/zone/city/edges';
import type { Offer, Zone } from '../../src/zone/open';
import { counter } from '../../src/zone/open/left-luggage';
import { streetLife } from '../../src/zone/street-life';
import { Bot } from '../bot';
import { SaveShelf } from './saves/shelf';
import { step } from './survey-walk';

function service(save: SaveShelf, makes?: () => Promise<void>) {
  const scene = new Scene(), hand = new Group();
  const visit = save.visit(), life = streetLife(visit);
  let offers: readonly Offer[] = [], tasks: readonly Task[] = [], marks: readonly Mark[] = [];
  const notices: unknown[] = [];
  const hero = { pos: { ...stops.ticket }, grounded: true, facing: 0 };
  const game = { hero, scene, sound() {}, armed: false, him: { sockets: { gripR: hand } }, view: { makes } };
  const o = { game, visit, mmo: { note(n: unknown) { notices.push(n); } }, calm: true, film: false, played: false,
    offers: (q: Offer[]) => offers = q, marks: (q: Mark[]) => marks = q, tasks: (q: Task[]) => tasks = q,
    soon() {},
  };
  const z = o as unknown as Zone, job = counter(z), view = new CaseView(z);
  function show() { job.show(); view.draw(); }
  function go(p: Vec) {
    hero.pos = { ...p };
    hand.position.set(p.x + .33, p.y + .814, p.z);
    show();
  }
  go(stops.ticket);
  return { o, game, hero, hand, view, visit, life, scene, notices, go, show,
    get offer() { return offers[0]; }, get task() { return tasks[0]; }, get mark() { return marks[0]; },
    save() { expect(visit.keep()).toBe('kept'); },
    close() { job.end(); view.stop(); expect(scene.children).toHaveLength(0); },
  };
}

test('the ticket, case, braid and returned parcel each survive a departure on the correct shelf', () => {
  const save = new SaveShelf('after-mission-6'), first = service(save);
  const coins = first.visit.earner.person.coins;
  expect(first.task).toBeUndefined();
  expect(first.view.paper.visible).toBe(true);
  const tag = first.offer!;
  first.go(at(claim, shelf, .05, -.13));
  tag.press();
  expect(first.offer).toBeUndefined();
  first.go(stops.ticket);
  first.hero.grounded = false;
  first.offer!.press();
  expect(first.life.read(LEFT)).toBeUndefined();
  first.hero.grounded = true;
  first.offer!.press(); tag.press(); first.show();
  expect(first.mark?.at).toEqual(stops.hall);
  expect(first.view.paper.visible).toBe(false);
  first.save(); first.close();

  const second = service(save);
  second.go(stops.hall);
  expect(second.offer).toBeUndefined();
  second.go(stops.single);
  const only = second.offer!;
  only.press();
  expect(second.life.read(LEFT)?.step).toBe('match');
  expect(second.notices.at(-1)).toMatchObject({ text: expect.stringContaining('baker') });
  second.go(stops.double);
  only.press();
  second.o.film = true;
  second.offer!.press();
  expect(second.life.read(LEFT)?.step).toBe('match');
  second.o.film = false;
  second.offer!.press(); second.show();
  expect(second.life.read(LEFT)?.load).toBe('blue');
  expect(second.view.blue.position.y).toBeCloseTo(second.hand.position.y - .38);
  expect(second.view.grip.visible).toBe(false);
  expect(second.mark?.at).toEqual(stops.bind);
  second.o.calm = false; second.show();
  expect(second.view.blue.visible).toBe(false);
  second.o.calm = true;
  second.game.armed = true; second.show();
  expect(second.view.blue.visible).toBe(false);
  second.save(); second.close();

  const third = service(save);
  third.go({ ...stops.bind, y: stops.bind.y + 1.2 });
  expect(third.offer).toBeUndefined();
  third.go(stops.bind);
  expect(third.offer?.hold).toBe(1.2);
  third.offer!.press(); third.show();
  expect(third.view.grip.visible).toBe(true);
  expect(third.view.grip.position).toEqual(third.view.blue.position);
  expect(third.mark?.at).toEqual(stops.ticket);
  third.save(); third.close();

  const last = service(save), drop = last.offer!;
  drop.press(); drop.press(); last.show();
  expect(last.life.read(LEFT)).toMatchObject({ result: 'won', choice: 'bound' });
  expect(last.notices.filter(n => (n as { what?: string }).what === 'done')).toHaveLength(1);
  expect(last.offer).toBeUndefined();
  expect(last.task).toBeUndefined();
  last.save(); last.close();
  const back = service(save);
  expect(back.view.blue.position).toMatchObject(at(claim, shelf, .997, .133));
  expect(back.view.grip.visible).toBe(true);
  expect(back.offer).toBeUndefined();
  expect(back.visit.earner.person.coins).toBe(coins);
  expect(back.visit.quests.chose('m6', 'cart')).toBe('cut');
  back.close();
});

test('leaving during shader preparation releases every case once', async () => {
  let release!: () => void;
  const active = service(new SaveShelf('after-mission-6'), () => new Promise<void>(resolve => { release = resolve; }));
  const loading = active.view.ready();
  const ticket = active.offer!;
  active.close();
  await Promise.resolve();
  release();
  await loading;
  ticket.press();
  expect(active.life.read(LEFT)).toBeUndefined();
  expect(active.scene.children).toHaveLength(0);
});

const film = process.env.CITY ?? '.vite/films/' + now.file.split('/').pop()!;
test.runIf(existsSync(film))('walk the connected shift through both sheds and over the rear paving', async () => {
  const map = JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
  const physics = await standing(map, columns(card.walk!)), place = new Place(physics);
  const start = work[0]!, end = work[1]!;
  physics.addStatic(await edgesOf(now.city));
  physics.refreshQueries();
  const bot = new Bot(place, { ...start.door }, start.facing);
  try {
    bot.run(.23);
    const use = (stop: 'ticket' | 'single' | 'double' | 'bind') => {
      step(bot, stops[stop]);
      expect(within(bot.hero.pos, stop), stop).toBe(true);
      expect(whose(bot.hero.pos, null)?.id === card.id).toBe(stop !== 'ticket');
    };
    use('ticket');
    for (const p of [start.door, start.at, start.back!, end.back!, stops.hall]) step(bot, p);
    use('single'); use('double');
    for (const p of [stops.hall, at(recut, 0, .06, -.53), end.door, start.door, start.at]) step(bot, p);
    use('bind');
    step(bot, start.at); step(bot, start.door);
    use('ticket');
  } finally { bot.remove(); physics.world.free(); }
}, 90000);
