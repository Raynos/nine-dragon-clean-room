import { describe, expect, it } from 'vitest';
import lessonList from '../../story/lessons.json';
import { AGAIN, FIRST, okName, PadReader, type PadLike } from '../../src/menu/pad';
import { gearPage } from '../../src/menu/pages/gear';
import { lessons } from '../../src/menu/pages/lessons';
import { logPage } from '../../src/menu/pages/log';
import { pause } from '../../src/menu/pages/pause';
import { scenesPage } from '../../src/menu/pages/scenes';
import { title } from '../../src/menu/pages/title';
import { isLive, type Page, type Row } from '../../src/menu/data';
import { EASE, type EaseId } from '../../src/combat/ease';
import { SAYS } from '../../src/menu/pages/ease';
import { holdEase } from '../../src/zone/ease';
import easePart from '../../src/zone/parts/ease';
import { hasFilm } from '../../src/menu/watch';
import { forget, lastSlot, peek, playing, slots } from '../../src/menu/slots';
import { Director } from '../../src/foes/director';
import { newGear } from '../../src/game/items';
import type { Shelf } from '../../src/zone/saves';
import { City, Visit } from '../../src/zone/visit';
import { sample } from '../../pages/menus/sample';
import { NOTHING } from '../../src/talk/talk';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } }; };
const named = (p: Page): string[] => p.rows().filter(isLive).map((r) => ('go' in r ? r.go : 'act' in r ? r.act : 'slide' in r ? r.slide : 'pick' in r ? r.pick : r.key));
const words = (p: Page): string => p.rows().map((r: Row) => Object.values(r).filter((x) => typeof x === 'string').join(' ')).join('\n');

describe('a gamepad in a menu', () => {
  const pad = (down: number[] = [], axes = [0, 0]): PadLike[] => [{ buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i) })), axes }];
  it('says a press once, and a held direction again and again', () => {
    const r = new PadReader();
    r.read(pad(), 0);
    expect(r.read(pad([13]), 1)).toEqual(['down']);
    expect(r.read(pad([13]), 1 + FIRST / 2)).toEqual([]);
    expect(r.read(pad([13]), 1.01 + FIRST)).toEqual(['down']);
    expect(r.read(pad([13]), 1.02 + FIRST + AGAIN)).toEqual(['down']);
    r.read(pad(), 3);
    expect(r.read(pad([0]), 4)).toEqual(['ok']);
    expect(r.read(pad([0]), 9)).toEqual([]);
  });
  it('does not take what was held before the menu came', () => {
    const r = new PadReader();
    expect(r.read(pad([0]), 0)).toEqual([]);
    expect(r.read(pad([0]), 5)).toEqual([]);
    expect(r.ok).toBe(false);
    r.read(pad(), 6);
    expect(r.read(pad([0]), 7)).toEqual(['ok']);
  });
  it('reads the stick one way at a time, and not when it trembles', () => {
    const r = new PadReader();
    r.read(pad(), 0);
    expect(r.read(pad([], [0.2, 0.4]), 1)).toEqual([]);
    expect(r.read(pad([], [0.3, 0.9]), 1.1)).toEqual(['down']);
    expect(r.read(pad([], [0.3, 0.45]), 1.2)).toEqual([]);
    expect(r.read(pad([], [0, 0]), 1.3)).toEqual([]);
    expect(r.read(pad([], [-0.9, 0]), 1.4)).toEqual(['left']);
  });
});

describe('three saves', () => {
  it('begins with none, goes on with the last one played, and forgets only the one it is told to', () => {
    const s = shelf(), does = { shelf: s, play: () => {} };
    expect(named(title(does))).toEqual(['New game', 'Settings', 'Credits']);
    sample(s);
    new Visit(new City(s), s, '2').keep();
    playing(s, '2');
    expect(named(title(does))).toEqual(['Continue', 'New game', 'Saves', 'Settings', 'Credits']);
    expect(lastSlot(s)?.slot).toBe('2');
    expect(slots(s).map((x) => x.empty)).toEqual([false, false, true]);
    forget(s, '2');
    expect(peek(s, '2').empty).toBe(true);
    expect(peek(s, '1').level).toBe(4);
    expect(lastSlot(s)?.slot).toBe('1');
  });
});

