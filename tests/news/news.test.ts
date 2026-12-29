// Row R6: what he did is known where he did it at once, next door after ten minutes, everywhere after half an hour.
import { describe, expect, it } from 'vitest';
import { NET, PLACES } from '../residents/ground';
import type { Live } from '../../src/crowd/view';
import { House } from '../../src/enter/house';
import { homeNews, Watch, type Kept } from '../../src/news/deeds';
import { FACTS, faults, hats, hatted, N, News, type Fact } from '../../src/news/news';
import { StreetTalk, type Spoken } from '../../src/news/street';
import { Days } from '../../src/residents/day';
import { passersBy } from '../../src/residents/lives';
import { Residents } from '../../src/residents/residents';
import { Ways } from '../../src/residents/ways';
import { PARTS } from '../../src/zone/all-parts';
import { Clock } from '../../src/zone/clock';
import part, { MOST, type NewsSave } from '../../src/zone/parts/news';
import { HeroFile } from '../../src/zone/saves';
import { NET as LANE, PLACES as HOMES_AT, plotOf } from '../enter/lane';
import { DISTRICTS, NEAR, type District } from './land';

const open = (save: NewsSave = part.fresh(), t = 5000) => { const time = { t, seed: 7 }, clock = new Clock(time); return { save, time, clock, news: new News(save, NEAR, clock) }; };
const MIN = 60;

describe('the twenty missions, twenty deeds and eight public incidents', () => {
  it('have words, no line twice, and none too long', () => {
    const missions = Array.from({ length: 20 }, (_, i) => 'm' + (i + 1));
    const deeds = 'robbed robbed-twice gave-back paid-up put-out sat-with den race floor-lower floor-upper tables-won tables-lost head camp rare find flat errand level-10 level-20'.split(' ');
    const publicWork = 'on-the-cart one-tap last-boat-up lamp-line the-knot payday runaway blackout'.split(' ').map(id => 'street-' + id);
    expect(faults()).toEqual([]);
    expect([...FACTS.keys()].sort()).toEqual([...missions, ...deeds, ...publicWork].sort());
    expect([...FACTS.values()].filter(f => f.mission)).toHaveLength(20);
  });
  it('sees facts that are not finished', () => {
    const say = (text: string, here = false): Fact['talks'][number] => ({ key: text, lines: [{ text }], here }), bad: Fact[] = [{ id: 'a', about: '', talks: [] }, { id: 'b', about: '', talks: [say('Only here.', true), say('He took {what}.')] }, { id: 'c', about: '', talks: [say('Only here.', false)] }];
    expect(faults(bad)).toEqual(['a: nobody has a word for it', 'a: nothing that can be said anywhere, without a name in it', 'b: nothing that can be said anywhere, without a name in it', 'c: "Only here." is there twice', 'c: "Only here." is there twice', 'there are 3 facts, and the plan has 48']);
  });
  it('refuses a deed that nobody has a word for', () => expect(() => open().news.tell('flew', 'square')).toThrow());
});

