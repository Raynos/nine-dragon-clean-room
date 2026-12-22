import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { CARD, clashes, missing, refused, STEPS, type Share } from '../../src/zone/share';
import { known, WHOLE } from './whole-share';

const s = (change: Partial<Share>): Share => ({ ...WHOLE, ...change });

it('a whole share passes', () => { expect(refused(WHOLE, known)).toEqual([]); });
it('a share that claims nothing yet passes, and says all it lacks', () => {
  const bare: Share = { id: 'bare', name: 'Bare', levels: [1, 3], done: [] };
  expect(refused(bare, known)).toEqual([]);
  for (const step of STEPS) expect(missing(bare, known)[step].length, `step ${step}`).toBeGreaterThan(0);
});
it('a half-filled share is refused, with reasons', () => {
  const half = s({ camps: WHOLE.camps!.slice(0, 2), rooms: WHOLE.rooms!.slice(0, 20), head: undefined, climb: undefined });
  const why = refused(half, known);
  expect(why).toContain('test-yard: step b is not done. camps: 2, and it needs 3 to 4');
  expect(why).toContain("test-yard: step b is not done. camps that take something out of the head's fight: 2, and it needs 3");
  expect(why).toContain('test-yard: step c is not done. it has no head');
  expect(why).toContain('test-yard: step e is not done. finished rooms: 20, and it needs 40 or more');
  expect(why).toContain('test-yard: step f is not done. no hidden climb with a view and a prize');
  expect(refused({ ...half, done: ['a', 'd', 'g'] }, known), 'the steps it does not claim may wait').toEqual([]);
});
it('every piece is missed when it is gone', () => {
  for (const key of ['card', 'camps', 'head', 'sides', 'jobs', 'trouble', 'rooms', 'people', 'climb', 'ways', 'finds', 'dressed'] as const) expect(refused(s({ [key]: undefined }), known).length, key).toBeGreaterThan(0);
  for (const line of Object.keys(CARD)) expect(refused(s({ card: { ...WHOLE.card, [line]: undefined } }), known).length, line).toBe(1);
});

describe('one mistake is one reason', () => {
  const camp = (n: number, change: object): Partial<Share> => ({ camps: WHOLE.camps!.map((c, i) => (i === n ? { ...c, ...change } : c)) });
  it.each<[string, Partial<Share>, RegExp]>([
    ['a camp above its level', camp(0, { level: 5 }), /level 5, and the share is 1 to 3/],
    ['a camp that changes nothing', camp(0, { after: '' }), /seen to be different/],
    ['a camp held by the wrong people', camp(2, { foes: { cleaver: 2 } }), /held by guards/],
    ['a foe nobody has made', camp(1, { foes: { cleaver: 1, ghost: 1, docker: 1, tollgun: 1 } }), /no foe "ghost"/],
    ['a foe met too early', camp(2, { foes: { baton: 2, loader: 1 } }), /loader is not met at level 2/],
    ['five kinds in one fight', camp(1, { foes: { cleaver: 1, tollgun: 1, docker: 1, runner: 1, baton: 1 } }), /4 is the most/],
    ['a head with two parts', { head: { ...WHOLE.head!, parts: ['a', 'b'] } }, /2 parts/],
    ['a climb that kills', { climb: { ...WHOLE.climb!, drop: 31 } }, /falls 31 m/],
    ['a quick way down with nothing to catch him', { ways: { ...WHOLE.ways!, down: [{ id: 'steps' }, { id: 'jump' }] } }, /no way down is quick/],
    ['a job that is not written', { jobs: ['test-carry', 'gone'] }, /no quest "gone"/],
    ['a job in place of a story', { sides: ['test-carry'], jobs: ['test-carry', 'test-chase'] }, /is a job, not a side/],
    ['nothing but fights', { sides: [], jobs: ['test-chase', 'test-chase'] }, /no fighting: 0/],
    ['the same room twice', { rooms: [...WHOLE.rooms!.slice(1), WHOLE.rooms![1]] }, /two of them are the same/],
    ['somebody with no evening', { people: [...WHOLE.people!.slice(1), { id: 'x', home: 'h', work: 'w', evening: '' }] }, /evening place/],
    ['a street left bare', { dressed: { streets: [], of: ['yard-lane'] } }, /not dressed: yard-lane/],
  ])('%s', (_, change, why) => { expect(refused(s(change), known).join('\n')).toMatch(why); });
  it('home has no head and no camps, and needs none', () => {
    const home = s({ home: true, camps: [], head: undefined, wanderers: [] });
    expect(refused(home, known)).toEqual([]);
    expect(refused(s({ home: true }), known).join()).toMatch(/it is home/);
    expect(clashes([home, { ...home, id: 'other', sides: [], jobs: [], rooms: [], finds: [], card: {} }]).join()).toMatch(/only one share is home/);
  });
});

