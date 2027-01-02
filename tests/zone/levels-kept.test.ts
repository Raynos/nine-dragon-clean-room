// The levels the map prints over a district are those one meets there: no gang, rare or story fighter rises or falls with the player.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { SHEETS } from '../../src/mmo/hud/city-map';
import { Mmo } from '../../src/mmo/state';
import { CARDS, settle } from '../../src/zone/city/district';
import { Grounds, type Ground } from '../../src/zone/grounds';
import { Haul } from '../../src/zone/haul';
import type { Zone } from '../../src/zone/open';
import ways from '../../src/zone/open/ways';
import { type Quest, shownLevel } from '../../src/zone/quest';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';
import { GROUND } from './a-street';

settle(() => true);
const grounds = Object.values(import.meta.glob<{ zone?: Ground; zoneNow?: () => Ground }>('../../src/districts/*/zone.ts', { eager: true })).flatMap((m) => { const g = m.zoneNow?.() ?? m.zone; return g ? [g] : []; });
/** (the Night Market is another place once the company has taken it: then its gangs are of the levels the map says from there on) */
const levelsOf = (g: Ground): readonly [number, number] => SHEETS[g.id]?.later?.levels ?? g.levels;
const within = (level: number, [low, high]: readonly [number, number]): boolean => level >= low && level <= high;

it('writes every gang, rare and door to hold within the levels of its place', () => {
  const out: string[] = []; let gangs = 0;
  for (const g of grounds) {
    for (const { id, level } of [...g.camps, ...g.rares]) { gangs++; if (!within(level, levelsOf(g))) out.push(`${g.id} ${levelsOf(g).join('-')}: ${id}, level ${level}`); }
    for (const { id, work } of g.jobs) if (work?.kind === 'hold' && !within(work.level, g.levels)) out.push(`${g.id} ${g.levels.join('-')}: ${id}, level ${work.level}`);
  }
  expect(gangs).toBeGreaterThan(90); expect(out).toEqual([]);
});
it('has a gang of level 1 in every district a new player begins in, and none there over its highest', () => {
  for (const [id, { levels }] of Object.entries(SHEETS)) { if (levels[0] > 1 || SHEETS[id]!.later) continue; const all = grounds.filter((g) => g.id === id || CARDS.find((c) => c.id === g.id)?.partOf === id).filter((g) => g.levels[0] === 1).flatMap((g) => g.camps.map((c) => c.level)); if (all.length) { expect(Math.min(...all), id).toBe(1); expect(Math.max(...all), id).toBeLessThanOrEqual(levels[1]); } }
});
it.each([1, 7, 15, 20])('meets a player of level %i with the level that is written', async (level) => {
  const visit = new Visit(new City(null), null); Object.assign(visit.earner.person, { level, told: level }); const r = await ring({ level }), mmo = new Mmo();
  const g = new Grounds(GROUND, r.fight, visit, new Haul(visit, visit.quests.book.get('m1')!), mmo), { live } = (r.fight as unknown as { dens: { live: Map<string, { den: { level: number } }> } }).dens;
  g.tick(1 / 60); for (const c of GROUND.camps) expect(live.get(c.id)!.den.level, c.id).toBe(c.level);
  const men = mmo.marks.filter((m) => m.kind === 'camp' || m.kind === 'elite' || m.kind === 'rare'); expect(men.length).toBeGreaterThan(0); for (const m of men) expect(m.level, m.id).toBe([...GROUND.camps, ...GROUND.rares].find((x) => m.id.includes(x.id))!.level); g.end();
});
it('says over a door the level of the people behind it', () => {
  const at = { x: 0, y: 0, z: 0 }, names: string[] = [], words: string[] = [];
  ways.begin({ place: 'a', haul: { level: 8 }, ground: { spots: {}, ways: [{ id: 'down', from: at, name: 'the cellar', level: 30, to: 'cellar' }] }, marks: (m: { name: string }[]) => names.push(m[0]!.name), offers: (x: { word: string }[]) => words.push(x[0]!.word), goes: () => {} } as unknown as Zone);
  expect(names).toEqual(['the cellar, level 30']); expect(words).toEqual(['Go to the cellar, level 30']);
});
it('a side story that is fought in a district has a level of that district, and its fighters are of it', () => {
  const files = Object.entries(import.meta.glob<string>('../../src/one/stories/**/*.ts', { eager: true, query: '?raw', import: 'default' })); let fought = 0;
  expect(files.filter(([, text]) => /fighter\.level/.test(text)).map(([path]) => path), 'nobody in a story is of the level of the player').toEqual([]);
  for (const [path, text] of files) {
    if (!text.includes('shownLevel(t.quest)')) continue; const id = path.split('/').at(-1)!.replace('.ts', ''), g = grounds.find((x) => x.id === path.split('/').at(-2)); let q: Quest;
    try { q = JSON.parse(readFileSync(`story/quests/${id}.json`, 'utf8')) as Quest; } catch { continue; }
    if (!g) continue; fought++; expect(within(shownLevel(q), g.levels), `${id}, level ${shownLevel(q)}, in ${g.id} ${g.levels.join('-')}`).toBe(true);
  }
  expect(fought).toBeGreaterThan(10);
});