describe('three facts', () => {
  /** in which second of play each is first known in each district */
  const journey = (steps: (n: News) => void = () => {}): Record<string, Record<string, number>> => {
    const { news, time } = open(), from = time.t, told: readonly [string, District, number][] = [['den', 'river', 0], ['race', 'kites', 200], ['robbed', 'square', 700]], out: Record<string, Record<string, number>> = { den: {}, race: {}, robbed: {} }; steps(news);
    for (let s = 0; s <= 45 * MIN; s++) { time.t = from + s; for (const [id, place, at] of told) if (at === s) news.tell(id, place); for (const d of DISTRICTS) for (const h of news.known(d)) out[h.fact.id][d] ??= s; } return out;
  };
  const right = (j: Record<string, Record<string, number>>): boolean => ([['den', 'river', 0], ['race', 'kites', 200], ['robbed', 'square', 700]] as const).every(([id, place, at]) => DISTRICTS.every((d) => j[id][d] === at + (d === place ? 0 : NEAR[place].includes(d) ? 10 * MIN : 30 * MIN)));
  it('travel on time: at once, next door after ten minutes, everywhere after half an hour, to the second', () => {
    const j = journey(); expect(right(j)).toBe(true);
    expect(j.den).toEqual({ river: 0, stairs: 600, foundry: 600, kites: 1800, orchard: 1800, tower: 1800, square: 1800, temple: 1800, drains: 1800 });
    // the known bad one: everybody hears of everything at once
    expect(right(journey((n) => { n.arrives = (d) => d.at; }))).toBe(false);
  });
  it('go on travelling while the page is closed', () => {
    const disk = new Map<string, string>(), shelf = { getItem: (k: string) => disk.get(k) ?? null, setItem: (k: string, x: string) => void disk.set(k, x), removeItem: (k: string) => void disk.delete(k) };
    const file = new HeroFile(shelf, '1', PARTS), a = open(file.mine.get(part)); a.news.tell('den', 'river'); expect(a.news.pick('river')).not.toBeNull(); expect(file.keep()).toBe('kept');
    const kept = new HeroFile(shelf, '1', PARTS).mine.get(part); expect(kept).not.toBe(a.save); expect(kept).toEqual(a.save);
    expect(open(kept, 5000 + 9 * MIN).news.known('stairs')).toEqual([]); expect(open(kept, 5000 + 11 * MIN).news.known('stairs').map((h) => h.fact.id)).toEqual(['den']);
  });
  it('are read out of a save without believing it', () => {
    expect(part.read(null)).toEqual({ deeds: [], said: {}, since: null });
    expect(part.read({ deeds: [{ id: 'den', from: 'river', at: 'x' }, { id: 5 }, 3], said: { a: 1, b: 'x' }, since: 'x' })).toEqual({ deeds: [{ id: 'den', from: 'river', at: 0 }], said: { a: 1 }, since: null });
    const { news, save } = open(); for (let i = 0; i < MOST + 5; i++) news.tell('race', 'river'); expect(save.deeds).toHaveLength(MOST); expect(open({ ...save, deeds: [{ id: 'a-fact-of-a-later-build', at: 0, from: 'river' }] }).news.known('river')).toEqual([]);
  });
});

describe('what is said', () => {
  it('no line comes twice within the hour, whoever says it and wherever; then it may', () => {
    const { news, time } = open(); for (const id of ['den', 'robbed', 'race', 'head', 'm7']) news.tell(id, 'river', id === 'head' ? 'Grandmother Teeth' : undefined);
    const last = new Map<string, number>(); let least = Infinity, n = 0;
    for (let s = 0; s < 3 * 60 * MIN; s += 7) { time.t = 5000 + s; const p = news.pick(DISTRICTS[(s / 7) % 9]); if (!p) continue; n++; const was = last.get(p.key); if (was !== undefined) least = Math.min(least, s - was); last.set(p.key, s); }
    expect(n).toBeGreaterThan(30); expect(least).toBeGreaterThanOrEqual(3600); expect(least).toBeLessThan(3700);
  });
  it('names the thing where there is a name, and says nothing with a hole in it', () => {
    const words = (what?: string): string[] => { const { news } = open(); news.tell('head', 'river', what); const out: string[] = []; for (let p = news.pick('river'); p; p = news.pick('river')) out.push(p.lines[0].text); return out; };
    expect(words('grandmother Teeth')).toContain('Grandmother Teeth? Beaten. Say it quietly. Now say it again.'); expect(words()).toHaveLength(2); expect(words().some((w) => w.includes('{'))).toBe(false);
  });
  it('keeps to its place what is only true there, and an exchange together', () => {
    const { news, time } = open(); news.tell('m17', 'river'); time.t += 3600; const all = (d: string): string[][] => { const out: string[][] = []; for (let p = news.pick(d); p; p = news.pick(d)) out.push(p.lines.map((l) => l.text)); return out; };
    const far = all('tower'); expect(far).toContainEqual(["They say there's light at the bottom.", 'Who says?', 'The general.']); expect(far.flat()).not.toContain("She's back! Get in line. Weigh yourself first."); expect(all('river').flat()).toEqual(["She's back! Get in line. Weigh yourself first."]);
  });
  it('asks the story before it says what only happened if he chose so', () => { const { save, clock } = open(), news = new News(save, NEAR, clock, () => false); news.tell('m19', 'river'); const out: string[] = []; for (let p = news.pick('river'); p; p = news.pick('river')) out.push(p.key); expect(out.length).toBe(3); expect(out).not.toContain('m19.hall'); });
  it('lets go of a mission two missions later', () => { const { news } = open(); for (const m of ['m1', 'm2', 'm3']) news.tell(m, 'river'); expect(news.known('river').map((h) => h.fact.id).sort()).toEqual(['m2', 'm3']); });
  it('is said by people near him, one at a time, and an answer by whoever stands beside them', () => {
    const who = (id: string, x: number, idle = true): Live => ({ who: { id }, pos: { x, y: 0, z: 0 }, idle, act: null }) as unknown as Live, { news, clock } = open(), heard: (Spoken & { at: number })[] = []; news.tell('m17', 'square'); news.tell('den', 'square');
    const street = [who('far', 30), who('hurries', 1, false), who('stands', 5), who('beside', 7)], talk = new StreetTalk(news, (s) => heard.push({ ...s, at: clock.now })); for (let i = 0; i < 60 * 400; i++) { clock.tick(1 / 60); talk.tick(1 / 60, { x: 0, y: 0, z: 0 }, 'square', street); }
    expect(heard.length).toBeGreaterThan(5); expect(heard.some((h) => h.who.who.id === 'far')).toBe(false); expect(heard[0].who.who.id).toBe('stands');
    const i = heard.findIndex((h) => h.text === 'Who says?'); expect(i).toBeGreaterThan(0); expect(heard[i].who).not.toBe(heard[i - 1].who); expect(heard[i + 1].text).toBe('The general.'); expect(heard[i + 1].who).toBe(heard[i - 1].who);
    const before = heard.length; for (let k = 0; k < 60 * 60; k++) talk.tick(1 / 60, { x: 0, y: 0, z: 0 }, 'square', street, false); expect(heard.length).toBe(before);
  });
});

