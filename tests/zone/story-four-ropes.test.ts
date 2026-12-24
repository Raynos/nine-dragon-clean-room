// Four Ropes: from the rope store to the pay with either answer, a new visit at each step, the catch by its button alone, and what is left of it afterwards.
import { Scene } from 'three/webgpu';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { story } from '../../src/one/stories/kite-roofs/four-ropes';
import { Mmo } from '../../src/mmo/state';
import { Haul } from '../../src/zone/haul';
import { Open, type Base } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { Way } from '../../src/zone/stories/way';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'four-ropes', STORE = story.places['rope-store']!, LEDGE = story.places['riggers-ledge']!, FLAT = story.places['ninth-floor-window']!, shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
async function open(s: Shelf, option: string, over: readonly string[] = [], level = 14) {
  const visit = new Visit(new City(s), s), { quests } = visit; for (const id of over) if (!quests.done(id)) quests.save.over.push({ id, how: 'done' });
  const r = await ring({ level: 14 }), haul = new Haul(visit, quests.book.get('m3')!), heard: string[] = [], cues: string[] = []; haul.free = true; visit.earner.person.level = level; quests.rises(level); haul.joins(r.fight); let held = false;
  const talk = (id: string): Playing => ({ hands: 'none', tick: () => 'done', stop() { heard.push(id); if (id === `${ID}/ledge`) quests.heard({ [`${ID}.wing`]: option }); } });
  const game = { scene: new Scene(), hero: r.hero, fight: r.fight, camera: { aspect: 1.6 }, cam: { yaw: 0 }, extras: new Set(), light: {}, armed: true, line: null, talk, enter() {}, cue: (c: string) => cues.push(c), said: () => true, put(m: { at: object }) { Object.assign(r.hero.pos, m.at); }, sound() {}, hand: { isHeld: () => held } } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: { move: { x: 0, y: 0 } }, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'Somewhere' }, soon: () => visit.keep(), covered: async (work: () => Promise<void> | void) => { await work(); } } as unknown as Base; let run!: Run;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, story); await run.begin(); return { tick(dt) { run.tick(dt); run.cast.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  /** (there is no tower in here: he stays where he is put) */ let at = { ...r.hero.pos };
  const stands = (p: { x: number; y: number; z: number }): void => { at = { ...p }; Object.assign(r.hero.pos, at); r.hero.grounded = true; }, go = (secs: number): void => { for (let i = 0; i < secs * 60; i++) { Object.assign(r.hero.pos, at); zone.tick(1 / 60); for (const e of game.extras) e.draw?.(1 / 60); } }, press = (): string | undefined => { const use = zone.playing.use?.(); use?.press(); go(.1); return use?.word; };
  return { quests, heard, cues, run, zone, go, press, stands, holds: (on: boolean) => { held = on; }, hero: r.hero, step: () => quests.step(ID)?.id ?? null, end() { visit.keep(); zone.end(); } };
}
const page = (): void => { const el = (): object => ({ append() {}, setAttribute() {}, remove() {}, style: {} }); vi.stubGlobal('document', { createElement: el, body: el() }); };
afterEach(() => { vi.unstubAllGlobals(); });

describe('four ropes', () => {
  it('is nobody\'s before level 14', async () => { const one = await open(shelf(), 'down', [], 13); one.stands(STORE); one.go(1); expect(one.run.mark).toBe(null); expect(one.press()).toBeUndefined(); one.end(); }, 60000);
  for (const option of ['down', 'fall'] as const) it(`goes from the store to the pay: ${option}`, async () => {
    const s = shelf(), one = await open(s, option); one.stands(STORE); one.go(.5); expect(one.run.mark).toMatchObject({ id: ID, kind: 'giver' }); expect(one.press()).toBe('Talk'); one.go(.5); expect(one.step()).toBe('climb'); expect(one.heard).toEqual([`${ID}/store`]); expect(one.run.cast.get('wing').st.mode).toBe('sit'); one.end();
    // up there, on another day: it begins by itself when he stands beside him
    const two = await open(s, option); expect(two.step()).toBe('climb'); two.stands(LEDGE); two.go(1.5); expect(two.heard).toEqual([`${ID}/ledge`]); expect(two.quests.chose(ID, 'wing')).toBe(option);
    if (option === 'fall') {
      expect(two.step()).toBe('catch'); two.end(); const dark = await open(s, option); expect(dark.step()).toBe('catch'); expect(dark.run.cast.has('wing')).toBe(false); const last = story.ways!.catch!.at(-1)!; dark.stands(last); dark.go(.3); page(); expect(dark.press()).toBe('Hold out an arm');
      // (he looks, and takes hold as Wing comes by; then the hand stays shut)
      let secs = 0; for (; secs < 90 && dark.step() === 'catch'; secs += 1 / 60) { dark.go(1 / 60); const p = dark.zone.playing.prompt, wing = dark.run.cast.get('wing').pos.y - last.y; if (p && 'hold' in p) dark.holds(true); else if (p && Math.abs(wing) < 1) dark.zone.playing.use?.()?.press(); }
      expect([dark.step(), dark.quests.done(ID)]).toEqual([null, true]); expect(dark.cues).toEqual(expect.arrayContaining(['rope-goes-slack', 'caught'])); dark.go(.5); expect(dark.run.cast.has('wing')).toBe(true); expect(dark.cues).not.toContain('passing-by'); dark.end(); vi.unstubAllGlobals();
    } else { expect(two.quests.done(ID)).toBe(true); expect(two.cues).toEqual([]); two.stands(STORE); two.go(1); expect(two.cues).toEqual(['foot-of-the-tower']); two.end(); }
    // a week later, and after the ending
    const door = option === 'down' ? STORE : { ...FLAT, z: FLAT.z + 2.4 }; const week = await open(s, option); week.stands(door); week.go(1); expect(week.cues).toEqual(['passing-by']); expect(week.run.cast.has('wing')).toBe(option === 'down'); expect(week.run.cast.has('wings-boy')).toBe(option === 'fall'); week.end();
    const end = await open(s, option, ['m13', 'm20']); end.stands(door); end.go(1); expect(end.cues).toEqual([option === 'down' ? 'tests-the-line' : 'the-door-opens']); expect(end.press()).toBeUndefined(); end.end();
  }, 120000);
  it('finds four names and nobody when he comes too late', async () => { const one = await open(shelf(), 'down', ['m13', 'm18']); one.stands(STORE); one.go(1); expect(one.quests.late(ID)).toBe(true); for (const who of ['wing', 'wings-wife', 'riggers-widow', 'wings-boy']) expect(one.run.cast.has(who)).toBe(false); expect(one.press()).toBeUndefined(); one.end(); }, 60000);
  it('leads him from corner to corner, up and round', () => { for (const by of ['climb', 'catch'] as const) { const c = story.ways![by]!, w = new Way(c); for (let i = 0; i + 1 < c.length; i++) { const n = c.indexOf(w.next(c[i]!)); expect([by, i, n > i && n <= i + 2]).toEqual([by, i, true]); } expect(w.over(c.at(-1)!)).toBe(true); } });
});
