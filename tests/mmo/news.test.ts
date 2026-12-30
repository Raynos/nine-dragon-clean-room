import { expect, test } from 'vitest';
import { News } from '../../src/mmo/hud/news';
import type { Note } from '../../src/mmo/state';

test('a leap clears the discovery across the lens, leaving level changes and contracts alone', () => {
  const news = new News();
  const view: Note = { type: 'found', word: 'Viewpoint', name: 'The opening', have: 1, of: 3 };
  news.tells(view, 2, 'here');
  expect(news.gone(view, 2.1, 'here', [], false)).toBe(false);
  expect(news.gone(view, 2.2, 'here', [], true)).toBe(true);
  expect(news.gone({ type: 'level', level: 9, gives: [] }, 2.2, 'here', [], true)).toBe(false);
  expect(news.gone({ type: 'task', name: 'One', what: 'done' }, 2.2, 'here', [], true)).toBe(false);
});

const taken = (name: string): Note => ({ type: 'task', name, what: 'new' }), list = (...all: string[]) => all.map((name) => ({ name }));

test('a contract of the district he has left is not told as new in the next one', () => {
  const news = new News(), n = taken('One'); news.tells(n, 10, 'here');
  expect(news.gone(n, 10, 'here', [])).toBe(false); expect(news.gone(n, 10.1, 'here', list('One'))).toBe(false);
  expect(news.gone(n, 12, 'there', list('Two'))).toBe(true);
});
test('also when nobody saw it in the list, because the picture was covered on the way', () => {
  const news = new News(), n = taken('One'); news.tells(n, 10, 'here'); expect(news.gone(n, 14, 'there', list('Two'))).toBe(true);
});
test('the new district\'s own is told, though it was taken before the place had its name', () => {
  const news = new News(), n = taken('Two'); news.tells(n, 10, 'here'); expect(news.gone(n, 10.02, 'there', [])).toBe(false); expect(news.gone(n, 11, 'there', list('Two'))).toBe(false);
});
test('what begins in the street and stands in no list is told where it is, and what is done stays true everywhere', () => {
  const news = new News(), n = taken('Big'), done: Note = { type: 'task', name: 'One', what: 'done' }; news.tells(n, 10, 'here'); news.tells(done, 10, 'here');
  expect(news.gone(n, 20, 'here', [])).toBe(false); expect(news.gone(n, 20, null, [])).toBe(false); expect(news.gone(done, 20, 'there', [])).toBe(false);
});
test('a district\'s large name goes as soon as the round map says another, and stays while it says the same or nothing', () => {
  const news = new News(), n: Note = { type: 'zone', name: 'Here' }, room: Note = { type: 'zone', name: 'A room' }; news.names(n, 'here');
  expect(news.gone(n, 1, 'here', [])).toBe(false); expect(news.gone(n, 1, null, [])).toBe(false); expect(news.gone(n, 1, 'there', [])).toBe(true); expect(news.gone(room, 1, 'there', [])).toBe(false);
});
