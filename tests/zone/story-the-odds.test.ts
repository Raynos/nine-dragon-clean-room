import { Scene } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { quits } from '../../src/foes/mind';
import { Mmo, type Note } from '../../src/mmo/state';
import { story } from '../../src/one/stories/station-road/the-odds';
import { Haul } from '../../src/zone/haul';
import { Open, type Base } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
const BEFORE = { x: 202.1, y: 251, z: 16.3 }, AWAY = { x: 194, y: 251.4, z: 12 }, FAR = { x: 180, y: 250.2, z: 12 };
/** he stands at Miss Chau's counter; what a page would show is left out, and each talk is over at once */
async function open(s: Shelf, done: readonly string[], coins = 7, comes = BEFORE) {
  const visit = new Visit(new City(s), s), { quests, earner } = visit; for (const id of done) if (!quests.done(id)) quests.save.over.push({ id, how: 'done' }); if (!quests.on('the-odds') && !quests.past('the-odds', 'cup')) earner.person.coins = coins;
  const mmo = new Mmo(), notes: Note[] = [], r = await ring({ level: 5 }), haul = new Haul(visit, quests.book.get('m3')!), heard: string[] = []; haul.free = true; haul.joins(r.fight); /* (the landing over her counter has ground under it: over nothing nobody is sent) */ r.fight.phys.addStatic([{ x: 198, y: 246, z: 16, hx: 12, hy: 0.2, hz: 12 }, { x: 198.35, y: 253.95, z: 17.8, hx: 1.6, hy: 0.2, hz: 1.2 }]); r.fight.phys.refreshQueries(); mmo.on((n) => notes.push(n));
  const talk = (id: string): Playing => ({ hands: 'none', tick: () => 'done', stop() { heard.push(id); } }), cues: string[] = [], extras = new Set<{ draw?(dt: number): void }>();
  const game = { scene: new Scene(), hero: r.hero, fight: r.fight, camera: { aspect: 1.6 }, extras, light: {}, armed: true, line: null, talk, enter() {}, cue: (n: string) => void cues.push(n), said: () => true, put() {}, sound() {}, hand: { isHeld: () => false } } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo, haul, ground: { name: 'Station Road' }, soon: () => visit.keep() } as unknown as Base; let run!: Run;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, story); await run.begin(); return { tick(dt) { run.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  const stands = (p: { x: number; y: number; z: number }): void => { Object.assign(r.hero.pos, p); }, black: unknown[] = [];
  const go = (secs = 0.1): void => { for (let i = 0; i < Math.round(secs * 60); i++) { zone.tick(1 / 60); const b = zone.playing.black; if (b) black.push(b); for (const x of extras) x.draw?.(1 / 60); } }, press = (): string | undefined => { go(); const use = zone.playing.use?.(); use?.press(); go(); return use?.word; };
  stands(comes); go(); return { visit, quests, notes, heard, cues, run, go, press, stands, black, fight: r.fight, coins: () => earner.person.coins, step: () => quests.step('the-odds')?.id ?? null, reads: () => notes.flatMap((n) => (n.type === 'say' ? [n.text] : [])) };
}

describe('The Odds, one coin, one Friday, and two hundred months', () => {
  it('is there from the first minute, with nothing of the main quest done', async () => { const t = await open(shelf(), []); expect(t.run.wanted).toBe(true); expect(t.run.cast.has('miss-chau')).toBe(true); expect(t.press()).toBe('Talk'); });
  it('takes one coin of his, once, and then rests until the Friday after mission 6 with nothing in the log', async () => {
    const s = shelf(), t = await open(s, ['m4']); expect(t.run.mark).toMatchObject({ quest: 'new' }); expect(t.press()).toBe('Talk'); t.go(); expect(t.heard).toEqual(['the-odds/cupboard']); expect(t.step()).toBe('coin'); expect(t.run.log?.lines[0]?.text).toBe("Put a coin on yourself, or don't");
    const was = t.coins(); expect(t.press()).toBe('Put it in'); expect(t.coins()).toBe(was - 1); expect(t.press()).toBeUndefined(); t.go(2.5); expect(t.quests.chose('the-odds', 'bet')).toBe('coin'); expect(t.step()).toBe('friday');
    expect(t.run.log).toBe(null); expect(t.run.mark).toBe(null); expect(t.press()).toBeUndefined(); expect(t.black).toEqual([]); expect(t.heard.length).toBe(1);
    t.visit.keep(); const two = await open(s, ['m4']); expect(two.step()).toBe('friday'); expect(two.run.log).toBe(null); expect(two.press()).toBeUndefined();
  });
  it('lets him walk away from it: she wipes the place, and he has paid nothing', async () => {
    const t = await open(shelf(), ['m4']); t.press(); t.go(); const was = t.coins(); t.stands(AWAY); t.go(6); expect(t.step()).toBe('friday'); expect(t.quests.chose('the-odds', 'bet')).toBe('none'); expect(t.coins()).toBeGreaterThanOrEqual(was); expect(t.run.log).toBe(null);
  });
  it('asks nobody who has not come to the counter yet, and says so to somebody without a coin', async () => {
    const s = shelf(), t = await open(s, ['m4'], 0); t.press(); t.go(); expect(t.step()).toBe('coin'); expect(t.press()).toBe('Put it in'); expect(t.reads()).toContain('You have no coin'); expect(t.quests.chose('the-odds', 'bet')).toBe(null); t.visit.keep();
const two = await open(s, ['m4'], 0, FAR); two.go(6); expect(two.step()).toBe('coin'); expect(two.quests.chose('the-odds', 'bet')).toBe(null);
  });
  it('after mission 6 it is Friday at once, in the dark, and she tells him who comes tonight', async () => {
    const t = await open(shelf(), ['m4', 'm6']); t.press(); t.go(); t.press(); t.go(6); expect(t.black[0]).toBe('Friday'); expect(t.heard).toEqual(['the-odds/cupboard', 'the-odds/friday']); expect(t.step()).toBe('night');
  });
  it('whoever comes back after mission 6 finds her talk, the six two by two, and then the story rests', async () => {
    const s = shelf(), one = await open(s, ['m4']); one.press(); one.go(); one.press(); one.go(2.5); one.visit.keep();
    const t = await open(s, ['m6']); t.stands({ ...BEFORE, z: 15.3 }); t.go(); expect(t.step()).toBe('friday'); expect(t.run.mark).not.toBe(null); expect(t.press()).toBe('Talk'); t.go(); expect(t.step()).toBe('night'); expect(t.run.log?.lines[0]?.text).toBe('Keep the cupboard shut until morning');
    const met = new Set<object>(), man = () => t.fight.foes.filter((f) => f.den === 'the-odds' && f.alive && !f.yielded); t.go(2); expect(man().length).toBe(2); expect(t.cues).toContain('six-guards');
    for (const f of man()) { met.add(f); quits(f); } t.go(0.5); expect(man().length).toBe(2); t.visit.keep();
    // (he leaves in the middle of it: the two he has beaten stay beaten)
    const back = await open(s, []); expect(back.step()).toBe('night'); expect(back.run.log?.lines[0]).toMatchObject({ have: 2, of: 6 }); const men = () => back.fight.foes.filter((f) => f.den === 'the-odds' && f.alive && !f.yielded); for (let i = 0; i < 2; i++) { back.go(2); expect(men().length).toBe(2); for (const f of men()) quits(f); } back.go(6);
    expect(back.step()).toBe('settle'); expect(back.run.log).toBe(null); expect(back.run.mark).toBe(null); expect(back.press()).toBe('Read'); expect(back.reads()).toContain("K., doorman. One month's wages. Whenever"); expect(back.run.cast.has('miss-chau')).toBe(true);
    // (after mission 7 the other half is in his own pocket, and fits; before it there is nothing to put to the slip)
    const on = "it comes", behind = "For the company's roof."; back.go(9); expect(back.reads()).not.toContain(on); back.visit.keep(); const last = await open(s, ['m7']); last.go(1); expect(last.press()).toBe('Read'); last.go(3); expect(last.reads()).toContain(on); expect(last.reads()).not.toContain(behind); last.go(3); expect(last.reads()).toContain(behind);
  });
  it.each([['roof', 'count'], ['lid', 'lid']] as const)('after mission 18: %s, and it is over; a week later as he said', async (pay, talk) => {
    const s = shelf(), all = Array.from({ length: 18 }, (_, i) => `m${i + 1}`), t = await open(s, all, 7, FAR); Object.assign(t.quests.save, { on: { 'the-odds': 'settle' }, past: { 'the-odds': ['cup', 'coin', 'friday', 'night'] } }); t.go(); expect(t.run.log?.lines[0]?.text).toBe("Go back to Miss Chau's counter"); t.visit.keep();
    const u = await open(s, [], 7, FAR); u.stands(BEFORE); u.go(1); expect(u.step()).toBe('pay'); if (!u.heard.includes('the-odds/settled')) { expect(u.press()).toBe('Talk'); u.go(); } expect(u.heard).toContain('the-odds/settled'); u.quests.choose('the-odds', 'pay', pay); u.go(12); expect(u.heard).toContain(`the-odds/${talk}`); expect(u.quests.done('the-odds')).toBe(true);
    expect(u.run.cast.has('miss-chau')).toBe(true); expect(u.run.cast.made('stool 1')).toBe(false); u.visit.keep();
    const w = await open(s, [], 7, FAR); w.stands(BEFORE); w.go(2); expect(w.run.cast.made('stool 8')).toBe(pay === 'lid'); expect(w.run.cast.made('goes past')).toBe(pay === 'roof'); expect(w.cues.includes('passing-by')).toBe(pay === 'roof');
  });
  it('too late, after mission 19: no cupboard, and she says why', async () => { const t = await open(shelf(), Array.from({ length: 19 }, (_, i) => `m${i + 1}`)); t.go(1); expect(t.cues).toContain('no-slate'); expect(t.run.cast.has('miss-chau')).toBe(true); expect(t.press()).toBeUndefined(); });
});
