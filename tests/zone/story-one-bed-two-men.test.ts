// One Bed, Two Men: kept back until he has done two other things down there, from the talk to the pay with either answer, and a bed to lie down in.
import { Scene } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { CABLE, HALF, PIERS, ROWS, TABLE } from '../../src/districts/first-station/where';
import { Mmo } from '../../src/mmo/state';
import { story } from '../../src/one/stories/first-station/one-bed-two-men';
import { Haul } from '../../src/zone/haul';
import { Open, type Base } from '../../src/zone/open';
import jobsPart from '../../src/zone/parts/jobs';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'one-bed-two-men', shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
async function open(s: Shelf, option: string, paid: readonly string[]) {
  const visit = new Visit(new City(s), s), { quests } = visit; if (!quests.done('m12')) quests.save.over.push({ id: 'm12', how: 'done' }); for (const id of paid) visit.file.hero.get(jobsPart).paid[id] = 1;
  const r = await ring({ level: 12 }), mmo = new Mmo(), haul = new Haul(visit, quests.book.get('m3')!), heard: string[] = [], cues: string[] = []; haul.free = true; haul.joins(r.fight);
  const talk = (id: string): Playing => ({ hands: 'none', tick: () => 'done', stop() { heard.push(id); if (id === `${ID}/table`) quests.heard({ [`${ID}.men`]: option }); } });
  const game = { scene: new Scene(), hero: r.hero, fight: r.fight, camera: { aspect: 1.6 }, extras: new Set(), light: {}, armed: true, line: null, talk, enter() {}, cue: (c: string) => cues.push(c), said: () => true, put() {}, sound() {}, hand: { isHeld: () => down } } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo, haul, ground: { name: 'Somewhere' }, soon: () => visit.keep(), covered: async (work: () => Promise<void> | void) => { await work(); } } as unknown as Base; let run!: Run, down = false;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, story); await run.begin(); return { tick(dt) { run.tick(dt); run.cast.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  /** (there is no floor of the hall in here: he is where he is put) */
  const stands = (x: number, z: number): void => { Object.assign(r.hero.pos, { x, y: 7.25, z }); }, go = (secs: number): void => { for (let i = 0; i < secs * 60; i++) zone.tick(1 / 60); }, press = (): string | undefined => { const use = zone.playing.use?.(); use?.press(); go(0.1); return use?.word; };
  return { visit, quests, heard, cues, run, go, press, stands, fighter: r.fight.fighter, draws() { for (const x of game.extras) x.draw?.(0.1); }, /** the button, held down so long */ holds(secs: number) { down = true; go(secs); down = false; }, step: () => quests.step(ID)?.id ?? null, end: () => zone.end() };
}
const TWO = ['first-station.table', 'first-station.tag'], AT = [-51.45, -53.9] as const, BUNK = [-77.1, -10] as const;

describe('one bed, two men', () => {
  it('leads him round the piers and the tables, there and back', () => {
    const boxes = [...ROWS.flatMap((x) => PIERS.map((z) => [x - HALF, x + HALF, z - HALF, z + HALF])), ...TABLE.rows.flatMap((x) => TABLE.lengths.map(([a, b]) => [x - TABLE.bench - 0.16, x + TABLE.bench + 0.16, a, b])), [CABLE.x - CABLE.r, CABLE.x + CABLE.r, CABLE.z - CABLE.r, CABLE.z + CABLE.r], /* the pier by the doors, and the wall's two ends at the opening */ [-61.3, -57.7, -53.5, -50], [-79, -70, -47, -43.8], [-56.2, -36, -46.2, -43.8]] as const;
    const goals = { giver: story.places['wheel-bench'], bunks: story.places['three-folds-bunk'], men: story.places['shum-table'] };
    for (const [step, goal] of Object.entries(goals)) { const all = [...story.ways![step], goal]; for (let i = 1; i < all.length; i++) for (let k = 0; k <= 1; k += 0.01) { const x = all[i - 1].x + (all[i].x - all[i - 1].x) * k, z = all[i - 1].z + (all[i].z - all[i - 1].z) * k; expect(boxes.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1), `${step}, leg ${i}, at ${x.toFixed(1)} ${z.toFixed(1)}`).toBe(false); } }
  });
  it('is given by nobody before he has done two other things down there', async () => {
    const one = await open(shelf(), 'told', ['first-station.table', 'red-door.toll']); one.stands(...AT); one.go(25); expect(one.run.mark).toBe(null); expect(one.run.cast.has('shum')).toBe(false); expect(one.press()).toBeUndefined();
    // (the second one is done while he is there)
    one.visit.quests.save.over.push({ id: 'put-out-that-light', how: 'done' }); one.go(1); expect(one.run.cast.has('shum')).toBe(true); expect(one.run.mark).toMatchObject({ id: ID, kind: 'giver' }); expect(one.cues).toContain('coming-near'); one.end();
  }, 60000);
  for (const option of ['told', 'not-found'] as const) it(`goes from the seat to the pay: ${option}`, async () => {
    const s = shelf(), one = await open(s, option, TWO); one.stands(...AT); one.go(1); expect(one.press()).toBeUndefined(); one.go(24); expect(one.press()).toBe('Talk'); one.go(0.5); expect(one.step()).toBe('bunks'); expect(one.heard).toEqual([`${ID}/shum`]);
    // (begun, it stays his whatever he has done)
    one.visit.file.hero.get(jobsPart).paid = {}; one.visit.keep(); one.end();
    const two = await open(s, option, []); two.stands(BUNK[0], -18); two.go(0.5); two.holds(1.5); expect(two.cues).toContain('guards-cap'); expect(two.step()).toBe('bunks'); two.stands(BUNK[0], -12); two.go(0.5); two.holds(1.5); expect(two.step()).toBe('bunks');
    two.stands(...BUNK); two.go(0.5); two.holds(1.5); expect(two.cues).toContain('looks-at-the-third'); two.go(12); expect(two.heard).toEqual([`${ID}/kau`]); expect(two.step()).toBe('men'); two.visit.keep(); two.end();
    const three = await open(s, option, []); three.stands(...AT); three.go(0.2); expect(three.press()).toBe('Talk'); three.go(4); /* (told: five seconds in which nobody says anything) */ expect(three.heard.length).toBe(option === 'told' ? 1 : 2); three.go(2); expect(three.heard).toEqual([`${ID}/table`, `${ID}/${option}`]); expect(three.quests.done(ID)).toBe(true); expect(three.quests.chose(ID, 'men')).toBe(option);
    three.go(25); const { cast } = three.run; expect(cast.has('kau')).toBe(true); expect(cast.has('shum')).toBe(option === 'told'); if (option === 'told') expect(Math.abs(cast.get('shum').pos.x - cast.get('kau').pos.x)).toBeGreaterThan(0.35); three.visit.keep(); three.end();
    // a week later, and his own bunk
    const four = await open(s, option, []); if (option === 'told') four.stands(...BUNK); else four.stands(...AT); four.go(1); expect(four.cues).toContain(option === 'told' ? 'eight-in-the-morning' : 'passing-by'); if (option === 'told') { four.go(20); four.draws(); expect(four.run.cast.get('shum').st.mode).toBe('down'); /* (nobody else moves him) */ expect(four.run.cast.has('shum')).toBe(false); expect(four.run.cast.get('kau').st.mode).toBe('sit'); } four.stands(...BUNK); four.go(0.2);
    four.fighter.hp = 5; expect(four.press()).toBe('Lie down'); await new Promise((r) => { setTimeout(r, 1500); }); expect(four.fighter.hp).toBe(four.fighter.maxHp); four.end();
  }, 90000);
});
