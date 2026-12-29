// Contracts that are no fight: each kind is begun, spoilt where it can be, and done, with a hero who is put where he has to be.
import { expect, it } from 'vitest';
import { OWN } from '../../src/foes/kinds';
import { Mmo, type Note } from '../../src/mmo/state';
import { Grounds, workOf } from '../../src/zone/grounds';
import { Haul } from '../../src/zone/haul';
import { City, Visit } from '../../src/zone/visit';
import { Doing, stepsOf, type Work } from '../../src/zone/works';
import { ring } from '../combat/ring';

const p = (x: number, z: number, y = 0) => ({ x, y, z });
async function begin(make: (y: number) => Work, turn = 0, have = 0) {
  const visit = new Visit(new City(null), null), haul = new Haul(visit, visit.quests.book.get('m3')!), mmo = new Mmo(), says: string[] = [], r = await ring({ level: 3 }); mmo.on((n: Note) => { if (n.type === 'say') says.push(n.text); });
  const work = make(r.hero.pos.y), steps: number[] = [], game = { hero: r.hero, sound: () => {} }, d = new Doing('w', 'Name', 'Do it', work, have, turn, { fight: r.fight, game, mmo, haul } as never, (n) => steps.push(n));
  const goes = (at: { x: number; z: number }): void => { r.hero.pos.x = at.x; r.hero.pos.z = at.z; }, waits = (s: number): void => { for (let i = 0; i < s * 20; i++) d.tick(1 / 20); };
  return { r, d, steps, says, goes, waits, work, press: (i = 0) => d.offers[i]!.press() };
}
it('brings a thing from here to there, and has to fetch it again when it was too long on the way', async () => {
  const w = await begin((y) => ({ kind: 'bring', take: { at: p(0, 5, y), word: 'Take' }, give: { at: p(0, -5, y), word: 'Give' }, to: 'Bring it', secs: 10 })); expect(stepsOf(w.work)).toBe(2);
  expect(w.d.carries).toBe(false); expect(w.d.offers.map((o) => o.word)).toEqual(['Take']); w.press(); expect(w.d.carries).toBe(true); expect(w.d.lines[0]!.text).toBe('0:10 Bring it'); expect(w.d.at).toEqual(w.d.marks[0]!.at);
  w.waits(10.2); expect(w.steps).toEqual([1, 0]); expect(w.says.length).toBe(1); expect(w.d.offers[0]!.word).toBe('Take'); w.press(); w.waits(4); expect(w.d.lines[0]!.text).toBe('0:06 Bring it'); w.press(); expect(w.steps).toEqual([1, 0, 1, 2]);
  const again = await begin(() => w.work, 0, 1); expect(again.d.carries, 'he had it when he left').toBe(true); expect(again.d.offers[0]!.word).toBe('Give');
});
it('asks round until the right one is found, and that is another one each time', async () => {
  const work = (y: number): Work => ({ kind: 'find', at: [p(0, 5, y), p(5, 0, y), p(0, -5, y)], word: 'Ask', no: 'No' }), w = await begin(work, 1); expect(w.d.offers.length).toBe(3); w.press(0); expect(w.steps).toEqual([]); expect(w.says).toEqual(['No']); expect(w.d.marks.length).toBe(2); w.press(0); expect(w.steps).toEqual([1]);
  const other = await begin(work, 2); other.press(1); expect(other.steps).toEqual([]); other.press(1); expect(other.steps).toEqual([1]);
});
it('knocks until somebody knocks back, and is done only after the answer', async () => {
  const w = await begin((y) => ({ kind: 'find', at: [p(0, 5, y), p(5, 0, y)], word: 'Knock', no: 'Nothing', knocks: { sound: 'clang', answers: p(0, 0, y) } }), 1); w.press(0); expect(w.says).toEqual(['Nothing']); expect(w.steps).toEqual([]);
  w.press(0); expect(w.steps, 'not before the answer').toEqual([]); expect(w.d.offers).toEqual([]); w.waits(1.5); expect(w.steps).toEqual([]); w.waits(4); expect(w.steps).toEqual([1]);
});
it('lets him take what lives only when it lets him', async () => {
  let still = false; const w = await begin((y) => ({ kind: 'bring', take: { at: p(0, 5, y), word: 'Take', lets: () => still }, give: { at: p(5, 0, y), word: 'Give' }, to: 'Bring it' })); w.waits(1); expect(w.d.offers).toEqual([]); expect(w.d.marks.length, 'he is told where it is').toBe(1);
  still = true; w.waits(.1); expect(w.d.offers.length).toBe(1); still = false; w.waits(.1); expect(w.d.offers).toEqual([]); still = true; w.waits(.1); w.press(); expect(w.steps).toEqual([1]); still = false; w.waits(.1); expect(w.d.offers.map((o) => o.word)).toEqual(['Give']);
});
it('lets each wrong one say its own, and the right one answers with its own sound', async () => {
  const w = await begin((y) => ({ kind: 'find', at: [p(0, 5, y), p(5, 0, y), p(0, -5, y)], word: 'Knock', no: ['a', 'b', 'c'], yes: 'That was the one', knocks: { sound: 'table_tap', back: 'step_wood' } }), 2); w.press(1); w.press(0); expect(w.says).toEqual(['b', 'a']); w.press(0); w.waits(6); expect(w.says).toEqual(['b', 'a', 'That was the one']); expect(w.steps).toEqual([1]);
});
it('runs a way in its order before the time is up, and may try it again', async () => {
  const w = await begin((y) => ({ kind: 'run', word: 'Go', through: [p(0, 8, y), p(8, 0, y), p(0, -8, y)], secs: 6 })); w.goes(p(0, -8)); w.waits(1); expect(w.steps, 'not begun').toEqual([]); w.goes(p(0, 8)); w.press(); expect(w.d.offers).toEqual([]);
  w.goes(p(0, -8)); w.waits(1); expect(w.steps, 'not the last before the one between').toEqual([]); w.waits(5.2); expect(w.says.length).toBe(1); expect(w.d.offers.length).toBe(1);
  w.goes(p(0, 8)); w.press(); w.goes(p(8, 0)); w.waits(1); w.goes(p(0, -8)); w.waits(0.2); expect(w.steps).toEqual([1]);
});
it('is come at in the end although he watches every place of theirs, or the door would never be his', async () => {
  const w = await begin((y) => ({ kind: 'hold', at: p(0, 0, y), word: 'Stand', reach: 4, secs: 20, level: 3, from: [p(0, 9, y), p(9, 0, y)], men: [OWN.cleaver!, OWN.runner!, OWN.docker!, OWN.cleaver!] })), { dens } = w.r.fight, up = () => w.r.fight.foes.filter((f) => f.alive).length;
  w.r.fight.seesAt = () => true; w.goes(p(0, 0)); w.waits(1); w.press(); w.waits(6); dens.tick(); expect(up()).toBe(0); w.waits(3); dens.tick(); dens.tick(); expect(up()).toBe(2); expect(w.r.fight.foes.filter((f) => f.alive && f.awake).length, 'and both come at him').toBe(2);
});
it('holds a place against two pairs, loses it by leaving, and leaves nobody behind', async () => {
  const w = await begin((y) => ({ kind: 'hold', at: p(0, 0, y), word: 'Stand', reach: 4, secs: 20, level: 3, from: [p(0, 9, y), p(9, 0, y)], men: [OWN.cleaver!, OWN.runner!, OWN.docker!, OWN.cleaver!] })), { dens } = w.r.fight, up = () => w.r.fight.foes.filter((f) => f.alive).length;
  w.r.fight.seesAt = () => false; w.goes(p(0, 0)); w.waits(1); expect(up()).toBe(0); w.press(); w.waits(0.2); dens.tick(); expect(up()).toBe(2); w.goes(p(0, -11)); w.waits(0.1); expect(w.says.length).toBe(1); expect(up(), 'they go too').toBe(0); expect(w.steps).toEqual([]);
  w.goes(p(0, 0)); w.press(); w.waits(0.2); dens.tick(); w.waits(15); dens.tick(); expect(up()).toBe(4); w.waits(20); expect(w.steps, 'nobody has it before they are beaten').toEqual([]); for (const f of w.r.fight.foes) f.hit({ amount: 99999, poise: 0, knock: 0, heavy: true, dx: 0, dz: -1 } as never);
  w.waits(1.2); expect(w.steps).toEqual([1]); expect(up()).toBe(0);
});
it('is paid once like any contract, and rests then', async () => {
  const visit = new Visit(new City(null), null), haul = new Haul(visit, visit.quests.book.get('m3')!), mmo = new Mmo(), notes: Note[] = [], r = await ring({ level: 3 }); mmo.on((n) => notes.push(n));
  const work: Work = { kind: 'find', at: [p(0, 5)], word: 'Ask', no: 'No' }, g = new Grounds({ id: 'g', name: 'G', levels: [1, 3], camps: [{ id: 'g.camp', name: 'Camp', level: 3, respawn: 20, mark: p(0, 60), box: { min: p(-3, 57, -9), max: p(3, 63, 9) }, bands: [[{ kind: 'cleaver_boy', own: OWN.cleaver!, at: p(0, 60) }]] }], rares: [], jobs: [workOf('g.ask', 'Ask', 'Ask them', work)] }, r.fight, visit, haul, mmo), step = (): void => { for (let i = 0; i < 40; i++) g.tick(1 / 60); }; step();
  const { on } = (g as unknown as { save: { on: Record<string, unknown> } }).save;
  expect(on).toEqual({}); expect(g.begun).toBeNull(); expect(g.take('g.ask')).toBe(true);
  expect(Object.keys(on)).toEqual(['g']); const had = visit.earner.total, now = g.begun!; expect(now.have).toBe(0); g.steps(now.job, 1); step();
  expect(visit.earner.total).toBeGreaterThan(had); expect(notes.filter((n) => n.type === 'task').map((n) => (n as { what: string }).what)).toEqual(['new', 'done']); expect(g.begun).toBeNull(); expect(on).toEqual({}); expect(g.none).toMatch(/^New work in/);
});
