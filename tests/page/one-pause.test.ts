// The list of missions in the pause: which may be chosen, and what choosing asks of the page. And the names before any script is there.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EASE } from '../../src/combat/ease';
import type { Act, Go, Pick as Pick_ } from '../../src/menu/data';
import type { Shelf } from '../../src/zone/saves';
import { SEEN, TITLES } from '../../pages/one/missions';
import { toldOn } from '../../src/play/hints';
import { City, Visit } from '../../src/zone/visit';
import { arrived, paused, reached, wipe } from '../../pages/one/pause';

const shelfOf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } }; };
const list = (shelf: Shelf, here: string, over: string[] = []) => { const asked: unknown[] = [], page = paused({ shelf, here, resume: () => {}, ease: () => 'normal', setEase: () => {}, go: (id, fresh) => { asked.push([id, fresh]); }, whole: () => { asked.push('whole'); }, done: (id) => over.includes(id) }); const rows = (page.rows().find((r) => 'go' in r && r.go === 'Missions') as Go).open().rows() as Act[]; return { asked, rows, press: (n: number) => rows[n].do() }; };

describe('the missions he may choose', () => {
  it('has only the first at first, and never one that is only being tried', () => { const s = shelfOf(); arrived(s, 'm1'); expect(reached(s, 'm1')).toEqual(['m1']); arrived(s, 'm99'); expect(s.getItem('mission')).toBe('m1'); });
  it('keeps the furthest when he goes back to an earlier one', () => { const s = shelfOf(); arrived(s, 'm1'); arrived(s, 'm2'); arrived(s, 'm1'); expect(reached(s, 'm1')).toEqual(['m1', 'm2']); expect(s.getItem('mission')).toBe('m1'); });
  it('begins the one he is in and one he has finished from the start, and goes on in one he has left', () => {
    const s = shelfOf(); arrived(s, 'm2'); const { asked, press, rows } = list(s, 'm2', ['m1']); press(0); press(1); expect(asked).toEqual([['m1', true], ['m2', true]]); expect(rows.slice(0, SEEN.length).map((r) => !r.off)).toEqual(SEEN.map((_, i) => i < 2));
    const back = list(s, 'm1', []); back.press(1); expect(back.asked).toEqual([['m2', false]]);
  });
  it('forgets everything only when the button is held', () => { const { rows } = list(shelfOf(), 'm1'), all = rows.find((r) => r.act?.startsWith('Begin the whole'))!; expect(all.hold).toBeGreaterThan(0); });
});
it('how hard it is: chosen in the pause, there again on the next visit, and at once in the fight he is in', () => {
  const s = shelfOf(), visit = new Visit(new City(s), s), fight = { ease: EASE[visit.ease] }; visit.onEase((id) => { fight.ease = EASE[id]; }); expect(fight.ease.id).toBe('normal');
  const page = paused({ shelf: s, here: 'm1', resume: () => {}, ease: () => visit.ease, setEase: (id) => { visit.ease = id; visit.keep(); }, go: () => {}, whole: () => {}, done: () => false }), row = (): Go => page.rows().find((r) => 'go' in r && r.go === 'Difficulty') as Go;
  expect(row().note).toBe('Normal'); (row().open().rows()[0] as Pick_).set('hard'); expect(row().note).toBe('Hard'); expect(fight.ease).toBe(EASE.hard);
  expect(new Visit(new City(s), s).ease).toBe('hard');
});
it('the whole game anew: nothing the missions keep is left', () => {
  const m = new Map<string, string>(), shelf: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } };
  const visit = new Visit(new City(shelf), shelf); visit.quests.start('m1'); visit.keep(); visit.keep(); arrived(shelf, 'm2'); shelf.setItem('heard', '{}'); toldOn(shelf).shown('jump'); expect(m.size).toBeGreaterThan(5);
  wipe(shelf); expect([...m.keys()]).toEqual([]);
});
it('index.html calls every mission as the list does', () => {
  const html = readFileSync(new URL('../../pages/one/index.html', import.meta.url), 'utf8'), is = [...html.matchAll(/(\d+): '([^']+)'/g)].map((m) => [`m${m[1]}`, m[2].replace('\\u2019', '’')]); expect(Object.fromEntries(is)).toEqual(TITLES);
  for (const id of Object.keys(TITLES)) { const q = JSON.parse(readFileSync(new URL(`../../story/quests/${id}.json`, import.meta.url), 'utf8')) as { name: string }; expect(TITLES[id].replace('’', "'")).toBe(q.name.replace('’', "'")); }
});
