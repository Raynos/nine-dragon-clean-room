// Exercise the street's real offers, saved jobs and tracker as independent decisions.
import { expect, it } from 'vitest';
import { board, jobs } from '../../src/districts/dragon-gate/work';
import type { Act, Go, Page } from '../../src/menu/data';
import { followed, tracked } from '../../src/mmo/hud/quests';
import { Mmo, type Mark, type Task } from '../../src/mmo/state';
import { Grounds, workOf, type Ground } from '../../src/zone/grounds';
import { Haul } from '../../src/zone/haul';
import type { Offer, Zone } from '../../src/zone/open';
import camps from '../../src/zone/open/camps';
import taken from '../../src/zone/open/taken';
import errandPart from '../../src/zone/parts/errand';
import jobsPart from '../../src/zone/parts/jobs';
import { errand } from '../../src/zone/pay';
import { Doing } from '../../src/zone/works';
import { ring } from '../combat/ring';
import { GROUND } from '../zone/a-street';
import { SaveShelf } from './saves/shelf';

const square: Ground = { id: 'dragon-gate', name: 'Square', levels: [1, 3], jobs, board, camps: [], rares: [] };
const stair = 'red-door.no-toll';
const go = (page: Page, word: string) => (page.rows().find(r => 'go' in r && r.go === word) as Go).open();
const act = (page: Page, word: string) => (page.rows().find(r => 'act' in r && r.act === word) as Act).do();

async function enter(ground = square, shelf = new SaveShelf()) {
  const visit = shelf.visit(), mmo = new Mmo(), haul = new Haul(visit, visit.quests.book.get('m3')!), r = await ring({ level: 3 });
  const goals = visit.file.hero.get(jobsPart);
  let offers: readonly Offer[] = [], menu: Page | null = null;
  const o = {
    ground, visit, mmo, haul, place: ground.id, fight: r.fight, clock: visit.city.clock,
    game: { hero: r.hero, light: {}, sound() {} }, soon() {},
    offers(all: readonly Offer[]) { offers = all; }, tasks(all: readonly Task[]) { mmo.tasks = all; }, marks(all: readonly Mark[]) { mmo.marks = all; },
    menu(make: (shut: () => void) => Page) { menu = make(() => { menu = null; }); },
  } as unknown as Zone;
  const away = await taken.begin({ ...o, tasks: () => {} });
  const here = camps.begin(o);
  const tick = () => { here.tick(0.3); away.tick(); };
  const review = () => { offers.find(p => p.id === 'work')!.press(); return menu!; };
  mmo.log('story', [{ id: 'main', kind: 'main', state: 'running', name: 'The Door', lines: [] }, { id: 'side', kind: 'side', state: 'running', name: 'Side', lines: [] }]);
  mmo.followed = 'side';
  tick();
  return { shelf, visit, mmo, goals, tick, review, end: () => { here.end(); away.end(); } };
}

it('keeps arrival, inspection, refusal, acceptance and tracking separate, and never tracks a board', async () => {
  const { mmo, goals, tick, review, visit, shelf } = await enter();
  expect(goals.on).toEqual({});
  expect(tracked(mmo).map(q => q.id)).toEqual(['side', 'main']);
  const details = go(review(), 'Nobody pays to climb');
  expect(JSON.stringify(details.rows())).toMatch(/coins.*XP/);
  expect(goals.on).toEqual({});
  act(details, 'Not now');
  tick();
  expect(goals.on).toEqual({});
  expect(goals.mine).toBeNull();
  const next = go(review(), 'Nobody pays to climb');
  act(next, 'Accept');
  expect(goals.on).toEqual({ 'red-door': { id: stair, have: 0 } });
  expect(goals.mine).toBeNull();
  act(next, 'Keep current goal');
  tick();
  expect(followed(mmo)?.id).toBe('side');
  expect(mmo.tasks.find(t => t.id === stair)).toMatchObject({ area: 'Red Door' });
  expect(mmo.pins.filter(p => p.kind === 'goal')).toHaveLength(0);
  expect(visit.keep()).toBe('kept');
  const back = await enter(square, shelf);
  expect(back.mmo.job).toBeNull();
  expect(followed(back.mmo)?.id).toBe('side');
  back.mmo.chooseJob(stair);
  expect(back.goals.mine).toBe(stair);
  expect(back.visit.keep()).toBe('kept');
  const third = await enter(square, shelf);
  expect(third.mmo.job).toBe(stair);
  third.mmo.chooseJob(null);
  expect(third.goals.mine).toBeNull();
  expect(followed(third.mmo)?.id).toBe('side');
});

