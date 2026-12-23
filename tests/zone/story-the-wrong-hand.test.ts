// The Wrong Hand: from the first talk to the pay with either answer, a new visit at each step, and what stands on the deck afterwards. The three lessons are
// played by the rules' own fair player (`wise`), on the deck as it hangs there.
import { Scene } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { DECK, GATE, deckSolids } from '../../src/districts/hanging-village/deck';
import { TERRACES, terraceRails } from '../../src/districts/hanging-village/second';
import { Mmo } from '../../src/mmo/state';
import { story } from '../../src/one/stories/hanging-village/the-wrong-hand';
import { Haul } from '../../src/zone/haul';
import { Open, type Base } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'the-wrong-hand', shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
async function open(s: Shelf, option: string, done: readonly string[] = ['m15']) {
  const visit = new Visit(new City(s), s), { quests } = visit; for (const id of done) if (!quests.done(id)) quests.save.over.push({ id, how: 'done' });
  const r = await ring({ level: 15 }), mmo = new Mmo(), haul = new Haul(visit, quests.book.get('m3')!), heard: string[] = [], cues: string[] = []; haul.free = true; haul.joins(r.fight);
  const talk = (id: string): Playing => ({ hands: 'none', tick: () => 'done', stop() { heard.push(id); if (id === `${ID}/trial`) quests.heard({ [`${ID}.hand`]: option }); } });
  const game = { scene: new Scene(), hero: r.hero, fight: r.fight, camera: { aspect: 1.6 }, extras: new Set(), light: {}, armed: true, line: null, talk, enter() {}, cue: (c: string) => cues.push(c), said: () => true, put(m: { at: { x: number; y: number; z: number } }) { Object.assign(r.hero.pos, m.at); }, sound() {}, wears() {}, hand: { isHeld: () => false } } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo, haul, ground: { name: 'Somewhere' }, soon: () => visit.keep(), covered: async (work: () => Promise<void> | void) => { await work(); } } as unknown as Base; let run!: Run;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, story); await run.begin(); return { tick(dt) { run.tick(dt); run.cast.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  const stands = (on: number, north: number): void => { Object.assign(r.hero.pos, { x: DECK.x + on, y: DECK.y + 0.03, z: DECK.z + north }); }, go = (secs: number): void => { for (let i = 0; i < secs * 60; i++) zone.tick(1 / 60); };
  return { visit, quests, heard, cues, run, go, stands, fight: r.fight, press: (): string | undefined => { const use = zone.playing.use?.(); use?.press(); go(0.1); return use?.word; }, step: () => quests.step(ID)?.id ?? null, end: () => { visit.keep(); zone.end(); } };
}

describe('the wrong hand', () => {
  it('has a way on to the deck through the terrace\'s rail, and nowhere else', () => {
    const y = DECK.y + 0.5, all = [...deckSolids(), ...terraceRails()].filter((s) => s.tone === 'wall' && Math.abs(s.y - y) < 0.6), hits = (x: number, z: number): boolean => all.some((s) => Math.abs(s.x - x) < s.hx + 0.3 && Math.abs(s.z - z) < s.hz + 0.3), top = TERRACES.at(-1)!, mid = (GATE[0] + GATE[1]) / 2;
    for (let x = top.front - 1.5; x < DECK.x; x += 0.1) expect(hits(x, mid), `x ${x.toFixed(1)}`).toBe(false);
    for (const z of [top.from + 0.4, top.to - 0.5]) expect([-0.3, -0.1, 0.1].some((d) => hits(top.front + d, z))).toBe(true);
    // round the other three sides, a step before the edge
    for (let k = -DECK.half; k <= DECK.half; k += 0.2) { expect(hits(DECK.x + DECK.half - 0.15, DECK.z + k)).toBe(true); expect(hits(DECK.x + k, DECK.z + DECK.half - 0.15)).toBe(true); expect(hits(DECK.x + k, DECK.z - DECK.half + 0.15)).toBe(true); }
  });
  it('has the sword and nobody on the deck for whoever comes too late', async () => {
    const one = await open(shelf(), 'left', ['m15', 'm19']); one.stands(0, 0); one.go(1); expect(one.run.cast.has('jun')).toBe(false); expect(one.press()).toBeUndefined(); expect(one.run.mark).toBe(null); one.end();
  }, 60000);
  for (const option of ['left', 'right'] as const) it(`goes on at each step in a new visit, to the pay: ${option}`, async () => {
    const s = shelf(); let one = await open(s, option); one.stands(-1.2, 0); one.go(0.5); expect(one.run.mark).toMatchObject({ id: ID, kind: 'giver' }); expect(one.press()).toBe('Talk'); one.go(0.5); expect(one.heard).toEqual([`${ID}/first`]); expect(one.step()).toBe('waits'); one.end();
    // (each lesson as it stands when he comes in from outside: Jun is there, the mark leads to it, and it begins by itself. Its rules are tested in tests/side)
    for (const [step, next, talk] of [['waits', 'grip', 'beds'], ['grip', 'watches', 'warm'], ['watches', option === 'left' ? 'bout' : null, 'trial']] as const) {
      one = await open(s, option); one.stands(-3.8, 3.4); one.go(0.2); expect(one.step()).toBe(step); expect(one.run.to).not.toBe(null); one.stands(-0.6, 0); one.go(1); expect(one.step()).toBe(step);
      one.run.done(); one.go(1.5); expect(one.heard[0]).toBe(`${ID}/${talk}`); expect(one.step()).toBe(next); if (step === 'watches' && option === 'right') expect(one.heard).toEqual([`${ID}/trial`, `${ID}/right`]); one.end();
    }
    if (option === 'left') {
      one = await open(s, option); one.stands(-2, 0); one.go(1.2); expect(one.step()).toBe('bout'); const jun = one.fight.foes.find((f) => f.alive)!; expect(jun).toBeTruthy(); expect(one.run.cast.has('jun')).toBe(false);
      expect(Math.hypot(jun.pos.x - DECK.x, jun.pos.z - DECK.z)).toBeLessThan(DECK.half);
      const hit = { amount: 50, poise: 1, knock: 0, heavy: false, dx: 1, dz: 0 }; for (let n = 0; n < 3; n++) { one.fight.fighter.act = { move: { id: `cut ${n}` }, t: 0 } as never; jun.mind!.blow!(hit); } one.fight.fighter.act = null;
      expect(jun.yielded).toBe(true); one.go(3); expect(one.cues).toContain('point-at-the-hat'); expect(one.step()).toBe(null); one.end();
    }
    expect(one.quests.done(ID)).toBe(true); expect(one.quests.chose(ID, 'hand')).toBe(option);
    // a week later
    one = await open(s, option); one.stands(-5.1, 0); one.go(14); expect(one.cues).toContain('passing-by'); const { cast } = one.run; expect(cast.has('jun')).toBe(false); expect(cast.has('jun-untied')).toBe(option === 'left'); expect(cast.has('jun-senior')).toBe(option === 'right');
    if (option === 'right') { one.go(16); for (const w of ['jun-senior', 'student-2', 'student-6']) expect(Math.hypot(cast.get(w).pos.x - DECK.x, cast.get(w).pos.z - DECK.z), w).toBeLessThan(DECK.half); }
    one.end();
  }, 120000);
});
