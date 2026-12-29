import { Scene, type Mesh } from 'three/webgpu';
import { expect, test } from 'vitest';
import { people as lane } from '../../src/districts/linen-walk/people';
import { people as road } from '../../src/districts/four-towers/people';
import { Y } from '../../src/districts/four-towers/plan';
import { guestsIn, planOf } from '../../src/zone/people';
import type { Zone } from '../../src/zone/open';
import jobs from '../../src/zone/parts/jobs';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { MINUTE, minute } from '../../src/zone/neighbourhood/four-towers/minute';
import { Instrument } from '../../src/zone/neighbourhood/hands';
import { WHEELS, trolley } from '../../src/zone/neighbourhood/four-towers/jobs';
import { GLASS } from '../../src/zone/neighbourhood/four-towers/secrets';
import { nod } from '../../src/zone/neighbourhood/four-towers/hands';
import { show } from '../../src/zone/neighbourhood/four-towers/scene';
import { stops } from '../../src/zone/neighbourhood/four-towers/stops';
import { BREAK, drum } from '../../src/zone/neighbourhood/four-towers/staff';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

function set() {
  const scene = new Scene(), visit = new SaveShelf().visit(), life = streetLife(visit);
  const sounds: string[] = [];
  const o = {
    visit, calm: true, game: { scene, sound: (id: string) => sounds.push(id) }, input: { letGo() {} },
    near: (p: typeof stops.hatch) => p.y < 400,
  } as unknown as Zone;
  const street = new Scenery(o, life);
  const prop = (what: string) => scene.getObjectByName('Supper / ' + what)!;
  const tick = (n: number) => { visit.city.tick(n); street.draw(); };
  const people = () => [...guestsIn(scene)].flatMap(g => g.now(1 / 60));
  return { scene, street, tick, visit, life, prop, people, sounds };
}

test('the kitchen clock gives the crew one minute on a moving lift', () => {
  expect(BREAK).toBe(60);
  expect(drum(49).moving).toBe(false);
  expect(drum(50, 49).moving).toBe(true);
  expect(drum(110, 49).moving).toBe(false);
  expect(drum(109).travel).toBeCloseTo(0);
  expect(drum(139).travel).toBeCloseTo(1);
  expect(drum(169).moving).toBe(false);
});

test('the earned strip sits in the wet paving, with a visible lip along both tracks', async () => {
  const a = set();
  show(a.street); await a.street.ready();
  const strip = a.prop('Brass passage');
  expect(strip.visible).toBe(false);
  a.life.start(MINUTE, { step: 'ticket', occurrence: 1 });
  a.tick(1);
  expect(strip.visible).toBe(true);
  for (const left of [false, true]) {
    const heights: number[] = [];
    for (const q of strip.children) {
      const attr = (q as Mesh).geometry.getAttribute('position');
      for (let i = 0; i < attr.count; i++)
        if (attr.getZ(i) > 7.61 && (attr.getX(i) < 0) === left) heights.push(strip.position.y + attr.getY(i));
    }
    const tile = Y + .018;
    expect(Math.min(...heights)).toBeLessThan(tile);
    expect(Math.max(...heights) - tile).toBeGreaterThan(.008);
    expect(Math.max(...heights) - tile).toBeLessThan(.016);
  }
  a.street.end();
});

test('the kitchen shutter starts a visible minute even between shifts', async () => {
  const a = set();
  show(a.street); await a.street.ready();
  const workers = () => a.people().filter(q => q.who.id.startsWith('visitor/meal-break-'));
  a.tick(64);
  expect(workers().map(w => w.job)).toEqual([null, null, null]);
  a.life.start(MINUTE, { step: 'bench', occurrence: 1 });
  a.tick(1);
  expect(a.prop('Waiting bowls').visible).toBe(true);
  expect(workers().map(w => w.job)).toEqual(['sit', 'sit', 'sit']);
  expect(workers().every(q => q.doing === 'sit' && q.holds?.includes('bowl'))).toBe(true);
  a.life.advance(MINUTE, 1, { step: 'line' });
  a.tick(58);
  expect(workers().every(q => q.job === 'sit')).toBe(true);
  a.tick(1.1);
  expect(workers().every(q => q.job === null && q.doing === 'stand')).toBe(true);
  a.street.end();
});