it('allows tracking from the accepted offer and switching back to the original story', async () => {
  const { goals, mmo, review, tick } = await enter();
  const terms = go(review(), 'The pickpocket');
  act(terms, 'Accept');
  expect(mmo.job).toBeNull();
  act(terms, 'Track');
  tick();
  expect(goals.mine).toBe('dragon-gate.pickpocket');
  expect(followed(mmo)?.id).toBe(goals.mine);
  expect(mmo.pins.some(p => p.kind === 'goal')).toBe(true);
  mmo.chooseJob(null);
  tick();
  expect(followed(mmo)?.id).toBe('side');
  expect(mmo.pins.some(p => p.kind === 'goal')).toBe(false);
  expect(goals.on['dragon-gate']?.id).toBe('dragon-gate.pickpocket');
});

it('requires consent in a district without a board and lets a player find and switch to a distant accepted job', async () => {
  const first = await enter();
  const terms = go(first.review(), 'Nobody pays to climb');
  act(terms, 'Accept');
  act(terms, 'Track');
  expect(first.visit.keep()).toBe('kept');
  first.end();
  const local = { ...GROUND }; delete local.board;
  const { goals, mmo, tick, visit } = await enter(local, first.shelf);
  expect(goals.on[GROUND.id]).toBeUndefined();
  expect(goals.mine).toBe(stair);
  const job = mmo.quests.find(q => q.kind === 'contract' && q.state === 'new' && q.id === 'stair-street.toll')!;
  expect(job.pays?.coins).toBeGreaterThan(0);
  expect(job.lines.map(l => l.text).join(' ')).toMatch(/level/i);
  expect(job.accept!()).toBe(true);
  expect(job.accept!()).toBe(false);
  tick();
  expect(goals.on[GROUND.id]).toMatchObject({ id: job.id, have: 0 });
  expect(goals.mine).toBe(stair);
  mmo.chooseJob(job.id); tick();
  expect(followed(mmo)?.id).toBe(job.id);
  const away = await mmo.otherJobs!();
  expect(away.find(t => t.id === stair)).toMatchObject({ name: 'Nobody pays to climb' });
  mmo.chooseJob(stair);
  expect(goals.mine).toBe(stair);
  expect(visit.keep()).toBe('kept');
  expect(first.shelf.visit().file.hero.get(jobsPart).mine).toBe(stair);
});

it('rechecks the destination before acceptance and never replaces a different contract there', async () => {
  const { goals, review } = await enter();
  const terms = go(review(), 'Nobody pays to climb');
  goals.on['red-door'] = { id: 'red-door.ten', have: 3 };
  act(terms, 'Accept');
  expect(goals.on['red-door']).toEqual({ id: 'red-door.ten', have: 3 });
  expect(goals.mine).toBeNull();
});

it('shows when work will be back on a quiet street without putting it on the tracker', async () => {
  const shelf = new SaveShelf(), start = shelf.visit(), at = { x: 0, y: 1, z: 0 };
  const errand = workOf('lane.knock', 'Who is home?', 'Ask at the door', { kind: 'find', word: 'Knock', at: [at], no: 'No reply' });
  const lane: Ground = { id: 'lane', name: 'The lane', jobs: [errand], levels: [1, 3], camps: [], rares: [] };
  start.file.hero.get(jobsPart).paid[errand.id] = start.city.clock.now + 60;
  expect(start.keep()).toBe('kept');
  const { mmo, visit, tick, goals } = await enter(lane, shelf);
  const status = () => mmo.quests.find(q => q.kind === 'contract');
  expect(status()?.lines[0]?.text).toBe('New work in 1 min');
  expect(status()?.accept).toBeUndefined();
  expect(followed(mmo)?.id).toBe('side');
  visit.city.clock.tick(60); tick();
  expect(status()).toBeUndefined();
  expect(mmo.marks.some(m => m.id === errand.id + '.asks')).toBe(true);
  expect(goals.on).toEqual({});
  expect(followed(mmo)?.id).toBe('side');
});

it('keeps a chosen tea delivery and the deadline in a third street, including its half pay after reload', async () => {
  const shelf = new SaveShelf(), start = shelf.visit(), id = 'hot-tea';
  Object.assign(start.file.hero.get(errandPart), { id, step: 'go', until: start.city.clock.now + 10 });
  start.file.hero.get(jobsPart).mine = id;
  expect(start.keep()).toBe('kept');
  const visit = shelf.visit(), mmo = new Mmo(), pay = errand('side', visit.earner.person.level);
  const away = await taken.begin({
    mmo, visit, clock: visit.city.clock, game: {}, soon() {},
    tasks(all: readonly Task[]) { mmo.tasks = all; },
  } as unknown as Zone);
  away.tick();
  expect(followed(mmo)).toMatchObject({ id, at: { x: -5.4, y: 226.05, z: 123.9 }, pays: pay });
  expect(mmo.pins).toHaveLength(1);
  visit.city.clock.tick(10);
  away.tick();
  expect(followed(mmo)?.lines[0]?.text).toContain('half the pay');
  expect(followed(mmo)?.pays?.coins).toBe(Math.round(pay.coins / 2));
  mmo.chooseJob(null);
  away.tick();
  expect(followed(mmo)).toBeNull();
  expect(mmo.pins).toHaveLength(0);
  expect(await mmo.otherJobs!()).toMatchObject([{ id, pays: { coins: Math.round(pay.coins / 2) } }]);
  expect(visit.keep()).toBe('kept');
  const next = shelf.visit();
  expect(next.file.hero.get(jobsPart).mine).toBeNull();
  expect(next.file.hero.get(errandPart).id).toBe(id);
  away.end();
});

