import { Scene } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { Mmo, type Note } from '../../src/mmo/state';
import { Haul } from '../../src/zone/haul';
import { Open, type Base } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { owns } from '../../src/zone/stories/pays';
import { Run } from '../../src/zone/stories/run';
import { story as doors } from '../../src/one/stories/red-door/seven-doors';
import type { Story } from '../../src/zone/stories/story';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
/** the seven doors with nothing to look at: its people stand round him, and what he does with his hands is done at once */
async function open(s: Shelf, option: string) {
  const visit = new Visit(new City(s), s), { quests } = visit; (quests.save.past.m2 ??= []).push('carried-home');
  const mmo = new Mmo(), notes: Note[] = [], r = await ring({ level: 2 }), haul = new Haul(visit, quests.book.get('m3')!), heard: string[] = []; haul.free = true; haul.joins(r.fight); mmo.on((n) => notes.push(n));
  const talk = (id: string): Playing => ({ hands: 'none', tick: () => 'done', stop() { heard.push(id); if (id.endsWith('/bolt')) quests.heard({ 'seven-doors.bolt': option }); } });
  const game = { scene: new Scene(), hero: r.hero, fight: r.fight, camera: { aspect: 1.6 }, extras: new Set(), light: {}, armed: true, line: null, talk, enter() {}, cue() {}, said: () => true, put() {}, sound() {}, hand: { isHeld: () => false } } as unknown as Game;
  const p = r.hero.pos, near = { x: p.x + 1, y: p.y, z: p.z }, at = { x: near.x, z: near.z, y: near.y, facing: 0 }, now = (t: { done(): void }) => ({ offers: () => [{ id: 'now', at: near, word: 'Now', press: () => t.done() }] });
  const plain: Story = { quest: 'seven-doors', giver: 'gallery-neighbour', follows: ['goodnight'], roles: { 'gallery-neighbour': doors.roles['gallery-neighbour'], 'miss-fu': doors.roles['miss-fu'] }, places: {}, apart: ['a-place-in-the-queue'], kept: 'Later', whys: { door: 'At the stair' }, sets(t) { t.cast.put('gallery-neighbour', at); t.cast.put('miss-fu', at); }, acts: { stair: now, door: now, hang: now, ribbon: now } };
  const base = { place: 'x', game, visit, fight: r.fight, input: { }, clock: visit.city.clock, mmo, haul, ground: { name: 'Somewhere' }, soon: () => visit.keep() } as unknown as Base; let run!: Run;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, plain); await run.begin(); return { tick(dt) { run.tick(dt); o.offers(run.offers()); } }; } }]);
  const go = (ticks = 5): void => { for (let i = 0; i < ticks; i++) zone.tick(1 / 60); }, press = (): string | undefined => { go(); const use = zone.playing.use?.(); use?.press(); go(); return use?.word; };
  return { visit, quests, notes, heard, run, go, press, step: () => quests.step('seven-doors')?.id ?? null };
}

