// Bosses teach moves: with twelve bosses in the city, with eighteen and with twenty-four. The city's heads are made up here,
// as many as the count asks for, out of those the story has; the missions are the real ones, played to their end.
import { describe, expect, it } from 'vitest';
import { BOOK, faults, School, schoolOf, type Book } from '../../src/moves/school';
import movesPart from '../../src/zone/parts/moves';
import storyPart from '../../src/zone/parts/story';
import { story } from '../../src/zone/book';
import { City, Visit } from '../../src/zone/visit';
import { Box } from '../zone/saves.test';
import { Stage, grant } from '../zone/stage';
import { optionsOf } from '../../src/zone/quest';

/** as if every form had its move: who teaches what has to be right for all of them (which ones have, is in forms.test.ts) */
const ALL = new Set(BOOK.forms.map((f) => f.id));
const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);
/** a city with the twelve of the story and so many heads beside them, every other one or all */
const steps = (m: string) => story().get(m)?.steps.map((s) => s.id) ?? [];
const city = (bosses: number) => { const want = bosses - 12, all = BOOK.forms; return (want === all.length ? all : all.filter((_, i) => i % 2 === 0).slice(0, want)).map((f) => ({ id: f.head, level: f.level, teaches: f.id })); };
const come = (shelf: Box): Visit => new Visit(new City(shelf), shelf);
/** plays that mission from wherever it is to its end, with the first of every choice */
function play(v: Visit, id: string): void {
  const q = story().get(id)!, stage = new Stage(story(), v.file.mine.get(storyPart));
  Object.assign(stage, { quests: v.quests });
  stage.level = Math.max(q.level, grant(v.file.mine.get(storyPart), q.opens));
  stage.tick(); v.quests.start(id);
  for (let n = 0; n < 80 && !v.quests.done(id); n++) {
    const s = v.quests.step(id);
    if (!s) { stage.tick(); continue; }
    stage.act(q, s.goal, s.id, optionsOf(s)[0]?.id);
  }
  expect(v.quests.done(id), id).toBe(true);
}

describe.each([12, 18, 24])('a city with %i bosses', (count) => {
  const heads = city(count);
  it('has that many, and nothing wrong with who teaches what', () => {
    expect(BOOK.lessons.length + heads.length).toBe(count);
    expect(faults(BOOK, heads, steps)).toEqual([]);
  });
  it('teaches one move a boss as he plays it through, and a save brings every one of them back', () => {
    const shelf = new Box(), v = come(shelf), s = schoolOf(v, () => true, ALL), told: string[] = [];
    s.onLearn((e) => told.push(e.move.id));
    for (const level of LEVELS) {
      play(v, `m${level}`);
      for (const h of heads) if (h.level === level) { v.won.heads.push(h.id); s.head(h.id); }
    }
    expect(told).toHaveLength(count);
    expect(new Set(told).size).toBe(count);
    for (const l of BOOK.lessons) expect(s.does(l.id), l.id).toBe(true);
    // every second form there is goes in, and out again
    for (const f of BOOK.forms) {
      const met = heads.some((h) => h.id === f.head);
      if (f.finisher) { expect(s.does(f.id), f.id).toBe(met); continue; }
      expect(s.does(f.id), f.id).toBe(false);
      expect(s.wear(f.of!, f.id), f.id).toBe(met ? null : 'unknown');
      expect([s.does(f.id), s.does(f.of!)], f.id).toEqual([met, !met]);
    }
    v.keep();
    const again = schoolOf(come(shelf), () => true, ALL);
    for (const x of [...BOOK.lessons, ...BOOK.forms]) expect(again.does(x.id), x.id).toBe(s.does(x.id));
    for (const l of BOOK.lessons) expect(again.wear(l.id, null), l.id).toBeNull();
    for (const l of BOOK.lessons) expect(again.does(l.id), l.id).toBe(true);
  }, 30_000);
});

