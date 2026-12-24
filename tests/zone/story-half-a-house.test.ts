// Half a House: from the messages to the pay with either answer, a new visit at each step, the wire joined by its button alone, and a bed to lie down in.
import { Scene, type Vector3 } from 'three/webgpu';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { inRoom } from '../../src/districts/goodnight-bridge/home';
import { story } from '../../src/one/stories/goodnight-bridge/half-a-house';
import { Mmo } from '../../src/mmo/state';
import { Haul } from '../../src/zone/haul';
import { Open, type Base } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { owns } from '../../src/zone/stories/pays';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'half-a-house', shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
async function open(s: Shelf, option: string, over: readonly string[] = [], level = 13) {
  const visit = new Visit(new City(s), s), { quests } = visit; for (const id of over) if (!quests.done(id)) quests.save.over.push({ id, how: 'done' });
  const r = await ring({ level: 13 }), haul = new Haul(visit, quests.book.get('m3')!), heard: string[] = [], cues: string[] = []; haul.free = true; visit.earner.person.level = level; quests.rises(level); haul.joins(r.fight);
  const talk = (id: string): Playing => ({ hands: 'none', tick: () => 'done', stop() { heard.push(id); if (id === `${ID}/mat`) quests.heard({ [`${ID}.tongs`]: option }); } });
  const game = { scene: new Scene(), hero: r.hero, fight: r.fight, camera: { aspect: 1.6 }, cam: { yaw: 0 }, extras: new Set(), light: {}, armed: true, line: null, talk, enter() {}, cue: (c: string) => cues.push(c), said: () => true, put(m: { at: object }) { Object.assign(r.hero.pos, m.at); }, sound() {}, hand: { isHeld: () => false } } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: { move: { x: 0, y: 0 } }, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'Somewhere' }, soon: () => visit.keep(), covered: async (work: () => Promise<void> | void) => { await work(); } } as unknown as Base; let run!: Run;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, story); await run.begin(); return { tick(dt) { run.tick(dt); run.cast.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  /** (the room has no floor in here: he is where he is put) */
  const stands = (x: number, z: number): void => { Object.assign(r.hero.pos, inRoom(x, z)); }, go = (secs: number): void => { for (let i = 0; i < secs * 60; i++) { zone.tick(1 / 60); for (const e of game.extras) e.draw?.(1 / 60); } }, press = (): string | undefined => { const use = zone.playing.use?.(); use?.press(); go(0.1); return use?.word; };
  /** the two ends as he sees them */ const ends = (): Vector3[] => [0, 1].map((i) => game.scene.getObjectByName(`end of the wire ${i}`)!.position.clone());
  return { quests, heard, cues, ends, run, zone, go, press, stands, hero: r.hero, fighter: r.fight.fighter, step: () => quests.step(ID)?.id ?? null, end() { visit.keep(); zone.end(); } };
}
/** (a page's buttons, as far as the way out of the wire needs them) */
const page = (): void => { const el = (): object => ({ append() {}, setAttribute() {}, remove() {}, style: {} }); vi.stubGlobal('document', { createElement: el, body: el() }); };
afterEach(() => { vi.unstubAllGlobals(); });
const WIRE = story.places['bridge-lamp-wire']!;

describe('half a house', () => {
  it('is nobody\'s before level 13', async () => { const one = await open(shelf(), 'told', [], 12); one.stands(-0.5, 1); one.go(1); expect(one.run.mark).toBe(null); expect(one.press()).toBeUndefined(); one.end(); }, 60000);
  for (const option of ['told', 'kept'] as const) it(`goes from the messages to the pay: ${option}`, async () => {
    const s = shelf(), one = await open(s, option); one.stands(-0.2, 0.9); one.go(0.5); expect(one.run.mark).toMatchObject({ id: ID, kind: 'giver' }); expect(one.press()).toBe('Talk'); one.go(0.5); expect(one.step()).toBe('wire'); expect(one.heard).toEqual([`${ID}/messages`]); expect(one.run.cast.has('mr-tong')).toBe(false); one.end();
    // the wire, on another day: by its one button, which is there for a key and a finger
    const two = await open(s, option); expect(two.step()).toBe('wire'); Object.assign(two.hero.pos, WIRE); two.go(0.3); page(); expect(two.press()).toBe('Take the two ends');
    // (whoever only hammers at it never joins them: he looks, and takes them while both hang still)
    let secs = 0, still = 0, was = two.ends(); for (; secs < 90 && two.step() === 'wire'; secs += 1 / 60) { two.go(1 / 60); const now = two.ends(); still = now.every((p, i) => p.distanceTo(was[i]!) < 0.004) ? still + 1 : 0; was = now; if (still > 12 && two.zone.playing.prompt) { two.zone.playing.use?.()?.press(); still = 0; } } expect([two.step(), two.cues.includes('wind-takes-the-ends')]).toEqual(['tongs', true]); two.end(); vi.unstubAllGlobals();
    const three = await open(s, option); three.stands(-0.6, 1.2); three.go(0.3); expect(three.step()).toBe('tongs'); expect(owns(three.quests, 'bridge-bed')).toBe(false); expect(three.press()).toBe('Talk'); three.go(1); expect(three.heard).toEqual([`${ID}/mat`, `${ID}/${option === 'told' ? 'told' : 'chair'}`]);
    expect(three.quests.done(ID)).toBe(true); expect(three.quests.chose(ID, 'tongs')).toBe(option); expect(owns(three.quests, 'bridge-bed')).toBe(true); expect(three.cues).not.toContain('passing-by'); three.end();
    // a week later: a word in passing, he on the chair if it was lent to him, and the bed
    const four = await open(s, option); four.stands(2.2, -1.5); four.go(1); expect(four.cues).toContain('passing-by'); const him = four.run.cast.get('mr-tong'); expect(him.st.mode).toBe(option === 'kept' ? 'sit' : 'move'); if (option === 'kept') expect(him.pos.z).toBeCloseTo(four.run.cast.get('mrs-tong').pos.z + 2.95, 1);
    four.fighter.hp = 5; expect(four.press()).toBe('Lie down'); await new Promise((r) => { setTimeout(r, 1500); }); expect(four.fighter.hp).toBe(four.fighter.maxHp); four.end();
  }, 90000);
  it('has them on the same side of the line, in the dark, when he comes too late', async () => {
    const one = await open(shelf(), 'told', ['m12', 'm18']); one.stands(0, 0); one.go(1); expect(one.quests.late(ID)).toBe(true); const { cast } = one.run; for (const who of ['mr-tong', 'mrs-tong']) { expect(cast.has(who)).toBe(true); expect(cast.get(who).pos.z).toBeGreaterThan(inRoom(0, 1.7).z); } expect(one.press()).toBeUndefined(); one.end();
  }, 60000);
});