describe('a side story in the free street', () => {
  it('goes from the talk to the pay, by the choice he makes', async () => {
    const it = await open(shelf(), 'bolted'); it.go(); expect(it.run.mark).toMatchObject({ id: 'seven-doors', kind: 'giver', quest: 'new' }); expect(it.run.log).toBe(null);
    expect(it.press()).toBe('Talk'); expect(it.step()).toBe('stair'); expect(it.run.log).toMatchObject({ kind: 'side', state: 'running' }); expect(it.quests.save.tracked).toBe('seven-doors');
    it.press(); expect(it.step()).toBe('door'); it.press(); expect(it.step()).toBe('fu'); expect(it.press()).toBe('Talk'); expect(it.step()).toBe('hang');
    expect(owns(it.quests, 'steel-shoulder-plate')).toBe(false);
    const { person } = it.visit.earner, coins = person.coins; it.press(); it.go(20); expect(it.heard).toEqual(['seven-doors/ask', 'seven-doors/fu', 'seven-doors/bolt', 'seven-doors/goodnight']);
    expect(owns(it.quests, 'steel-shoulder-plate')).toBe(true); expect(owns(it.quests, 'marked-cards')).toBe(false);
    expect(it.quests.done('seven-doors')).toBe(true); expect(it.quests.chose('seven-doors', 'bolt')).toBe('bolted'); expect(person.coins).toBeGreaterThan(coins); expect(it.run.mark).toBe(null); expect(it.notes.filter((n) => n.type === 'task').map((n) => n.what)).toEqual(['new', 'done']);
  });
  it('pays the thing it names once, and to somebody who finished it before that thing was made as well', async () => {
    const s = shelf(), one = await open(s, 'bolted'), { gear } = one.visit; one.press(); one.press(); one.press(); one.press(); one.press(); one.go(20); expect(one.quests.done('seven-doors')).toBe(true); expect(gear.rewards).toContain('steel-shoulder-plate');
    gear.rewards.length = 0; one.visit.keep(); const two = await open(s, 'bolted'); two.go(); expect(two.visit.gear.rewards).toEqual(['steel-shoulder-plate']); two.go(20); expect(two.visit.gear.rewards.length).toBe(1);
  });
  it('is kept back while another story has its ground, and the log says so', async () => {
    const it = await open(shelf(), 'bolted'), { quests } = it; quests.save.over.push({ id: 'm3', how: 'done' }); it.go(); expect(it.press()).toBe('Talk'); expect(it.step()).toBe('stair');
    const two = await open(shelf(), 'bolted'); two.quests.save.over.push({ id: 'm3', how: 'done' }); two.quests.tick({ level: 2, near: () => false } as never); expect(two.quests.start('a-place-in-the-queue')).toBe(true); two.go(); expect(two.run.mark).toBe(null); expect(two.press()).toBeUndefined(); expect(two.run.log).toMatchObject({ state: 'new', lines: [{ text: 'Later' }], at: null });
  });
  it('rests while a mission is played on its ground: nobody of it is there, and then it goes on from the same step', async () => {
    const it = await open(shelf(), 'bolted'), { quests, run } = it; let plays = false; quests.beat = () => plays; it.go(); expect(it.press()).toBe('Talk'); expect(it.step()).toBe('stair'); expect(run.cast.has('gallery-neighbour')).toBe(true); const says = run.log!.lines[0]!.text;
    quests.save.on.m3 = 'climb'; plays = true; it.go(); expect(it.step()).toBe('stair'); expect(run.mark).toBe(null); expect(run.offers()).toEqual([]); expect(run.log).toMatchObject({ state: 'running', lines: [{ text: 'Rests until the mission here is over' }], at: null }); expect(run.cast.has('gallery-neighbour')).toBe(false); expect(run.props.group.visible).toBe(false);
    plays = false; it.go(); expect(it.step()).toBe('stair'); expect(run.log!.lines[0]!.text).toBe(says); expect(run.cast.has('gallery-neighbour')).toBe(true); expect(run.props.group.visible).toBe(true); it.press(); expect(it.step()).toBe('door');
  });
  it('sends him to the marker where a step without words waits further off, and names no work he has done', async () => {
    const it = await open(shelf(), 'bolted'), { run } = it, h = (run as unknown as { o: Base }).o.game.hero.pos; it.press(); it.press(); it.press(); it.press(); expect(it.step()).toBe('hang');
    it.quests.save.on['seven-doors'] = 'bolt'; it.go(1); expect(it.step()).toBe('bolt'); expect(run.log!.lines[0]!.text, 'close to her').not.toContain('marker'); run.cast.get('miss-fu').pos.x = h.x + 30; expect(run.log!.lines).toEqual([{ text: 'Go to its marker' }]);
  });
  it('ends otherwise when the bolt is left off, and keeps its step over a new visit', async () => {
    const s = shelf(), one = await open(s, 'open'); one.press(); one.press(); expect(one.step()).toBe('door'); one.visit.keep();
    const two = await open(s, 'open'); two.go(); expect(two.step()).toBe('door'); expect(two.run.log).not.toBe(null); two.press(); two.press(); two.press(); two.go(20); expect(two.step()).toBe('ribbon'); two.press(); expect(two.quests.done('seven-doors')).toBe(true); expect(two.heard).not.toContain('seven-doors/goodnight');
  });
  it('says a second line under the step it belongs to, and under no other', async () => {
    const it = await open(shelf(), 'bolted'), lines = (): number => it.run.log!.lines.length; it.press(); expect(it.step()).toBe('stair'); expect(lines()).toBe(1); it.press(); expect(it.step()).toBe('door'); expect(it.run.log!.lines[1]).toEqual({ text: 'At the stair', why: true }); it.press(); expect(lines()).toBe(1);
  });
  it('has somebody for every talk, and hands for every step that is none', () => {
    const files = import.meta.glob<{ story: Story }>('../../src/one/stories/*/*.ts', { eager: true }), quests = new Visit(new City(shelf()), shelf()).quests.book;
    for (const [path, { story }] of Object.entries(files)) { const q = quests.get(story.quest)!; expect(q, path).toBeTruthy(); for (const step of Object.keys(story.whys ?? {})) expect(q.steps.map((x) => x.id), path).toContain(step); /* (what a story has left in another district has no steps: they are all played in its own file, which is in this list too) */ if (story.traces) { expect(Object.values(files).some((f) => f.story.quest === story.quest && !f.story.traces), path).toBe(true); continue; } /* (one that begins with a deed, and not with somebody's words, says so itself) */ expect(story.roles[story.giver] ?? story.before, path).toBeTruthy(); /* (what waits for a later mission is not played yet) */ /* (one whose steps two files share is looked at whole, and each step is told by just one of them) */ for (const s of q.steps) { /* (nor what nobody has built yet, and all behind it) */ if (s.unbuilt) break; if (story.tells) { expect(Object.values(files).filter((f) => f.story.quest === q.id && f.story.tells?.(s.id)), `${path} ${s.id}`).toHaveLength(1); if (!story.tells(s.id)) continue; } else if (s.waits) break; /* (to go to a place is done by being there: it only has to be named) */ const there = s.goal.do === 'go' && story.places[String(s.goal.at)]; if (!s.goal.talk) expect(there || story.acts?.[s.id], `${path} ${s.id}`).toBeTruthy(); } }
  });
});
