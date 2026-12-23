import { expect, it } from 'vitest';
import type { Row } from '../../src/menu/data';
import { ARRIVES, HOME, outOf, placeName, PLACES, SEEN, TITLES } from '../../pages/one/missions';
import { title, wasAt } from '../../pages/one/title';

const names = (rows: readonly unknown[]): string[] => (rows as Row[]).map((r) => ('act' in r ? r.act : 'go' in r ? r.go : ''));
const page = (been: boolean, seen: string[], o: Partial<Parameters<typeof title>[0]> = {}) => title({ shelf: null, mission: 'm3', been, midway: been, inCity: !been, place: HOME, called: placeName(HOME), ...o, city: () => seen.push('city'), story: () => seen.push('story') });

it('offers the city first, and then the story', () => {
  expect(names(page(false, []).rows())).toEqual(['Enter the city', 'Begin the story', 'Settings', 'Credits']);
  expect(names(page(true, []).rows())).toEqual(['Continue: 3. '.concat(TITLES.m3), 'Enter the city', 'Settings', 'Credits']);
});
it('says what is really next when a mission is done, and nothing of a story he has played to its end', () => {
  const rows = page(true, [], { midway: false, inCity: true, mission: 'm5' }).rows() as Row[]; expect(names(rows)).toEqual(['Continue in the city', 'Next mission', 'Settings', 'Credits']); expect((rows[1] as { note?: string }).note).toMatch(/^5\. /);
  expect(names(page(true, [], { midway: false, inCity: true, mission: null }).rows())).toEqual(['Continue in the city', 'Settings', 'Credits']);
});
it('goes where he says', () => {
  const seen: string[] = []; for (const r of page(true, seen).rows() as Row[]) if ('act' in r) r.do();
  expect(seen).toEqual(['story', 'city']);
});

it('leads from mission 1 to the Night Market once that is a place, and from the others home', () => {
  expect(outOf('m1')).toBe('night-market' in PLACES ? 'night-market' : HOME); expect(outOf('m2')).toBe(HOME);
  expect([placeName(HOME), placeName('night-market')]).toEqual(['Stair street', 'Night Market']);
});

it('goes on where he was last: only a mission he has begun and not finished is continued', () => {
  const market = outOf('m1'), at = (mission: string | null, over: string[], o: { stay?: string; stood?: string; begun?: boolean } = {}) => { const w = wasAt({ mission, stay: o.stay ?? null, stood: o.stood ?? null, begun: () => o.begun ?? false, done: (id) => over.includes(id) }); return [names(title({ ...w, shelf: null, city: () => {}, story: () => {} }).rows()).slice(0, 2), w.inCity ? w.place : w.mission]; };
  expect(at(null, [])).toEqual([['Enter the city', 'Begin the story'], ARRIVES]);
  expect(at('m1', [], { begun: true })).toEqual([[`Continue: 1. ${TITLES.m1}`, 'Enter the city'], 'm1']);
  expect(at('m1', ['m1'])).toEqual([['Continue in the city', 'Next mission'], market]);
  expect(at('m1', ['m1'], { stay: market, stood: market })).toEqual([['Continue in the city', 'Next mission'], market]);
  expect(at('m1', ['m1'], { stay: HOME, stood: HOME })).toEqual([['Continue in the city', 'Next mission'], HOME]);
  expect(at('m4', ['m1', 'm2', 'm3'], { begun: true, stood: market })).toEqual([[`Continue: 4. ${TITLES.m4}`, 'Enter the city'], 'm4']);
  expect(at('m5', ['m1', 'm2', 'm3', 'm4', 'm5'], { stood: HOME })).toEqual([['Continue in the city', SEEN.includes('m6') ? 'Next mission' : 'Settings'], HOME]);
  // (in the city with a mission half way: he stands in the city, and the mission is offered below by its name)
  expect(at('m2', ['m1'], { stay: HOME, begun: true })).toEqual([['Continue in the city', `Continue: 2. ${TITLES.m2}`], HOME]);
});
it('sets a new player down on the square, a phone in the street, and nobody else', async () => {
  const was = (o: Partial<Parameters<typeof wasAt>[0]>, to: string) => wasAt({ mission: null, stay: null, stood: null, done: () => false, begun: () => false, ...o }, to).place;
  const { readFileSync } = await import('node:fs'), rule = "matchMedia('(pointer: coarse)').matches ?"; for (const f of ['missions.ts', 'index.html']) expect(readFileSync(new URL(`../../pages/one/${f}`, import.meta.url), 'utf8'), f).toContain(rule);
  expect(ARRIVES).toBe('city'); expect(was({}, 'city')).toBe('city'); expect(was({}, ARRIVES)).toBe(ARRIVES); expect(was({ stay: HOME }, 'city')).toBe(HOME); expect(was({ mission: 'm2' }, 'city')).toBe(HOME);
});

it('names every way by the district it leads to, as the cards and the first page do', async () => {
  const { CARDS } = await import('../../src/zone/city/district'), { CALLED, partOf, placeName } = await import('../../pages/one/missions');
  for (const c of CARDS) expect(placeName(partOf('city', `${c.id}/stop`)), c.id).toBe(c.name);
  expect([partOf('city'), partOf('night-market', 'in'), partOf('stair-street', 'red-door')]).toEqual(['city', 'night-market', 'stair-street']);
  const { readFileSync } = await import('node:fs'), page = readFileSync(new URL('../../pages/one/index.html', import.meta.url), 'utf8'); for (const [id, name] of Object.entries(CALLED)) expect(page).toContain(`'${id}': '${name}'`);
});

it('leads every way to a place into the city once the district of its name is open there', async () => {
  const { inCity, zonesNow } = await import('../../pages/one/missions'), at = { at: { x: 0, y: 0, z: 0 }, facing: 0 }, card = (open: boolean) => [{ id: 'night-market', ...(open ? { open: true as const } : {}), spots: { in: at, 'm2-start': at } }];
  expect(inCity('night-market', 'm2-start', card(false))).toEqual({ place: 'night-market', spot: 'm2-start' }); expect(inCity('stair-street', 'foot', card(true))).toEqual({ place: 'stair-street', spot: 'foot' }); expect(inCity('city', 'red-door/stop', card(true))).toEqual({ place: 'city', spot: 'red-door/stop' });
  expect([inCity('night-market', 'm2-start', card(true)), inCity('night-market', 'west', card(true)), inCity('night-market', null, card(true))].map((x) => `${x.place} ${x.spot}`)).toEqual(['city night-market/m2-start', 'city night-market/in', 'city night-market/in']);
  expect(zonesNow(card(false)).m2!.begins).toMatchObject({ place: 'night-market', at: 'm2-start' }); expect(zonesNow(card(true)).m2!.begins).toMatchObject({ place: 'city', at: 'night-market/m2-start', word: 'Begin: The Rent' });
});
