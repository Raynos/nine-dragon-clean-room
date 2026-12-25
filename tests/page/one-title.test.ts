import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { Row } from '../../src/menu/data';
import { ARRIVES, PLACES, ZONES } from '../../pages/one/missions';
import { loadsAtPlay, title, wasAt } from '../../pages/one/title';

const rows = (been: boolean, play = (): void => {}): Row[] => title({ been, place: ARRIVES, called: 'Night Market', play }).rows() as Row[];
// (the owner, 23 December 2026: it is an MMO zone. One button, no saves, and no choice between the city and the story)
it('has one button to play, whoever he is, and says where he stands', () => {
  for (const been of [false, true]) expect(rows(been).map((r) => ('act' in r ? r.act : 'go' in r ? r.go : ''))).toEqual(['Play', 'Settings', 'Credits']);
  expect((rows(true)[0] as { note?: string }).note).toBe('Night Market'); expect((rows(false)[0] as { note?: string }).note).toBeUndefined();
  let played = 0; (rows(true, () => { played++; })[0] as { do: () => void }).do(); expect(played).toBe(1);
});

// (the owner, 23 December 2026: "only the 500 m city exists")
it('knows one place, the city, and every mission begins and ends in a district of it that is open', async () => {
  const { CARDS } = await import('../../src/zone/city/district'); expect(Object.keys(PLACES)).toEqual([ARRIVES]);
  for (const [id, { begins, ends }] of Object.entries(ZONES)) for (const [place, spot] of [[begins.place, begins.at], ...(ends ? [[ends.place, ends.spot]] : [])]) {
    const [of, name] = spot!.split('/'), card = CARDS.find((c) => c.id === of); expect(place, id).toBe(ARRIVES); expect(card?.open, `${id}: ${spot}`).toBe(true); expect(card!.spots[name!], `${id}: ${spot}`).toBeDefined();
  }
});
it('sets him down in the city, whatever he has played and wherever his save says he was', () => {
  for (const o of [{}, { mission: 'm2' }, { mission: 'm4', stood: 'city' }, { mission: 'm3', stay: 'your-room', stood: 'stair-street' }]) expect(wasAt({ mission: null, stay: null, stood: null, ...o }).place).toBe(ARRIVES);
  expect(wasAt({ mission: 'm1', stay: null, stood: 'city', called: 'Night Market' })).toMatchObject({ been: true, called: 'Night Market' }); expect(wasAt({ mission: 'm1', stay: null, stood: 'your-room', called: 'Over the theatre' }).called).toBe('Nine Dragon');
});

// (24 December 2026, a late save on the public page: between two districts his save says no name, and the button said "Nine Dragon". The market's hall lies 1 m under that street)
it('names the nearest district at his height for a place between two', async () => {
  const { nearest, whose } = await import('../../src/zone/city/district');
  for (const p of [{ x: -40.1, y: 250, z: 148 }, { x: -47.1, y: 250, z: 144 }]) { expect(whose(p, null)).toBe(null); expect(nearest(p)?.name).toBe('Dragon Gate Square'); }
  expect(nearest({ x: 57.5, y: 250, z: 143.4 })?.name).toBe('The New Tower');
});

it('names every way by the district it leads to, as the cards and the first page do', async () => {
  const { CARDS } = await import('../../src/zone/city/district'), { CALLED, partOf, placeName } = await import('../../pages/one/missions');
  for (const c of CARDS) expect(placeName(partOf('city', `${c.id}/stop`)), c.id).toBe(c.name);
  expect([partOf('city'), partOf('city', 'night-market/in')]).toEqual(['city', 'night-market']);
  const { readFileSync } = await import('node:fs'), page = readFileSync(new URL('../../pages/one/index.html', import.meta.url), 'utf8'); for (const [id, name] of Object.entries(CALLED)) expect(page).toContain(`'${id}': '${name}'`);
});

it('loads nothing on a phone before he has pressed Play, and does not keep a computer waiting', async () => {
  let play = (): void => undefined; const chosen = new Promise<void>((r) => { play = r; }), steps: string[] = []; let on = false;
  const phone = loadsAtPlay(true, chosen, (s) => steps.push(s)).then(() => { on = true; }); await new Promise((r) => setTimeout(r)); expect([on, steps]).toEqual([false, ['waits']]);
  await loadsAtPlay(false, chosen, (s) => steps.push(s)); /* (on his way from one place to the next there is no title) */ await loadsAtPlay(true, null, (s) => steps.push(s)); expect(steps).toEqual(['waits']);
  play(); await phone; expect(steps).toEqual(['waits', 'begins']);
});
it('has the sound ready for his tap on Play, and calls for the city and the graphics card only after it', () => {
  const page = readFileSync(new URL('../../pages/one/page.ts', import.meta.url), 'utf8'), at = (s: string): number => { const i = page.indexOf(s); expect(i, s).toBeGreaterThan(0); return i; }, waits = at('await loadsAtPlay(coarse');
  for (const s of ['? choose({', 'new AudioEngine(', 'new Quiet(']) expect(at(s), s).toBeLessThan(waits); for (const s of ['soon(first);', 'Screen.open(']) expect(at(s), s).toBeGreaterThan(waits);
});
