// Which side stories somebody meets who doesn't follow the main quest, and which wait for it (the lead, 24 December 2026).
import { describe, expect, it } from 'vitest';
import { story as book } from '../../src/zone/book';
import { Mmo } from '../../src/mmo/state';
import { tracked } from '../../src/mmo/hud/quests';
import { begun, early, fits, goesOn, inRoom, listed, waiting, NEXT, nextOf, offered, placeOf, waitsFor } from '../../src/zone/open/later';
import { shownLevel } from '../../src/zone/quest';
import { newStory, Quests, readStory } from '../../src/zone/quests';
import { lies } from '../../src/zone/stories/lies';
import type { Story } from '../../src/zone/stories/story';

const files = import.meta.glob<{ story?: Story }>('../../src/one/stories/*/*.ts', { eager: true }), stories = Object.entries(files).flatMap(([p, f]) => (f.story ? [{ place: p.split('/').at(-2)!, s: f.story }] : [])), main = (id: string): boolean => /^m\d+$/.test(id);
const at = (level: number, save = newStory()): Quests => { const q = new Quests(book(), save); q.tick({ level, near: () => false, beaten: () => false } as never); return q; }, sides = book().quests.filter((q) => q.kind === 'side');
/** by the level they come at, for somebody who has done nothing of the main quest */
const FREE: Readonly<Record<string, number>> = {
  'seven-doors': 1, 'the-long-hour': 1, 'the-man-in-the-tank': 1, 'the-goddess-wants-duck': 1, 'the-odds': 1, 'the-windows-still-dark': 2, 'a-place-in-the-queue': 2, 'four-families-one-grandmother': 3, 'three-bows': 3, 'whos-on-the-stairs': 4,
  'the-wall': 7, 'dead-on-paper': 7, 'the-red-scarf': 8, 'put-out-that-light': 12, 'half-a-house': 13, 'four-ropes': 14, 'the-dark-tour': 14, 'the-tenth-family': 16,
};
/** and what the others wait for */
const WAITS: Readonly<Record<string, string>> = {
  'the-eleventh-guard': 'm1', 'he-never-used-to-write': 'm7', 'one-bed-two-men': 'm12', 'the-wrong-hand': 'm15', 'the-polite-man': 'm15', 'the-other-pot': 'm15', 'let-him-sleep': 'm16', 'nine-misses': 'm17', 'twelve-a-minute': 'm17', 'what-a-hat-is-for': 'm19', 'the-other-uncle': 'm19', 'complaint-number-one': 'm20',
};

