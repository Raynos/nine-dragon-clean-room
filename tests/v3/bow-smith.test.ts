import { expect, it } from 'vitest';
import { fittingsPage } from '../../src/bow/fittings';
import { reward, ROOM, stow } from '../../src/game/items';
import { gearPage } from '../../src/menu/pages/gear';
import { Mmo } from '../../src/mmo/state';
import { Haul } from '../../src/zone/haul';
import { board } from '../../src/zone/haul-board';
import beat from '../../src/zone/parts/beat';
import bow, { MAGAZINE } from '../../src/zone/parts/bow';
import { smith } from '../../src/zone/shops/smith';
import { ring } from '../combat/ring';
import { SaveShelf } from './saves/shelf';

function bench(shelf: SaveShelf) {
  const visit = shelf.visit(), mmo = new Mmo(), haul = new Haul(visit, visit.quests.book.get('m1')!);
  haul.free = true;
  const update = board(haul, mmo);
  update();
  const trader = { visit, mmo, haul, soon() {} };
  const shop = smith({ id: 'smith', name: 'Smith' }, trader);
  return { visit, mmo, haul, shop, trader, update };
}

it('opens only after the actual third mission, not level, counted prerequisites, a trader or a mender', () => {
  const early = bench(new SaveShelf('../chain/kept/m2'));
  expect(early.visit.quests.done('m2')).toBe(true);
  early.visit.earner.person.level = 20;
  expect(early.haul.harness).toBeNull();
  expect(early.shop.stock.some(o => o.id.startsWith('fit/'))).toBe(false);
  expect(early.shop.buy('fit/arc')).toBe(false);
  const { shop, haul, visit, trader } = bench(new SaveShelf('../chain/kept/m3'));
  expect(visit.quests.done('m3')).toBe(true);
  expect(haul.harness).toEqual(bow.fresh());
  const offered = shop.stock.filter(o => o.id.startsWith('fit/'));
  expect(offered.map(o => o.name)).toEqual(['Arc crossbow', 'Guard brace', 'Runner clasp']);
  expect(offered[0].about).toMatch(/finisher.*four/);
  expect(offered[1].about).toMatch(/25%/);
  expect(offered[2].about).toMatch(/half/);
  expect(shop.buy('fit/arc')).toBe(false);
  for (const id of ['bench', 'trader']) expect(smith({ id, name: id }, trader).stock.some(o => o.id.startsWith('fit/'))).toBe(false);
  visit.file.mine.get(beat).at.m3 = 'begin';
  expect(haul.harness).toBeNull();
  expect(shop.buy('fit/runner')).toBe(false);
});

it('clamps a damaged rack and never equips unowned parts or reads an unfinished lesson as an Arc sale', () => {
  expect(bow.read({ lesson: 1, owned: ['arc', 'guard', 'guard', 'foo'], active: 'arc', trim: 'runner', rounds: -4 })).toEqual({ lesson: false, owned: ['guard'], rounds: 0 });
  expect(bow.read({ lesson: true, owned: ['arc'], active: 'arc', rounds: 55 })).toEqual({ lesson: true, owned: ['arc'], active: 'arc', rounds: MAGAZINE });
});

