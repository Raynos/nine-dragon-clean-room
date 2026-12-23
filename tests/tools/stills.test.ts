// One run that takes everybody's stills (tools/stills.mjs): what is asked for, and who shares an opening of the page.
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
// @ts-expect-error a tool in plain JavaScript
import { addressOf, ahead, answered, follows, heavy, helps, home, portOf, queue, rounds, wanted, whose, wishOf, uncovered } from '../../tools/stills.mjs';

const wish = (id: string, ...words: string[]) => ({ id, ...wishOf(words) });

test('begins a browser anew over 5 GB, and goes on with one while anybody waits for its memory', () => {
  expect([heavy(4.9, 1), heavy(5.1, 1), heavy(9.9, 2), heavy(9.9, 2, false), heavy(10.1, 2, false), heavy(5.1, 0, false)]).toEqual([false, true, true, false, true, true]);
  const at = mkdtempSync(join(tmpdir(), 'stills-line-')), says = (pid: number, o: object) => writeFileSync(join(at, `${pid}.json`), JSON.stringify(o)); expect(wanted(at)).toBe(false);
  says(1, { state: 'in', kind: 'pages', what: 'a walk' }); says(2, { state: 'waits', kind: 'types', what: 'types' }); says(3, { state: 'waits', kind: 'whole', was: 'pages', what: 'stills for everybody, kept open' }); expect(wanted(at)).toBe(false);
  says(4, { state: 'waits', kind: 'whole', was: 'pages', what: 'the walk' }); expect(wanted(at)).toBe(true);
});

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
  for (const bad of [['go=1', 'shot=/t/a.png'], ['page=/one/'], ['page=/one/', 'shot=/t/a.gif'], ['page=/one/', 'go=x', 'shot=/t/a.png'], ['page=/one/', 'wait=1500', 'shot=/t/a.png'], ['page=/one/', 'fly=1', 'shot=/t/a.png']]) expect(() => wishOf(bad)).toThrow();
});
test('waits until the page has uncovered itself, and says when a beat holds it dark', async () => {
  const page = (...shows: string[]) => { const asked: string[] = []; return { asked, ab: async (_: string, code: string) => { if (code.startsWith('(()')) { const is = shows.length > 1 ? shows.shift()! : shows[0]!; asked.push(is); return `"${is}"`; } return ''; } }; };
  const slow = page('no game', 'covered', 'dark', 'fading', 'clear'); expect(await uncovered(slow.ab, 10, async () => {})).toBe('clear'); expect(slow.asked).toHaveLength(5);
  expect(await uncovered(page('dark').ab, 10, async () => {})).toBe('dark');
  expect(await uncovered(page('covered').ab, .02, async () => { await new Promise((next) => setTimeout(next, 5)); })).toBe('covered');
});
test('waits for a slow server before it opens the page, but not for ever', async () => {
  const server = createServer((_, say) => { setTimeout(() => say.end('page'), 150); }); await new Promise<void>((next) => { server.listen(0, '127.0.0.1', () => next()); });
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  expect(await answered(url, 5)).toBe(true); expect(await answered(url, .03)).toBe(false);
  await new Promise((next) => server.close(next)); expect(await answered(url, 1)).toBe(false);
});
test('knows whose wish it is by the folder the picture goes to', () => {
  expect(whose(wish('a', 'page=/one/', 'shot=/private/tmp/x/scratchpad/mission-3/st/a.png'))).toBe('mission-3');
  expect(whose(wish('b', 'page=/one/', 'shot=/t/else/b.png'))).toBe('/t/else');
});
test('puts a wish before all others only if the lead named its folder or its page', () => {
  const red = wish('a', 'page=http://127.0.0.1:47519/__film/', 'shot=/private/tmp/x/scratchpad/red/a.png');
  expect([ahead(red, null), ahead(red, ['shops']), ahead(red, ['red']), ahead(red, [':47519/'])]).toEqual([false, false, true, true]);
});
test('serves whoever has waited longest, and at every second opening those the lead named', () => {
  const some = [{ at: 3, page: 'x' }, { at: 1, page: 'y' }, { at: 2, page: 'z' }].map((w) => ({ steps: [], ...w })), order = (turn: number) => queue(some, ['x'], turn).map((w: { page: string }) => w.page).join('');
  expect([order(0), order(1)]).toEqual(['yzx', 'xyz']);
});
test('calls a second browser at four wishes, and more only while there is memory', () => {
  expect([helps(0, 1, 0, 9), helps(1, 3, 100, 0), helps(1, 4, 0, 9), helps(2, 7, 90, 1), helps(2, 8, 90, 1), helps(2, 8, 50, 1), helps(2, 8, 90, 11), helps(2, 8, 90, 13), helps(3, 15, 90, 11), helps(3, 15, 90, 13), helps(3, 15, 90, 13, true), helps(3, 15, 90, 17, true)]).toEqual([true, false, true, false, true, false, true, false, true, false, true, false]);
  expect([helps(2, 15, 59, 7), helps(2, 15, 60, 7), helps(2, 15, 57, 7, true), helps(2, 15, 55, 7, true), helps(3, 15, 63, 7), helps(3, 15, 64, 7), helps(3, 15, 60, 7, true), helps(3, 15, 58, 7, true)], 'the third begins at 60 % free, the fourth at 64').toEqual([false, true, true, false, false, true, true, false]);
});
test('goes on in the open page only for the same helper and city page, and only if the wish says where he stands', () => {
  const of = (page: string, ...more: string[]) => wish('a', `page=${page}`, ...more, 'shot=/x/scratchpad/hum/a.png'), last = { ok: true, who: 'hum', view: '1280x720', url: addressOf('/one/?city=city') }, put = "js=one.game.put('a/b')";
  expect([follows(last, of('/one/?city=city', put)), follows(last, of('/one/?city=city', 'go=1')), follows(last, of('/one/?city=city', put, 'alone=1')), follows(last, of('/one/?city=city', put, 'view=390x844')), follows({ ...last, who: 'd5' }, of('/one/?city=city', put)),
    follows({ ...last, ok: false }, of('/one/?city=city', put)), follows({ ...last, url: addressOf('/one/?m=5') }, of('/one/?m=5', put))]).toEqual([true, false, false, false, false, false, false]);
});
test('can ask whose page server is running, which every run does first', async () => { expect(typeof (await home())).toBe('string'); });
test('reads the port its browser chose for itself', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'nd-port-')), 'DevToolsActivePort'); expect(portOf(file)).toBe(0); writeFileSync(file, '51234\n/devtools/browser/x'); expect(portOf(file)).toBe(51234);
});