describe('his deeds', () => {
  const kept = (): Kept & { quests: { id: string; kind: string }[] } => { const quests: { id: string; kind: string }[] = []; return { quests, over: () => quests, won: { camps: [], heads: [], rares: [], finds: [], fallen: {} }, homes: { own: [], put: {} }, races: { best: {}, paid: {}, splits: {} }, arena: { best: {}, paid: {}, purse: null }, night: { day: 1, came: 0, net: 0, dealt: 0, dice: 1, hand: null }, person: { level: 1, xp: 0, extra: 0, coins: 0, purse: { xp: {}, coins: {} }, told: 1, played: 0 }, name: (id) => (id === 'teeth' ? 'Grandmother Teeth' : undefined) }; };
  it('are noticed out of what is kept anyway, each once', () => {
    const { news, save, clock } = open(), k = kept(), w = new Watch(k, news, save, clock, 'square'), tick = (): string[] => { const n = save.deeds.length; for (let i = 0; i < 4; i++) w.tick(0.5, 'river'); return save.deeds.slice(n).map((d) => [d.id, d.what].filter(Boolean).join(':')); };
    expect(tick()).toEqual([]);
    k.quests.push({ id: 'm3', kind: 'main' }, { id: 'the-odds', kind: 'side' }); k.won.heads.push('teeth'); k.won.camps.push('a'); k.won.rares.push('b'); k.homes.own.push('c'); expect(tick()).toEqual(['m3', 'errand', 'head:Grandmother Teeth', 'camp', 'rare', 'flat']); expect(tick()).toEqual([]);
    k.races.best.kites = 60; k.arena.best.lower = 3; expect(tick()).toEqual(['race']); k.races.best.kites = 55; k.arena.best.lower = 6; expect(tick()).toEqual(['race', 'floor-lower']);
    k.won.finds.push(...'abcdefghij'); k.night.net = -400; k.person.level = 11; expect(tick()).toEqual(['find', 'tables-lost', 'level-10']); k.night.net = -500; expect(tick()).toEqual([]); expect(save.deeds.every((d) => d.from === 'river')).toBe(true);
  });
  it('of a save from before there was news are old news everywhere, and are not told again', () => {
    const { news, save, clock } = open(), k = kept(); k.quests.push({ id: 'm3', kind: 'main' }); new Watch(k, news, save, clock, 'river'); expect(DISTRICTS.every((d) => news.known(d).length === 1)).toBe(true); new Watch(k, news, save, clock, 'river'); expect(save.deeds).toHaveLength(1);
  });
  it('in a home are told as they come: seen, given back, paid, drunk, thrown out; and never what is whispered to him', () => {
    const days = new Days(new Ways(LANE), HOMES_AT), told = (id: string, act: (h: House, run: (s: number) => void, him: { pos: { x: number; y: number; z: number }; speed: number; moves: boolean }) => void): string[] => {
      const { news, save, clock, time } = open(part.fresh(), 0); time.t = clock.until(20.7); const p = plotOf(id), house = new House(id, { days, clock, neighbours: {}, purse: { coins: 500 }, frame: p.frame, sheet: p.small.sheet }); homeNews(house, news, 'river');
      const him = { pos: house.door, speed: 0, moves: false, hands: { held: () => false, hit: () => false } }, run = (s: number): void => { for (let i = 0; i < s * 60; i++) { clock.tick(1 / 60); house.tick(1 / 60, him); } }; run(0.1); him.pos = house.world(house.home.way[1]); run(1); act(house, run, him); return save.deeds.map((d) => [d.id, d.what].filter(Boolean).join(':')); };
    type Hands = { take(x: unknown): void; give(all: unknown): void; pay(): void; drinks(): void }; const hands = (h: House): Hands => h as unknown as Hands;
    expect(told('dentist', (h, run) => { hands(h).take(h.home.owned[1]); run(1); hands(h).give([...h.memory.taken]); run(1); })).toEqual([`robbed:${plotName('dentist', 1)}`, `gave-back:${plotName('dentist', 1)}`]);
    expect(told('dentist', (h, run) => { hands(h).take(h.home.owned[1]); run(1); hands(h).pay(); run(1); })).toEqual([`robbed:${plotName('dentist', 1)}`, 'paid-up']);
    expect(told('dentist', (h, run) => { hands(h).drinks(); run(1); })).toEqual(['sat-with']);
    expect(told('umbrella mender', (_h, run) => run(45))).toEqual(['put-out']);
    expect(told('radio girl', (h, run, him) => { him.pos = h.world([1.72, 1.65]); run(12); expect(h.memory.met).toBe(1); })).toEqual([]);
    expect(told('mah-jong den', (h, run) => { run(3); h.won(); run(1); })).toEqual(['den']);
  });
});
function plotName(id: string, i: number): string { const days = new Days(new Ways(LANE), HOMES_AT), p = plotOf(id); return new House(id, { days, clock: new Clock({ t: 0, seed: 7 }), neighbours: {}, purse: { coins: 0 }, frame: p.frame, sheet: p.small.sheet }).home.owned[i].name; }

