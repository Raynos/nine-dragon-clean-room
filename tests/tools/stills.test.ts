// One run that takes everybody's stills (tools/stills.mjs): what is asked for, and who shares an opening of the page.
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
// @ts-expect-error a tool in plain JavaScript
import { refusedThere, sealed, thereOf } from '../../tools/draw-there.mjs';
// @ts-expect-error a tool in plain JavaScript
import { addressOf, advice, ahead, answered, beatFor, clean, counted, crowd, follows, heavy, helps, home, matters, most, old, partsOf, placeOf, portOf, queue, refused, roomy, rounds, saved, saveOf, scriptOf, twiceAt, whose, windowOf, wishOf, uncovered } from '../../tools/stills.mjs';

const wish = (id: string, ...words: string[]) => ({ id, ...wishOf(words) });

test('keeps a caller\'s other wishes for the page a browser has open, for that browser', () => {
  const of = (who: string, page = '/one/?city=city', step = 'js=one.game.put({at:{x:1,y:2,z:3}})') => wishOf([`page=${page}`, step, `shot=/x/scratchpad/${who}/a.png`]), lane = { url: addressOf('/one/?city=city'), view: of('hud').view, who: 'hud', times: 1, save: false };
  expect([saved(of('hud'), [lane]), saved(of('hud'), []), saved(of('page'), [lane]), saved(of('hud', '/one/?city=city&clock=12'), [lane]), saved(of('hud', undefined, 'go=1'), [lane]), saved(of('hud'), [{ ...lane, times: 8 }]), saved(of('hud'), [{ ...lane, save: true }])]).toEqual([true, false, false, false, false, false, false]);
  expect([roomy(4.5, 1), roomy(5.5, 1), roomy(9.5, 2), roomy(10.5, 2)]).toEqual([true, false, true, false]);
});

test('begins a browser anew over 4 GB each, and keeps to one while a heavy run of the lead\'s waits, not for page runs', () => {
  expect([heavy(3.9, 1), heavy(4.1, 1), heavy(7.9, 2), heavy(8.1, 2), heavy(4.1, 0)]).toEqual([false, true, false, true, true]);
  const at = mkdtempSync(join(tmpdir(), 'stills-line-')), says = (pid: number, o: object) => writeFileSync(join(at, `${pid}.json`), JSON.stringify(o)); expect(most(at)).toBe(4);
  says(1, { state: 'in', kind: 'pages', what: 'a walk' }); says(2, { state: 'waits', kind: 'types', what: 'types' }); says(3, { state: 'waits', kind: 'whole', was: 'pages', what: 'stills for everybody, kept open' }); expect(most(at)).toBe(4);
  says(4, { state: 'waits', kind: 'whole', was: 'pages', what: 'the walk' }); expect(most(at)).toBe(4); writeFileSync(join(at, 'wants.txt'), '[1000, 7]'); expect([most(at, 1_010_000), most(at, 1_030_000)]).toEqual([1, 4]);
  writeFileSync(join(at, 'browsers.txt'), '[1020, 2]'); expect([most(at, 1_010_000), most(at, 1_030_000), most(at, 1_070_000)]).toEqual([1, 2, 4]);   // (what the line says, while it is fresh)
});

test('takes a save as a page prints it or as Playwright keeps it, and shares no opening with it', () => {
  const plain = '{"a":"1"}'; expect([saveOf(plain), saveOf(JSON.stringify(plain)), saveOf('{"origins":[{"origin":"x","localStorage":[{"name":"a","value":"1"}]}]}')]).toEqual([{ a: '1' }, { a: '1' }, { a: '1' }]);
  expect(() => saveOf('[1]')).toThrow(/save=/); expect(() => saveOf('{"a":1}')).toThrow(/save=/);
  const one = wish('1', 'page=/x', 'shot=/a.png'), two = { ...wish('2', 'page=/x', 'shot=/b.png'), save: { a: '1' } }; expect(rounds([one, two, wish('3', 'page=/x', 'shot=/c.png')]).map((r: { wishes: object[] }) => r.wishes.length)).toEqual([2, 1]);
});

