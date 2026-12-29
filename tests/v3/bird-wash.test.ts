import { expect, test } from 'vitest';
import type { Offer, Zone } from '../../src/zone/open';
import { atBrake, byHandle, husks, position, travel, working } from '../../src/zone/bird-wash/mechanism';
import { brake, byTent, lower, upper } from '../../src/zone/bird-wash/site';
import { keepers } from '../../src/zone/bird-wash/keepers';
import { guestsIn } from '../../src/zone/people';
import { WINDOW } from '../../src/zone/neighbourhood/the-well/orders';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

function market() {
  const visit = new SaveShelf().visit(), life = streetLife(visit);
  const hero = { pos: { ...brake }, dead: false, grounded: true };
  let offers: readonly Offer[] = [];
  const notes: string[] = [], sounds: string[] = [];
  const area = {
    visit, calm: true,
    game: { scene: {}, hero, sound(id: string) { sounds.push(id); } },
    offers(all: Offer[]) { offers = all; },
    mmo: { note(n: { text: string }) { notes.push(n.text); } },
  };
  const o = area as unknown as Zone;
  const lever = atBrake(o);
  lever.show(true);
  const people = () => [...guestsIn(area.game.scene)].flatMap(g => g.now(1 / 60));
  const advance = (time: number) => { visit.city.tick(time); lever.show(true); };
  return { visit, life, hero, area, o, lever, notes, sounds, offers: () => offers, people, advance };
}

test('only a calm player beside the exposed hand grip can free this pulley', () => {
  const a = market();
  expect(byHandle(byTent(-1.31, 0, 1.11))).toBe(false);
  expect(byHandle(byTent(-1.96, .31, 1.19))).toBe(false);
  expect(byHandle({ x: 26, y: 100, z: 20.5 })).toBe(true);
  const [held] = a.offers();
  expect(held).toMatchObject({ id: 'bird-wash', hold: .58, word: 'Clear millet husks' });
  a.hero.grounded = false;
  held.press(); a.lever.show(true);
  expect(a.offers()).toEqual([]);
  a.hero.grounded = true;
  a.lever.show(true);
  held.press();
  a.area.calm = false; a.offers()[0].press();
  a.area.calm = true; a.hero.dead = true; a.offers()[0].press();
  a.hero.dead = false; a.hero.pos.x -= 2; a.offers()[0].press();
  a.lever.end(); Object.assign(a.hero.pos, brake); held.press(); a.lever.show(true);
  expect(a.offers()).toEqual([]);
  expect(a.sounds).toEqual([]);
  expect(a.notes).toEqual([]);
});

test('empty up, husks left behind, one brake and no payment across a stream out and back', () => {
  const a = market(), before = a.visit.earner.person.coins;
  const [held] = a.offers();
  held.press(); held.press();
  expect(a.offers()).toEqual([]);
  a.advance(.17);
  expect(position(a.visit)).toBe(0);
  expect(husks(a.visit)).toBeGreaterThan(0);
  a.lever.end();
  const back = atBrake(a.o);
  a.advance(.02 + travel / 2); back.show(true);
  expect(position(a.visit)).toBeCloseTo(.5);
  expect(husks(a.visit)).toBe(1);
  a.advance(travel / 2); back.show(true);
  expect(position(a.visit)).toBeCloseTo(1);
  expect(a.offers()).toEqual([]);
  expect(a.sounds).toEqual(['lever']);
  expect(a.notes).toHaveLength(1);
  expect(a.life.read(WINDOW)).toBeUndefined();
  expect(a.visit.earner.person.coins).toBe(before);
  a.advance(a.visit.city.clock.until(3)); back.show(true);
  expect(a.offers()).toEqual([]);
  expect(position(a.visit)).toBe(1);
  a.advance(a.visit.city.clock.until(5.95) + travel / 2);
  expect(position(a.visit)).toBeCloseTo(.5);
  a.advance(a.visit.city.clock.until(6.02)); back.show(true);
  expect(a.offers()).toHaveLength(1);
  expect(position(a.visit)).toBe(0);
  expect(husks(a.visit)).toBe(0);
  back.end();
});

test('the two workplaces share a gesture and the school choice stays untouched', () => {
  const a = market();
  const leave = keepers(a.o, a.life);
  expect(a.people().map(p => p.pos)).toEqual([upper[0], lower[0]]);
  expect(a.people().map(p => p.pose)).toEqual(['listen', 'up']);
  a.advance(4.15);
  expect(a.people().map(p => p.doing)).toEqual(['walk', 'walk']);
  a.advance(8);
  expect(a.people().map(p => p.pos)).toEqual([upper[0], lower[0]]);
  a.offers()[0].press();
  a.advance(2.5);
  const people = a.people();
  expect(people.map(p => p.pose)).toEqual(['winds', 'up']);
  expect(people[0].look).toBe(people[1].look);
  expect(people[0].look!.y).toBeGreaterThan(105);
  expect(people[0].look!.y).toBeLessThan(107);
  a.advance(a.visit.city.clock.until(19.1));
  expect(a.people()).toEqual([]);
  expect(working(6)).toBe(true);
  expect(working(19)).toBe(false);
  leave();
  expect([...guestsIn(a.area.game.scene)]).toEqual([]);
});

test.each([['shared', 23], ['loop', 18]] as const)('the keeper pauses just ahead of the %s clapper', (choice, period) => {
  const a = market();
  a.life.start(WINDOW, { occurrence: 1, step: 'tie' });
  a.life.finish(WINDOW, 1, { result: 'won', choice });
  const before = JSON.stringify(a.life.read(WINDOW));
  const leave = keepers(a.o, a.life);
  a.advance(period - .8);
  expect(a.people().map(p=>p.pose)).toEqual(['listen','up']);
  a.advance(1.1);
  expect(a.people().map(p=>p.pose)).toEqual(['calls','up']);
  a.advance(1.35);
  expect(a.people().map(p=>p.pose)).toEqual([choice === 'shared' ? 'calls' : 'points','calls']);
  a.offers()[0].press();
  expect(JSON.stringify(a.life.read(WINDOW))).toBe(before);
  leave();
  a.lever.end();
});