test('the running jaw passes the second ticket at the double notch and leaves the hem until collection', async () => {
  const a = set();
  show(a.street); await a.street.ready();
  const { o } = a.street;
  const hand = new Instrument(MINUTE, minute.turns.peg.tool!);
  const input = { letGo() {}, isHeld: () => false, consume: () => false, move: { x: 0, y: 0 } };
  const play = hand.use({ ...o, input } as unknown as Zone, stops.sills);
  a.life.start(MINUTE, { step: 'peg', occurrence: 1 });
  play.tick(.18);
  a.tick(.18);
  expect(a.prop('Running jaw').position.z).toBeCloseTo(stops.sills.z - .81);
  expect(a.prop('Laundry ticket').visible).toBe(true);
  play.tick(hand.tool.pace! * 2);
  a.tick(hand.tool.pace! * 2);
  expect(hand.aligned).toBe(true);
  expect(a.prop('Running jaw').position.z).toBeCloseTo(stops.sills.z + .27);
  play.stop();
  expect(a.street.hand(MINUTE)).toBeUndefined();
  a.life.advance(MINUTE, 1, { step: 'press' });
  a.tick(.19);
  expect(a.prop('Laundry ticket').visible).toBe(false);
  a.street.end();
});

test.each(['table', 'pad'])('the back lane loads and retires every prop and working hand after %s', async choice => {
  const a = set();
  show(a.street); await a.street.ready();
  expect(a.people().filter(w => w.doing === 'sit')).toHaveLength(3);
  expect(a.sounds.includes('laughing')).toBe(false);
  expect(a.prop('Six places').visible).toBe(false);
  expect(a.prop('Landing perch').visible).toBe(false);
  const weight = a.prop('Service weight').position.y;
  a.tick(.6);
  expect(a.prop('Service weight').position.y).toBeGreaterThan(weight);
  a.tick(61);
  expect(a.people().filter(w => w.doing === 'sit')).toHaveLength(0);
  const sheets = a.prop('Clean sheets');
  expect(sheets.scale.y).toBe(1);
  a.visit.file.hero.get(jobs).paid['mill-roofs.reel'] = 17;
  a.life.start(MINUTE, { step: 'press', occurrence: 1 });
  a.life.finish(MINUTE, 1, { result: 'won', choice });
  a.tick(1);
  expect(sheets.scale.y).toBeLessThan(.5);
  expect(a.prop('Six places').visible).toBe(choice === 'table');
  expect(a.prop('Waiting bowls').visible).toBe(choice === 'pad');
  expect(a.prop('Landing perch').visible).toBe(choice === 'pad');
  expect(a.prop('Brake felt').visible).toBe(choice === 'pad');
  a.tick(49);
  expect(a.sounds.at(-1)).toBe('laughing');
  const n = a.sounds.length;
  for (let i = 0; i < 40; i++) a.street.draw();
  expect(a.sounds).toHaveLength(n);
  for (const product of a.scene.children[0]!.children) {
    for (const child of product.children) {
      const mesh = child as Mesh;
      for (const name of ['position', 'normal']) {
        const attr = mesh.geometry.getAttribute(name);
        expect(attr.array.every(Number.isFinite), product.name + ' ' + name).toBe(true);
      }
      expect(mesh.castShadow).toBe(false);
    }
  }
  a.street.end();
  expect(a.scene.children).toHaveLength(0);
  expect([...guestsIn(a.scene)]).toEqual([]);
  const next = new Scenery(a.street.o, a.life);
  show(next); await next.ready();
  expect(a.prop('Six places').visible).toBe(choice === 'table');
  expect(a.people().filter(w => w.doing === 'sit')).toHaveLength(3);
  next.end();
  expect([...guestsIn(a.scene)]).toEqual([]);
});

