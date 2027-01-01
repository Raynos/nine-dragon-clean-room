// Short words in passing: who says them, when they hold their tongue, and that each voice there is still says the words it was made for.
import { afterEach, expect, it, vi } from 'vitest';
import { asideOf } from '../../src/talk/asides';
import { hands, serves, speaks, spokenOf, YES } from '../../src/zone/aside/aside';
import { COUNTERS } from '../../src/zone/aside/counters';
import { GIVERS } from '../../src/zone/aside/givers';
import food from '../../src/zone/open/food';
import type { Offer, Zone } from '../../src/zone/open';
import type { Shop } from '../../src/mmo/state';
import { City, Visit } from '../../src/zone/visit';
import { street } from '../../src/zone/people';
import type { Live } from '../../src/town/crowd';
import type { Ground } from '../../src/zone/grounds';

const HE = 'A voice of his own';
const takes = vi.hoisted(() => ({ has: new Set<string>() }));
vi.mock('../../src/talk/clips', () => ({ takesOf: (id: string) => (takes.has.has(id) ? ['a.m4a'] : []) }));
const at = { x: 0, y: 0, z: 0 }, one = (voice: string, x: number, kind?: string): Live => ({ who: { id: voice, voice, kind }, pos: { x, y: 0, z: 0 } }) as unknown as Live;
function here(more: object = {}) {
  const said: string[] = [], read: string[] = [];
  return { said, read, o: { place: 'x', fight: { fighting: false }, game: { saying: null, line: null }, mmo: { note: (n: { text: string }) => read.push(n.text) }, voice: { say: (id: string) => { said.push(id); return Promise.resolve(1); }, hush: () => {} }, ...more } as never };
}
afterEach(() => { street.all = null; takes.has.clear(); });

