import { Scene } from 'three/webgpu';
import { expect, test } from 'vitest';
import { AnchorIndex } from '../../src/core/hook';
import { streetLife } from '../../src/zone/street-life';
import { guestsIn } from '../../src/zone/people';
import type { Zone } from '../../src/zone/open';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { take, turn, settle } from '../../src/zone/neighbourhood/work';
import { visitRoute } from '../../src/zone/neighbourhood/residents';
import well, { LOAD, TILE, WAX, WINDOW } from '../../src/zone/neighbourhood/the-well/orders';
import { show } from '../../src/zone/neighbourhood/the-well/scene';
import { SaveShelf } from './saves/shelf';

const work = (id: string) => well.work.find(w => w.id === id)!;
function shift(shelf = new SaveShelf()) {
  const visit = shelf.visit(), life = streetLife(visit), now = () => visit.city.clock.now;
  const read = (id: string) => turn(life, work(id), now())!;
  const acts = (id: string, next: string, choice = 0) => {
    const t = read(id);
    expect(t.step).toEqual(next);
    expect(t.at in well.stops).toBe(true);
    return take(life, work(id), t, choice, now());
  };
  const grant = (id: string) => settle(life, work(id), () => {});
  return { visit, life, read, acts, grant, now };
}

test.each(['shared', 'loop'])('the two different windows keep their floors, chalk and outcome after a reload, %s', choice => {
  const shelf = new SaveShelf('red-door');
  const a = shift(shelf);
  a.acts(WINDOW, 'miss');
  expect(a.read(WINDOW).tool?.aim).toBe(4);
  a.acts(WINDOW, 'third'); a.acts(WINDOW, 'in');
  expect(a.acts(WINDOW, 'out')?.changed).toBe(false);
  a.visit.keep();
  const b = shift(shelf);
  b.acts(WINDOW, 'out', 1); b.acts(WINDOW, 'basket');
  expect(b.read(WINDOW).at).toBe('old');
  b.acts(WINDOW, 'old');
  expect(b.read(WINDOW).at).toBe('home');
  expect(well.stops.old.y - well.stops.home.y).toBeCloseTo(15);
  b.acts(WINDOW, 'home'); b.acts(WINDOW, 'pull');
  expect(b.grant(WINDOW)).toBe(false);
  b.acts(WINDOW, 'tie', choice === 'shared' ? 0 : 1);
  b.visit.keep();
  const c = shift(shelf);
  expect(c.life.read(WINDOW)?.choice).toBe(choice);
  expect(c.grant(WINDOW)).toBe(true);
  c.visit.keep();
  expect(shift(shelf).grant(WINDOW)).toBe(false);
  expect(well.clues[0].read(c.life, 21)).toContain(choice === 'shared' ? 'noodle' : 'brass');
});

test('a cooling basket changes hands even on the old interaction screen and reheating remains possible after reload', () => {
  const shelf = new SaveShelf('red-door'), a = shift(shelf);
  a.acts(LOAD, 'pair');
  expect(a.acts(LOAD, 'first')?.changed).toBe(false);
  a.acts(LOAD, 'first', 1);
  const hot = a.read(LOAD);
  expect(hot.at).toBe('empty');
  a.visit.city.tick(102);
  expect(take(a.life, work(LOAD), hot, 0, a.now())).toBeNull();
  expect(a.read(LOAD).at).toBe('relight');
  a.visit.keep();
  const b = shift(shelf);
  expect(b.read(LOAD).late).toBe(true);
  b.acts(LOAD, 'second'); b.visit.city.tick(240);
  b.acts(LOAD, 'slow');
  expect(b.life.read(LOAD)?.choice).toBe('reheated');
  expect(b.grant(LOAD)).toBe(true);
  expect(b.read(LOAD)).toBeNull();
  b.visit.city.tick(481);
  b.acts(LOAD, 'pair');
  expect(b.read(LOAD).at).toBe('lamp');
  b.acts(LOAD, 'first'); b.visit.city.tick(110);
  expect(b.read(LOAD).at).toBe('home');
  b.acts(LOAD, 'second');
  expect(b.life.read(LOAD)?.choice).toBe('cast');
  expect(b.grant(LOAD)).toBe(true);
});

test('the hot route stays possible and the wax address does not pay out its original find', () => {
  const a = shift();
  a.acts(LOAD, 'pair'); a.acts(LOAD, 'first', 1);
  a.visit.city.tick(101.7); a.acts(LOAD, 'second');
  expect(a.life.read(LOAD)?.choice).toBe('warm');
  a.acts(TILE, 'rock'); a.acts(WAX, 'wind'); a.acts(WAX, 'bench');
  expect(a.acts(TILE, 'drop')?.changed).toBe(false);
  a.acts(TILE, 'drop', 1); a.acts(TILE, 'mould');
  expect(a.read(TILE).tool?.aim).toBe(1);
  a.acts(TILE, 'seal'); a.acts(TILE, 'reset');
  expect(a.grant(TILE)).toBe(true);
  expect(a.acts(WAX, 'melt', 1)?.changed).toBe(false);
  a.acts(WAX, 'melt');
  expect(a.grant(WAX)).toBe(false);
  expect(a.life.read(WAX)?.choice).toBe('address');
});

test('the clock puts a returning visitor at the right point on the job, including pauses and unloading', () => {
  const path = visitRoute({
    id: 'ring', voice: 'bun', coat: [.2, .4, .5], pace: 1, arrives: (_, h) => h > 8,
    path: [
      { at: { x: 6, y: 4, z: 1 }, facing: 0, wait: 1, pose: 'hears' },
      { at: { x: 10, y: 4, z: 1 }, facing: .5, wait: 3, pose: 'bowl', hands: ['bowl'] },
    ],
  });
  expect(path(0, 7)).toBeNull();
  expect(path(.5, 12)?.doing).toBe('stand');
  expect(path(3, 12)?.pos.x).toBeCloseTo(8);
  expect(path(3, 12)?.vel.x).toBe(1);
  expect(path(6, 12)?.holds).toEqual(['bowl']);
  expect(path(9, 12)?.vel.x).toBe(-1);
  expect(path(9 + 12 * 87, 12)?.pos.x).toBeCloseTo(9);
});

test('the travelling school bag stops at the sill and disappears from the hook upon delivery', async () => {
  const a = shift(), scene = new Scene(), anchors = new AnchorIndex();
  const street = new Scenery({ visit: a.visit, game: { scene }, near: () => true, fight: { place: { anchors } } } as unknown as Zone, a.life);
  show(street); await street.ready();
  const bag = scene.getObjectByName('ink-stained satchel')!;
  const from = bag.position.clone();
  a.visit.city.tick(1); street.draw();
  expect(bag.position.distanceTo(from)).toBeGreaterThan(.1);
  a.acts(WINDOW, 'miss'); a.acts(WINDOW, 'third'); street.draw();
  const held = bag.position.clone();
  a.visit.city.tick(1); street.draw();
  expect(bag.position.distanceTo(held)).toBeLessThan(.01);
  for (const step of ['in', 'out', 'basket', 'old', 'home']) a.acts(WINDOW, step, step === 'out' ? 1 : 0);
  street.draw(); expect(bag.visible).toBe(false);
  street.end();
  expect(scene.children).toHaveLength(0);
  expect([...guestsIn(scene)]).toHaveLength(0);
});
