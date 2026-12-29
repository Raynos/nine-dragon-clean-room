import { Scene } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { nameOf } from '../../src/zone/finds';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { hands } from '../../src/zone/neighbourhood/white-wards/hands';
import { stops } from '../../src/zone/neighbourhood/white-wards/places';
import { show } from '../../src/zone/neighbourhood/white-wards/scene';
import { bell, chair } from '../../src/zone/neighbourhood/white-wards/work';
import { take, turn } from '../../src/zone/neighbourhood/work';
import type { Offer, Zone } from '../../src/zone/open';
import { guestsIn } from '../../src/zone/people';
import { streetLife } from '../../src/zone/street-life';
import { orders } from '../../src/zone/supply/orders';
import { SaveShelf } from './saves/shelf';

it('resumes the cut from the original repair docket after the ending, with one set of workers', async () => {
  const shelf = new SaveShelf('all-over'), visit = shelf.visit(), life = streetLife(visit);
  expect(visit.quests.done('m20')).toBe(true);
  const story = structuredClone(visit.quests.save);
  visit.city.tick(visit.city.clock.until(16));
  const now = visit.city.clock.now, light = orders.light;
  for (const work of [chair, light]) expect(take(life, work, turn(life, work, now)!, 0, now)?.changed).toBe(true);
  expect(visit.keep()).toBe('kept');

  const back = shelf.visit(), next = streetLife(back), scene = new Scene();
  const o = { game: { scene }, visit: back, near: () => true } as unknown as Zone;
  const street = new Scenery(o, next);
  show(street);
  await street.ready();
  try {
    const people = () => [...guestsIn(scene)].flatMap(g => g.now(now));
    const slip = scene.getObjectByName('Advancing slip')!;
    for (const step of ['decide', 'line', 'pass']) {
      street.draw();
      expect(people().map(p => p.pose)).toEqual(['bag', 'bag', 'bag']);
      expect(slip.visible).toBe(false);
      const ticket = turn(next, light, now)!;
      expect(ticket.step).toBe(step);
      expect(take(next, light, ticket, 0, now)?.changed).toBe(true);
    }
    street.draw();
    expect(new Set(people().map(p => p.who.id)).size).toBe(3);
    expect(people().some(p => p.pose === 'bag')).toBe(false);
    expect(slip.visible).toBe(true);
    expect(turn(next, chair, now)?.step).toBe('lift');
    expect(back.quests.save).toEqual(story);
  } finally { street.end(); }
  expect([...guestsIn(scene)]).toEqual([]);
  expect(scene.children).toHaveLength(0);
});

it('leaves the parcel to the White Wards find after M14 and retires a stale bell prompt', () => {
  const shelf = new SaveShelf('after-mission-14'), visit = shelf.visit(), life = streetLife(visit);
  expect(visit.quests.done('m14')).toBe(true);
  const now = visit.city.clock.now, parcel = nameOf('white-wards', 'find', 'behind-pumps');
  expect(take(life, bell, turn(life, bell, now)!, 0, now)?.changed).toBe(true);
  let calm = true, offers: Offer[] = [];
  const sound = vi.fn(), gives = vi.fn();
  const o = { visit, game: { scene: {}, hero: { pos: stops.pumps, grounded: true }, sound },
    get calm() { return calm; }, offers: (os: Offer[]) => { offers = os; },
    mmo: { note: vi.fn() }, soon: vi.fn(), haul: { gives } } as unknown as Zone;
  const run = hands(o);
  expect(offers[0].word).toBe('Read the tracks to the parcel');
  offers[0].press();
  expect(visit.won.finds).not.toContain(parcel);
  expect(life.read(bell.id)?.result).toBeUndefined();
  visit.won.finds.push(parcel);
  run.tick!(.2);
  const action = offers[0];
  expect(action.word).toBe('Lift the spare hand bell');
  calm = false;
  action.press();
  expect(life.read(bell.id)?.result).toBeUndefined();
  calm = true;
  action.press();
  expect(offers).toEqual([]);
  run.end!();
  action.press();
  expect(sound).toHaveBeenCalledTimes(1);
  expect(gives).not.toHaveBeenCalled();
  expect(visit.keep()).toBe('kept');
  const back = shelf.visit();
  expect(back.won.finds.filter(x => x === parcel)).toHaveLength(1);
  expect(streetLife(back).read(bell.id)?.result).toBe('won');
  expect(back.quests.done('m14')).toBe(true);
});
