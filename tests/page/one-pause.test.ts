// The pause: what it offers and what it does not. And the names before any script is there.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { EASE } from '../../src/combat/ease';
import type { Act, Go, Pick as Pick_ } from '../../src/menu/data';
import type { Shelf } from '../../src/zone/saves';
import { TITLES } from '../../pages/one/missions';
import { toldOn } from '../../src/play/hints';
import { City, Visit } from '../../src/zone/visit';
import { arrived, older, paused, wipe, WORLD } from '../../pages/one/pause';

const shelfOf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } }; };
it('is one world: no list of missions or places, no new game, and out of a mission he goes back into it', () => {
  const rows = (leaves?: () => void): string[] => paused({ shelf: null, here: 'm2', resume: () => {}, ease: () => 'normal', setEase: () => {}, leaves }).rows().map((r) => ('act' in r ? r.act : 'go' in r ? r.go : ''));
  expect(rows()).toEqual(['Go on', 'Difficulty', 'Settings']); expect(rows(() => {})).toEqual(['Go on', 'Leave the mission', 'Difficulty', 'Settings']);
});
it('in the city he can always get free: Unstuck goes on with the game first, and then sets him on safe ground', () => {
  const did: string[] = [], rows = paused({ shelf: null, here: '', resume: () => { did.push('on'); }, unstuck: () => { did.push('free'); }, ease: () => 'normal', setEase: () => {} }).rows(), r = rows[1]!; expect('act' in r && r.act).toBe('Unstuck'); if ('act' in r) r.do(); expect(did).toEqual(['on', 'free']);
});
it('keeps no mission that is only being tried', () => { const s = shelfOf(); arrived(s, 'm3'); arrived(s, 'm99'); expect(s.getItem('mission')).toBe('m3'); });
it('how hard it is: chosen in the pause, there again on the next visit, and at once in the fight he is in', () => {
  const s = shelfOf(), visit = new Visit(new City(s), s), fight = { ease: EASE[visit.ease] }; visit.onEase((id) => { fight.ease = EASE[id]; }); expect(fight.ease.id).toBe('normal');
  const page = paused({ shelf: s, here: 'm1', resume: () => {}, ease: () => visit.ease, setEase: (id) => { visit.ease = id; visit.keep(); } }), row = (): Go => page.rows().find((r) => 'go' in r && r.go === 'Difficulty') as Go;
  expect(row().note).toBe('Normal'); (row().open().rows()[0] as Pick_).set('hard'); expect(row().note).toBe('Hard'); expect(fight.ease).toBe(EASE.hard);
  expect(new Visit(new City(s), s).ease).toBe('hard');
});
it('the whole game anew: nothing the missions keep is left', () => {
  const m = new Map<string, string>(), shelf: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } };
  const visit = new Visit(new City(shelf), shelf); visit.quests.start('m1'); visit.keep(); visit.keep(); arrived(shelf, 'm3'); shelf.setItem('heard', '{}'); toldOn(shelf).shown('jump'); expect(m.size).toBeGreaterThan(5);
  wipe(shelf); expect([...m.keys()]).toEqual([]);
});
it('a save of the one city is never taken for one from before it, though no title was there to say so', () => {
  const s = shelfOf(), at = (when: number): void => { s.setItem('both-hands.hero.1', JSON.stringify({ ...JSON.parse(s.getItem('both-hands.hero.1')!), at: when })); }; expect(older(s)).toBe(true);
  new Visit(new City(s), s).keep(); expect(s.getItem(WORLD)).toBe(null); at(Date.UTC(2026, 11, 24)); expect(older(s)).toBe(false); at(Date.UTC(2026, 11, 22)); expect(older(s)).toBe(true); s.setItem(WORLD, '2'); expect(older(s)).toBe(false);
});
it('what hangs on a shared link never takes the title away, and the start page knows an old save as the game does', () => {
  const html = readFileSync(new URL('../../pages/one/index.html', import.meta.url), 'utf8'), rule = /!on && !again && (!\[\.\.\.new URLSearchParams\(location\.search\).*?\.includes\(k\)\))\)/.exec(html)![1]!, titled = (search: string): boolean => (new Function('location', `return ${rule}`) as (l: object) => boolean)({ search });
  for (const s of ['', '?', '?mute=1', '?fbclid=x', '?utm_source=x&utm_medium=mail', '?from=timeline&isappinstalled=0', '?ref=a']) expect(titled(s), s).toBe(true); for (const s of ['?city=city', '?m=3', '?at=roof', '?stories=all', '?city=the-well&fbclid=x']) expect(titled(s), s).toBe(false);
  expect(html).toContain('Date.UTC(2026, 11, 23, 15, 55)');
});
it('index.html calls every mission as the list does', () => {
  const html = readFileSync(new URL('../../pages/one/index.html', import.meta.url), 'utf8'), is = [...html.matchAll(/(\d+): '([^']+)'/g)].map((m) => [`m${m[1]}`, m[2].replace('\\u2019', '’')]); expect(Object.fromEntries(is)).toEqual(TITLES);
  for (const id of Object.keys(TITLES)) { const q = JSON.parse(readFileSync(new URL(`../../story/quests/${id}.json`, import.meta.url), 'utf8')) as { name: string }; expect(TITLES[id].replace('’', "'")).toBe(q.name.replace('’', "'")); }
});
