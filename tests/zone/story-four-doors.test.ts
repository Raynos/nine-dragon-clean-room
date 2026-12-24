// The Windows Still Dark, its last part: three homes where the lamp has never been on, one thing to do in each, in whatever order he goes; then Mr Chiu's own, with both answers.
import { Scene } from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import { Mmo } from '../../src/mmo/state';
import { story } from '../../src/one/stories/city/four-front-doors';
import { CARDS, CHAIR, DESK, HOMES, METER, STALL, type Which } from '../../src/one/stories/city/windows/homes';
import { story as home } from '../../src/one/stories/west-market/the-windows-still-dark';
import { Haul } from '../../src/zone/haul';
import { type Base, type Offer, Open } from '../../src/zone/open';
import { holds, placeIn } from '../../src/zone/rooms/card';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'the-windows-still-dark', shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
async function opens(s: Shelf, step: string | null, answer = 'on', done = 20, of = story) {
  const visit = new Visit(new City(s), s), { quests } = visit; if (step) { quests.save.over = Array.from({ length: done }, (_, i) => ({ id: `m${i + 1}`, how: 'done' }) as (typeof quests.save.over)[number]); quests.save.on[ID] = step; quests.save.past[ID] = ['rail', 'columns', 'book', 'landing', 'round', 'doors', 'own'].slice(0, ['rail', 'columns', 'book', 'landing', 'round', 'doors', 'own', 'window'].indexOf(step)); }
  const r = await ring({ level: 16 }), haul = new Haul(visit, quests.book.get('m3')!), talks: string[] = [], cues: string[] = []; let at: Vec = { x: 0, y: 0, z: 0 }, run!: Run, asks = false;
  const talk = (id: string): Playing => { let n = 0; talks.push(id); return { hands: 'none', tick() { if (++n <= 5) return 'on'; if (id === `${ID}/fourth`) quests.heard({ [`${ID}.window`]: answer }); return 'done'; }, stop() {} }; };
  const game = { id: 'city', scene: new Scene(), hero: r.hero, fight: r.fight, camera: { aspect: 1.6, position: { x: 0, y: 0, z: 0 } }, cam: { yaw: 0 }, extras: new Set<{ tick?(dt: number): void; draw?(dt: number): void }>(), light: {}, armed: true, line: null, talk, enter() {}, cue: (c: string) => void cues.push(c), said: () => true, sound() {}, put: (m: { at: Vec }) => { at = { ...m.at }; } } as unknown as Game;
  const input = { move: { x: 0, y: 0 }, consume: () => { const was = asks; asks = false; return was; }, letGo() {} };
  const base = { place: 'x', game, visit, fight: r.fight, input, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'Somewhere' }, soon: () => visit.keep() } as unknown as Base;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, of); await run.begin(); return { tick: (dt) => run.tick(dt), end: () => run.end() }; } }]);
  const go = async (secs: number): Promise<void> => { for (let i = 0; i < secs * 60; i++) { Object.assign(r.hero.pos, at); zone.tick(1 / 60); for (const e of [...game.extras]) { e.tick?.(1 / 60); e.draw?.(1 / 60); } if (i % 10 === 0) await null; } await null; };
  const near = (o: Offer): boolean => Math.hypot(o.at.x - at.x, o.at.z - at.z) < (o.reach ?? 1.5) && Math.abs(o.at.y - at.y) < 1.5, away = (o: Offer): number => Math.hypot(o.at.x - at.x, o.at.z - at.z), /** the nearest first: that one the key takes */ words = (): string[] => run.offers().filter(near).sort((a, b) => away(a) - away(b)).map((o) => o.word);
  return {
    run, quests, talks, cues, go, words, at: () => at, stands: async (p: Vec, secs = .3) => { at = { ...p }; await go(secs); }, step: () => quests.step(ID)?.id ?? null, asks: () => { asks = true; }, plays: () => zone.playing.prompt?.text ?? null,
    async press(word: string) { const o = run.offers().filter(near).find((q) => q.word === word); if (!o) throw new Error(`no "${word}", only ${words().join(', ') || 'nothing'}`); o.press(); await go(.3); }, end() { visit.keep(); zone.end(); },
  };
}
const inside = (n: Which, x: number, z: number): Vec => placeIn(CARDS[n]!, x, z), out = (n: Which): Vec => HOMES[n]!.outside.at;
type One = Awaited<ReturnType<typeof opens>>;
const meter = async (q: One): Promise<void> => {
  await q.stands(out(0)); await q.press('Knock'); expect(holds(CARDS[0]!, q.at())).toBe(true); await q.stands(inside(0, .9, -.3), 1); expect(q.talks).toEqual([`${ID}/drawer`]);
  await q.stands(inside(0, METER[0], METER[2] + .6)); await q.press('Unscrew the meter'); expect(q.words()).not.toContain('Unscrew the meter'); await q.stands(inside(0, DESK.x - .2, -.3)); await q.press('Give it to her'); expect(q.words()).not.toContain('Go out'); await q.go(6);
  await q.stands(inside(0, 0, .8)); await q.press('Go out');
};
const bulb = async (q: One): Promise<void> => {
  await q.stands(out(1)); await q.press('Knock'); await q.stands(inside(1, .05, .2), 1); expect(q.cues).toContain('four-empty-sockets'); expect(q.words()).not.toContain('Give him the bulb'); await q.stands(inside(1, 0, .9)); await q.press('Go out');
  expect(q.run.to).toEqual(STALL.before); await q.stands(STALL.before); await q.press('Take a bulb'); expect(q.run.to).toEqual(out(1)); await q.stands(out(1)); await q.press('Knock'); await q.stands(inside(1, .05, .3), 1); await q.stands(inside(1, .25, .68)); expect(q.words()[0]).toBe('Give him the bulb'); await q.press('Give him the bulb'); await q.go(8); expect(q.cues).toContain('bulb-goes-in'); await q.stands(inside(1, 0, .9)); await q.press('Go out');
};
const chair = async (q: One): Promise<void> => {
  await q.stands(out(2)); await q.press('Knock'); await q.stands(inside(2, 0, .3), 1); expect(q.cues).toContain('a-chair-under-it'); await q.press('Sit down'); await q.go(4); expect(q.plays()).toBe(null); await q.go(2); expect(q.cues).toContain('sits-under-it'); expect(q.plays()).toBe('Get up'); q.asks(); await q.go(3);
  expect(Math.hypot(q.at().x - inside(2, CHAIR.x, CHAIR.z).x, q.at().z - inside(2, CHAIR.x, CHAIR.z).z)).toBeGreaterThan(.7); await q.stands(inside(2, 0, .8)); await q.press('Go out');
};