test('puts a caller\'s third wish behind everybody\'s first two', () => {
  const by = (who: string, at: number) => ({ ...wish(`${who}${at}`, 'page=/x', `shot=/scratchpad/${who}/${at}.png`), at });
  expect(queue([by('a', 1), by('a', 2), by('a', 3), by('b', 4), by('a', 5), by('c', 6)], null, false).map((w: { id: string }) => w.id)).toEqual(['a1', 'a2', 'b4', 'c6', 'a3', 'a5']);
});

test('lets another helper go on in an open page only if nothing was changed in it', () => {
  const city = 'page=http://127.0.0.1:47390/one/?city=city&fence=0', put = 'js=one.game.put({at:{x:1,y:2,z:3},facing:1})', w = { ...wish('w', 'page=http://localhost:47390/one/?fence=0&city=city', put, 'shot=/scratchpad/b/1.png'), at: 5 };
  const last = { ok: true, who: 'a', view: '1280x720', url: addressOf(city.slice(5)), clean: true, opened: 6 };
  expect([follows(last, w), follows({ ...last, clean: false }, w), follows({ ...last, clean: false, who: 'b' }, w), follows(last, { ...w, alone: true })]).toEqual([true, false, true, false]);
  expect(['one.game.put({at:{x:1,y:2,z:3},facing:1});one.game.cam.yaw=2;one.game.cam.pitch=-.1;1', 'new Promise(r=>setTimeout(r,500))', '(async()=>{const m=one.game.marks[\'a/b\'];await __city.dress.round(m.at);one.game.put(m);return JSON.stringify(m)})()'].map((how) => clean([['js', how]]))).toEqual([true, true, true]);
  expect(['one.game.light.sun.visible=false', 'one.game.fight.hit(3)', 'window.x??=1', 'one.game.n++', 'document.body.remove()', 'const a=1,b=one.x.y=2'].map((how) => clean([['js', how]]))).toEqual([false, false, false, false, false, false]); expect(clean([['press', 'KeyE']])).toBe(false);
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

test('stands him at a place by its name or by metres and degrees, and lets such wishes share a page of any large window', () => {
  expect(placeOf('west-market/stop')).toBe('west-market/stop'); const p = placeOf('1,2.5,-3,90,180,-10') as { at: object; facing: number; yaw: number; pitch: number }; expect(p.at).toEqual({ x: 1, y: 2.5, z: -3 }); expect([p.facing, p.yaw, p.pitch].map((v) => +v.toFixed(3))).toEqual([1.571, 6.283, -0.175]);
  for (const bad of ['1,2,3', '1,2,x,4', '']) expect(() => placeOf(bad)).toThrow();
  const city = 'page=/one/?city=city', w = wish('w', city, 'at=hum-street/stop', 'go=1', 'shot=/scratchpad/b/1.png'), last = { ok: true, who: 'a', view: '1920x1080', url: addressOf('/one/?city=city'), clean: true }; expect(clean(w.steps)).toBe(true);
  expect([follows(last, w), follows({ ...last, view: '390x844' }, w), follows({ ...last, clean: false }, w), follows(last, { ...w, view: '844x390' })]).toEqual([true, false, false, false]);
});
test('knows which files of an open page are old, and leaves out those of districts nobody sees', () => {
  const root = mkdtempSync(join(tmpdir(), 'nd-old-')), a = join(root, 'a.ts'), now = Date.now(); writeFileSync(a, 'x'); const at = (when: number, port = 5): [string, number] => [`http://localhost:${port}/@fs${a}?t=1`, when];
  expect([old([at(now + 60_000)], root, 5), old([at(now - 60_000)], root, 5), old([[`http://localhost:5/one/page.ts`, 0]], '', 5), old([[`http://localhost:5/@fs${root}/gone.ts`, now]], root, 5)]).toEqual([[], [a], [], [join(root, 'gone.ts')]]);
  const all = ['/r/src/districts/hum-street/look.ts', '/r/src/districts/foundry/look.ts']; expect([matters(all, ['hum-street']), matters([...all, '/r/src/look/day.ts'], []), matters(all, null)]).toEqual([[all[0]], ['/r/src/look/day.ts'], all]);
});

test('goes on to a later beat of the mission that is open, never back, and only if nothing was changed in its page', () => {
  const last = { ok: true, clean: true, view: '1280x720', url: addressOf('/one/?m=16&at=supper') }, beats = ['supper', 'lamps', 'ridge'], of = (page: string, ...more: string[]) => wish('a', `page=${page}`, 'go=1', ...more, 'shot=/x/a.png'), is = (w: object, more = {}, now = 'lamps') => beatFor({ ...last, ...more }, w, beats, now);
  expect([is(of('/one/?m=16&at=ridge')), is(of('/one/?at=ridge&m=16')), is(of('/one/?m=16&at=lamps')), is(of('/one/?m=16&at=supper')), is(of('/one/?m=16')), is(of('/one/?m=15&at=ridge')), is(of('/one/?m=16&at=gone'))]).toEqual([2, 2, -1, -1, -1, -1, -1]);
  expect([is(of('/one/?m=16&at=ridge'), { clean: false }), is(of('/one/?m=16&at=ridge', 'view=390x844')), is(of('/one/?m=16&at=ridge', 'alone=1')), is(of('/one/?city=city'), { url: addressOf('/one/?city=city') })]).toEqual([-1, -1, -1, -1]);
  expect(of('/one/?m=16', 'beat=lamps').steps).toEqual([['go', 1], ['beat', 'lamps'], ['shot', '/x/a.png']]); expect(() => of('/one/?m=16', 'beat=a b')).toThrow();
});

test('sends to GitHub only what names nothing of this Mac', () => {
  const of = (...words: string[]) => { const w = wishOf(words); return thereOf(w, addressOf(w.page, 47353), 47353); }, page = 'page=/one/?city=city&clock=18.64';
  expect(of(page, 'at=west-market/stop', 'go=1', 'shot=/mine/x/a.jpg', 'at=1,250,2,90', 'shot=/mine/x/b.png')).toMatchObject({ files: ['/mine/x/a.jpg', '/mine/x/b.png'], wish: { view: '1280x720', steps: [['at', 'west-market/stop'], ['go', 1], ['shot', '1'], ['at', {}], ['shot', '2']] } });
  expect(JSON.stringify(of(page, 'shot=/mine/x/a.jpg').wish)).not.toMatch(/mine|localhost/);
  for (const words of [[page, 'js=1'], [page, 'press=KeyE'], ['page=/one/?city=city&from=/@fs/mine/x'], ['page=http://localhost:47400/one/?m=2'], ['page=http://example.com:47353/one/?m=2'], ['page=/faces/?who=x']]) expect(of(...words, 'shot=/x/a.png').no, words.join(' ')).toBeTruthy();
});

test('refuses a script that failed twice, until it is another one, the page is mended or half an hour is over', () => {
  const of = (js: string, ...more: string[]) => wishOf(['page=/one/?city=city&v=1', `js=${js}`, 'shot=/a/scratchpad/towers/1.png', ...more]), w = of('__END'), T = 1e9;
  let book = counted({}, w, false, 'failed: __END is not defined', T); expect(refused(book, w, T + 1)).toBe('');
  const next = { ...of('__END'), page: 'http://x.localhost:47418/one/?city=city&v=2' }; expect(scriptOf(next)).toBe(scriptOf(w)); book = counted(book, next, false, 'failed: __END is not defined', T + 60_000);
  expect(refused(book, w, T + 61_000)).toContain('__END is not defined'); expect([refused(book, of('__END', 'mended=1'), T + 61_000), refused(book, of('window.__END'), T + 61_000), refused(book, w, T + 60_000 + 1800_001)]).toEqual(['', '', '']);
  expect(refused(book, { ...w, steps: w.steps.map(([a, b]: [string, string]) => [a, b.replace('towers', 'kites')]) }, T + 61_000)).toBe('');
  expect(counted(book, w, true, '', T + 62_000)).toEqual({}); expect(refused(counted(book, of('__END', 'mended=1'), false, 'x', T + 62_000), w, T + 63_000)).toBe('');
});

test('says for which picture GitHub will do, with the line to copy', () => {
  const words = ['page=/one/?city=city&hud=0', 'at=west-market/stop', 'at=west-market/tea', 'shot=/x/a.png'], parts = partsOf(wishOf(words)); expect(parts).toEqual(['src/districts/west-market']);
  expect(partsOf(wishOf(['page=/one/?m=16&at=ridge', 'shot=/x/a.png']))).toContain('src/one/m16'); expect(partsOf(wishOf(['page=/one/?city=city', 'at=1,2,3,0', 'shot=/x/a.png']))).toBeNull();
  expect(advice(words, parts, [], 25)).toContain("node tools/stills.mjs 'page=/one/?city=city&hud=0' at=west-market/stop at=west-market/tea shot=/x/a.png main=1"); const no = advice(words, parts, ['src/districts/west-market/zone.ts'], 25); expect(no).toContain('west-market/zone.ts'); expect(no).not.toContain('main=1');
});

test('lets a script go to GitHub only when it is asked for there, looked through, and takes there only what was looked through', () => {
  const of = (js: string, own?: boolean) => { const w = wishOf(['page=/one/?m=16&at=ridge', `js=${js}`, 'shot=/mine/a.png']); return thereOf(w, addressOf(w.page, 47353), 47353, own); }, home = ['', 'Users', 'somebody', 'x.js'].join('/');
  expect(of('one.run.beat.id').no).toContain('js='); expect(of('one.run.beat.id', true).wish.steps).toEqual([['js', 'one.run.beat.id'], ['shot', '1']]); expect(of(`import('${home}')`, true).no).toContain('a machine path');
  const good = sealed(of('one.run.beat.id', true).wish); expect(refusedThere(good)).toBe(''); expect(refusedThere({ wish: good.wish })).toContain('draw-there.mjs'); expect(refusedThere({ ...good, wish: good.wish.replace('ridge', 'siu') })).not.toBe('');
  expect(refusedThere(sealed({ page: '/one/', steps: [['js', home]] }))).toContain('a machine path');
  /* (a walk's name goes to the job's shell: a name and nothing else) */ expect(refusedThere(sealed({ page: '/one/', steps: [], walk: 'dyers-hall' }))).toBe(''); for (const walk of ['a b', '../x', '$(x)', '']) expect(refusedThere(sealed({ page: '/one/', steps: [], walk }))).toContain('no walk');
});

test('takes a small window for a phone, unless phone=0 says that it is a computer\'s', () => {
  const of = (...more: string[]) => wishOf(['page=/one/?city=city', ...more, 'shot=/a.png']).view, phone = (...more: string[]) => windowOf(of(...more)).phone;
  expect([phone(), phone('view=390x844'), phone('view=844x390'), phone('view=500x450'), phone('view=390x844', 'phone=0'), phone('phone=0', 'view=390x844')]).toEqual([false, true, true, false, false, false]);
  expect(windowOf(of('view=390x844', 'phone=0'))).toMatchObject({ width: 390, height: 844 }); expect(of('view=390x844', 'phone=0')).not.toBe(of('view=390x844')); expect(() => of('phone=1')).toThrow('phone');
});

test('lets two wishes of a helper wait, and says when he asks for the same place again', () => {
  const of = (id: string, at: number, who = 'hud', place = 'at=dragon-gate/start') => ({ ...wishOf(['page=/one/?city=city', place, `shot=/x/scratchpad/${who}/${id}.png`]), id, at }), ids = (l: { id: string }[]) => l.map((w) => w.id), two = [of('b', 2), of('a', 1), of('x', 0, 'page')];
  expect(ids(crowd([of('a', 1), of('x', 0, 'page')], of('c', 3)))).toEqual([]); expect(ids(crowd([...two, of('c', 3)], of('c', 3)))).toEqual(['a']); expect(ids(crowd(two, of('c', 3), new Set(['a'])))).toEqual([]);
  // (a folder many share is nobody's: there no wish takes another's place)
  const all = ['a', 'b', 'c'].map((id, at) => ({ ...wishOf(['page=/one/', `shot=/shots/${id}.png`]), id, at })); expect(crowd(all, all[2])).toEqual([]);
  const first = twiceAt([], of('a', 0), 1000); expect(first.says).toBe(''); expect(twiceAt(first.book, of('b', 0), 200_000).says).toContain('dragon-gate/start 3 min ago'); expect(twiceAt(first.book, of('b', 0, 'page'), 200_000).says).toBe(''); expect(twiceAt(first.book, of('b', 0), 700_000).says).toBe('');
  expect(wishOf(['page=/one/?city=city', 'look=180,0', 'shot=/a.png']).steps[0]).toEqual(['look', { yaw: 2 * Math.PI, pitch: 0 }]); expect(() => wishOf(['page=/one/', 'look=left', 'shot=/a.png'])).toThrow('look=');
});
