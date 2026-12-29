import { expect, test } from 'vitest';
import { streetLife } from '../../src/zone/street-life';
import { atEnd, leaveEnd, publicLead, takeEnd, verifyArrival } from '../../src/zone/public/wire';
import { SaveShelf } from './saves/shelf';

test('asking for a way does not join the event or tell the next street a future result', () => {
  const v = new SaveShelf().visit(), life = streetLife(v);
  expect(publicLead(v, 'west-market')).toBeUndefined();
  life.start('event/on-the-cart', { occurrence: 1, step: 'warning', due: 540 });
  const first = publicLead(v, 'west-market');
  expect(first).toMatchObject({ state: 'warning', occurrence: 1, due: 540, help: { handle: 'long-step' } });
  expect(first?.outcome).toBeUndefined();
  expect(life.read('event/on-the-cart')?.step).toBe('warning');
  expect(publicLead(v, 'the-well')).toBeUndefined();
  life.advance('event/on-the-cart', 1, { step: 'push', progress: 4, due: null });
  const pushed = publicLead(v, 'west-market')!;
  expect(pushed.state).toBe('active');
  expect(pushed.next?.at).not.toEqual(first?.next?.at);
  expect(pushed.due).toBeUndefined();
});

test('a promise is not a brace. Only the right actor in reach of this occurrence can help', () => {
  const box = new SaveShelf(), v = box.visit(), life = streetLife(v), id = 'on-the-cart';
  life.start('event/' + id, { occurrence: 2, step: 'push', progress: 3 });
  const at = publicLead(v, 'west-market')!.help!.at;
  expect(takeEnd(v, id, 1, 'Long Step')).toBe(false);
  expect(takeEnd(v, id, 2, 'Reed')).toBe(false);
  expect(takeEnd(v, id, 2, 'Long Step')).toBe(true);
  expect(atEnd(v, id)).toBe(false);
  expect(verifyArrival(v, 'long-step', { ...at, y: at.y + 4 })).toBe(false);
  expect(verifyArrival(v, 'long-step', at)).toBe(true);
  expect(atEnd(v, id)).toBe(true);
  v.keep(); expect(atEnd(box.visit(), id)).toBe(false);
  leaveEnd(v, 'Long Step'); expect(atEnd(v, id)).toBe(false);
  expect(takeEnd(v, id, 2, 'long-step')).toBe(true);
  expect(verifyArrival(v, 'long-step', at)).toBe(true);
  life.advance('event/' + id, 2, { step: 'push', progress: 5 });
  expect(atEnd(v, id)).toBe(false);
  expect(life.finish('event/' + id, 2, { result: 'lost' })).toBe(true);
  expect(takeEnd(v, id, 2, 'long-step')).toBe(false);
  expect(publicLead(v, 'west-market')?.outcome).toMatchObject({ result: 'lost', repaired: false });
  life.mend('event/' + id, 2, 'unboard');
  expect(publicLead(v, 'west-market')?.outcome).toMatchObject({ result: 'lost', repaired: true });
});

test('a story gate and an elapsed departure hide impossible work even before a district reloads', () => {
  const v = new SaveShelf().visit(), life = streetLife(v);
  v.earner.person.level = 8;
  life.start('event/last-boat-up', { occurrence: 1, step: 'warning', due: 460, grace: 20 });
  expect(publicLead(v, 'riverside')).toBeUndefined();
  v.quests.save.over.push({ id: 'm8', how: 'done' });
  expect(publicLead(v, 'riverside')).toMatchObject({ state: 'warning', due: 20, help: { handle: 'reed' } });
  v.earner.person.played = 21;
  expect(publicLead(v, 'riverside')).toBeUndefined();
  expect(takeEnd(v, 'last-boat-up', 1, 'Reed')).toBe(false);
  expect(life.read('event/last-boat-up')?.result).toBeUndefined();
});