it('waits for the ending; then Mr Chiu stands at the rail again, and only the first part of it knows him there', async () => {
  const early = await opens(shelf(), 'round', 'on', 19, home); await early.go(.2); expect(early.run.log).toBe(null); expect(early.run.cast.has('mr-chiu')).toBe(false); early.end();
  const q = await opens(shelf(), 'round', 'on', 20, home); await q.go(.2); expect(q.run.cast.has('mr-chiu')).toBe(true); expect(q.run.log?.lines[0]?.text).toBe('Go on the round with Mr Chiu'); await q.stands(q.run.to!); await q.press('Talk'); await q.go(1); expect(q.talks).toEqual([`${ID}/round`]); expect(q.step()).toBe('doors'); q.end();
}, 60000);
for (const [order, how] of [[[meter, bulb, chair], 'from the bottom up'], [[chair, bulb, meter], 'from the top down']] as const)
  it(`three doors, ${how}, and the count says how many`, async () => { const q = await opens(shelf(), 'doors'); await q.go(.2); for (const [i, does] of order.entries()) { expect(JSON.stringify(q.run.log?.lines)).toContain(`"have":${i}`); await does(q); } await q.go(.5); expect(q.step()).toBe('own'); q.end(); }, 60000);
it('a home that has its lamp keeps it when the page is opened again', async () => {
  const s = shelf(), one = await opens(s, 'doors'); await meter(one); one.end(); const two = await opens(s, null); await two.go(.2); expect(two.step()).toBe('doors'); await two.stands(out(0)); expect(two.words()).toEqual([]); await bulb(two); await chair(two); await two.go(.5); expect(two.step()).toBe('own'); two.end();
}, 60000);
for (const answer of ['on', 'dark'] as const) it(`his own window: ${answer}, and a week later`, async () => {
  const s = shelf(), q = await opens(s, 'own', answer); await q.stands(out(3), 1); expect(q.step()).toBe('window'); await q.press('Go in'); await q.stands(inside(3, .1, -.4), 2); expect(q.talks).toEqual([`${ID}/fourth`]); expect(q.step()).toBe(null); expect(q.quests.chose(ID, 'window')).toBe(answer); await q.go(4);
  if (answer === 'on') expect(q.cues).toContain('looks-at-his-hands'); else { expect(q.cues).toContain('all-the-way-down'); expect(q.plays()).toBe('Get up'); q.asks(); await q.go(.5); expect(q.plays()).toBe(null); }
  await q.stands(inside(3, 0, .8)); await q.press('Go out'); expect(q.run.cast.has('mr-chiu')).toBe(false); q.end();
  const two = await opens(s, null); await two.stands(out(3)); await two.press('Knock'); await two.go(1); expect(two.cues).toEqual(['passing-by']); expect(two.run.cast.has('mr-chiu')).toBe(true); await two.press('Go out'); two.end();
}, 60000);
