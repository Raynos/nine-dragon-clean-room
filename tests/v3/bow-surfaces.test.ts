import { expect, it } from 'vitest';
import { USUAL } from '../../src/core/keys';
import { reward, ROOM, stow } from '../../src/game/items';
import type { Key } from '../../src/menu/data';
import { gearPage } from '../../src/menu/pages/gear';
import { keysPage } from '../../src/menu/pages/settings';
import { Mmo, type Note } from '../../src/mmo/state';
import { change, settings } from '../../src/ui/settings';
import { Haul } from '../../src/zone/haul';
import { board } from '../../src/zone/haul-board';
import { smith } from '../../src/zone/shops/smith';
import { ring } from '../combat/ring';
import { SaveShelf } from './saves/shelf';

const inactive = /\bbow\b|crossbow|ranged|reload|sights|shoot|\bfly\b/i;

it('names blade actions in the actual keys menu and keeps bindings when a dormant key is reassigned', () => {
  const rows = keysPage().rows(), keys = rows.filter((r): r is Key => 'key' in r);
  expect(JSON.stringify(rows)).not.toMatch(inactive);
  for (const cap of ['F', '5', 'R', 'G']) expect(keys.map(r => r.get())).not.toContain(cap);
  const strike = keys.find(k => k.get() === 'C')!, heavy = keys.find(k => k.get() === 'V')!;
  expect([strike.key, heavy.key]).toEqual(['Strike', 'Heavy strike']);
  const was = settings.keys;
  try {
    for (const code of [USUAL.holster, USUAL.nextRanged, USUAL.reload, USUAL.fly]) {
      expect(strike.set(code)).not.toMatch(inactive);
      expect(settings.keys.attack).toBe(code);
      expect(new Set(Object.values(settings.keys)).size).toBe(Object.keys(USUAL).length);
    }
    expect(heavy.set('KeyW')).toMatch(/Walk forward/);
  } finally { change({ keys: was }); }
});

for (const where of ['worn', 'bag', 'claim'] as const) {
  it(`keeps the original ${where} string across two loads without a dead Gear, Bag or Improve action`, () => {
    const shelf = new SaveShelf(), old = shelf.visit(), gear = old.gear;
    const piece = reward(gear, 'crossbow-string')!;
    piece.level = 8;
    const count = where === 'claim' ? ROOM : 1;
    for (let n = 0; n < count; n++) stow(gear, { id: gear.next++, base: 'step-boots', grade: 0, level: 1 });
    if (where === 'worn') gear.worn.bow = piece;
    else stow(gear, piece);
    const snapshot = structuredClone(gear);
    expect(old.keep()).toBe('kept');
    for (let k = 0; k < 2; ++k) {
      const visit = shelf.visit(), haul = new Haul(visit, visit.quests.book.get('m10')!), mmo = new Mmo();
      board(haul, mmo)();
      const shop = smith({ id: 'smith', name: 'Smith' }, { visit, haul, mmo, soon() {} });
      const rows = gearPage(visit.gear, haul.level).rows();
      expect(JSON.stringify([rows, mmo.worn, mmo.bag, shop.stock])).not.toMatch(inactive);
      expect(mmo.room - mmo.bag.length).toBe(ROOM - gear.bag.length);
      expect(mmo.bag.map(t => t.slot)).toEqual(Array(count).fill('boots'));
      expect(shop.improve!.cost(piece.id)).toBeNull();
      expect(shop.sell!(piece.id)).toBe(false);
      expect(mmo.wear!(piece.id)).toBe(false);
      expect(visit.gear).toEqual(snapshot);
      expect(visit.keep()).toBe('kept');
    }
  });
}

it('acknowledges the reward once without a map, loot, upgrade or equip prompt', async () => {
  const visit = new SaveShelf().visit(), haul = new Haul(visit, visit.quests.book.get('m1')!);
  const mmo = new Mmo(), notes: Note[] = [], update = board(haul, mmo);
  mmo.on(n => notes.push(n));
  haul.joins((await ring()).fight);
  expect(haul.reward(visit.quests.book.get('the-wall')!.pays!)).toBe(true);
  update();
  expect(mmo.marks.filter(m => m.kind === 'loot')).toEqual([]);
  haul.leaves();
  update();
  expect(notes).toHaveLength(1);
  expect(notes[0]).toMatchObject({ type: 'say', text: expect.stringMatching(/kept/i) });
  expect(JSON.stringify([notes, mmo.worn, mmo.bag])).not.toMatch(inactive);
  expect(visit.gear.rewards).toContain('crossbow-string');
});