it('speaks with the voice of the nearest body there that has one', async () => {
  takes.has.add(asideOf('asks', 'tiles', HE)); street.all = () => [one('shop', 1), one('tiles', 2), one('tiles', 30)]; const h = here();
  expect(await speaks(h.o, 'asks', HE, at)).toBe(true); expect(h.said).toEqual([asideOf('asks', 'tiles', HE)]); street.all = () => [one('shop', 1), one('tiles', 30)]; expect(await speaks(h.o, 'asks', HE, at)).toBe(false);
});
it('never speaks over a line of the story, a passer-by, a film or a fight', async () => {
  takes.has.add(asideOf('asks', 'tiles', HE));
  for (const no of [{ game: { saying: 'm2/a.b', line: null } }, { game: { saying: null, line: 'b' } }, { fight: { fighting: true } }, { film: true }, { voice: { busy: true, say: () => { throw new Error('spoke'); } } }, { voice: undefined }]) { const h = here(no); expect(await speaks(h.o, 'asks', HE, 'tiles')).toBe(false); expect(h.said).toEqual([]); }
});
it('prints the counter greeting without replacing a speaking resident on the voice channel', async () => {
  const note=vi.fn();
  const h=here({place:'dragon-gate',mmo:{spoken:{id:'porter'},note}});
  const hello=COUNTERS.tea!.hello;
  for (const text of hello) takes.has.add(asideOf('counters','tea',text));
  serves(h.o,'tea','hello','tea');
  await vi.waitFor(()=>expect(note).toHaveBeenCalledOnce());
  expect(h.said).toEqual([]);
});
it('greets at a counter the first time, and not each time he presses', async () => {
  const h = here(); for (let i = 0; i < 5; i++) serves(h.o, 'tea', 'hello', 'tea'); await vi.waitFor(() => { expect(h.read.length).toBe(1); }); expect(COUNTERS.tea!.hello.map((t) => `“${t}”`)).toContain(h.read[0]);
  for (let i = 0; i < 4; i++) serves(h.o, 'tea', 'thanks', 'tea'); await vi.waitFor(() => { expect(h.read.length).toBe(3); });
});
it.each(['egg-tart', 'herbal-tea'])('saves the pastry warning for the order, including after reopening for %s', async dish => {
  const shelf = { getItem: () => null, setItem() {}, removeItem() {} };
  const visit = new Visit(new City(shelf), shelf);
  visit.earner.person.coins = 25;
  const h = here({ place: 'tea-order-' + dish });
  const o: Zone = h.o;
  street.all = () => [one('tea', 0)];
  const warn = 'There you are. It’s hot, so mind your fingers.';
  const cup = COUNTERS.tea!.thanks;
  expect(COUNTERS.tea!.hello).not.toContain(warn);
  expect(cup).not.toContain(warn);
  for (const text of [warn, ...cup]) takes.has.add(asideOf('counters', 'tea', text));
  const mmo = { ...o.mmo, shop: null as Shop | null, buff() {} };
  let buttons: readonly Offer[] = [];
  const run = food.begin({
    ...o, visit, mmo, ground: {}, marks() {}, soon() {}, fight: { on() {} },
    offers: (all: readonly Offer[]) => { buttons = all; },
    game: { marks: { tea: { at }, 'tea-keeper': { at } }, hero: { pos: at }, cam: { cut() {} } },
  } as unknown as Zone);
  try {
    const open = buttons.find(b => b.id === 'tea')!.press;
    open();
    await vi.waitFor(() => expect(h.read).toHaveLength(1));
    mmo.shop = null;
    open();
    expect(visit.earner.person.coins).toBe(25);
    expect((mmo.shop as Shop | null)?.buy(dish)).toBe(true);
    await vi.waitFor(() => expect(h.read).toHaveLength(2));
    const text = spokenOf(h.read[1]!);
    expect(dish === 'egg-tart' ? [warn] : cup).toContain(text);
    expect(h.said).toEqual([asideOf('counters', 'tea', text)]);
    if (dish === 'egg-tart') expect(h.said[0]).toBe('counters/tea.tq6w3f');
  } finally { run.end(); }
});
it('has the words of whoever gives and whoever gets', async () => { const h = here(); hands(h.o, 'the-well.hen', 1, at); await vi.waitFor(() => { expect(h.read).toEqual([`“${GIVERS['the-well.hen']![1]}”`]); }); });
it('speaks what stands in quotes, and all of it where nothing does', () => { expect(spokenOf('Auntie Hei: “One.” She nods. “Two.”')).toBe('One. Two.'); expect(spokenOf('Not mine.')).toBe('Not mine.'); });
it('has words for no contract that is gone (a new one without them is silent, and no fault)', () => {
  const zones = import.meta.glob<{ zone?: Ground }>('../../src/districts/*/zone.ts', { eager: true }), jobs = Object.values(zones).flatMap((m) => m.zone?.jobs ?? []).filter((j) => j.work?.kind === 'bring').map((j) => j.id); expect(Object.keys(GIVERS).filter((id) => !jobs.includes(id))).toEqual([]);
});
it('has no voice whose words are gone', () => {
  const lists = import.meta.glob<Record<string, string>>('../../story/voices/{counters,givers,asks,rooms,gangs}/said.json', { eager: true, import: 'default' });
  for (const said of Object.values(lists)) for (const [id, text] of Object.entries(said)) { const [, list, body] = /^([^/]+)\/([^.]+)\./.exec(id)!; if (list !== 'gangs') expect(asideOf(list!, body!, text), text).toBe(id); }
  const now = new Set([...Object.values(COUNTERS).flatMap((c) => [...c.hello, ...c.thanks, ...Object.values(c.orders ?? {})]), ...Object.values(GIVERS).flat()]); for (const [path, said] of Object.entries(lists)) if (/counters|givers/.test(path)) for (const text of Object.values(said)) expect(now, text).toContain(text);
  const code = Object.values(import.meta.glob<string>(['../../src/districts/*/zone.ts', '../../src/districts/*/indoors.ts', '../../src/districts/*/rooms.ts', '../../src/zone/rooms/*.ts'], { eager: true, query: '?raw', import: 'default' })).join('\n').replaceAll("\\'", "'");
  for (const [path, said] of Object.entries(lists)) if (/asks|rooms/.test(path)) for (const text of Object.values(said)) { const part = spokenOf(text).split(/(?<=[.?!]) /).at(-1)!; expect((YES as readonly string[]).includes(text) || code.includes(part), text).toBe(true); }
});