describe('between shares', () => {
  const other = (change: Partial<Share>): Share => ({ id: 'other', name: 'Other', levels: [1, 3], done: [], ...change });
  it('two may match on two lines of the card, not on three', () => {
    const { shape, way, light } = WHOLE.card!;
    expect(clashes([WHOLE, other({ card: { shape, way } })])).toEqual([]);
    expect(clashes([WHOLE, other({ card: { shape, way, light: { word: light!.word.toUpperCase(), more: 'Else.' } } })])).toEqual(['test-yard and other are too alike: the same shape, way, light. Two lines of the card is the most']);
  });
  it('neighbours share half their foes at most', () => {
    const wanderers: Share['wanderers'] = [{ id: 'w', at: 'x', level: 1, foes: { cleaver: 1, runner: 1, docker: 1 } }, { id: 'v', at: 'x', level: 3, foes: { shield: 1, rifle: 1 } }];
    expect(clashes([WHOLE, other({ wanderers })])).toEqual([]);
    expect(clashes([WHOLE, other({ wanderers, near: ['test-yard'] })]).join()).toMatch(/share 3 kinds/);
  });
  it('nothing belongs to two of them', () => { expect(clashes([WHOLE, other({ finds: ['yard-find-1'] })])).toEqual(['"yard-find-1" is in test-yard and in other']); });
});

describe('the tool', () => {
  const work = mkdtempSync(join(tmpdir(), 'shares-')), root = resolve(import.meta.dirname, '../..');
  afterAll(() => rmSync(work, { recursive: true }));
  const run = (share: Share) => {
    mkdirSync(join(work, 'districts/test-yard'), { recursive: true }); mkdirSync(join(work, 'story/quests'), { recursive: true });
    cpSync(join(root, 'story/planned.json'), join(work, 'story/planned.json'));
    for (const q of known.quests) writeFileSync(join(work, `story/quests/${q.id}.json`), JSON.stringify(q));
    writeFileSync(join(work, 'districts/test-yard/share.json'), JSON.stringify(share));
    return spawnSync(process.execPath, [join(root, 'tools/shares.mjs'), '--in', work], { encoding: 'utf8' });
  };
  it('forty rooms that nobody drew are no rooms', () => {
    const { status, stderr } = run(WHOLE), why = stderr.trim().split('\n').slice(1);
    expect(status).toBe(1); expect(why.length).toBe(40);
    expect(why.every((w) => /step e is not done\. room "yard-room-\d+" has no sheet that passes/.test(w))).toBe(true);
    // (one is missing out of forty)
    expect(refused(WHOLE, { ...known, rooms: known.rooms.slice(1) })).toEqual(['test-yard: step e is not done. room "yard-room-1" has no sheet that passes']);
  });
  it('lets one through that claims the rest, and ends badly on a half one', () => {
    const good = run(s({ done: ['a', 'b', 'c', 'd', 'f', 'g'] }));
    expect(good.stderr).toBe(''); expect(good.status).toBe(0);
    const bad = run(s({ rooms: [] }));
    expect(bad.status).toBe(1); expect(bad.stderr).toMatch(/finished rooms: 0, and it needs 40/);
  });
  it('finds nothing wrong in the city as it is written', () => {
    const now = spawnSync(process.execPath, [join(root, 'tools/shares.mjs')], { encoding: 'utf8' });
    expect(now.stderr).toBe(''); expect(now.status).toBe(0);
  });
});
