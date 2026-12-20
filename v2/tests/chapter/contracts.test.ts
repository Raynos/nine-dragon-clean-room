import { describe, expect, it } from 'vitest';
import { Bot, ORDINARY } from '../../src/combat/bot';
import { read, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { standOn } from '../../src/game/where';
import { ORDER } from '../../src/ground/atlas';
import { StackCity } from '../../src/ground/stack';
import type { Vec } from '../../src/core/hook';
import { walk } from './walk';

type Walk = Awaited<ReturnType<typeof walk>>;
const city = new StackCity();
const board = 'dragon-gate-square:square-board';
const jobs = ({ game }: Walk) => game.chapter!.contracts;
const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

async function start() {
  standOn(city);
  const save = freshSave();
  save.progress.level = 4;
  save.spot = { at: city.spot(board), on: board };
  const w = await walk('board work', save);
  w.tick(25);
  return w;
}

async function reload(w: Walk) {
  const s = read(write(w.game.kept()));
  if (!s || s === 'newer') throw new Error('Contract save did not read back');
  const next = await walk('board work restored', s.save);
  next.tick(25);
  return next;
}

function use(w: Walk, term: string): void {
  w.tick(3);
  expect(w.game.prompt?.text, JSON.stringify(w.hero.pos)).toContain(term);
  w.hand.tap('interact');
  w.tick();
}

function take(w: Walk, id: string): void {
  use(w, 'Read the work board');
  expect(jobs(w).board).toBe('square');
  expect(jobs(w).accept(id)).toBe(true);
  expect(jobs(w).board).toBeNull();
}

function place(w: Walk, p: Vec): void {
  w.hero.teleport({ ...p, y: p.y + .1 });
  w.tick(24);
}

function fight(w: Walk, den: string): void {
  use(w, 'Challenge');
  const bot = new Bot(w.game.fight, ORDINARY, den);
  for (let i = 0; i < 2500 && !w.game.fight.dens.cleared(den); i++) {
    bot.think();
    w.game.tick(bot.hand, bot.look);
  }
  expect(w.game.fight.dens.cleared(den)).toBe(true);
}

function follow(w: Walk, path: readonly Vec[], withEscort = false): void {
  for (const p of path) {
    for (let i = 0; i < 650 && dist(w.hero.pos, p) > .7; i++) {
      const escort = jobs(w).escort;
      const wait = withEscort && escort && dist(escort.pos, w.hero.pos) > 8;
      w.look.yaw = Math.atan2(w.hero.pos.x - p.x, w.hero.pos.z - p.z);
      w.hand.move.y = wait ? 0 : dist(w.hero.pos, p) < 1.5 ? .35 : .75;
      w.tick();
    }
    w.hand.move.y = 0;
    w.tick(8);
    expect(dist(w.hero.pos, p), `walking to ${JSON.stringify(p)} · at ${JSON.stringify(w.hero.pos)}`).toBeLessThan(1);
  }
}

describe('work boards', () => {
  it('offers all four types in each open district and leaves the selected story objective alone', async () => {
    const w = await start(), work = jobs(w), story = w.game.log.save.tracked;
    expect(work.list('station')).toEqual([]);
    take(w, 'square-recover');
    expect(w.game.log.save.tracked).toBe(story);
    expect(work.current?.contract.kind).toBe('recover');
    expect(work.abandon()).toBe(true);
    for (const flag of ['bounty', 'market-open', 'steps-open', 'ward-open', 'vein-open']) w.game.log.raise(flag);
    for (const district of ORDER) {
      expect(work.list(district).map((c) => c.kind)).toEqual(['clear', 'hunt', 'recover', 'escort']);
      expect(w.nav.nearest(work.boardAt(district), .75)).toBeTruthy();
      const escort = work.list(district).find((c) => c.kind === 'escort')!;
      const from = w.game.at(escort.at as string);
      const route = w.nav.path(from, work.boardAt(district));
      expect(route?.some((p) => p.drop), `${district} escort route`).toBe(false);
    }
  });

  it('takes a tool bag from the laundry turn, persists the claim and caps duplicate payments', async () => {
    const w = await start();
    take(w, 'square-recover');
    const next = await reload(w);
    const pickup = jobs(next).current?.at;
    expect(pickup?.y).toBeCloseTo(257);
    place(next, { x: -107, y: 257, z: -49 });
    follow(next, [pickup!]);
    use(next, 'Pick up the tool bag');
    expect(jobs(next).current?.phase).toBe('return');
    const back = await reload(next);
    expect(jobs(back).current?.phase).toBe('return');
    back.put(board);
    use(back, 'Read the work board');
    const before = back.game.progress.save.coins;
    const coins = jobs(back).current!.contract.coins;
    expect(jobs(back).claim()).toBe(true);
    expect(jobs(back).claim()).toBe(false);
    expect(jobs(back).accept('square-recover')).toBe(false);
    expect(back.game.progress.save.coins).toBe(before + coins);

    const paid = await reload(back);
    expect(jobs(paid).current).toBeNull();
    expect(jobs(paid).cooldown('square-recover')).toBeGreaterThan(100);
    paid.game.save.seconds += 121;
    paid.put(board);
    take(paid, 'square-recover');
    expect(jobs(paid).current?.phase).toBe('active');
  });

  it('reports a fully cleared Underdeck camp, and can hunt a fresh Toll Collector after an earlier kill', async () => {
    let w = await start();
    take(w, 'square-clear');
    place(w, jobs(w).current!.at);
    fight(w, 'square-den-1');
    expect(jobs(w).current?.phase).toBe('return');
    w = await reload(w);
    expect(jobs(w).current?.phase).toBe('return');
    w.put(board);
    use(w, 'Read the work board');
    expect(jobs(w).claim()).toBe(true);
    jobs(w).leave();
    w.put('dragon-gate-square:square-elite');
    fight(w, 'square-elite');
    w.put(board);
    take(w, 'square-hunt');
    expect(jobs(w).current?.phase).toBe('active');
    w.tick(15);
    expect(jobs(w).current?.phase).toBe('active');
    const post = jobs(w).current!.at;
    place(w, { ...post, x: post.x - 6.5 });
    expect(w.game.fight.dens.cleared('square-elite')).toBe(false);
    follow(w, [post]);
    fight(w, 'square-elite');
    expect(jobs(w).current?.phase).toBe('return');
  });

  it('waits if separated, resumes from the saved position and walks Mrs. Lam back to the Square', async () => {
    const w = await start();
    take(w, 'square-escort');
    place(w, jobs(w).current!.at);
    use(w, 'Walk with Mrs. Lam');
    const origin = { ...jobs(w).escort!.pos };
    follow(w, [{ x: 30, y: 250, z: -31 }], true);
    w.tick(45);
    const detour = { ...jobs(w).escort!.pos };
    expect(dist(detour, origin)).toBeGreaterThan(1.5);
    w.put(board);
    expect(jobs(w).current?.text).toContain('Return to Mrs. Lam');
    expect(jobs(w).escort!.pos).toEqual(detour);
    const back = await reload(w);
    expect(dist(jobs(back).escort!.pos, detour)).toBeLessThan(.75);
    place(back, detour);
    const end = jobs(back).boardAt('square');
    const path = back.nav.path(back.hero.pos, end);
    expect(path?.some((p) => p.drop)).toBe(false);
    follow(back, path!, true);
    back.tick(240);
    expect(jobs(back).current?.phase, JSON.stringify(jobs(back).escort?.pos)).toBe('return');
    expect(jobs(back).escort?.walking).toBe(false);
    back.put(board);
    use(back, 'Read the work board');
    expect(jobs(back).claim()).toBe(true);
    expect(jobs(back).escort).toBeNull();
  });
});