describe('the cut hat', () => {
  it('is on no head at level 1, on one in twenty at 7 and on one in three at 20, and whoever has put it on keeps it on', () => {
    expect(hats(1)).toBe(0); expect(hats(7)).toBeCloseTo(0.05, 2); expect(hats(20)).toBeCloseTo(1 / 3, 3); for (let l = 2; l <= 20; l++) expect(hats(l)).toBeGreaterThan(hats(l - 1));
    const n = (level: number): number => Array.from({ length: 6000 }, (_, i) => hatted(i, level)).filter(Boolean).length; expect(n(1)).toBe(0); expect(Math.abs(n(7) - 300)).toBeLessThan(60); expect(Math.abs(n(20) - 2000)).toBeLessThan(120);
    for (let i = 0; i < 500; i++) for (let l = 2; l <= 20; l++) if (hatted(i, l - 1)) expect(hatted(i, l)).toBe(true);
  });
  it('is on the same heads of the street as the rule says, beside what they hold, and comes on while the page runs', () => {
    const { clock, time } = open(); time.t = clock.until(11); const days = new Days(new Ways(NET), PLACES), people = passersBy(days, 200, 5, []); let level = 1; const all = new Residents(days, clock, people, (p) => (hatted(p.seed, level) ? 'bag' : null)), eye = { x: 0, y: 0, z: 0 };
    const plain = new Residents(days, clock, people), seed = new Map(people.map((p) => [p.id, p.seed]));
    /** those in the street who have it, though neither the rule nor the hour says so, or the other way round; and how many the rule gave it to */
    const look = (): [wrong: number, given: number] => { clock.tick(5); const had = new Set(plain.tick(eye, 1e4).filter((p) => p.holds?.includes('bag')).map((p) => p.who.id)), out = all.tick(eye, 1e4); return [out.filter((p) => !!p.holds?.includes('bag') !== (had.has(p.who.id) || hatted(seed.get(p.who.id)!, level))).length, out.filter((p) => hatted(seed.get(p.who.id)!, level)).length]; };
    expect(look()).toEqual([0, 0]); level = 20; const [wrong, given] = look(); expect(wrong).toBe(0); expect(given).toBeGreaterThan(5); level = 1; expect(look()).toEqual([0, 0]);
  });
  it('numbers that are the plan\'s are the plan\'s', () => { expect([N.next, N.all, N.again]).toEqual([600, 1800, 3600]); });
});
