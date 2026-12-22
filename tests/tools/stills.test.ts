// One run that takes everybody's stills (tools/stills.mjs): what is asked for, and who shares an opening of the page.
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test } from 'vitest';
// @ts-expect-error a tool in plain JavaScript
import { addressOf, answered, rounds, wishOf, markOf, uncovered } from '../../tools/stills.mjs';

const wish = (id: string, ...words: string[]) => ({ id, ...wishOf(words) });

test('puts the moments of all who want the same page into one order, and opens it once', () => {
  const [one, ...more] = rounds([wish('a', 'page=/one/?at=dark', 'go=1', 'shot=/t/a1.png', 'go=2', 'shot=/t/a2.png'), wish('b', 'page=/one/?at=dark', 'go=1.5', 'shot=/t/b.jpg')]);
  expect(more).toHaveLength(0); expect(one.wishes.map((w: { id: string }) => w.id)).toEqual(['a', 'b']);
  expect(one.steps.map((s: { what: string; how: unknown }) => s.how)).toEqual([1, '/t/a1.png', .5, '/t/b.jpg', 1.5, '/t/a2.png']);
});

test('opens it anew for whoever presses or runs something, for another window and for another page', () => {
  const some = [['a', 'at=dark', 'go=1'], ['b', 'at=dark', 'press=KeyE'], ['c', 'at=dark', 'js=1'], ['d', 'at=dark', 'view=844x390'], ['e', 'at=wreck', 'go=1'], ['f', 'at=dark', 'go=0']];
  expect(rounds(some.map(([id, page, step]) => wish(id, `page=/one/?${page}`, step, `shot=/t/${id}.png`))).map((o: { wishes: { id: string }[] }) => o.wishes.map((w) => w.id).join())).toEqual(['a,f', 'b', 'c', 'd', 'e']);
});

test('lets the mission page stand still by itself, leaves other pages and whole addresses alone, and refuses what it does not know', () => {
  expect(addressOf('/one/?at=dark&new=0', 5)).toBe('http://localhost:5/one/?at=dark&new=0&mute=1&still=1&ratio=1');
  expect(addressOf('http://localhost:7/walk/?a=1', 5)).toBe('http://localhost:7/walk/?a=1');
  for (const bad of [['go=1', 'shot=/t/a.png'], ['page=/one/'], ['page=/one/', 'shot=/t/a.gif'], ['page=/one/', 'go=x', 'shot=/t/a.png'], ['page=/one/', 'fly=1', 'shot=/t/a.png']]) expect(() => wishOf(bad)).toThrow();
});
test('waits until the page has uncovered itself, and says when a beat holds it dark', async () => {
  const page = (...shows: string[]) => { const asked: string[] = []; return { asked, ab: async (_: string, code: string) => { if (code.startsWith('(()')) { const is = shows.length > 1 ? shows.shift()! : shows[0]!; asked.push(is); return `"${is}"`; } return ''; } }; };
  const slow = page('no game', 'covered', 'dark', 'fading', 'clear'); expect(await uncovered(slow.ab, 10, async () => {})).toBe('clear'); expect(slow.asked).toHaveLength(5);
  expect(await uncovered(page('dark').ab, 10, async () => {})).toBe('dark');
  expect(await uncovered(page('covered').ab, .02, async () => { await new Promise((next) => setTimeout(next, 5)); })).toBe('covered');
});
test('gives missions 2 to 6 one run together, and mission 1 its own', () => {
  expect([undefined, 'L16 M1', 'L16 M2', 'L16 M6', '1'].map((said) => markOf(said))).toEqual(['L16 M1', 'L16 M1', 'L16 M2 to M6', 'L16 M2 to M6', 'L16']);
});
test('waits for a slow server before it opens the page, but not for ever', async () => {
  const server = createServer((_, say) => { setTimeout(() => say.end('page'), 150); }); await new Promise<void>((next) => { server.listen(0, '127.0.0.1', () => next()); });
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  expect(await answered(url, 5)).toBe(true); expect(await answered(url, .03)).toBe(false);
  await new Promise((next) => server.close(next)); expect(await answered(url, 1)).toBe(false);
});
