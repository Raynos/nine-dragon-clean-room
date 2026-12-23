import { expect, it } from 'vitest';
import type { Row } from '../../src/menu/data';
import { ARRIVES, HOME, lands, outOf, placeName, PLACES, ZONES } from '../../pages/one/missions';
import { title, wasAt } from '../../pages/one/title';

const rows = (been: boolean, play = (): void => {}): Row[] => title({ been, place: ARRIVES, called: 'Night Market', play }).rows() as Row[];
// (the owner, 23 December 2026: it is an MMO zone. One button, no saves, and no choice between the city and the story)
it('has one button to play, whoever he is, and says where he stands', () => {
  for (const been of [false, true]) expect(rows(been).map((r) => ('act' in r ? r.act : 'go' in r ? r.go : ''))).toEqual(['Play', 'Settings', 'Credits']);
  expect((rows(true)[0] as { note?: string }).note).toBe('Night Market'); expect((rows(false)[0] as { note?: string }).note).toBeUndefined();
  let played = 0; (rows(true, () => { played++; })[0] as { do: () => void }).do(); expect(played).toBe(1);
});

it('leads from mission 1 to the Night Market once that is a place, and from the others home', () => {
  expect(outOf('m1')).toBe('night-market' in PLACES ? 'night-market' : HOME); expect(outOf('m2')).toBe(HOME);
  expect([placeName(HOME), placeName('night-market')]).toEqual(['Stair street', 'Night Market']);
});

it('sets him down where he stood last, in the middle of a mission too, and a new player on the square', () => {
  const at = (mission: string | null, over: string[], o: { stay?: string; stood?: string } = {}): string => wasAt({ mission, stay: o.stay ?? null, stood: o.stood ?? null, done: (id) => over.includes(id) }).place;
  expect(ARRIVES).toBe('city'); expect(at(null, [])).toBe(ARRIVES); expect(at('m1', [])).toBe(ARRIVES); expect(at('m2', ['m1'])).toBe(ARRIVES);
  expect(at('m4', ['m1', 'm2', 'm3'], { stood: 'city' })).toBe('city'); expect(at('m2', ['m1'], { stay: 'your-room' })).toBe('your-room');
});
it('never sets him down in the small street of mission 3, only in the city', () => {
  for (const spot of [undefined, 'red-door', 'foot', 'his-door', 'nowhere']) expect(lands(HOME, spot)).toMatchObject({ place: 'city', spot: expect.stringMatching(/^red-door\//) as string });
  for (const id of Object.keys(ZONES)) { const { ends } = ZONES[id]!; expect(lands(ends?.place ?? outOf(id), ends?.spot).place, id).toBe('city'); }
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