it('charges once after a lesson, changes fit independently of trim, and keeps ammunition on two returns', async () => {
  const shelf = new SaveShelf('../chain/kept/m3'), { visit, haul, mmo, shop } = bench(shelf);
  const h = haul.harness!, purse = visit.earner.person, original = structuredClone(visit.gear);
  // The outcome of practice is the only input to this transaction test.
  h.lesson = true;
  const row = shop.stock.find(o => o.id === 'fit/arc')!;
  purse.coins = row.price - 1;
  expect(shop.buy(row.id)).toBe(false);
  expect(visit.gear).toEqual(original);
  expect(h.owned).toEqual([]);
  purse.coins++;
  const r = await ring({ level: 4 });
  haul.joins(r.fight);
  expect(shop.buy(row.id)).toBe(true);
  expect(shop.buy(row.id)).toBe(false);
  expect(purse.coins).toBe(0);
  expect(mmo.worn.bow?.picture).toBe('tram-bow');
  expect(r.fighter.worn.fit).toBe('arc');
  r.hand.tap('holster'); r.run(.3); r.hand.tap('fire'); r.run(.3);
  expect(r.of('fire')).toHaveLength(1);
  expect(h.rounds).toBe(MAGAZINE - 1);
  purse.coins = 100;
  expect(shop.buy('fit/guard')).toBe(true);
  expect(r.fighter.drawn).toBe('melee');
  expect(h.trim).toBe('arc');
  const cards = fittingsPage(h);
  const trim = cards.rows().find(r => 'pick' in r);
  if (!trim || !('pick' in trim)) throw Error('No trim control');
  trim.set('guard');
  const plain = cards.rows().find(r => 'act' in r && r.act === 'Standard harness');
  if (!plain || !('act' in plain)) throw Error('No way back');
  plain.do();
  haul.refits();
  expect(r.fighter.worn.fit).toBeUndefined();
  expect(shop.stock.find(o => o.id === 'fit/arc')!.wear!()).toBe(true);
  expect(r.fighter.worn.fit).toBe('arc');
  expect(h.trim).toBe('guard');
  expect(visit.keep()).toBe('kept');
  for (let i = 0; i < 2; i++) {
    const again = bench(shelf), other = await ring({ level: 4 });
    again.haul.joins(other.fight);
    expect(again.shop.buy(row.id)).toBe(false);
    expect(again.haul.coins).toBe(40);
    expect(again.haul.harness).toEqual(h);
    expect(other.fighter.ammo).toBe(MAGAZINE - 1);
    expect(other.fighter.worn.fit).toBe('arc');
    expect(again.visit.keep()).toBe('kept');
  }
});

for (const place of ['worn', 'bag', 'claim'] as const) {
  it(`fits the Arc without replacing, duplicating or selling an older ${place} Wall string`, async () => {
    const shelf = new SaveShelf('../chain/kept/m3'), old = shelf.visit(), piece = reward(old.gear, 'crossbow-string')!;
    piece.level = 11;
    if (place === 'worn') old.gear.worn.bow = piece;
    else {
      if (place === 'claim') while (old.gear.bag.length < ROOM) stow(old.gear, { id: old.gear.next++, level: 2, grade: 0, base: 'step-boots' });
      stow(old.gear, piece);
    }
    expect(old.keep()).toBe('kept');
    const { visit, haul, shop, mmo } = bench(shelf);
    const h = haul.harness!;
    expect(mmo.worn.bow).toBeUndefined();
    expect(mmo.bag.some(i => i.id === piece.id)).toBe(false);
    h.lesson = true;
    expect(shop.buy('fit/arc')).toBe(true);
    const { gear } = visit;
    if (place === 'claim') {
      expect(gear.claimBox).toEqual([piece]);
      expect(gear.bag).toHaveLength(ROOM);
      expect(JSON.stringify(gearPage(gear, 4, h).rows())).toMatch(/crossbow string/i);
    } else if (place === 'bag') {
      const shown = mmo.bag.find(i => i.id === piece.id);
      expect(shown?.protected).toBe(true);
      expect(shown?.about).toMatch(/dodge.*0\.84/);
      expect(mmo.salvage!(piece.id)).toBe(false);
      expect(mmo.wear!(piece.id)).toBe(true);
    }
    if (place !== 'claim') expect(gear.worn.bow).toEqual(piece);
    expect(shop.sell!(piece.id)).toBe(false);
    expect(visit.keep()).toBe('kept');
    for (let n = 0; n < 2; n++) {
      const again = shelf.visit(), g = again.gear;
      expect([...Object.values(g.worn), ...g.claimBox, ...g.bag].filter(i => i.base === 'crossbow-string')).toEqual([piece]);
      expect(again.keep()).toBe('kept');
    }
  });
}
