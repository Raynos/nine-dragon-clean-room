// The board between the game's systems and the screen: many write, nobody writes over another, and the tracker follows the right quest.
import { describe, expect, it } from 'vitest';
import { asTask, followed, leads, tracked } from '../../src/mmo/hud/quests';
import { glyph } from '../../src/mmo/hud/signs';
import { Mmo, type Mark, type Quest } from '../../src/mmo/state';

const at = { x: 0, y: 0, z: 0 }, mark = (id: string, kind: Mark['kind'] = 'shop'): Mark => ({ id, kind, at });
const quest = (id: string, state: Quest['state'], from?: string): Quest => ({ id, name: id, kind: 'side', state, lines: [{ text: 'Find it', have: 0, of: 3 }], ...(from ? { from } : {}) });

describe('the board', () => {
  it('keeps the pins of each system by its own name', () => {
    const mmo = new Mmo(); mmo.marks = [mark('camp', 'camp')]; mmo.pin('shops', [mark('a'), mark('b')]); mmo.pin('food', [mark('c', 'food')]); expect(mmo.pins.map((m) => m.id)).toEqual(['camp', 'a', 'b', 'c']);
    mmo.pin('shops', [mark('b')]); expect(mmo.pins.map((m) => m.id)).toEqual(['camp', 'b', 'c']); mmo.pin('shops', []); mmo.pin('food', []); expect(mmo.pins.map((m) => m.id)).toEqual(['camp']);
  });
  it('follows what he has chosen as long as it is open, then what is ready, then what runs', () => {
    const mmo = new Mmo(); expect(followed(mmo)).toBeNull(); mmo.log('side', [quest('new', 'new'), quest('run', 'running'), quest('back', 'ready', 'Mrs Ho')]); expect(followed(mmo)?.id).toBe('back');
    mmo.followed = 'run'; expect(followed(mmo)?.id).toBe('run'); mmo.log('side', [quest('run', 'done')]); expect(followed(mmo)).toBeNull();
  });
  it('has the main quest first until he chooses another one, whoever wrote it and however late', () => {
    const mmo = new Mmo(), ids = (): string[] => tracked(mmo).map((q) => q.id); mmo.log('red-door', [quest('run', 'running'), quest('back', 'ready')]); mmo.log('city', [{ ...quest('m1', 'running'), kind: 'main' }]);
    expect(ids()).toEqual(['m1', 'back']); expect(followed(mmo)?.id).toBe('m1'); expect(asTask(tracked(mmo)[0]!).kind).toBe('main'); mmo.followed = 'run'; expect(ids()).toEqual(['run', 'm1']); expect(followed(mmo)?.id).toBe('run'); mmo.log('city', []); expect(ids()).toEqual(['run']);
  });
  it('has it first again while it is played or where it goes on, and beside a story that rests', () => {
    const mmo = new Mmo(), ids = (): string[] => tracked(mmo).map((q) => q.id); mmo.log('city', [{ ...quest('m1', 'running'), kind: 'main' }, quest('run', 'running')]); mmo.followed = 'run'; expect(ids()).toEqual(['run', 'm1']);
    mmo.leads = true; expect(ids()).toEqual(['m1', 'run']); expect(followed(mmo)?.id).toBe('m1'); mmo.leads = false; expect(followed(mmo)?.id).toBe('run');
    mmo.log('city', [{ ...quest('m1', 'running'), kind: 'main' }, { ...quest('run', 'running'), rests: true }]); expect(ids()).toEqual(['m1', 'run']);
    const by = (x: number, was: boolean, y = 0): boolean => leads(at, { x, y, z: 0 }, was); expect([by(9, false), by(12, false), by(12, true), by(17, true), by(2, false, 4), leads(null, at, true)]).toEqual([true, false, true, false, false, false]);
  });
  it('leads him to the contract he chose to track, and to the main quest again when he chooses that', () => {
    const mmo = new Mmo(), ids = (): string[] => tracked(mmo).map((q) => q.id), job = { id: 'doors', kind: 'contract' as const, name: 'Forty broken doors', lines: [{ text: 'Beat them' }], at };
    mmo.log('city', [{ ...quest('m1', 'running'), kind: 'main' }, quest('run', 'running')]); mmo.tasks = [job]; expect(ids()).toEqual(['m1', 'run']); mmo.job = 'doors'; expect(ids()).toEqual(['doors', 'm1']); expect(followed(mmo)?.id).toBe('doors');
    mmo.job = null; expect(followed(mmo)?.id).toBe('m1'); mmo.job = 'doors'; mmo.tasks = []; expect(ids()).toEqual(['m1', 'run']);
    // Neither a vacant second line nor an empty street selects a job.
    mmo.chooseJob(null); mmo.log('city', [{ ...quest('m1', 'running'), kind: 'main' }]); mmo.tasks = [job]; expect(ids()).toEqual(['m1']); expect(followed(mmo)?.id).toBe('m1');
    mmo.chooseJob('doors'); expect(ids()).toEqual(['doors', 'm1']);
    mmo.tasks = [{ ...job, id: 'board' }]; expect(ids()).toEqual(['m1']);
    mmo.chooseJob('board'); expect(ids()).toEqual(['m1']);
    mmo.chooseJob(null); mmo.log('city', []); mmo.tasks = [job]; expect(ids()).toEqual([]);
    mmo.log('street', [{ ...job, state: 'new' }]); mmo.followed = job.id; expect(followed(mmo)).toBeNull();
    mmo.chooseJob('doors'); expect(ids()).toEqual(['doors']);
  });
  it('shows him the way to a story he can begin, if he asks for it and its place is known; nobody else does', () => {
    const mmo = new Mmo(), ids = (): string[] => tracked(mmo).map((q) => q.id), main: Quest = { ...quest('m1', 'running'), kind: 'main' }; mmo.log('city', [main]); mmo.log('later', [quest('hour', 'new')]); expect(ids()).toEqual(['m1']); mmo.followed = 'hour'; expect(ids()).toEqual(['m1']);
    mmo.log('later', [{ ...quest('hour', 'new'), at }, { ...quest('odds', 'new'), at }]); expect(ids()).toEqual(['hour', 'm1']); expect(followed(mmo)?.at).toBe(at); mmo.followed = null; expect(ids()).toEqual(['m1']);
  });
  it('says where to go back to when all is done', () => { expect(asTask(quest('back', 'ready', 'Mrs Ho')).lines).toEqual([{ text: 'Go back to Mrs Ho' }]); expect(asTask(quest('run', 'running')).lines[0].of).toBe(3); });
  it('has the right sign for somebody with work', () => {
    const giver = (q: Mark['quest']): Mark => ({ ...mark('g', 'giver'), quest: q }); expect([glyph(giver('new')), glyph(giver('running')), glyph(giver('ready')), glyph(giver('done')), glyph(mark('s'))]).toEqual(['!', '?', '?', null, null]);
  });
});