it('keeps the Governor referral and local record as one contract with one fourfold reward', async () => {
  const { zone: engine } = await import('../../src/districts/engine-row/zone');
  const { zone: roof } = await import('../../src/districts/last-roof/zone');
  const shelf = new SaveShelf(), visit = shelf.visit(), id = 'last-roof.governor-stops';
  Object.assign(visit.earner.person, { level: 20, told: 20 });
  const haul = new Haul(visit, visit.quests.book.get('m1')!), mmo = new Mmo(), r = await ring({ level: 20 });
  const jobs = visit.file.hero.get(jobsPart);
  jobs.done = 4;
  const g = new Grounds(engine, r.fight, visit, haul, mmo);
  expect(haul.level).toBe(20);
  const referral = g.choices().find(c => c.job.id === id)!.job;
  expect(referral.in).toBe(roof.id);
  expect(g.take(id)).toBe(true);
  jobs.mine = id;
  expect(jobs.on).toEqual({ [roof.id]: { id, have: 0 } });
  expect(visit.keep()).toBe('kept');
  g.end();
  const back = shelf.visit(), again = back.file.hero.get(jobsPart), pay = errand('contract', 20), before = back.earner.person.coins;
  const local = new Grounds(roof, (await ring({ level: 20 })).fight, back, new Haul(back, back.quests.book.get('m1')!), new Mmo());
  expect(again.mine).toBe(id);
  const job = local.job!;
  expect(job).toMatchObject({ id, pays: 4 });
  expect(job.pays).toBe(referral.pays);
  expect(local.take(id)).toBe(false);
  local.steps(job, 1);
  local.steps(job, 1);
  expect(back.earner.person.coins).toBe(before + pay.coins * 4);
  expect(again.done).toBe(5);
  expect(again.on).toEqual({});
  expect(again.mine).toBeNull();
  expect(again.paid[id]).toBe(back.city.clock.now + 600);
  expect(local.take(id)).toBe(false);
  local.end();
});

it('carries the original delivery deadline through a save and gives a fresh full time only after a new pickup', async () => {
  const shelf = new SaveShelf(), at = { x: 0, y: 50, z: 0 };
  const hot = workOf('lane.hot', 'Hot lunch', 'Collect lunch', {
    kind: 'bring', take: { at, word: 'Collect' }, give: { at: { ...at, x: 4 }, word: 'Give' }, to: 'Deliver lunch', secs: 30,
  });
  const load = async () => {
    const visit = shelf.visit(), mmo = new Mmo(), r = await ring({ level: 1 }), haul = new Haul(visit, visit.quests.book.get('m1')!);
    const g = new Grounds({ id: 'lane', name: 'Lane', levels: [1, 2], jobs: [hot], camps: [], rares: [] }, r.fight, visit, haul, mmo);
    const game = { hero: r.hero, sound() {} } as unknown as Zone['game'];
    return { visit, g, o: { mmo, haul, fight: r.fight, game } };
  };
  const a = await load();
  expect(a.g.take(hot.id)).toBe(true);
  a.visit.city.clock.tick(12);
  expect(a.g.begun?.left).toBeCloseTo(18);
  expect(a.visit.keep()).toBe('kept');
  const { g, visit, o } = await load(), now = g.begun!;
  const work = new Doing(hot.id, hot.name, hot.text, now.work, now.have, now.turn, o, n => g.steps(hot, n), now.left);
  expect(work.lines[0]!.text).toContain('0:18');
  const stale = work.offers[0]!;
  visit.city.clock.tick(18); work.tick(1 / 60, g.begun?.left);
  stale.press();
  expect(g.begun?.have).toBe(0);
  expect(visit.file.hero.get(jobsPart).paid).toEqual({});
  expect(work.offers[0]!.word).toBe('Collect');
  const pickup = work.offers[0]!;
  pickup.press();
  pickup.press();
  expect(g.begun?.left).toBe(30);
  expect(work.lines[0]!.text).toContain('0:30');
  work.offers[0]!.press();
  expect(g.job).toBeNull();
  expect(g.take(hot.id)).toBe(false);
  expect(visit.keep()).toBe('kept');
  const back = await load();
  expect(back.g.take(hot.id)).toBe(false);
  back.visit.city.clock.tick(600);
  expect(back.g.job).toBeNull();
  expect(back.g.take(hot.id)).toBe(true);
});
