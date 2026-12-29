import { expect, test } from 'vitest';
import type { Page } from '../../src/menu/data';
import { tracked } from '../../src/mmo/hud/quests';
import { Mmo } from '../../src/mmo/state';
import { lanes, type Lane } from '../../src/zone/neighbourhood/lanes';
import { take, turn, type Work } from '../../src/zone/neighbourhood/work';
import type { Offer, Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

const bench = { x: 1, y: 12, z: -2 }, hook = { x: 11, y: 12, z: -2 };
const ice: Work = {
  name: 'Two Blocks', id: 'job/test/ice', first: 'offer', kind: 'job',
  turns: {
    offer: { word: 'See order', hint: 'Fish stall needs ice.', at: 'bench', acts: [{ label: 'Fetch ice', next: 'pull' }] },
    pull: { word: 'Hoist', hint: 'Pull on the rope.', at: 'hook', direct: true, hold: .8, acts: [{ label: 'Pull', next: 'balance' }] },
    balance: { word: 'Level it', hint: 'Keep both ends level.', at: 'hook', manual: true, acts: [{ label: 'Level', next: 'deliver' }] },
    deliver: { word: 'Unload', hint: 'Where to?', at: 'bench', acts: [{ label: 'On the shelf', choice: 'shelf', reply: 'Ready to pack.' }] },
  },
};
const lane: Lane = { name: 'Ice', stops: { bench, hook }, work: [ice] };

function stage(street = lane) {
  const visit = new SaveShelf().visit(), life = streetLife(visit), mmo = new Mmo(), events: string[] = [];
  let offers: readonly Offer[] = [], page: Page | null = null, at = bench;
  const zone = {
    visit, mmo, calm: true,
    game: { sound: (s: string) => events.push(s) },
    offers: (all: Offer[]) => offers = all,
    haul: { gives: (_: unknown, from: string) => events.push('paid ' + from) },
    soon: () => events.push('save'),
    near: (p: typeof bench) => p === at,
    menu: (open: (shut: () => void) => Page) => { page = open(() => { page = null; }); },
  } as unknown as Zone;
  const run = lanes(zone, [street]);
  return {
    get list() { return offers; }, get page() { return page; }, visit, life, mmo, run, events,
    use() { offers[0].press(); },
    pick(i: number) { const row = page!.rows()[i]; if (!('act' in row)) throw Error('Missing action'); row.do(); },
    walk(to: typeof bench) { at = to; run.tick!(.3); },
  };
}

test('a street offer stays optional, even after reading it. A chosen job keeps a real hold across a shift check', () => {
  const s = stage();
  s.use(); s.page!.back!(); s.use(); s.pick(2);
  expect(s.life.read(ice.id)).toBeUndefined();
  expect(s.events).toEqual([]);
  expect(s.mmo.quests).toEqual([]);
  s.use(); s.pick(1);
  expect(s.mmo.quests[0]).toMatchObject({ at: hook, name: ice.name, away: true });
  expect(tracked(s.mmo)).toEqual([]);
  s.mmo.followed = ice.id;
  expect(tracked(s.mmo)[0].id).toBe(ice.id);
  s.walk(hook);
  const held = s.list[0];
  expect(held.hold).toBe(.8);
  s.run.tick!(2.1);
  expect(s.list[0]).toBe(held);
  s.use();
  expect(s.mmo.quests[0].lines[0].text).toContain('level');
  expect(s.list).toEqual([]);
  take(s.life, ice, turn(s.life, ice, 0)!, 0, 0);
  s.run.tick!(2.1);
  s.walk(bench);
  s.use(); s.pick(1);
  expect(s.mmo.quests).toEqual([]);
  expect(s.events.filter((v) => v === 'paid Two Blocks')).toHaveLength(1);
  held.press();
  expect(s.list).toEqual([]);
});

test('two actions sharing one point remain accessible. An unloaded page cannot pay out', () => {
  const s = stage({ ...lane, clues: [{ at: 'bench', word: 'Read ice bill', read: () => 'Paid last Tuesday' }] });
  s.use();
  expect(s.page!.rows()).toHaveLength(2);
  s.pick(0);
  expect(s.page!.title).toBe(ice.name);
  s.run.end!();
  s.pick(1);
  expect(s.life.read(ice.id)).toBeUndefined();
  expect(s.list).toEqual([]);
});
