// Four Families, One Grandmother: from the landing to the pay with either answer, over the real roofs with her on his back, and who sits where a week later.
import { Scene } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { onRoof, ROOF, roofHomeSolids, RUN } from '../../src/districts/red-door/roof-homes';
import { GridNav } from '../../src/foes/nav';
import { Carrier } from '../../src/kit/carry';
import { bodyOf } from '../../src/kit/people';
import { M } from '../../src/metrics';
import { Mmo } from '../../src/mmo/state';
import { story } from '../../src/one/stories/red-door/four-families-one-grandmother';
import { SideBot } from '../../src/side/bot';
import type { Playing as Eyes } from '../../src/side/playing';
import { Haul } from '../../src/zone/haul';
import { Open, type Base } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';

const ID = 'four-families-one-grandmother', shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
const at = (x: number, z: number, up = 0.1) => { const [a, y, b] = onRoof(x, z, up); return { x: a, y, z: b }; };
async function open(s: Shelf, option: string, over: readonly string[] = ['m1', 'm2', 'm3', 'm4', 'm5'], level = 3) {
  const visit = new Visit(new City(s), s), { quests } = visit; for (const id of over) if (!quests.done(id)) quests.save.over.push({ id, how: 'done' });
  const phys = await Physics.create(), [cx, y, cz] = ROOF.at, floor: Solid = { tone: 'floor', x: cx, y: y - 0.47, z: cz, hx: 40, hy: 0.5, hz: 40 }, place = new Place(phys, { solids: [floor, ...roofHomeSolids()], anchors: [], updrafts: [], labels: [], spawn: at(10, 1.5) }), hero = new Carrier(place, at(10, 1.5));
  const fight = new Fight({ place, hero, level: 6, seed: 3, nav: new GridNav(phys, { min: { x: cx - 12, y: y - 1, z: cz - 12 }, max: { x: cx + 12, y: y + 5, z: cz + 12 } }) }), haul = new Haul(visit, quests.book.get('m3')!), heard: string[] = [], cues: string[] = []; haul.free = true; visit.earner.person.level = level; quests.rises(level); haul.joins(fight);
  const talk = (id: string): Playing => ({ hands: 'none', tick: () => 'done', stop() { heard.push(id); if (id === `${ID}/forms`) quests.heard({ [`${ID}.forms`]: option }); } });
  const him = bodyOf('tao', true), game = { scene: new Scene(), hero, him, fight, camera: { aspect: 1.6, position: { x: 0, y: 0, z: 0 } }, cam: { yaw: 0 }, extras: new Set(), light: {}, armed: true, line: null, talk, enter() {}, cue: (c: string) => cues.push(c), said: () => true, put: (m: { at: { x: number; y: number; z: number } }) => hero.teleport({ ...m.at }), sound() {}, hand: { isHeld: () => false } } as unknown as Game;
  const base = { place: 'x', game, visit, fight, input: { move: { x: 0, y: 0 } }, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'Somewhere' }, soon: () => visit.keep(), covered: async (work: () => Promise<void> | void) => { await work(); } } as unknown as Base; let run!: Run, n = 0;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, story); await run.begin(); return { tick(dt) { run.tick(dt); run.cast.tick(dt); o.offers(run.offers()); }, draw(dt) { run.cast.draw(dt); }, end: () => run.end() }; } }]), bot = new SideBot({} as Eyes, { yaw: 0, pitch: 0 }, 3);
  const go = (secs: number): void => { for (let i = 0; i < secs / M.tick; i++) { fight.tick(bot.hand, bot.eyes); zone.tick(M.tick); if (n++ % 10 === 0) { zone.draw(M.tick * 10); for (const e of game.extras) e.draw?.(M.tick * 10); } } };
  return { quests, heard, cues, run, go, hero, step: () => quests.step(ID)?.id ?? null, stands: (x: number, z: number, up?: number) => hero.teleport(at(x, z, up)), press: () => { const use = zone.playing.use?.(); use?.press(); go(0.2); return use?.word; }, end() { visit.keep(); zone.end(); } };
}

describe('four families, one grandmother', () => {
  it('is nobody\'s before level 3', async () => { const one = await open(shelf(), 'one', ['m1'], 2); one.stands(5.1, 0.8); one.go(0.5); expect(one.run.mark).toBe(null); expect(one.press()).toBeUndefined(); one.end(); }, 60_000);
  for (const option of ['one', 'four'] as const) it(`goes from the landing to the pay, and is there a week later: ${option}`, async () => {
    const s = shelf(), one = await open(s, option); one.stands(5.1, 0.8); one.go(0.5); expect(one.run.mark).toMatchObject({ id: ID, kind: 'giver' }); expect(one.press()).toBe('Talk'); one.go(1.2); expect(one.heard).toEqual([`${ID}/landing`]); expect(one.step()).toBe('race'); expect(one.hero.people.length).toBe(1);
    // on the coal shed it begins, and the inspector sets out below
    one.stands(13.4, 5.35, 2.6); one.go(0.5); expect(one.cues).toContain('over-the-roofs'); const he = one.run.cast.get('inspector-hong'), was = { ...he.pos }; one.go(3); expect(Math.hypot(he.pos.x - was.x, he.pos.z - was.z)).toBeGreaterThan(1.5);
    // three doors, before each of which she stands while he gets his breath, and then she is on his back again
    const said: string[] = []; for (const [i, flat] of [1, 3, 5, 7].entries()) {
      const [x, z, , , high] = RUN[flat]!; one.stands(x, z, high + 0.05); one.go(1); if (i === 3) break;
      expect(one.run.cast.has('mrs-kwong')).toBe(true); expect(one.hero.people.length).toBe(0); said.push(one.cues.at(-1)!); one.go(3.2); expect(one.hero.people.length).toBe(1);
    }
    expect(said).toEqual(['first-flat', 'second-flat', 'third-flat']); one.go(2); expect(one.heard).toEqual([`${ID}/landing`, `${ID}/fourth-flat`, `${ID}/forms`]);
    expect(one.quests.done(ID)).toBe(true); expect(one.quests.chose(ID, 'forms')).toBe(option); expect(one.cues.at(-1)).toBe(option === 'one' ? 'he-signs' : 'he-signs-four-times'); expect(one.hero.people.length).toBe(0); expect(one.run.cast.get('mrs-kwong').st.mode).toBe('sit'); one.end();
    const two = await open(s, option); two.stands(option === 'four' ? 0.6 : 4.6, -2); two.go(1); expect(two.cues).toContain('passing-by'); expect(two.run.cast.has('inspector-hong')).toBe(option === 'four'); two.end();
  }, 90_000);
  it('is left in the middle of the race, and she waits at the door on another day', async () => {
    const s = shelf(), one = await open(s, 'one'); one.stands(5.1, 0.8); one.go(0.5); one.press(); one.go(1.2); one.end();
    const two = await open(s, 'one'); expect(two.step()).toBe('race'); two.stands(-8, 1); two.go(0.5); expect(two.hero.people.length).toBe(0); two.stands(5.1, 1); two.go(1); expect(two.hero.people.length).toBe(1); two.end();
  }, 60_000);
});