describe('the side stories without the main quest', () => {
  it('eighteen of the thirty open by his level alone, five of them in the first minute; twelve wait, each for one mission', () => {
    expect([...Object.keys(FREE), ...Object.keys(WAITS)].sort()).toEqual(sides.map((q) => q.id).sort());
    for (const [id, level] of Object.entries(FREE)) { const q = book().get(id)!; expect(waitsFor(q.opens), id).toEqual([]); expect(shownLevel(q), id).toBe(level); expect(at(level).open(q), id).toBe(true); if (level > 1) expect(at(level - 1).open(q), id).toBe(false); }
    for (const [id, m] of Object.entries(WAITS)) { const q = book().get(id)!, on = waitsFor(q.opens); expect(on, id).toHaveLength(1); expect(JSON.stringify(on), id).toContain(`"${m}"`); expect(at(20).open(q), id).toBe(false); expect(early(at(20), q), id).toBe(true); }
  });
  it('on ground where a mission is played none begins, and one he has begun rests; not from the moment the mission is next, for that comes by itself', () => {
    for (const [id, m] of [['seven-doors', 'm3'], ['a-place-in-the-queue', 'm3'], ['four-families-one-grandmother', 'm4'], ['four-families-one-grandmother', 'm5'], ['dead-on-paper', 'm8'], ['dead-on-paper', 'm9'], ['the-red-scarf', 'm8'], ['the-red-scarf', 'm9']] as const) {
      const q = at(20), of = book().get(id)!, live = (): boolean => q.live().some((l) => l.quest.id === id); let plays = false; q.beat = () => plays; delete q.save.on.m1; q.save.on[m] = book().get(m)!.steps[0]!.id; expect(q.open(of), id).toBe(true);
      plays = true; expect(q.open(of), id).toBe(false); expect(early(q, of), `${id} does not wait for the main quest`).toBe(false); plays = false; expect(q.start(id), id).toBe(true); expect(live(), id).toBe(true); const step = q.step(id)!.id;
      plays = true; expect(live(), id).toBe(false); plays = false; expect(live(), id).toBe(true); q.save.past[m] = [q.save.on[m]!]; expect(q.rests(of), id).toBe(true); expect(live(), id).toBe(false); expect(q.step(id)!.id, id).toBe(step);
      delete q.save.on[m]; q.save.over.push({ id: m, how: 'done' }); expect(live(), id).toBe(true); expect(q.step(id)!.id, id).toBe(step);
    }
  });
  it('one that lies among the places of a mission makes room for it', () => {
    /** m; a floor above or below counts double */ const GROUND = 20, near = (a: Story, b: Story): boolean => Object.values(a.places).some((p) => Object.values(b.places).some((q) => Math.hypot(p.x - q.x, (p.y - q.y) * 2, p.z - q.z) < GROUND));
    expect(stories.filter((x) => FREE[x.s.quest]).flatMap((x) => stories.filter((y) => main(y.s.quest) && near(x.s, y.s) && !book().get(x.s.quest)!.yields?.includes(y.s.quest)).map((y) => `${x.s.quest} on the ground of ${y.s.quest}`))).toEqual([]);
  });
  it('nobody of them is in a mission as well: he would stand in two places', () => {
    const his = new Set(stories.filter((x) => main(x.s.quest)).flatMap((x) => Object.keys(x.s.roles))); expect(his.size).toBeGreaterThan(5);
    expect(stories.filter((x) => !main(x.s.quest)).flatMap((x) => Object.keys(x.s.roles).filter((r) => his.has(r)).map((r) => `${x.s.quest}: ${r}`))).toEqual([]);
  });
  it('whoever says that it is too early has a body, plain words, and a story that waits', () => {
    const all = stories.filter((x) => x.s.early); expect(all).toHaveLength(7);
    for (const { s } of all) { expect(Object.keys(s.roles), s.quest).toContain(s.giver); expect(WAITS[s.quest], s.quest).toBeDefined(); expect(s.early!.says.length, s.quest).toBeLessThan(60); expect(s.early!.says, s.quest).not.toMatch(/mission|quest|m\d/i); }
  });
  it('the log lists what waits, once he has the level or has asked, and never one that he can have or has had', () => {
    expect(listed(at(1))).toEqual([]); const q = at(8); expect(listed(q).map((x) => x.id)).toEqual(['he-never-used-to-write', 'the-eleventh-guard']); expect(listed(q).every((x) => x.state === 'later' && !x.at)).toBe(true);
    q.raise('asked.the-polite-man'); expect(listed(q).map((x) => x.id)).toContain('the-polite-man'); q.save.over.push({ id: 'm1', how: 'done' }); expect(listed(q).map((x) => x.id)).not.toContain('the-eleventh-guard');
  });
  it('and it lists what he has begun, while its next part waits for the main quest', () => {
    const q = at(5); expect(waiting(q)).toEqual([]); const id = 'the-odds', quest = q.book.get(id)!; expect(q.start(id)).toBe(true); expect(waiting(q), 'he can go on with it').toEqual([]); const i = quest.steps.findIndex((s) => s.waits); expect(i).toBeGreaterThan(0);
    q.save.on[id] = quest.steps[i]!.id; expect(waiting(q).map((x) => [x.id, x.state, x.at])).toEqual([[id, 'later', null]]); expect(begun(q).map((x) => x.id)).not.toContain(id); q.save.over.push({ id: 'm6', how: 'done' }); expect(waiting(q)).toEqual([]); expect(begun(q).map((x) => x.id)).toContain(id);
  });
  it('what he had chosen comes back when a story that began on his way is over or rests, also once the page has been opened again', () => {
    const chosen = 'the-long-hour', other = 'the-windows-still-dark', sets = (): Quests => { const q = at(2); q.track(chosen); expect(q.start(other)).toBe(true); q.turns(other); expect(q.save.tracked).toBe(other); return q; };
    const q = sets(); q.returns(other); expect(q.save.tracked).toBe(chosen); expect(q.save.before).toBeUndefined();
    const kept = at(2, readStory(JSON.parse(JSON.stringify(sets().save)), book())); kept.returns(other); expect(kept.save.tracked).toBe(chosen);
    const his = sets(); his.track(null); his.returns(other); expect(his.save.tracked, 'he has chosen anew: that counts').toBe(null);
    const past = sets(); past.save.over.push({ id: chosen, how: 'done' }); past.returns(other); expect(past.save.tracked, 'nothing left to do there').toBe(null);
    const plain = at(2); plain.start(other); plain.turns(other); plain.returns(other); expect(plain.save.tracked).toBe(null);
  });
  it('after one he chose himself the arrow goes on to the nearest other one, three in a row at most, and to none he has turned away from', () => {
    const [a, b, c, d] = ['seven-doors', 'the-odds', 'the-long-hour', 'the-goddess-wants-duck'] as const, over = (q: Quests, id: string): void => { q.save.over.push({ id, how: 'done' }); q.returns(id); }, asked: string[] = [];
    const sets = (order: readonly string[]): Quests => { const q = at(2); q.near = (not) => { asked.push(not); return order.find((x) => x !== not && !q.done(x) && !q.save.aside?.includes(x)) ?? null; }; return q; };
    const q = sets([b, c, d]); q.track(a); over(q, a); expect(q.save.tracked).toBe(b); q.turns(b); over(q, b); expect(q.save.tracked).toBe(c); over(q, c); expect(q.save.tracked, 'the main quest again').toBeNull(); expect(asked).toEqual([a, b]); expect([q.save.his, q.save.led, q.save.row]).toEqual([undefined, undefined, undefined]);
    q.track(d); over(q, d); expect(asked.at(-1), 'chosen anew: a new row').toBe(d);
    const met = sets([b]); met.turns(a); over(met, a); expect(met.save.tracked, 'it only began on his way').toBeNull();
    const back = sets([d]); back.track(a); back.turns(b); over(back, b); expect(back.save.tracked, 'what he had chosen goes before the nearest').toBe(a); over(back, a); expect(back.save.tracked).toBe(d);
    const not = sets([b, c]); not.track(a); over(not, a); expect(not.save.tracked).toBe(b); not.track(null); expect(not.save.aside).toEqual([b]); not.track(d); over(not, d); expect(not.save.tracked, 'not the one he turned away from').toBe(c); not.track(b); expect(not.save.aside, 'he wants it after all').toEqual([c]);
    const kept = readStory(JSON.parse(JSON.stringify(not.save)), book()); expect([kept.his, kept.aside]).toEqual([b, [c]]); const none = at(2); none.track(a); over(none, a); expect(none.save.tracked, 'nobody knows where they lie').toBeNull();
  });
  it('the nearest is the nearest on foot, within two hundred metres', () => {
    const p = (x: number) => ({ x, y: 0, z: 0 }), him = p(0), all = [{ id: 'behind a wall', at: p(20) }, { id: 'near', at: p(60) }, { id: 'far', at: p(150) }], walk = (_: unknown, b: { x: number }): number | null => (b.x === 20 ? 190 : b.x);
    expect(nextOf(him, all, walk)).toBe('near'); expect(nextOf(him, all.slice(0, 1), walk)).toBe('behind a wall'); expect(nextOf(him, [{ id: 'too far', at: p(NEXT + 1) }], walk)).toBeNull(); expect(nextOf(him, all, () => null)).toBeNull(); expect(nextOf(him, all, () => NEXT + 1)).toBeNull(); expect(nextOf(him, [], walk)).toBeNull();
  });
  it('each of them can say where it begins, so that the log can show him the way there, and lies in a file of its name', () => {
    for (const id of Object.keys(FREE)) { const s = Object.entries(files).find(([p]) => p.endsWith(`/${id}.ts`))?.[1].story; expect(s?.quest, id).toBe(id); expect(placeOf(s!, book().get(id)), id).toMatchObject({ x: expect.any(Number), y: expect.any(Number), z: expect.any(Number) }); }
  });
  it('an older save in which stories are over, late or begun means the same as before', () => {
    const raw = { on: { 'the-odds': 'friday', 'the-wall': 'ming' }, over: [{ id: 'seven-doors', how: 'done' }, { id: 'a-place-in-the-queue', how: 'late' }, { id: 'm1', how: 'done' }], past: { 'the-odds': ['cup', 'coin'], 'the-wall': ['wire', 'bricks'] }, chose: { 'seven-doors.bolt': 'open' }, flags: [], carry: [], tracked: null }, q = at(9, readStory(raw, book()));
    expect(q.done('seven-doors')).toBe(true); expect(q.chose('seven-doors', 'bolt')).toBe('open'); expect(q.late('a-place-in-the-queue')).toBe(true); expect(q.step('the-odds')?.id).toBe('friday'); expect(q.step('the-wall')?.id).toBe('ming');
    for (const id of ['seven-doors', 'a-place-in-the-queue', 'the-odds', 'the-wall']) { expect(q.open(book().get(id)!), id).toBe(false); expect(early(q, book().get(id)!), id).toBe(false); } expect(q.live().map((l) => l.quest.id)).not.toContain('the-odds');
  });
  it('those he can begin stand in the log with their district, all of them and none twice; one that goes through the whole city needs its spot', () => {
    const q = at(20), all = offered(q); expect(all.map((x) => x.id).sort()).toEqual(Object.keys(FREE).sort()); expect(all.filter((x) => !x.area).map((x) => x.id)).toEqual([]); expect(all.every((x) => x.state === 'new' && x.lines.length === 1)).toBe(true); expect(listed(q).some((x) => all.some((y) => y.id === x.id))).toBe(false);
    expect(offered(at(1)).map((x) => x.id).sort()).toEqual(Object.keys(FREE).filter((id) => FREE[id]! <= 1).sort()); expect(lies('the-odds')).toBe('station-road'); expect(lies('the-dark-tour')).toBe('sparrow-town'); expect(sides.filter((s) => !lies(s.id)).map((s) => s.id).sort()).toEqual(['complaint-number-one', 'twelve-a-minute']);
    expect(q.start('the-odds')).toBe(true); expect(offered(q).some((x) => x.id === 'the-odds')).toBe(false);
  });
});
// (24 December 2026: on the landing of Three Bows, with the bride's mother before him, the tracker sent him out again, for the story still began at the door in the street)
it('begins where its giver stands, if he is in the closed room with her', () => {
  const door = { x: -17.5, y: 250.1, z: 125.7 }, her = { x: 1.9, y: 268.5, z: 108.6 }, within = { door: { x: 1, y: 268.5, z: 116 }, holds: (p: { y: number }) => p.y > 266 }, at = { 'three-bows': door, 'the-odds': door }, mark = (where: typeof door, kind: 'giver' | 'goal' = 'giver') => ({ id: 'three-bows', kind, at: where, name: '' });
  expect(inRoom({ within, pins: [mark(her)] }, at)).toEqual({ 'three-bows': her, 'the-odds': door }); expect(inRoom({ within: null, pins: [mark(her)] }, at)).toBe(at);
  expect(inRoom({ within, pins: [mark(door)] }, at), 'a mark outside the room').toBe(at); expect(inRoom({ within, pins: [mark(her, 'goal')] }, at)).toBe(at); expect(inRoom({ within, pins: [{ ...mark(her), id: 'else' }] }, at)).toBe(at);
});
// (24 December 2026: after Three Bows the arrow went back to the main quest, though he was in the middle of The Goddess Wants Duck, 35 m off)
it('the next story goes by the level the screen shows, not by what it pays', () => {
  const duck = book().get('the-goddess-wants-duck')!, bows = book().get('three-bows')!; expect(duck.level).toBeGreaterThan(4); expect(fits(duck, 'three-bows', 4)).toBe(true); expect(fits(duck, 'three-bows', 4, ['the-goddess-wants-duck'])).toBe(false); expect(fits(bows, 'three-bows', 20)).toBe(false);
  expect(fits(book().get('m2')!, 'three-bows', 20)).toBe(false); expect(sides.filter((q) => fits(q, '', 3)).every((q) => shownLevel(q) <= 3)).toBe(true); expect(sides.some((q) => !fits(q, '', 3))).toBe(true);
});
// (24 December 2026: one street under The Goddess Wants Duck, which he had begun and chosen, it was gone from the log, the tracker and the arrow)
describe('what he has begun', () => {
  const files = import.meta.glob<{ story: Story }>('../../src/one/stories/*/*.ts');
  it('has a place to go on at every step, from its own file', async () => {
    let n = 0; const none: string[] = [];
    for (const q of sides) { const get = Object.entries(files).find(([path]) => path.endsWith(`/${q.id}.ts`))?.[1]; if (!get) { none.push(q.id); continue; } const { story } = await get(); for (const s of q.steps) { n++; const p = goesOn(story, q, s); if (!p || p.y < 0 || p.y > 500 || Math.abs(p.x) > 300 || Math.abs(p.z) > 300) none.push(`${q.id}.${s.id}`); } }
    expect(n).toBeGreaterThan(40); expect(none.join(' ')).toBe('');
  }, 60_000);
  it('stands in the log wherever he is, and in the tracker and on the arrow if he follows it', () => {
    const q = at(4), here = { x: 5, y: 256, z: 146 }; expect(q.start('the-goddess-wants-duck')).toBe(true); const step = q.step('the-goddess-wants-duck')!, all = begun(q, { [`the-goddess-wants-duck.${step.id}`]: here });
    expect(all.map((x) => [x.id, x.state, x.away, x.at])).toEqual([['the-goddess-wants-duck', 'running', true, here]]); expect(all[0]!.lines[0]!.text.length).toBeGreaterThan(5);
    const mmo = new Mmo(); mmo.log('later', all); mmo.log('stories city', [{ id: 'm1', name: 'One Hand', kind: 'main', state: 'running', lines: [], at: here }]); expect(tracked(mmo).map((x) => x.id)).toEqual(['m1']);
    mmo.followed = 'the-goddess-wants-duck'; expect(tracked(mmo).map((x) => x.id)).toEqual(['the-goddess-wants-duck', 'm1']);
  });
  it('far from its district, a step without words of its own sends him to its marker, and not back to what he has done', () => {
    const q = at(8), id = 'he-never-used-to-write'; q.save.on[id] = 'tell'; q.save.past[id] = ['landing', 'round', 'hui']; expect(begun(q).find((x) => x.id === id)!.lines).toEqual([{ text: 'Go to its marker' }]);
    q.save.on[id] = 'round'; q.save.past[id] = ['landing']; expect(begun(q).find((x) => x.id === id)!.lines).toEqual([{ text: 'Keep up with the postman for one round' }]);
  });
});