describe('a lesson', () => {
  const fresh = () => new School(movesPart.fresh());
  it('comes when its boss falls, once, and before that he cannot do it', () => {
    const v = come(new Box()), s = schoolOf(v, () => true), at: string[] = [];
    v.quests.onEvent((e) => { if (e.type === 'step') at.push(`${e.step.id}:${s.does('slide')}`); });
    play(v, 'm1'); expect(s.does('slide')).toBe(false);
    play(v, 'm2');
    // the step after the Rail King already has it, and the fight with him has not
    expect(at.filter((x) => /^(king|bag):/.test(x))).toEqual(['king:false', 'bag:true']);
    expect([s.step('m2', 'king'), s.teach('slide')]).toEqual([null, null]);
    expect(v.file.hero.get(movesPart).learned).toEqual(['slide']);
  });
  it('is there for the fights with Zhen: four in M6, seven at the gate of M10, eleven at the door of M16, twelve in M18', () => {
    const s = fresh(), n = () => BOOK.lessons.filter((l) => s.does(l.id)).length, at: Record<string, number> = {};
    for (const level of LEVELS) for (const x of steps(`m${level}`)) { if (['m6', 'm10', 'm16', 'm18'].includes(`m${level}`)) at[`m${level}/${x}`] = n(); s.step(`m${level}`, x); }
    const last = (m: string) => Math.max(...Object.entries(at).filter(([k]) => k.startsWith(`${m}/`)).map(([, v]) => v));
    expect([last('m6'), at['m10/lo'], last('m10'), at['m16/door'], last('m18')]).toEqual([4, 6, 7, 11, 12]);
  });
  it('that is needed to win its own fight can be had in the middle of it', () => {
    const s = fresh(), told: string[] = [];
    s.onLearn((e) => told.push(e.move.id));
    s.teach('false-cut'); s.step('m9', 'himself');
    expect([s.does('false-cut'), told]).toEqual([true, ['false-cut']]);
  });
  it('is not lost by a save from before there were lessons in it', () => {
    const shelf = new Box(), v = come(shelf);
    play(v, 'm1'); play(v, 'm2'); play(v, 'm3'); v.won.heads.push('luk');
    v.keep();
    const s = schoolOf(come(shelf), () => true, ALL);
    expect(['slide', 'stop', 'yoke', 'listen'].map((x) => s.does(x))).toEqual([true, true, true, false]);
  });
  it('is swapped only where he is safe, and a second form waits for the lesson it belongs to', () => {
    let safe = false;
    const s = new School(movesPart.fresh(), () => safe);
    s.head('yiu'); safe = true;
    expect([s.knows('sink'), s.does('sink'), s.wear('stop', 'sink')]).toEqual([true, false, 'unknown']);
    s.step('m3', 'one-step'); safe = false;
    expect(s.wear('stop', 'sink')).toBe('unsafe'); expect(s.does('stop')).toBe(true);
    safe = true;
    expect(s.wear('stop', 'sink')).toBeNull(); expect([s.does('sink'), s.does('stop')]).toEqual([true, false]);
    expect(s.wear('stop', 'yoke')).toBe('unknown');
  });
  it('shows its button once in his life', () => {
    const save = movesPart.fresh(), s = new School(save);
    expect(s.shows('wrap')).toBe(true); s.shown('wrap'); expect(s.shows('wrap')).toBe(false);
    expect(new School(movesPart.read(JSON.parse(JSON.stringify(save)))).shows('wrap')).toBe(false);
  });
  it('that this build does not know is kept, and does nothing', () => {
    const s = new School(movesPart.read({ learned: ['slide', 'fly'], worn: { slide: 'fly' }, shown: 7 }));
    expect([s.knows('fly'), s.does('fly'), s.does('slide'), s.save.learned.includes('fly')]).toEqual([false, false, true, true]);
  });
});

describe('what the check is for', () => {
  const broken = (change: (b: { lessons: Book['lessons'][number][]; forms: Book['forms'][number][] }) => void) => { const b = structuredClone(BOOK) as Parameters<typeof change>[0]; change(b); return faults(b, []).join('; '); };
  it('a head who teaches nothing, or something his share does not say, or at another level', () => {
    expect(faults(BOOK, [{ id: 'nobody', level: 4 }]).join()).toMatch(/teaches nothing/);
    expect(faults(BOOK, [{ id: 'luk', level: 2, teaches: 'rise' }]).join()).toMatch(/his share says "rise"/);
    expect(faults(BOOK, [{ id: 'luk', level: 9 }]).join()).toMatch(/level 9/);
  });
  it('a lesson at a step its mission has not got', () => {
    const b = structuredClone(BOOK) as { lessons: Book['lessons'][number][]; forms: Book['forms'][number][] };
    b.lessons[5] = { ...b.lessons[5], beat: '?' };
    expect(faults(b, [], steps).join()).toMatch(/"false-cut" comes at the step "\?" of m9/);
  });
  it('a move taught twice, a form of nothing, a form before its lesson, two forms for one place', () => {
    expect(broken((b) => { b.forms[1] = { ...b.forms[1], id: 'yoke' }; })).toMatch(/"yoke" is taught twice/);
    expect(broken((b) => { b.forms[2] = { ...b.forms[2], of: 'fly' }; })).toMatch(/which nobody teaches/);
    expect(broken((b) => { b.forms[2] = { ...b.forms[2], level: 1 }; })).toMatch(/before "stop"/);
    expect(broken((b) => { b.forms[3] = { ...b.forms[3], of: 'stop' }; })).toMatch(/two second forms/);
  });
});
