// The engine may not name a quest, a mission, a camp, a district or a person of the story. What does is data, in
// story/ and districts/, and a mission is added by adding its file.
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';
import { story } from '../../src/zone/book';
import type { Share } from '../../src/zone/share';
import planned from '../../story/planned.json';

const SRC = resolve(import.meta.dirname, '../../src');
/** the old game, which goes with rows B3 and B14 */
const OLD = ['chapter', 'quests', 'game', 'city', 'cityscape', 'places', 'world'];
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
it('nothing in src/ names a quest, a mission, a camp or a district', () => {
  const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !OLD.includes(f.split(/[\\/]/)[0]));
  expect(files.length).toBeGreaterThan(100);
  expect(files.flatMap((f) => named(readFileSync(join(SRC, f), 'utf8'), names()).map(([line, name]) => `src/${f}:${line} names "${name}"`))).toEqual([]);
});
it('a mission is one more file: the book holds every file in story/quests/, and no list of them exists', () => {
  const files = readdirSync(resolve(SRC, '../story/quests')).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')).sort();
  expect(story().quests.map((q) => q.id).sort()).toEqual(files);
});
