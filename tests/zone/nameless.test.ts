// The engine may not name a quest, a mission, a camp, a district or a person of the story. What does is data, in
// story/ and districts/, and a mission is added by adding its file.
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';
import { story } from '../../src/zone/book';
import type { Share } from '../../src/zone/share';
import planned from '../../story/planned.json';

const SRC = resolve(import.meta.dirname, '../../src');
/** Code that is one mission or one scene, and may say its name: missions 1 to 6 are built by hand, each in its own files (`one/`, or a file called after it). */
const MISSION = /^(one|film\/scenes)\/|\/m\d+(-[\w-]+)?\.ts$/;
/** A district's own folder may name places: itself, and those its ways lead to (src/zone/city/district.ts, `ways`). No quest, no mission, no camp and nobody */
const PLACE = /^districts\//;
/** A district's card is data, and says which mission opens a way (src/zone/city/district.ts, `until`): that one field on that one file, and only a mission. Whoever needs the name reads it from the card */
const opens = (file: string, code: string): string => (/^districts\/[\w-]+\/card\.ts$/.test(file) ? code.replace(/\buntil: '(m\d+)'/g, "until: ''") : code);
/** Tables and plans that only list by name what is there. Whoever is new here gives the reason. */
const LISTS: Record<string, { why: string; names: string[] }> = {
  'districts/night-market/card.ts': { why: 'the two missions that are fought in its hall (`fought`): until each is over the stalls there must be able to break, for the second from the end of the one before it', names: ['m1', 'm18', 'm19'] },
  'faces/person.ts': { why: 'how each person of the story looks: a row for each head', names: ['madam-rain', 'foreman-wu'] },
  'film/noise.ts': { why: 'two recorded lines of a scene, which the tryout leaves silent', names: ['m1'] },
  'look/catalogue/new-tower.ts': { why: 'the set of things is called after the place they were made for, and few.json finds by that name where its things lie in the small files: no code asks for the place', names: ['new-tower'] },
  'look/market/hall.ts': { why: 'the plan of one market, by its name', names: ['m1'] },
  'zone/rematches/roster.ts': { why: 'the table of who comes back to the ring in the square: after which mission each does, and when the ring itself is open', names: ['m15', 'm19', 'm20'] },
  'look/street/by-hand.ts': { why: 'one street furnished by hand; a washing line is also a thing that hangs there', names: ['washing-line'] },
};
const shares = Object.values(import.meta.glob<Share>('../../districts/*/share.json', { eager: true, import: 'default' }));

/** every id that belongs to the story */
const names = (): string[] => [...new Set([
  ...Object.keys(planned),
  ...story().quests.flatMap((q) => [q.id, q.place, ...q.steps.flatMap((s) => ['foes', 'to', 'at', 'on'].flatMap((k) => (typeof s.goal[k] === 'string' ? [s.goal[k] as string] : [])))]),
  ...shares.flatMap((s) => [s.id, ...(s.camps ?? []).map((c) => c.id), ...(s.head ? [s.head.id] : [])]),
])];
/** [line, name] wherever code says one of them in quotes, or as part of a longer name */
function named(code: string, ids: readonly string[]): [number, string][] {
  const quoted = new RegExp(`['"\`](${ids.map((i) => i.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?=['"\`./])`, 'g');
  return code.split('\n').flatMap((line, n) => [...line.replace(/^\s*(\/\/|\*|\/\*).*/, '').matchAll(quoted)].map((m): [number, string] => [n + 1, m[1]]));
}

it('the check sees a name when there is one', () => {
  expect(named("if (quest.id === 'seven-doors') open();\nlog.raise(`m6.fell`);\nconst x = \"m20\";", names())).toEqual([[1, 'seven-doors'], [2, 'm6'], [3, 'm20']]);
  expect(named("// 'm6' in a remark\nconst seven = 'doors', m6 = 'm66';", names())).toEqual([]);
});
it('a card may say which mission opens a way, and nothing else about it', () => {
  const says = (file: string, code: string): string[] => named(opens(file, code), names()).map(([, name]) => name), way = "{ to: 'gate', until: 'm18' }";
  expect(says('districts/new-tower/card.ts', way)).toEqual([]); expect(says('districts/new-tower/look.ts', way)).toEqual(['m18']); expect(says('zone/city/edge.ts', way)).toEqual(['m18']);
  expect(says('districts/new-tower/card.ts', "{ mission: 'm18' }")).toEqual(['m18']); expect(says('districts/new-tower/card.ts', "{ until: 'seven-doors' }")).toEqual(['seven-doors']);
});
it('nothing in src/ names a quest, a mission, a camp or a district', () => {
  const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !MISSION.test(f)), places = new Set([...story().quests.map((q) => q.place), ...shares.map((s) => s.id)]);
  expect(files.length).toBeGreaterThan(100);
  expect(files.flatMap((f) => named(opens(f, readFileSync(join(SRC, f), 'utf8')), names()).filter(([, name]) => !LISTS[f]?.names.includes(name) && !(PLACE.test(f) && places.has(name))).map(([line, name]) => `src/${f}:${line} names "${name}"`))).toEqual([]);
});
it('a mission is one more file: the book holds every file in story/quests/, and no list of them exists', () => {
  const files = readdirSync(resolve(SRC, '../story/quests')).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')).sort();
  expect(story().quests.map((q) => q.id).sort()).toEqual(files);
});
