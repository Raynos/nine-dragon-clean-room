// Put Out That Light from the scarf to the pay, with each of her two answers, and a new visit at every step; and its three lamps, played on the lane's own
// ground by somebody who has understood them. Nothing is looked at.
import { Scene } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { CRATES } from '../../src/districts/lampless-lane/shapes';
import { HOMES, SCARF, spot, TIN } from '../../src/districts/lampless-lane/where';
import { Mmo } from '../../src/mmo/state';
import { NUMBERS, story } from '../../src/one/stories/lampless-lane/put-out-that-light';
import { GAMES, make } from '../../src/side/kinds';
import { Haul } from '../../src/zone/haul';
import { Open, type Base } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { owns } from '../../src/zone/stories/pays';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';
import { rng, stand } from '../side/stand';

const ID = 'put-out-that-light', shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
async function open(s: Shelf, option: 'out' | 'brick') {
  const visit = new Visit(new City(s), s), { quests } = visit; if (!quests.save.over.some((o) => o.id === 'm12')) quests.save.over.push({ id: 'm12', how: 'done' });
  const mmo = new Mmo(), r = await ring({ level: 12 }), haul = new Haul(visit, quests.book.get('m3')!), heard: string[] = [], cues: string[] = []; haul.free = true; visit.earner.person.level = 12; quests.rises(12); haul.joins(r.fight);
  const talk = (id: string): Playing => ({ hands: 'none', tick: () => 'done', stop() { heard.push(id); if (id.endsWith('/corner')) quests.heard({ [`${ID}.gas`]: option }); } });
  const game = { scene: new Scene(), hero: r.hero, fight: r.fight, camera: { aspect: 1.6 }, cam: { yaw: 0 }, extras: new Set(), light: {}, armed: true, line: null, talk, enter() {}, cue: (n: string) => cues.push(n), said: () => true, put: (m: { at: { x: number; y: number; z: number } }) => r.hero.teleport({ ...m.at }), sound() {}, hand: { isHeld: () => false } } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: { move: { x: 0, y: 0 } }, clock: visit.city.clock, mmo, haul, ground: { name: 'Somewhere' }, soon: () => visit.keep() } as unknown as Base; let run!: Run;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, { ...story, acts: { ...story.acts, lamps: (t) => ({ tick: () => t.done(), offers: () => [] }) } }); await run.begin(); return { tick(dt) { run.tick(dt); o.offers(run.offers()); }, draw(dt) { for (const e of [...game.extras] as { tick?(dt: number): void; draw?(dt: number): void }[]) { e.tick?.(dt); e.draw?.(dt); } } }; } }]);
  // (the ring lies elsewhere: he is held in the lane by hand)
  let place: { x: number; y: number; z: number } | null = null; const go = (ticks = 5): void => { for (let i = 0; i < ticks; i++) { if (place) r.hero.teleport({ ...place }); zone.tick(1 / 60); zone.draw?.(1 / 60); } }, to = (at: number, q = 0): void => { const [x, y, z] = spot(at, q, .05); place = { x, y, z }; go(); };
  return { quests, visit, heard, cues, run, go, to, step: () => (quests.on(ID) ? quests.step(ID)?.id ?? null : null), press: () => { const o = run.offers()[0]; expect(o, `something to press at ${quests.step(ID)?.id}`).toBeDefined(); o!.press(); go(20); } };
}
type Played = Awaited<ReturnType<typeof open>>;
/** from wherever it stands to its end */
function ends(p: Played): void {
  for (let n = 0; n < 12 && !p.quests.done(ID); n++) {
    const step = p.step(); if (step === null || step === 'scarf') { p.to(SCARF - 1); p.go(60); if (p.step() === 'scarf') p.press(); } else if (step === 'dark') { p.to(SCARF - 2); p.go(20); }
    else if (step === 'gas') { p.to(5.6); p.go(20); if (p.step() === 'gas') p.press(); } else if (step === 'row') { p.to(1.6); p.go(900); expect(p.run.offers()[0]?.hold).toBe(3); p.press(); } else p.go(20);
  }
}
describe('Put Out That Light', () => {
  for (const option of ['out', 'brick'] as const) it(`goes from the scarf to the pay: ${option}`, async () => {
    const p = await open(shelf(), option); p.to(1); expect(p.step()).toBe(null); expect(p.run.cast.has('sau'), 'nobody is seen before').toBe(false); const [x, , z] = spot(SCARF, .1); expect(p.run.mark!.at.x).toBeCloseTo(x, 1); expect(p.run.mark!.at.z).toBeCloseTo(z, 1);
    ends(p); expect(p.quests.done(ID), String(p.step())).toBe(true); expect(p.heard).toEqual([`${ID}/dark`, `${ID}/corner`]); expect(p.quests.chose(ID, 'gas')).toBe(option); p.go(40); expect(owns(p.quests, 'sealed-lamp')).toBe(true);
    // the wall is there or it isn't, for his feet too
    for (let i = 0; i < 3; i++) p.run.o.fight.phys.world.step(); const [wx, wy, wz] = spot(1, 0, 1), hit = p.run.o.fight.phys.cast(wx, wy, wz, 0, 0, 1, 4); expect(!!hit).toBe(option === 'brick'); if (option === 'brick') expect(p.cues).toContain('comes-out-with-nothing');
  }, 60_000);
  it('takes the lamp of whoever walks on, and waits for him with the scarf all the same', async () => {
    const p = await open(shelf(), 'out'); p.to(SCARF - 1); p.go(60); expect(p.step()).toBe('scarf'); p.to(SCARF + 3); p.go(240); expect(p.step()).toBe('scarf'); expect(p.run.offers()[0]?.word).toBe('Put it on'); p.to(SCARF); p.press(); expect(['dark', 'lamps', 'gas']).toContain(p.step());
  }, 60_000);
  it('goes on at every step he left it at', async () => {
    for (const option of ['out', 'brick'] as const) { const s = shelf(); let p = await open(s, option); p.to(SCARF - 1); p.go(60); for (let n = 0; n < 10 && !p.quests.done(ID); n++) { const was = p.step(); p.visit.keep(); p = await open(s, option); p.go(1); if (was !== 'lamps') expect(p.quests.done(ID) ? null : p.step(), 'as he left it').toBe(was); const step = p.step(); if (step === 'scarf') { p.to(SCARF); p.go(60); p.press(); } else if (step === 'dark') { p.to(1); p.go(20); expect(p.step(), 'she waits until he is near').toBe('dark'); p.to(SCARF - 2); p.go(20); } else if (step === 'gas') { p.to(5.6); p.go(10); if (p.step() === 'gas') p.press(); } else if (step === 'row') { p.to(1.6); p.go(900); p.press(); } else p.go(10); } expect(p.quests.done(ID), `${option}: ${p.step()}`).toBe(true); }
  }, 120_000);
});
describe('its three lamps', () => {
  const part = { ...GAMES[`${ID}/lamps`]!.parts[0]!, ...NUMBERS };
  it('go up and down between the drums, and touch nothing', () => {
    for (const m of NUMBERS.men) for (const [i, a] of m.walk.entries()) { const b = m.walk[(i + 1) % m.walk.length]!; for (let k = 0; k <= 40; k++) { const q = a[0] + (b[0] - a[0]) * k / 40, z = a[1] + (b[1] - a[1]) * k / 40, s = 20 - z; expect(q > HOMES + .4 && q < TIN - .4, `${s.toFixed(1)}, ${q.toFixed(1)}`).toBe(true); expect(CRATES.some(([cs, cq, hs, hq]) => Math.abs(s - cs) < hs + .25 && Math.abs(q - cq) < hq + .25), `${s.toFixed(1)}, ${q.toFixed(1)} is in a crate`).toBe(false); } }
  });
  it('are put out one after the other by somebody who keeps behind them', async () => {
    const tries: number[] = []; for (const seed of ['a', 'b', 'c']) { const game = make(part, rng(seed)), s = await stand(game, 12), took = s.run(240); expect(game.over, `after ${took.toFixed(0)} s and ${game.tries} tries`).toBe(true); tries.push(game.tries); } console.log('tries', tries);
  }, 90_000);
});
