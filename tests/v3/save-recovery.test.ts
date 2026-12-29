import { expect, test } from 'vitest';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

const key = 'tale/ward/bean';
for (const reopen of [false, true]) test('a second interrupted save preserves the last complete reward' + (reopen ? ' after reopening' : ' in the same visit'), () => {
  for (let n = 0; n <= 5; ++n) {
    const box = new SaveShelf(), v = box.visit(), life = streetLife(v);
    expect(v.keep()).toBe('kept');
    life.start(key, { occurrence: 1, step: 'bench' }); life.finish(key, 1, { result: 'won', choice: 'felt' });
    expect(life.pay(key, 1, 'first', () => { v.earner.take({ coins: 75, xp: 0 }); })).toBe(true);
    expect(v.keep()).toBe('kept');
    life.start(key, { occurrence: 2, step: 'hatch' }); v.earner.take({ coins: 5, xp: 0 });
    box.writesLeft = 3;
    expect(v.keep()).toBe('full');
    const again = reopen ? box.visit() : v;
    if (reopen) {
      expect(streetLife(again).read(key)?.choice).toBe('felt');
      streetLife(again).start(key, { occurrence: 2, step: 'hatch' }); again.earner.take({ coins: 5, xp: 0 });
    }
    box.writesLeft = n;
    // Four writes commit the pair. The separate, shared city clock is written fifth.
    expect(again.keep()).toBe(n < 5 ? 'full' : 'kept');
    const back = box.visit();
    expect(back.file.isNew, 'after ' + n + ' writes').toBe(false);
    expect(back.earner.person.coins).toBe(n < 4 ? 100 : 105);
    expect(streetLife(back).read(key)?.occurrence).toBe(n < 4 ? 1 : 2);
    expect(streetLife(back).pay(key, 1, 'first', () => { throw Error('duplicate'); })).toBe(false);
  }
});

test('a stale tab cannot replace a newer choice or spend a second copy of a purse', () => {
  const box = new SaveShelf('red-door'), first = box.visit(), stale = box.visit();
  const life = streetLife(first), { coins } = first.earner.person;
  life.start(key, { occurrence: 1, step: 'gate' }); life.finish(key, 1, { result: 'left', choice: 'wait' });
  first.earner.spend(5); expect(first.keep()).toBe('kept');
  expect(stale.keep()).toBe('newer');
  expect(box.visit().earner.person.coins).toBe(coins - 5);
  expect(streetLife(box.visit()).read(key)?.choice).toBe('wait');
});

test('a future city or hero that appears during play stays byte for byte the same', () => {
  for (const file of ['city.1', 'hero.1', 'mine.1.was']) {
    const box = new SaveShelf('old-room'), v = box.visit();
    const key = 'both-hands.' + file, raw = JSON.stringify({ v: 50, never: 'rewrite' });
    box.setItem(key, raw);
    expect(v.keep()).toBe('newer');
    expect(box.getItem(key)).toBe(raw);
  }
});

test('a failed first save can be retried without inventing a second visit', () => {
  const box = new SaveShelf(), v = box.visit();
  box.writesLeft = 1; expect(v.keep()).toBe('full');
  box.writesLeft = Infinity; expect(v.keep()).toBe('kept');
  expect(box.visit().file.isNew).toBe(false);
});

test('a valid JSON envelope with missing parts cannot outrank a complete backup', () => {
  for (const side of ['hero', 'mine']) {
    const box = new SaveShelf('after-mission-6'), first = box.visit();
    expect(first.keep()).toBe('kept');
    const key = 'both-hands.' + side + '.1', body = JSON.parse(box.getItem(key)!);
    body.parts = null; box.setItem(key, JSON.stringify(body));
    const back = box.visit();
    expect(back.earner.person.coins).toBe(995);
    expect(back.quests.chose('m6', 'cart')).toBe('cut');
    expect(back.keep()).toBe('kept');
    expect(box.visit().quests.step('m7')?.id).toBe('lift');
  }
});
