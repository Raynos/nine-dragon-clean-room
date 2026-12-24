import { describe, expect, it } from 'vitest';
import { Book, story, storyFiles } from '../../src/zone/book';
import { faults } from '../../src/zone/faults';
import { foeLevel, type Quest } from '../../src/zone/quest';
import { newStory, readStory } from '../../src/zone/quests';
import { SHUTTER } from './shutter';
import { endings, Stage } from './stage';

const reload = (book: Book, s: Stage): Stage => new Stage(book, readStory(JSON.parse(JSON.stringify(s.quests.save)), book));
const book = new Book([SHUTTER]);

describe('a side story that turns on a choice', () => {
  it('plays to both endings, with other steps and another street, the same after a reload', () => {
    const [nail, leave] = endings(book, SHUTTER);
    expect(nail.steps).toEqual(['hear', 'climb', 'say', 'hammer', 'later']);
    expect(leave.steps).toEqual(['hear', 'climb', 'say', 'listen', 'later']);
    expect(nail.stage.street()).toEqual({ yard: ['quiet', 'shutter-nailed'] });
    expect(leave.stage.street()).toEqual({ yard: ['shutter-loose', 'widow-at-window'] });
    for (const e of [nail, leave]) {
      const again = reload(book, e.stage);
      expect(again.streets.at('yard')).toEqual(e.stage.streets.at('yard'));
      expect(again.quests.done('test-shutter')).toBe(true);
      expect(again.quests.start('test-shutter'), 'it is played once').toBe(false);
    }
  });
  it('goes on from any step after a reload, with the same things in his hands', () => {
    const s = new Stage(book); s.level = 2; s.tick(); s.quests.start('test-shutter');
    for (let n = 0; n < 5; n++) {
      const r = reload(book, s), step = s.quests.step('test-shutter')!;
      expect(r.quests.step('test-shutter')).toBe(step);
      expect(r.quests.save).toEqual(s.quests.save);
      if (step.waits) s.quests.raise('a-week-on');
      s.act(SHUTTER, step.goal, step.id, 'nail');
    }
    expect(s.quests.done('test-shutter')).toBe(true);
    expect(s.quests.save.carry).toEqual([]);
  });
  it('sleeps between its stages, and nothing is asked of him meanwhile', () => {
    const s = new Stage(book); s.level = 2; s.tick(); s.quests.start('test-shutter');
    for (const st of SHUTTER.steps.slice(0, 4)) s.act(SHUTTER, st.goal, st.id, 'nail');
    expect(s.quests.step('test-shutter')!.id).toBe('later');
    expect(s.quests.live()).toEqual([]);
    expect(s.quests.did('test-shutter', 'later')).toBe(false);
    s.quests.raise('a-week-on');
    expect(s.quests.did('test-shutter', 'later')).toBe(true);
  });
  it('keeps a choice once it is made, and takes no answer that was not offered', () => {
    const s = new Stage(book); s.level = 2; s.tick(); s.quests.start('test-shutter');
    expect(s.quests.choose('test-shutter', 'say', 'nail'), 'not its turn yet').toBe(false);
    s.act(SHUTTER, SHUTTER.steps[0].goal, 'hear'); s.act(SHUTTER, SHUTTER.steps[1].goal, 'climb');
    expect(s.quests.did('test-shutter', 'say'), 'a choice is not passed by saying it is done').toBe(false);
    expect(s.quests.choose('test-shutter', 'say', 'burn')).toBe(false);
    expect(s.quests.choose('test-shutter', 'say', 'leave')).toBe(true);
    expect(s.quests.choose('test-shutter', 'say', 'nail')).toBe(false);
  });
});

describe('its last moment', () => {
  const dark = (s: Stage): void => { s.quests.raise('dark'); s.tick(); };
  it('goes by for one who never came', () => {
    const s = new Stage(book); s.level = 2; dark(s);
    expect(s.quests.offers()).toEqual([]);
    expect(s.streets.at('yard')).toEqual(['shutter-gone']);
  });
  it('waits while he stands there undecided, then closes behind him', () => {
    const s = new Stage(book); s.level = 2; s.tick(); s.quests.start('test-shutter');
    s.act(SHUTTER, SHUTTER.steps[0].goal, 'hear');
    s.at = 'yard'; dark(s);
    expect(s.quests.on('test-shutter')).toBe(true);
    expect(s.quests.save.carry).toEqual(['lamp']);
    s.at = 'nowhere'; s.tick();
    expect(s.quests.late('test-shutter')).toBe(true);
    expect(s.quests.save.carry).toEqual([]);
    expect(s.street().yard).toEqual(['shutter-gone']);
    expect(reload(book, s).street().yard).toEqual(['shutter-gone']);
  });
  it('does not touch one who has chosen: he may finish', () => {
    const s = new Stage(book); s.level = 2; s.tick(); s.quests.start('test-shutter');
    for (const st of SHUTTER.steps.slice(0, 3)) s.act(SHUTTER, st.goal, st.id, 'leave');
    s.at = 'nowhere'; dark(s); s.tick(5);
    expect(s.quests.step('test-shutter')!.id).toBe('listen');
  });
});

