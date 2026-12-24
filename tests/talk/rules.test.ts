import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import people from '../../story/people.json';
import type { Kind, People, Step, TalkData } from '../../src/talk/data';
import type { LinesData } from '../../src/talk/lines';
import { check, words } from '../../src/talk/rules';
// @ts-expect-error a plain tool, without types
import { look } from '../../tools/talks.mjs';

const talk = (steps: unknown[], kind: Kind = 'main', skip = 'Get up to the roof.'): TalkData => ({ id: 'm1/broken', kind, steps: steps as Step[], skip });
const say = (id: string, text = 'It won’t fit.', who = 'tao', more = {}): object => ({ id, who, text, ...more });
const wrong = (t: TalkData, clips: string[] = [], spoken = {}): string => check([t], people as People, clips, spoken).wrong.join('\n');
const run = (n: number, text?: string): object[] => Array.from({ length: n }, (_, i) => say(`l${i}`, text, i % 2 ? 'tao' : 'zhen'));
const reply = (id: string, then: object[] = [], text = 'I know.'): object => ({ id, text, then });

describe('the script', () => {
  it('has nothing wrong in it', () => { expect(look().wrong).toEqual([]); });
});

describe('refuses each of these', () => {
  it('a line over its limit', () => {
    expect(wrong(talk([say('long', 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen')]))).toContain('17 words');
    expect(wrong(talk([say('wide', `${'extraordinarily '.repeat(6)}long`)]))).toContain('letters. The limit is 90');
  });
  it('a line that hides its words behind dashes', () => {
    for (const dash of ['-', '‐', '‑', '–', '—', '―', '/']) expect(wrong(talk([say('l', Array(17).fill('ox').join(dash))])), dash).toContain('17 words');
    expect(words('A well-made 8:40, Tao.')).toBe(5);
  });
  it('a talk over its limit, on its longest way through', () => {
    expect(wrong(talk(run(11)))).toContain('11 lines on one way through');
    expect(wrong(talk(run(10, 'one two three four five six seven eight nine ten eleven')))).toContain('110 words');
    expect(wrong(talk(run(5), 'boss'))).toContain('The limit for "boss" is 4');
    // only one of the two answers is too long
    expect(wrong(talk([...run(9), { choice: 'c', replies: [reply('a'), reply('b', [say('x'), say('y')])] }]))).toContain('11 lines');
  });
  it('replies that are too many, too few or too long', () => {
    const four = ['a', 'b', 'c', 'd'].map((id) => reply(id));
    expect(wrong(talk([say('l'), { choice: 'c', replies: four }]))).toContain('4 replies');
    expect(wrong(talk([say('l'), { choice: 'c', replies: four.slice(0, 1) }]))).toContain('1 replies');
    expect(wrong(talk([say('l'), { choice: 'c', replies: [reply('a'), reply('b', [], 'I would like to think about it first')] }]))).toContain('8 words');
  });
  it('no line for after a skip, or one too long', () => {
    const none: Partial<TalkData> = talk([say('l')]); delete none.skip;
    expect(wrong(none as TalkData)).toContain('after a skip');
    // ("" says that the last goal stays)
    expect(wrong(talk([say('l')], 'main', ''))).toBe('');
    expect(wrong(talk([say('l')], 'main', 'word '.repeat(16)))).toContain('after a skip');
  });
  it('a voice with no caption, or that nobody wrote down', () => {
    expect(wrong(talk([say('fit')]), ['m1/broken.fit'], { 'm1/broken.fit': 'It won’t fit.' })).toBe('');
    expect(wrong(talk([say('fit')]), ['m1/broken.cut'], { 'm1/broken.cut': 'Cut.' })).toContain('this voice has no caption');
    expect(wrong(talk([say('fit')]), ['asks/tiles.1'], { 'asks/tiles.1': 'Not mine.' }), 'a voice in passing is named by its words').toContain('this is not the name of');
    expect(wrong(talk([say('fit')]), ['m1/broken.fit'])).toContain('does not say what this voice says');
  });
  it('a skip that leaves something else behind', () => {
    // the kept choice hangs on a light one, and a skip passes the light one over
    const kept = { choice: 'door', changes: 1, replies: [reply('open'), reply('shut')] };
    expect(wrong({ ...talk([say('l'), { choice: 'mood', replies: [reply('a', [kept]), reply('b')] }]), kind: 'main' })).toContain('A choice that is kept cannot hang on a reply that a skip passes over');
  });
  it('a silence that is too long, and Chinese that is none', () => {
    expect(wrong(talk([say('l', 'Yes?', 'tao', { quiet: 9 })]))).toContain('a silence of 9 s');
    expect(wrong(talk([say('l', 'Yes?', 'tao', { han: 'yes' })]))).toContain('holds the Chinese');
  });
  it('outside the box: a line too long, with a name that a talk has, or that nobody could hear', () => {
    const out = (id: string, line: object): LinesData => ({ quest: 'm1', from: '', scenes: [{ id, from: '', lines: [{ id: 'l', who: 'tao', how: 'moving', text: 'Go back inside.', ...line } as never] }] });
    const found = (l: LinesData): string => check([talk([say('l')])], people as People, [], {}, [l]).wrong.join('\n');
    expect(found(out('roof', {}))).toBe('');
    expect(found(out('broken', {}))).toContain('there is a talk with this name');
    expect(found(out('roof', { how: 'thought' }))).toContain('no way to be heard');
    expect(found(out('roof', { text: 'word '.repeat(17) }))).toContain('17 words');
    // and its voice has a caption
    expect(check([], people as People, ['m1/roof.l'], { 'm1/roof.l': 'Go back inside.' }, [out('roof', {})]).wrong).toEqual([]);
  });
  it('a line kept for something that is not there, or that comes before it', () => {
    const line = (id: string, later?: string[]): object => ({ id, who: 'tao', how: 'moving', text: 'Go back inside.', ...(later && { later }) });
    const at = (quest: string, lines: object[]): LinesData => ({ quest, from: '', scenes: [{ id: 'roof', from: '', lines: lines as never[] }] });
    const found = (later: string[]): string => check([talk([say('fit')])], people as People, [], {}, [at('m1', [line('early')]), at('m4', [line('l', later), line('next')]), at('m6', [line('late')])], ['m7/missing']).wrong.join('\n');
    expect(found(['m6/roof.late', 'm4/roof.next', 'm7/missing'])).toBe('');
    expect(found(['m6/roof.lost'])).toContain('m4/roof.l: it is kept for m6/roof.lost, and there is no such');
    for (const to of ['m1/roof.early', 'm1/broken', 'm4/roof.l']) expect(found([to]), to).toContain('does not come later');
  });
  it('a stranger to the cast, two lines of one name, and a condition nobody can read', () => {
    expect(wrong(talk([say('l', 'Yes?', 'nobody')]))).toContain('nobody in story/people.json');
    expect(wrong(talk([say('l'), say('l')]))).toContain('two lines have this name');
    expect(wrong(talk([say('l', 'Yes?', 'tao', { if: { moon: 'full' } })]))).toContain('a condition has exactly one of');
  });
});

describe('the tool', () => {
  it('ends with a fault, so that nothing is built or published', () => {
    const folder = mkdtempSync(join(tmpdir(), 'talks-'));
    try {
      mkdirSync(join(folder, 'story/talks/m1'), { recursive: true });
      mkdirSync(join(folder, 'story/voices/m1'), { recursive: true });
      writeFileSync(join(folder, 'story/people.json'), JSON.stringify(people));
      writeFileSync(join(folder, 'story/talks/m1/roof.json'), JSON.stringify(talk(run(11))));
      writeFileSync(join(folder, 'story/voices/m1/broken.ghost.1.m4a'), '');
      const done = spawnSync(process.execPath, [join(import.meta.dirname, '../../tools/talks.mjs'), '--in', folder], { encoding: 'utf8' });
      expect(done.status).toBe(1);
      for (const why of ['11 lines', 'm1/broken.ghost: this voice has no caption', 'The two must be the same']) expect(done.stderr).toContain(why);
    } finally { rmSync(folder, { recursive: true }); }
  });
});

describe('a voice the game would never find', () => {
  const inFolder = (file: string): string => {
    const folder = mkdtempSync(join(tmpdir(), 'voices-'));
    try {
      for (const d of ['talks/m1', 'voices/m1']) mkdirSync(join(folder, 'story', d), { recursive: true });
      writeFileSync(join(folder, 'story/people.json'), JSON.stringify(people));
      writeFileSync(join(folder, 'story/talks/m1/roof.json'), JSON.stringify({ ...talk([say('fit')]), id: 'm1/roof' }));
      writeFileSync(join(folder, 'story/voices/m1/said.json'), JSON.stringify({ 'm1/roof.fit': 'It won’t fit.' }));
      writeFileSync(join(folder, 'story/voices', file), '');
      const done = spawnSync(process.execPath, [join(import.meta.dirname, '../../tools/talks.mjs'), '--in', folder], { encoding: 'utf8' });
      return done.status ? done.stderr : '';
    } finally { rmSync(folder, { recursive: true }); }
  };
  it('is refused, whatever kind of file it is', () => {
    expect(inFolder('m1/roof.fit.1.m4a')).toBe('');
    for (const file of ['ghost.1.mp3', 'm1/roof.fit.1.WAV', 'm1/roof.fit.m4a', 'm1/roof.fit.1.ogg']) expect(inFolder(file), file).toContain(`story/voices/${file}`);
  });
});

describe('only mentions', () => {
  it('a line that has changed since it was spoken', () => {
    const found = check([talk([say('fit')])], people as People, ['m1/broken.fit'], { 'm1/broken.fit': 'It will never fit.' });
    expect(found.wrong).toEqual([]);
    expect(found.notes.join()).toContain('has changed since it was spoken');
  });
  it('one person who talks too long without an answer', () => {
    expect(check([talk([say('a'), say('b'), say('c'), say('d')])], people as People).notes.join()).toContain('in a row');
  });
});