test('the gardener, runner and steward’s second each have three distinct non-overlapping working hours', () => {
  for (const [id, people, district] of [
    ['sze-wai', road, 'four-towers'], ['steward-luk', road, 'four-towers'], ['tray-yau', lane, 'linen-walk'],
  ] as const) {
    const works = [...people.stands, ...people.rounds].filter(p => p.is === id);
    const { plan } = planOf(people, district, { phone: true });
    expect(works.length).toBeGreaterThanOrEqual(3);
    expect(new Set(works.map(w => w.name)).size).toBe(1);
    const cast = plan.residents.filter(r => works.some(w => district + '/' + w.id === r.id));
    expect(cast).toHaveLength(works.length);
    expect(new Set(cast.map(a => a.seed)).size).toBe(1);
    for (let hour = 0; hour < 24; hour++) {
      expect(works.filter(w => w.hours![0] <= hour && hour < w.hours![1]).length).toBeLessThan(2);
    }
  }
});

test('the guest brings the original bag. Three heads dip in turn, then retire', async () => {
  const a = set();
  show(a.street); await a.street.ready();
  const staff = () => a.people().filter(q => q.who.id.startsWith('visitor/silent-gallery-'));
  expect(staff()).toHaveLength(0);
  a.visit.won.finds.push('four-towers.last-glass');
  expect(staff()).toHaveLength(3);
  const bow = nod(a.street.o);
  bow.tick(.19);
  expect(staff().filter(q => q.act)).toHaveLength(0);
  a.life.start(GLASS, { step: 'nod', occurrence: 1 });
  expect(staff().filter(q => q.act?.name === 'nod')).toHaveLength(2);
  bow.tick(.14);
  expect(staff().filter(q => q.act?.name === 'nod')).toHaveLength(3);
  bow.stop();
  a.street.end();
  expect(staff()).toHaveLength(0);
});

test('the public blackout reveals the lamp line at night and takes it down with the light', async () => {
  const a = set();
  show(a.street); await a.street.ready();
  const carrying = () => a.people().filter(q => q.who.id.startsWith('visitor/passage-lamp-'));
  a.life.start('event/blackout', { step: 'contact', occurrence: 1 });
  a.tick(.1);
  expect(a.prop('Lamp line').visible).toBe(false);
  expect(carrying()).toHaveLength(0);
  a.tick(120);
  expect(a.prop('Lamp line').visible).toBe(true);
  expect(carrying()).toHaveLength(3);
  expect(new Set(carrying().map(q => q.pos.y)).size).toBe(1);
  a.life.finish('event/blackout', 1, { result: 'won' });
  a.tick(.1);
  expect(a.prop('Lamp line').visible).toBe(false);
  expect(carrying()).toHaveLength(0);
  a.street.end();
  expect([...guestsIn(a.scene)]).toEqual([]);
});

test('the public cover and parked trolley follow their receipt until another evening', async () => {
  const a = set();
  show(a.street); await a.street.ready();
  const cloth = a.prop('Trolley cloth'), cart = a.prop('Trolley');
  const start = cart.position.clone();
  expect(a.prop('blue return').visible).toBe(true);
  expect(a.prop('white return').visible).toBe(false);
  a.life.start(WHEELS, { step: 'wrap', occurrence: 1, where: 'drape', load: 'bare' });
  a.tick(.2);
  expect(cloth.visible).toBe(false);
  a.life.advance(WHEELS, 1, { step: 'park', where: 'fold', load: 'wrapped' });
  a.life.finish(WHEELS, 1, { result: 'won', choice: 'blue' });
  a.tick(2);
  expect(cloth.visible).toBe(true);
  expect(cloth.position).toEqual(cart.position);
  expect(cart.position.x).toBeCloseTo(stops.fold.x);
  expect(a.prop('blue brake').visible).toBe(true);
  expect(a.prop('blue brake').position).toEqual(cart.position);
  a.tick(2 * trolley.again!);
  expect(cloth.visible).toBe(false);
  expect(cart.position).toEqual(start);
  expect(a.prop('blue brake').visible).toBe(false);
  expect(a.prop('white return').visible).toBe(true);
  a.street.end();
});