it('a street changes behind his back, unless the look says at once', () => {
  const s = new Stage(book); s.level = 2; s.tick(); s.quests.start('test-shutter');
  for (const st of SHUTTER.steps.slice(0, 2)) s.act(SHUTTER, st.goal, st.id);
  s.at = 'yard'; s.quests.choose('test-shutter', 'say', 'leave'); s.tick();
  expect(s.streets.at('yard')).toEqual(['shutter-loose']);
  s.at = 'nowhere'; s.tick();
  expect(s.streets.at('yard')).toEqual(['shutter-loose', 'widow-at-window']);
  const now: Quest = { ...SHUTTER, street: SHUTTER.street!.map((p) => ({ ...p, looks: p.looks.map((l) => ({ ...l, now: true })) })) };
  const b = new Book([now]), t = new Stage(b); t.level = 2; t.tick(); t.quests.start(now.id);
  for (const st of now.steps.slice(0, 2)) t.act(now, st.goal, st.id);
  t.at = 'yard'; t.quests.choose(now.id, 'say', 'leave'); t.tick();
  expect(t.streets.at('yard')).toEqual(['shutter-loose', 'widow-at-window']);
});

it('a step put in, taken out or renamed under a save loses nobody', () => {
  const s = new Stage(book); s.level = 2; s.tick(); s.quests.start('test-shutter');
  s.act(SHUTTER, SHUTTER.steps[0].goal, 'hear');
  const kept = JSON.parse(JSON.stringify(s.quests.save));
  const more = new Book([{ ...SHUTTER, steps: [{ id: 'new', text: 'New', goal: { do: 'go', at: 'x' } }, ...SHUTTER.steps] }]);
  expect(readStory(kept, more).on).toEqual({ 'test-shutter': 'climb' });
  const less = new Book([{ ...SHUTTER, steps: SHUTTER.steps.filter((x) => x.id !== 'climb') }]);
  expect(readStory(kept, less).on).toEqual({ 'test-shutter': 'say' });
  expect(readStory(kept, new Book([])), 'a quest whose file is away').toEqual(kept);
  expect(readStory('nonsense', book)).toEqual(newStory());
  expect(readStory({ on: [1], over: [null, { id: 4 }], past: { a: 3 }, flags: 'x' }, book)).toEqual({ ...newStory(), past: { a: [] } });
});

it('mission foes rise with the hero and never fall under the mission', () => {
  expect(foeLevel({ ...SHUTTER, level: 5 }, 3)).toBe(5);
  expect(foeLevel({ ...SHUTTER, level: 5 }, 9)).toBe(9);
});

describe('the book refuses a quest with a mistake in it', () => {
  const of = (change: object): string[] => faults(new Book([{ ...SHUTTER, ...change } as Quest], ['m99']));
  const step = (n: number, change: object): object => ({ steps: SHUTTER.steps.map((s, i) => (i === n ? { ...s, ...change } : s)) });
  it('passes an honest one', () => { expect(of({})).toEqual([]); expect(of({ opens: { done: 'm99' } })).toEqual([]); });
  const broken: [string, object, RegExp][] = [
    ['waits for a quest nobody has heard of', { opens: { done: 'm98' } }, /no quest "m98"/],
    ['asks for a step that is not there', { until: { past: ['test-shutter', 'gone'] } }, /no step "gone"/],
    ['asks for an answer nobody can give', step(3, { only: { chose: ['test-shutter', 'say', 'burn'] } }), /no option "burn"/],
    ['asks about a choice that comes later', step(1, { only: { chose: ['test-shutter', 'say', 'nail'] } }), /comes later/],
    ['has a goal the game cannot judge', step(1, { goal: { do: 'dance' } }), /no goal "dance"/],
    ['leaves out where to go', step(1, { goal: { do: 'go' } }), /needs "at"/],
    ['offers one answer', step(2, { goal: { do: 'choose', at: 'ledge', options: [{ id: 'nail', text: 'Nail' }] } }), /two options/],
    ['turns on nothing', { steps: SHUTTER.steps.slice(0, 2), street: [] }, /turns on a choice/],
    ['chooses, and the street does not care', { street: [] }, /changes nothing in the street/],
    ['never says when it is too late', { until: undefined }, /too late/],
    ['waits for itself', { opens: { done: 'test-shutter' } }, /waits for itself/],
    ['has a condition with a slip in it', { opens: { dnoe: 'm99' } }, /exactly one of/],
    ['has two steps with one name', step(1, { id: 'hear' }), /two steps/],
  ];
  it.each(broken)('one that %s', (_, change, why) => { expect(of(change).join('\n')).toMatch(why); });
});

