// The script as data against the mission files. The real first mission is broken in one place at a time, on one side only.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain script without types
import { compare } from '../../tools/script/compare.mjs';
// @ts-expect-error a plain script without types
import { read } from '../../tools/script/read.mjs';

const ROOT = join(import.meta.dirname, '../..'), BOOK = join(ROOT, 'docs/research/v2-for-real/story-v2');
const file = (path: string): string => readFileSync(join(ROOT, path), 'utf8');
const md = readFileSync(join(BOOK, 'missions/m01-m05.md'), 'utf8').split(/^## M2\./m)[0], names = readFileSync(join(BOOK, 'NAMES.md'), 'utf8');
const people = JSON.parse(file('story/people.json')), left = JSON.parse(file('tools/script/left-out.json')).m1;
const TALKS = ['both-hands', 'bucket', 'wreck'].map((t) => file(`story/talks/m1/${t}.json`)), LINES = file('story/lines/m1.json'), QUEST = file('story/quests/m1.json');

/** the first mission, with one thing put in place of another in its file, in its data, or in both */
function broken(inFile: [string, string] | null, inData: [string, string] | null = null): string[] {
  const swap = (text: string, by: [string, string] | null): string => (by ? text.replace(by[0], () => by[1]) : text);
  if (inFile) expect(md, 'nothing was broken').toContain(inFile[0]);
  if (inData) expect([...TALKS, LINES, QUEST].join(''), 'nothing was broken').toContain(inData[0]);
  const told = swap(md, inFile), data = { talks: TALKS.map((t) => JSON.parse(swap(t, inData))), lines: JSON.parse(swap(LINES, inData)), quest: JSON.parse(swap(QUEST, inData)) };
  return compare(read(told)[0], data, { people, left, names, telling: told }).wrong.map((w: { why: string }) => w.why);
}

describe('the mission files and the data', () => {
  it('the first mission has nothing wrong, before it is broken', () => { expect(broken(null)).toEqual([]); });

  it('a film that runs longer, in more shots, is the same scene', () => {
    const heading = /C2, Zhen lands\. [^\]]*/.exec(md)?.[0] ?? '';
    expect(broken([heading, 'C2, Zhen lands. 99 seconds, 42 shots'])).toEqual([]);
    expect(broken([heading, 'C2, Zhen falls. 99 seconds, 42 shots']).length).toBeGreaterThan(0);
  });
  it('--take puts a changed line and a renamed scene into the data', () => {
    const folder = mkdtempSync(join(tmpdir(), 'script-'));
    try {
      const put = (path: string, s: string): void => { mkdirSync(join(folder, path, '..'), { recursive: true }); writeFileSync(join(folder, path), s); };
      put('docs/research/v2-for-real/story-v2/missions/m01-m05.md', md.replace('C2, Zhen lands', 'C2, Zhen falls').replace('It won\'t fit.', 'It will never fit.'));
      put('docs/research/v2-for-real/story-v2/NAMES.md', names);
      put('story/people.json', file('story/people.json')); put('tools/script/left-out.json', JSON.stringify({ m1: left }));
      TALKS.forEach((t) => put(`story/talks/${JSON.parse(t).id}.json`, t)); put('story/lines/m1.json', LINES); put('story/quests/m1.json', QUEST);
      const run = (...more: string[]) => spawnSync(process.execPath, [join(ROOT, 'tools/script.mjs'), '--in', folder, ...more], { encoding: 'utf8' });
      expect(run().status).toBe(1);
      expect(run('--take').stderr).toBe('');
      expect(run().status).toBe(0);
      expect(readFileSync(join(folder, 'story/talks/m1/both-hands.json'), 'utf8')).toContain('C2, Zhen falls"');
    } finally { rmSync(folder, { recursive: true }); }
  });

  it('a line changed in the mission', () => {
    expect(broken(['It won\'t fit.', 'It will never fit.'])).toEqual(['the mission says "Tao: It will never fit.", and the data says "It won\'t fit."']);
  });
  it('a line changed in the data, by one word or by one mark', () => {
    expect(broken(null, ['It won\'t fit.', 'It won\'t fit in.'])).toHaveLength(1);
    expect(broken(null, ['It won\'t fit.', 'It won\'t fit!'])).toHaveLength(1);
  });
  it('a line that only the mission has', () => {
    expect(broken(['> **Tao:** I\'ll pay.\n', '> **Tao:** I\'ll pay.\n>\n> **Tao:** Tomorrow, before the rain.\n'])).toEqual(['the data does not have this said: "Tao: Tomorrow, before the rain."']);
  });
  it('a line that only the data has', () => {
    expect(broken(['> **Tao:** I\'ll pay.\n', '>\n'])).toEqual(['the mission does not have this said: "I\'ll pay."']);
  });
  it('the right words from the wrong person, or under the wrong scene', () => {
    expect(broken(['**Tao:** I\'ll pay.', '**Ho:** I\'ll pay.'])).toHaveLength(1);
    expect(broken(null, [', 8. The wreck', ', 5. Ten']).length).toBeGreaterThan(0);
  });
  it('a word of Chinese, in the mission, in the data, or in neither list of names', () => {
    expect(broken(['先扣好！', '先走好！'])).toHaveLength(1);
    expect(broken(['先扣好！', '先走貓！'], ['先扣好！', '先走貓！'])).toEqual(['NAMES.md does not have the Chinese of "先走貓！"']);
  });
  it('a goal, a line after a skip, a sign, and a line in the street', () => {
    expect(broken(['*Goal:* Stay on your feet.', '*Goal:* Stay down.']).length).toBeGreaterThan(0);
    expect(broken(['You owe Mrs Fong eleven stalls', 'You owe Mrs Fong twelve stalls'])).toHaveLength(1);
    expect(broken(['懸賞', '通緝']).length).toBeGreaterThan(0);
    expect(broken(['She did that with one hand.', 'She did it with one hand.'])).toHaveLength(1);
  });
  it('a line that is only said sometimes, and the data always says it', () => {
    expect(broken(['**Tao:** I\'ll pay.', '**Tao:** *(if he has the coins)* I\'ll pay.'])).toHaveLength(1);
  });
  it('a new line hidden in the telling, and a reason that is not needed any more', () => {
    expect(broken(['Then boots.', 'Then boots. "Hold the stair, all of you."'])).toHaveLength(1);
    expect(broken(['See "The boss" below.', 'See below.'])).toEqual(['left-out.json leaves out "The boss" for no reason: the mission does not say it any more']);
  });
});
