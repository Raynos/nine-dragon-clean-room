// What people in the city say as he goes by (src/zone/open/news.ts): a deed is heard where he did it, never in a fight, a talk or beside another event, and only from
// somebody who is seen; a mission he played elsewhere is told once he is back.
import { before } from '../../story/news.json';
import { afterEach, expect, it } from 'vitest';
import type { Live } from '../../src/crowd/view';
import { Mmo } from '../../src/mmo/state';
import type { Zone } from '../../src/zone/open';
import part from '../../src/zone/open/news';
import newsPart from '../../src/zone/parts/news';
import { street } from '../../src/zone/people';
import { City, Visit } from '../../src/zone/visit';
import { EVERY } from '../../src/zone/city/district';
import { tale } from '../../src/news/news';
import { LINES } from '../../src/talk/book';

const box = EVERY.find((c) => c.id === 'west-market')!.box, HIM = { x: (box.min.x + box.max.x) / 2, y: box.min.y + 1, z: (box.min.z + box.max.z) / 2 };
afterEach(() => { Object.assign(street, { event: null, mouths: null, speaks: null, story: null }); });
const who = (id: string, dx: number): Live => ({ who: { id, kind: 'man' }, pos: { x: HIM.x + dx, y: HIM.y, z: HIM.z }, idle: true, act: null, seat: 0 }) as unknown as Live;
async function city(visit = new Visit(new City(null), null)) {
  const said: string[] = [], hushed: number[] = [], o = { calm: true, place: 'city', visit, clock: visit.city.clock, missions: Array.from({ length: 20 }, (_, i) => `m${i + 1}`), soon() {}, game: { hero: { pos: { ...HIM } }, saying: null as string | null, line: null as string | null }, fight: { seesAt: (_: unknown): boolean => true }, mmo: new Mmo(), voice: { busy: false, say: (t: string) => { said.push(t); return Promise.resolve(0); }, hush: () => hushed.push(1) } };
  street.mouths = () => [who('far', 30), who('near', 4), who('near too', -4)]; const run = (await part.begin(o as unknown as Zone))!, heard: string[] = [];
  /** s of play; what was said in them */
  const plays = (secs: number): string[] => { heard.length = 0; let was = o.mmo.spoken; for (let i = 0; i < secs * 60; i++) { visit.city.clock.tick(1 / 60); run.tick!(1 / 60); if (o.mmo.spoken && o.mmo.spoken !== was) heard.push(`${o.mmo.spoken.id}: ${o.mmo.spoken.text}`); was = o.mmo.spoken; } return [...heard]; };
  return { o, visit, run, plays, said, hushed };
}
it('nobody has heard of him; then he clears a corner, and whoever stands near says so, one at a time', async () => {
  const { visit, plays } = await city(); expect(plays(60)).toEqual([]); visit.beatCamp('west-market.stools'); const all = plays(100);
  expect(all.length).toBeGreaterThanOrEqual(3); expect(new Set(all).size).toBe(all.length); expect(all).toContainEqual(expect.stringContaining('You can walk through there now. I did. Twice.')); expect(all.every((x) => x.startsWith('near'))).toBe(true); expect(visit.file.mine.get(newsPart).deeds[0]).toMatchObject({ id: 'camp', from: 'west-market' });
});
it.each([['a fight', (c: Awaited<ReturnType<typeof city>>) => { c.o.calm = false; }], ['a caption', (c) => { c.o.game.saying = 'm2/station.forty'; }], ['a big word over the picture', (c) => { c.o.mmo.banner = true; }], ['somebody who speaks of a side story', (c) => { c.o.voice.busy = true; }], ['a talk', (c) => { c.o.game.line = 'x'; }], ['a quarrel', () => { street.event = 'quarrel'; }], ['whoever is not seen', (c) => { c.o.fight.seesAt = () => false; }]] as [string, (c: Awaited<ReturnType<typeof city>>) => void][])('silent beside %s', async (_, what) => {
  const c = await city(); c.visit.beatCamp('x'); what(c); expect(c.plays(60)).toEqual([]);
});
it('lets him read a local reply after a flight before a stranger starts a story', async () => {
  const c = await city();
  c.visit.beatCamp('x');
  c.o.calm = false;
  c.plays(20);
  c.o.calm = true;
  c.o.mmo.note({ type: 'say', text: '“My red kite! Here, under the striped awning!”' });
  expect(c.plays(3)).toEqual([]);
  expect(c.said).toEqual([]);
  for (let i = 0; i < 10 && !c.o.mmo.spoken; i++) c.plays(.5);
  const heard = c.o.mmo.spoken;
  expect(heard).toBeTruthy();
  c.o.mmo.note({ type: 'say', text: '“My youngest made that one.”' });
  c.plays(.1);
  expect(c.o.mmo.spoken).toBe(heard);
  expect(c.hushed).toEqual([]);
  c.run.end!();
});
it('finishes the radio line when handed tea without starting the next line or resisting a fight', async () => {
  const c = await city();
  street.story = 'the-goddess-wants-duck/street-before';
  const waitForRadio = () => {
    for (let i=0;i<80 && !c.o.mmo.spoken;i++) c.plays(.25);
    expect(c.o.mmo.spoken?.text).toContain('my radio');
  };
  waitForRadio();
  const radio = c.o.mmo.spoken;
  Object.assign(c.o,{ calm:false, playedBy:'food' });
  c.plays(.25);
  expect(c.o.mmo.spoken).toBe(radio);
  expect(c.plays(25)).toEqual([]);
  expect(c.o.mmo.spoken).toBeNull();
  expect(c.hushed).toEqual([]);
  expect(c.said).toHaveLength(1);
  Object.assign(c.o,{ calm:true, playedBy:undefined });
  for (let i=0;i<80 && !c.o.mmo.spoken;i++) c.plays(.25);
  expect(c.o.mmo.spoken?.text).not.toBe(radio?.text);
  expect(c.o.mmo.spoken).toBeTruthy();
  Object.assign(c.o,{ calm:false, playedBy:'food' });
  Object.assign(c.o.fight,{ fighting:true });
  c.plays(.1);
  expect(c.o.mmo.spoken).toBeNull();
  expect(c.hushed).toHaveLength(1);
  c.run.end!();
});
it('breaks off when a fight begins, and leaves nothing behind when he goes', async () => {
  const c = await city(); c.visit.beatCamp('x'); for (let i = 0; i < 60 && !c.o.mmo.spoken; i++) c.plays(1); expect(c.o.mmo.spoken).not.toBeNull(); expect(street.speaks?.id).toMatch(/^near/); c.o.calm = false; c.plays(0.1); expect(c.o.mmo.spoken).toBeNull(); expect(street.speaks).toBeNull(); expect(c.visit.file.mine.get(newsPart).said, 'cut off: it may be said again').toEqual({}); c.run.end!();
});
it('a mission he has played meanwhile is told when he is back, with its voices, and then what comes before the next', async () => {
  /* (the first one whose street only the open city says) */ const next = Number((Object.keys(before)[0] ?? 'm21').slice(1)), last = `m${next - 1}`, visit = new Visit(new City(null), null), done = new Set(Array.from({ length: next - 2 }, (_, i) => `m${i + 1}`)); visit.quests.done = (id) => done.has(id); (await city(visit)).run.end!(); done.add(last); const c = await city(visit), all = c.plays(240);
  expect(visit.file.mine.get(newsPart).deeds.at(-1)).toMatchObject({ id: last, from: 'west-market' }); expect(c.said.some((x) => x.startsWith(`${last}/street-after.`))).toBe(true); expect(c.said.some((x) => x.startsWith(`m${next}/street-before.`))).toBe(next < 21); expect(all.length).toBe(c.said.length);
});
it('near a side story they speak of that first, in its own order, each line once, with the answer after the question; and not when he has gone from there', async () => {
  const { visit, plays, said } = await city(); visit.beatCamp('x'); street.story = 'the-odds/street-before'; const own = LINES['the-odds']!.scenes.find((s) => s.id === 'street-before')!.lines.map((l) => (l as { text: string }).text);
  const all = plays(24 * own.length + 60).map((x) => x.slice(x.indexOf(': ') + 2)); expect(all.slice(0, own.length)).toEqual(own); expect(all.filter((x) => own.includes(x))).toHaveLength(own.length); expect(all.length, 'and then the rest').toBeGreaterThan(own.length); expect(said[0]).toMatch(/^the-odds.street-before./);
  street.story = null; expect(plays(60).some((x) => own.some((t) => x.endsWith(t)))).toBe(false);
});
it('a tale has the conditions of its lines, and nobody speaks for somebody with a name', () => {
  const line = (id: string, text: string, more: object = {}) => ({ id, who: 'street', how: 'street', text, ...more }), lines = { x: { quest: 'x', from: '', scenes: [{ id: 'street-after', lines: [line('a', 'Is he?'), line('b', 'He is.'), line('c', 'Kept it.', { if: { chose: 'x.y' } }), line('d', 'I know him.', { who: 'shek' }), line('e', 'Sold it.', { if: { chose: 'x.z' }, han: 'x' })] }] } } as unknown as typeof LINES;
  expect(tale('x/street-after', lines)!.talks.map((t) => [t.lines.map((l) => l.text).join(' '), !!t.if])).toEqual([['Is he? He is.', false], ['Kept it.', true], ['Sold it.', true]]); expect(tale('x/none', lines)).toBeNull(); expect(tale('y/none', lines)).toBeNull();
});