describe('the story that is written so far', () => {
  const real = story();
  it('has no mistakes, and each file is named after its quest', () => {
    expect(faults(real)).toEqual([]);
    for (const [file, q] of storyFiles()) expect(q.id).toBe(file);
  });
  it.each(real.quests.filter((q) => q.kind === 'side').map((q) => [q.name, q] as const))('%s has endings that leave different streets, kept through a reload', (_, q) => {
    const all = endings(real, q), streets = all.map((e) => JSON.stringify(e.stage.street()));
    expect(all.length).toBeGreaterThan(1);
    expect(new Set(streets).size).toBe(streets.length);
    all.forEach((e, n) => expect(JSON.stringify(reload(real, e.stage).street())).toBe(streets[n]));
  });
});

describe('a story whose mission is not played in the city yet', () => {
  it('opens at that mission\'s level, all of them for somebody of level 20, and none is ever too late; those that need no mission at their own', () => {
    const real = story(), s = new Stage(real); s.quests.elsewhere = (id) => /^m\d+$/.test(id); const sides = real.quests.filter((q) => q.kind === 'side');
    s.level = 20; s.tick(); expect(sides.filter((q) => !s.quests.open(q)).map((q) => q.id)).toEqual([]);
    s.level = 1; s.tick(); expect(sides.filter((q) => s.quests.open(q)).map((q) => q.id)).toEqual(['seven-doors', 'the-goddess-wants-duck', 'the-long-hour', 'the-man-in-the-tank', 'the-odds']); expect(Object.keys(s.quests.save.on)).toEqual(['m1']);
    s.level = 3; s.tick(); expect(s.quests.offers().map((q) => q.id)).toContain('the-man-in-the-tank');
  });
  /** (every part has been built, or soon will be: here that one isn't yet) */ const unbuilt = (q: Quest, id: string): void => { Object.assign(q.steps.find((x) => x.id === id)!, { unbuilt: true }); };
  it('goes on with a part that waited for such a mission at its level, and rests before one that nobody has built, however far he is', () => {
    const s = new Stage(story()), { quests } = s, ID = 'the-man-in-the-tank'; unbuilt(quests.book.get(ID)!, 'register'); quests.elsewhere = (id) => /^m\d+$/.test(id); quests.whole = false; s.level = 3; s.tick(); expect(quests.start(ID)).toBe(true);
    const plays = (): string[] => { const out: string[] = []; for (let l = quests.live().find((x) => x.quest.id === ID); l && out.length < 9; l = quests.live().find((x) => x.quest.id === ID)) { out.push(l.step.id); s.act(l.quest, l.step.goal, l.step.id); } return out; };
    expect(plays()).toEqual(['kettle', 'tank', 'page']); expect(quests.step(ID)?.id).toBe('line'); s.level = 7; s.tick(); expect(plays()).toEqual(['line', 'kam']); s.level = 20; s.tick(); expect(plays()).toEqual([]); expect(quests.step(ID)?.id).toBe('register');
  });
  it('is not taken from him as too late while it rests before a part that nobody has built', () => {
    const s = new Stage(story()), { quests } = s, ID = 'the-wall'; unbuilt(quests.book.get(ID)!, 'ming'); quests.whole = false; quests.save.over.push({ id: 'm7', how: 'done' }); s.level = 9; s.tick(); expect(quests.start(ID)).toBe(true); quests.save.on[ID] = 'ming';
    quests.save.over.push({ id: 'm9', how: 'done' }); s.at = 'nowhere'; s.tick(); expect(quests.late(ID)).toBe(false); expect(quests.live().map((l) => l.quest.id)).not.toContain(ID); quests.whole = true; s.tick(); expect(quests.late(ID)).toBe(true);
  });
  it('waits for the mission itself once that is played in the city', () => {
    const real = story(), s = new Stage(real), q = real.get('one-bed-two-men')!; s.level = 20; s.tick(); expect(s.quests.open(q)).toBe(false);
  });
});
