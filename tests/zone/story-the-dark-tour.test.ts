// The Dark Tour from the red cord to the pay, with each of his two answers, and a new visit at every step. The hunt is played by a bot elsewhere
// (stories-side.test.ts): here it is over at once. Nothing is looked at.
import { Scene } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { Mmo } from '../../src/mmo/state';
import { story } from '../../src/one/stories/sparrow-town-below/the-dark-tour';
import { rise, spot } from '../../src/districts/sparrow-town-below/where';
import { Haul } from '../../src/zone/haul';
import { Open, type Base } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { owns } from '../../src/zone/stories/pays';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'the-dark-tour', shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
async function open(s: Shelf, option: 'home' | 'behind') {
  const visit = new Visit(new City(s), s), { quests } = visit; if (!quests.save.over.some((o) => o.id === 'm13')) quests.save.over.push({ id: 'm13', how: 'done' });
  const mmo = new Mmo(), r = await ring({ level: 14 }), haul = new Haul(visit, quests.book.get('m3')!), heard: string[] = [], cues: string[] = []; haul.free = true; visit.earner.person.level = 14; quests.rises(14); haul.joins(r.fight);
  const talk = (id: string): Playing => ({ hands: 'none', tick: () => 'done', stop() { heard.push(id); if (id.endsWith('/visitor')) quests.heard({ [`${ID}.visitor`]: option }); } });
  const game = { scene: new Scene(), hero: r.hero, fight: r.fight, camera: { aspect: 1.6 }, cam: { yaw: 0 }, extras: new Set(), light: {}, armed: true, line: null, talk, enter() {}, cue: (n: string) => cues.push(n), said: () => true, put: (m: { at: { x: number; y: number; z: number } }) => r.hero.teleport({ ...m.at }), sound() {}, hand: { isHeld: () => false } } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: { move: { x: 0, y: 0 } }, clock: visit.city.clock, mmo, haul, ground: { name: 'Somewhere' }, soon: () => visit.keep() } as unknown as Base; let run!: Run;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, { ...story, acts: { ...story.acts, hunt: (t) => ({ tick: () => t.done(), offers: () => [] }) } }); await run.begin(); return { tick(dt) { run.tick(dt); o.offers(run.offers()); /* (as the game does it: whoever walks gets on) */ for (const e of [...game.extras]) (e as { tick?(dt: number): void }).tick?.(dt); }, draw(dt) { for (const e of [...game.extras]) (e as { draw?(dt: number): void }).draw?.(dt); } }; } }]);
  const go = (ticks = 5): void => { for (let i = 0; i < ticks; i++) zone.tick(1 / 60); }, to = (at: number, q = 0): void => { const [x, y, z] = spot(at, q, rise(at) + .05); r.hero.teleport({ x, y, z }); go(); };
  return { quests, visit, heard, cues, run, go, to, step: () => (quests.on(ID) ? quests.step(ID)?.id ?? null : null) };
}
describe('The Dark Tour', () => {
  for (const option of ['home', 'behind'] as const) it(`goes from the cord to the pay: ${option}`, async () => {
    const it_ = await open(shelf(), option); it_.to(2); expect(it_.run.mark).toMatchObject({ id: ID, quest: 'new' }); expect(it_.step()).toBe(null);
    it_.to(6); expect(it_.step()).toBe('cord'); expect(it_.cues).toContain('red-cord'); it_.to(43, -.6); it_.go(20); expect(it_.heard).toContain(`${ID}/door`);
    it_.to(25); it_.go(200); if (it_.step() === 'visitor') { const s = it_.run.offers()[0]; expect(s?.word).toBe('Talk'); s!.press(); it_.go(40); }
    expect(it_.heard).toEqual([`${ID}/door`, `${ID}/visitor`, ...(option === 'behind' ? [`${ID}/door-under-stair`] : [])]); expect(it_.quests.done(ID)).toBe(true); expect(it_.quests.chose(ID, 'visitor')).toBe(option); it_.go(40); expect(owns(it_.quests, 'grey-hood')).toBe(true);
    // she has turned round: the two stand there as they stood, until he is away from the stair
    const { cast } = it_.run, she = (): number => cast.get('lone-visitor').pos.z;
    if (option === 'behind') { const z = she(); expect(cast.has('grey-driver')).toBe(true); it_.go(300); expect(cast.has('grey-driver')).toBe(true); expect(she()).toBeCloseTo(z, 2); it_.to(-12); it_.go(5); expect(Math.abs(she() - z)).toBeGreaterThan(5); expect(cast.get('guide-ting').st.mode).toBe('sit'); }
    // what is left of it: she with her pot, or he with his door
    expect(cast.has('lone-visitor')).toBe(true); expect(cast.has('grey-driver')).toBe(option === 'home');
  }, 60_000);
  it('lets the two guests run down past him once the lamps are out, and then they are gone', async () => {
    const it_ = await open(shelf(), 'behind'), { cast } = it_.run; it_.to(6); it_.to(43, -.6); for (let i = 0; i < 400 && it_.step() !== 'visitor'; i++) it_.go(1); expect(it_.step()).toBe('visitor'); it_.go(1); expect(cast.has('guest-1') && cast.has('guest-2')).toBe(true);
    const from = cast.get('guest-1').pos.z; it_.go(120); expect(cast.get('guest-1').pos.z).toBeLessThan(from - 4); it_.go(1200); expect(cast.has('guest-1') || cast.has('guest-2')).toBe(false);
  }, 60_000);
  it('leaves a cord across the street and nobody on the steps for whoever comes too late', async () => {
    const s = shelf(), first = await open(s, 'home'); first.quests.save.over.push({ id: 'm14', how: 'done' }, { id: 'm15', how: 'done' }); first.visit.keep(); const it_ = await open(s, 'home'); expect(it_.quests.late(ID)).toBe(true); it_.to(6); it_.go(20);
    expect(it_.step()).toBe(null); expect(['guide-ting', 'grey-driver', 'lone-visitor', 'guest-1', 'guest-2', 'sits-1', 'sits-2'].filter((who) => it_.run.cast.has(who))).toEqual([]);
  }, 60_000);
  it('goes on at the step he left it at', async () => {
    const s = shelf(), one = await open(s, 'behind'); one.to(6); expect(one.step()).toBe('cord'); one.visit.keep(); const two = await open(s, 'behind'); two.go(); expect(two.step()).toBe('cord');
    two.to(43, -.6); two.go(20); const at = two.step(); expect(['door', 'hunt', 'visitor']).toContain(at); two.visit.keep(); const three = await open(s, 'behind'); three.go(1); expect(three.quests.on(ID)).toBe(true); three.to(25); three.go(20); three.run.offers()[0]?.press(); three.go(200); expect(three.quests.done(ID), String(three.step())).toBe(true);
  }, 60_000);
});