describe('easy, normal, hard', () => {
  const open = (p: Page, name: string): Page => { const r = p.rows().find((x) => 'go' in x && x.go === name); if (!r || !('go' in r)) throw new Error(`no "${name}"`); return r.open(); };
  const choose = (p: Page, id: EaseId): void => { const r = p.rows().find((x) => 'pick' in x); if (!r || !('pick' in r)) throw new Error('no choice'); r.set(id); };
  const paused = (visit: Visit): Page => pause({ visit, resume: () => {}, leave: () => {}, watch: () => {}, kept: () => 'kept' });
  it('is chosen before a new game, and is Normal for whoever just goes on', () => {
    const began: [string, EaseId | undefined][] = [], begin = (p: Page): void => { const r = p.rows().find((x) => 'act' in x && x.act === 'Begin'); if (r && 'act' in r) r.do(); };
    const page = open(title({ shelf: shelf(), play: (slot, ease) => { began.push([slot, ease]); } }), 'New game');
    begin(page); choose(page, 'hard'); begin(page);
    expect(began).toEqual([['1', 'normal'], ['1', 'hard']]);
    const first = page.rows().filter(isLive).find((r) => 'main' in r && r.main);
    expect(first && 'act' in first ? first.act : null).toBe('Begin');
  });
  it('shows the sentence of the one he has chosen, and no text that only a finger could scroll to', () => {
    const page = open(title({ shelf: shelf(), play: () => {} }), 'New game');
    for (const id of ['easy', 'hard', 'normal'] as const) { choose(page, id); for (const x of ['easy', 'normal', 'hard'] as const) expect(words(page).includes(SAYS[x]), `${x} when ${id} is chosen`).toBe(x === id); }
    // (the broken one had seven pieces of text after the last row there is)
    const rows = page.rows(); expect(rows.length - 1 - rows.map((r) => isLive(r)).lastIndexOf(true)).toBeLessThanOrEqual(2);
  });
  it('is kept with each of the three heroes, and changing one leaves the others', () => {
    const s = shelf(), city = new City(s);
    for (const [slot, id] of [['1', 'easy'], ['2', 'normal'], ['3', 'hard']] as const) { const v = new Visit(city, s, slot); v.ease = id; v.keep(); }
    expect(slots(s).map((x) => x.ease)).toEqual(['easy', 'normal', 'hard']);
    const again = new Visit(new City(s), s, '1'); choose(open(paused(again), 'Difficulty'), 'hard'); again.keep();
    expect(slots(s).map((x) => x.ease)).toEqual(['hard', 'normal', 'hard']);
  });
  it('is Normal in a save from before there was a choice, or one that says nonsense', () => {
    for (const raw of [undefined, {}, { level: 'nightmare' }, { level: 'toString' }, { level: 3 }]) expect(easePart.read(raw).level).toBe('normal');
  });
  it('changes the fight he is in, at once', () => {
    const s = shelf(), visit = new Visit(new City(s), s), fight = { ease: EASE.normal }, loose = { ease: EASE.normal };
    visit.ease = 'easy'; holdEase(fight, visit); expect(fight.ease).toBe(EASE.easy);
    choose(open(paused(visit), 'Difficulty'), 'hard'); expect(fight.ease).toBe(EASE.hard);
    // (the broken one: a fight nobody tied to him never hears of it)
    expect(loose.ease).toBe(EASE.normal);
  });
  it('says what each one changes, and says it true', () => {
    for (const id of ['easy', 'normal', 'hard'] as const) expect(SAYS[id].match(/[.!?]/g), id).toHaveLength(1);
    // (the sentences name these: when the numbers move, the words have to)
    expect([1, 3, 4, 20].map((l) => Director.slots(EASE.easy.pace(l)))).toEqual([1, 1, 1, 1]);
    expect([1, 3, 4, 20].map((l) => Director.slots(EASE.normal.pace(l)))).toEqual([1, 1, 2, 2]);
    expect([1, 3, 4, 20].map((l) => Director.slots(EASE.hard.pace(l)))).toEqual([2, 2, 2, 2]);
    expect([EASE.easy.unseen, EASE.hard.unseen, EASE.easy.saves]).toEqual(['never', 'strikes', true]);
    expect(EASE.easy.warns > 1 && EASE.easy.hurts < 1 && EASE.hard.warns < 1 && EASE.hard.hurts > 1).toBe(true);
  });
});

