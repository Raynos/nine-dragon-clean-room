import { expect, it } from 'vitest';
import { Bot, ORDINARY } from '../../src/combat/bot';
import { MAIN } from '../../src/chapter/campaign';
import { districtAt } from '../../src/chapter/connections';
import { chapterStock } from '../../src/chapter/economy';
import { postings, transmission } from '../../src/chapter/relay';
import { districtShop } from '../../src/chapter/vendors';
import type { Vec } from '../../src/core/hook';
import { asks } from '../../src/game/items';
import { read, settleIn, write } from '../../src/game/save';
import { freshSave, type GameSave } from '../../src/game/state';
import { standOn } from '../../src/game/where';
import { DISTRICTS, ORDER, type District } from '../../src/ground/atlas';
import { StackCity } from '../../src/ground/stack';
import { M } from '../../src/metrics';
import { walk } from './walk';

type Play = Awaited<ReturnType<typeof walk>>;
type Ending = 'pursue-ma' | 'open-gates';
const city = new StackCity();
const work = ({ game }: Play) => game.chapter!.contracts;
const board = (district: District) => `${DISTRICTS[district].id}:${district}-board`;
let ground: Promise<Play['nav']> | undefined;

function ending(choice: Ending, on: string): GameSave {
  standOn(city);
  const save = freshSave(), pursuit = choice === 'pursue-ma';
  save.quests.done = MAIN.map(q => q.id);
  save.quests.flags = pursuit ? [choice, 'escape-seal', 'han-spared', 'hawk-spared'] :
    [choice, 'escape-evacuated', 'escape-release', 'han-finished', 'hawk-finished'];
  save.spot = { on, at: city.spot(on) };
  save.seconds = 1_510;
  save.progress = { ...save.progress, level: 6, coins: 900, bankedXp: 460 };
  return save;
}

async function reopen(seed: string, save: GameSave): Promise<Play> {
  const loaded = read(write(save));
  if (!loaded || loaded === 'newer') throw Error('could not reopen the chapter ending');
  const nav = await (ground ??= walk('Read the return routes').then(({ nav, phys }) => {
    phys.world.free();
    return nav;
  }));
  const was = loaded.save.spot.at, at = settleIn(loaded, nav);
  expect(Math.hypot(was.x - at.x, was.y - at.y, was.z - at.z)).toBeLessThan(1.5);
  loaded.save.spot.at = at;
  const player = await walk(seed, loaded.save);
  player.tick(20);
  expect(player.hero.grounded).toBe(true);
  return player;
}

function use(s: Play, text: string): void {
  s.tick(3);
  expect(s.game.prompt?.text, JSON.stringify(s.hero.pos)).toBe(text);
  s.hand.tap('interact');
  s.tick();
}

function go(s: Play, target: Vec): void {
  const path = s.nav.path(s.hero.pos, target);
  expect(path, JSON.stringify({ from: s.hero.pos, to: target })).toBeTruthy();
  for (const p of [...path!, target]) {
    for (let i = 0; i < 780; i++) {
      const x = s.hero.pos.x - p.x, z = s.hero.pos.z - p.z, d = Math.hypot(x, z);
      if (d < .43 && Math.abs(s.hero.pos.y - p.y) < 1.25) break;
      s.look.yaw = Math.atan2(x, z);
      s.hand.move.y = d < .75 ? .42 : .8;
      s.tick();
    }
    s.hand.move.y = 0;
    s.tick(4);
    expect(Math.hypot(s.hero.pos.x - p.x, s.hero.pos.y - p.y, s.hero.pos.z - p.z), JSON.stringify(p)).toBeLessThan(1.5);
  }
}

it.each(['pursue-ma', 'open-gates'] as const)('keeps all six return routes and the %s street bulletin after Continue', async (choice) => {
  const signal = choice === 'pursue-ma' ? 'seal' : 'relay';
  const counters = ['seven', 'pang', 'ho', 'fei', 'fong', 'chow'] as const;
  for (const [i, district] of ORDER.entries()) {
    const s = await reopen(choice, ending(choice, board(district))), { game } = s;
    try {
      expect(game.over).toBe(true);
      expect(game.connections!.closed).toEqual([]);
      expect(game.chapter!.escape.state).toMatchObject({ phase: 'idle', obstacles: [] });
      expect(game.chapter!.escape.checkpoint).toBeNull();
      expect(game.log.flag(choice)).toBe(true);
      expect(game.log.flag(choice === 'pursue-ma' ? 'escape-seal' : 'escape-evacuated')).toBe(true);
      expect(transmission(game.log, null)).toBe(signal);
      expect(postings(game.log, district).map(p => p.lines[0])).toContain(signal === 'seal' ? 'ma.order' : 'tenant.order');
      expect(postings(game.log, district).map(p => p.title)).not.toContain('Recovery notice');
      expect(work(s).list(district)).toHaveLength(4);
      expect(game.chapter!.hunts.campAt(`${district}-den-1`)).toBeTruthy();
      expect(game.chapter!.hunts.campAt(`${district}-elite`)).toBeTruthy();
      expect(districtShop(game, counters[i])).toBeTruthy();
      expect(game.fight.fighter.level).toBe(6);
    } finally { s.phys.world.free(); }
  }
}, 30000);

it('walks the Station’s renewed work route, pays once and opens it again on the city clock', async () => {
  const on = board('station'), s = await reopen('After the passenger relay', ending('open-gates', on));
  const job = 'station-recover', jobs = work(s);
  use(s, 'Read the work board');
  expect(jobs.accept(job)).toBe(true);
  expect(jobs.track(true)).toBe(true);
  go(s, jobs.current!.at);
  use(s, 'Pick up the dispatch key');
  go(s, jobs.current!.at);
  use(s, 'Read the work board');
  const coins = s.game.progress.save.coins, pay = jobs.current!.contract.coins;
  expect(jobs.claim()).toBe(true);
  expect(jobs.claim()).toBe(false);
  expect(s.game.progress.save.coins).toBe(coins + pay);
  const back = await reopen('Return to the ticket window', s.game.kept()), next = work(back);
  go(back, next.boardAt('station'));
  use(back, 'Read the work board');
  expect(next.accept(job)).toBe(false);
  const claimed = back.game.save.contracts!.claimed[job];
  expect(next.cooldown(job)).toBeCloseTo(120 - (back.game.save.seconds - claimed));
  next.leave();
  back.tick(Math.ceil(120 / M.tick));
  expect(next.cooldown(job)).toBe(0);
  use(back, 'Read the work board');
  expect(next.accept(job)).toBe(true);
  expect(next.current?.phase).toBe('active');
  expect(back.game.progress.save.coins).toBe(coins + pay);
  expect(back.game.over).toBe(true);
}, 30000);

it('returns through the Freight Hall’s entrance for ten paid clears while level seven stays gated', async () => {
  const id = 'station-den-1', on = 'through-tower-station:station-den-1';
  const s = await reopen('Returns to the Freight Hall', ending('pursue-ma', on));
  const { game } = s, { fight, progress } = game, hunts = game.chapter!.hunts;
  const post = hunts.campAt(id)!, entry = hunts.entrance(id)!;
  const waiting = Array.from({ length: 32 }, (_, i) => {
    const a = i * Math.PI / 16;
    return s.nav.nearest({ x: post.x + Math.sin(a) * 14, y: post.y, z: post.z + Math.cos(a) * 14 }, 3);
  }).find(p => p && districtAt(p) === 'station' && Math.hypot(p.x - post.x, p.y - post.y, p.z - post.z) > 9 &&
    Math.hypot(p.x - entry.x, p.y - entry.y, p.z - entry.z) > 6 && s.nav.path(p, post, 4_000));
  expect(waiting).toBeTruthy();
  const rows: { seconds: number; coins: number; parts: number; down: number; affordable: number }[] = [];
  for (let cycle = 1; cycle <= 10; cycle++) {
    const bot = new Bot(fight, ORDINARY, `return ${cycle}`), start = game.save.seconds;
    const { coins } = progress.save, { parts } = game.save.gear, down = game.downs;
    fight.dens.engage(id);
    for (let i = 0; i < 2_700 && !fight.dens.cleared(id); i++) {
      bot.think();
      game.tick(bot.hand, bot.look);
    }
    expect(fight.dens.cleared(id), `clear ${cycle}`).toBe(true);
    const earned = progress.save.coins - coins;
    expect(earned).toBeGreaterThan(0);
    const stock = chapterStock(game.save.gear, progress.save.level, game.log.save.flags, 'pang', game.save.seconds);
    rows.push({ seconds: Number((game.save.seconds - start).toFixed(1)), coins: earned,
      parts: game.save.gear.parts - parts, down: game.downs - down, affordable: stock.filter(i => asks(i) <= progress.save.coins).length });
    if (cycle === 10) break;
    go(s, waiting!);
    const due = fight.dens.returnIn(id);
    expect(due).toBeGreaterThan(0);
    s.tick(Math.ceil(due! / M.tick) + 3);
    for (let i = 0; i < 120 && !fight.dens.of(id).length; i++) s.tick();
    const fresh = fight.dens.of(id);
    expect(fresh, JSON.stringify({ cycle, on: s.hero.pos, post, entry, waiting, cooldown: fight.dens.returnIn(id) })).toHaveLength(3);
    expect(fresh.every(f => !f.awake && f.race)).toBe(true);
    go(s, post);
  }
  expect(rows).toHaveLength(10);
  expect(progress.save).toMatchObject({ level: 6, xp: 0 });
  expect(progress.save.bankedXp!).toBeGreaterThan(460);
  expect(game.over).toBe(true);
  console.info('Freight Hall returns', { first: rows[0], tenth: rows.at(-1), totalCoins: rows.reduce((n, r) => n + r.coins, 0) });
}, 60000);

it('offers Chow’s rare report after Ma leaves even when Borrowed Heat is available', async () => {
  const on = 'dragon-vein:return-line';
  const s = await reopen('Chow’s report', ending('pursue-ma', on)), { game } = s;
  expect(game.log.open(game.log.get('borrowed-heat'))).toBe(true);
  expect(game.folk.of('ma').pos.y).toBeLessThan(0);
  const p = game.folk.of('chow').pos;
  go(s, { x: p.x + 3.45, y: p.y, z: p.z });
  s.look.yaw = Math.PI / 2;
  use(s, 'Ask Chow about Blue Rupture');
  expect(game.note).toBe(game.chapter!.hunts.report('vein'));
});