describe('the pages', () => {
  it('says when nothing is being saved', () => {
    const s = shelf(), visit = new Visit(new City(s), s), of = (kept: 'kept' | 'full') => words(pause({ visit, resume: () => {}, leave: () => {}, watch: () => {}, kept: () => kept }));
    expect(of('kept')).not.toContain('Nothing is being saved');
    expect(of('full')).toContain('Nothing is being saved');
  });
  it('puts on the better sword, and keeps the old one', () => {
    const gear = { ...newGear(), worn: { blade: { id: 1, base: 'rail-jian' as const, grade: 0 as const, level: 1 } }, bag: [{ id: 2, base: 'carp-jian' as const, grade: 2 as const, level: 2 }] };
    const sword = gearPage(gear, 2).rows()[0];
    if (!('go' in sword)) throw new Error('the first row is the sword');
    expect(sword.note).toContain('better in the bag');
    const row = sword.open().rows().find((r) => 'act' in r)!;
    if ('act' in row) row.do();
    expect([gear.worn.blade.id, gear.bag[0].id]).toEqual([2, 1]);
  });
  it('never names what he has not learned or seen', () => {
    const page = lessons({ ...NOTHING, done: (q) => q === 'm2' });
    expect(named(page)).toEqual(['Slide']);
    expect(words(page)).toContain(`${lessonList.length - 1} more to learn`);
    expect(named(scenesPage(['c02'], () => {}))).toEqual(['The guard at the edge']);
  });
  it('calls the button that says yes by what is written on it', () => {
    expect(['Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', 'Wireless Controller', 'Xbox Wireless Controller', 'Pro Controller (Vendor: 057e Product: 2009)', undefined].map((id) => okName(id))).toEqual(['A', '✕', '✕', 'A', 'B', 'A']);
  });
  it('offers to play only a scene that has a film, and says so of the others', () => {
    const asked: string[] = [], page = scenesPage(['c02', 'c04'], (id) => { asked.push(id); }), rows = page.rows();
    expect(named(page)).toEqual(['The guard at the edge']);
    expect(rows.map((r) => ('note' in r ? r.note : ''))).toEqual(['Watch', 'Not filmed yet']);
    // (the broken one: every scene could be pressed, and nothing played)
    for (const r of rows) if ('act' in r && !r.off) r.do();
    expect(asked).toEqual(['c02']); expect(asked.every(hasFilm)).toBe(true); expect(hasFilm('c04')).toBe(false);
  });
  it('says once how much worse a thing is, and what he did in a quest that is over', () => {
    const s = shelf(); sample(s); const visit = new Visit(new City(s), s), gear = gearPage(visit.gear, 4).rows()[0];
    if (!('go' in gear)) throw new Error('the first row is the sword');
    const notes = gear.open().rows().flatMap((r) => ('note' in r && r.note ? [r.note] : [])).join('\n');
    expect(notes).toMatch(/% (less|more) damage/); expect(notes).not.toMatch(/worse|−/);
    const over = logPage(visit.quests).rows().find((r) => 'go' in r && r.note === 'Done');
    if (!over || !('go' in over)) throw new Error('one quest is over');
    expect(words(over.open())).toContain('What you did');
  });
  it('changes which quest is shown', () => {
    const s = shelf();
    sample(s);
    const { quests } = new Visit(new City(s), s), all = quests.live();
    const rows = logPage(quests).rows().filter((r) => 'go' in r);
    expect(rows.length).toBe(all.length + quests.save.over.filter((o) => quests.book.get(o.id)).length);
    quests.track(all.at(-1)!.quest.id);
    expect(quests.tracked()!.quest.id).toBe(all.at(-1)!.quest.id);
  });
});
