import { expect, it } from 'vitest';
import { PUMP_CREW } from '../../src/chapter/fish-pump';
import { PUMPS } from '../../src/chapter/market';
import type { Vec } from '../../src/core/hook';
import { tellLive } from '../../src/combat/events';
import { read, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { standOn } from '../../src/game/where';
import { StackCity } from '../../src/ground/stack';
import { M } from '../../src/metrics';
import { FISH_PUMP } from '../../src/places/stack/fish-pump';
import { walk } from './walk';

type Play = Awaited<ReturnType<typeof walk>>;
type Mission = 'red-pole' | 'forty-thousand';

// (a fresh save asks where the first step of the story is, before there is a game)
standOn(new StackCity());
async function start(assisted = false, mission?: Mission, seed = 0) {
  const save = freshSave();
  save.quests.done.push(...['dead-drop', 'price-on-your-arm', 'red-pole', 'eighteen-down', 'the-surgeon', 'hawk', 'the-engineer', 'forty-thousand']
    .filter((q) => q !== mission));
  save.quests.flags.push('bounty', 'market-open', 'steps-open', 'ward-open', 'vein-open');
  if (assisted) save.quests.flags.push('market-quiet');
  if (mission) {
    save.quests.on[mission] = (await walk('Goldfish Steps')).game.log.get(mission).steps.findIndex((s) => s.goal.do === 'activity');
    expect(save.quests.on[mission]).toBeGreaterThanOrEqual(0);
    if (mission === 'forty-thousand') save.quests.flags.push('open-gates', 'last-call');
    save.fishPump = { next: 0, cycle: 0, run: { until: 131, window: 66, read: true, first: 'intake', stage: 1, fighting: false } };
  }
  save.spot = { at: FISH_PUMP.gauge, on: 'west-market/K4' };
  save.seconds = 125;
  save.progress.level = 3;
  const s = await walk(`The pump alarm${seed ? ` ${seed}` : ''}`, save);
  s.tick(12);
  return s;
}
function until(s: Play, seconds: number, check: () => boolean): void {
  for (let i = 0; i < seconds / M.tick && !check(); i++) s.tick();
  expect(check(), JSON.stringify({ hero: s.hero.pos, prompt: s.game.prompt?.text, pump: s.game.chapter!.fishPump.state })).toBe(true);
}
function go(s: Play, p: Vec): void {
  const path = s.nav.path(s.hero.pos, p, 3300);
  expect(path).toBeTruthy();
  s.look.yaw = 0;
  for (const q of [...path!, p]) {
    until(s, 9, () => {
      const dx = q.x - s.hero.pos.x, dz = q.z - s.hero.pos.z, d = Math.hypot(dx, dz), k = Math.min(.65, d) / Math.max(d, .001);
      s.hand.move.x = dx * k;
      s.hand.move.y = -dz * k;
      return d < .4;
    });
  }
  s.hand.move.x = s.hand.move.y = 0;
  s.tick(8);
}
function use(s: Play, label: string, hold = 0): void {
  s.tick(2);
  expect(s.game.prompt?.text).toBe(label);
  if (hold) { s.hand.press('interact'); s.tick(hold); s.hand.release('interact'); }
  else { s.hand.tap('interact'); s.tick(); }
}

it('diagnoses the pump, handles the wrong order and carries partially opened valves across reload', async () => {
  const s = await start(true), p = s.game.chapter!.fishPump;
  expect(p.state.phase).toBe('warning');
  expect(p.state.helpers).toBe(true);
  expect(p.state.seconds).toBeGreaterThan(76);
  use(s, 'Check the failed pump gauge');
  expect(p.state.order).toEqual(['intake', 'outlet', 'prime']);
  go(s, FISH_PUMP.valves.outlet.at);
  const before = p.state.seconds;
  use(s, FISH_PUMP.valves.outlet.text, 32);
  expect(p.state.steps).toBe(0);
  expect(before - p.state.seconds).toBeGreaterThan(3);
  go(s, FISH_PUMP.valves.intake.at);
  use(s, FISH_PUMP.valves.intake.text, 32);
  expect(p.state.valves[0].set).toBe(true);
  const save = read(write(s.game.kept()));
  if (!save || save === 'newer') throw Error('lost the fish pump checkpoint');
  const next = await walk('Fish pipe sequence resumed', save.save), resumed = next.game.chapter!.fishPump;
  next.tick(12);
  expect(resumed.state.steps).toBe(1);
  go(next, FISH_PUMP.valves.outlet.at);
  use(next, FISH_PUMP.valves.outlet.text, 32);
  go(next, FISH_PUMP.valves.prime.at);
  use(next, FISH_PUMP.valves.prime.text, 49);
  expect(resumed.state.phase).toBe('saved');
  expect(resumed.state.outcome).toBe('valves');
  expect(resumed.state.oxygen).toBe(1);
  expect(next.game.log.flag('fish-valves')).toBe(true);
  expect(PUMPS.every((valve) => !next.game.log.flag(valve.flag))).toBe(true);
}, 120_000);

it('lets the owners restore the pumps when the player clears their attackers', async () => {
  const s = await start(), p = s.game.chapter!.fishPump;
  go(s, FISH_PUMP.gang);
  expect(s.game.fight.foes.some((f) => f.den === PUMP_CREW)).toBe(false);
  use(s, 'Confront the Carp leaning on the fishmongers');
  expect(p.state.phase).toBe('crew');
  const crew = s.game.fight.foes.filter((f) => f.alive && f.den === PUMP_CREW);
  expect(crew).toHaveLength(3);
  const blow = { amount: 9000, poise: 4, knock: 0, heavy: true, dx: 0, dz: -1 };
  for (const f of crew.slice(1)) f.hit(blow);
  s.tick(4);
  expect(p.state.phase).toBe('crew');
  crew[0].hit(blow);
  s.tick(4);
  expect(p.state.outcome).toBe('crew');
  expect(s.game.log.flag('fish-crew')).toBe(true);
  expect(s.game.log.flag('fish-valves')).toBe(false);
});

it('keeps each defeated attacker and pays the alarm only once across repeated Continue', async () => {
  const s = await start(), p = s.game.chapter!.fishPump;
  const crew = ({ game }: Play) => game.fight.foes.filter(f => f.alive && f.den === PUMP_CREW);
  const restore = async ({ game }: Play) => {
    const save = read(write(game.kept()));
    if (!save || save === 'newer') throw Error('could not reopen the fish pump alarm');
    return walk('Continue at the pump', save.save);
  };
  go(s, FISH_PUMP.gang);
  use(s, 'Confront the Carp leaning on the fishmongers');
  expect(crew(s)).toHaveLength(3);
  const blow = { amount: 9000, poise: 4, knock: 0, heavy: true, dx: 0, dz: -1 };
  crew(s)[1].hit(blow);
  expect(s.game.save.fishPump?.run?.cleared).toBe(2);
  expect(p.state.outcome).toBeNull();

  // Save at the gang because the test isolates reward recovery from route traversal.
  s.game.save.spot = { at: FISH_PUMP.gang, on: 'west-market/K4' };
  const back = await restore(s);
  until(back, 2, () => crew(back).length > 0);
  expect(crew(back).map(f => f.kind.id)).toEqual(['cleaver_boy', 'toll_shooter']);
  const oldCoins = back.game.progress.save.coins;
  for (const f of crew(back)) f.hit(blow);
  expect(back.game.progress.save.coins).toBeGreaterThan(oldCoins);
  const paidCrew = back.game.progress.save.coins;
  expect(back.game.save.fishPump?.run?.cleared).toBe(7);
  expect(back.game.log.flag('fish-crew')).toBe(false);

  const last = await restore(back);
  last.tick(10);
  expect(crew(last)).toHaveLength(0);
  expect(last.game.progress.save.coins).toBe(paidCrew + 7);
  expect(last.game.chapter!.fishPump.state.outcome).toBe('crew');
  const again = await restore(last);
  again.tick(10);
  expect(again.game.progress.save.coins).toBe(paidCrew + 7);
  expect(again.game.save.fishPump?.cycle).toBe(1);
});

/** the pump crew and the Car Deck camp at once, for 15 seconds */
async function both(level: number, seed: number) {
  const s = await start(false, undefined, seed), { game } = s, { fight } = game;
  fight.fighter.grow(level, fight.fighter.tier);
  const camp = 'market-den-1';
  const starts = new Set<number>();
  const counts = { overlap: 0, cross: 0, most: 0, flight: 0, hits: 0, hidden: Infinity, costly: Infinity };
  const sources = new Set<string>();
  fight.on((e) => {
    if (e.type === 'tell') starts.add(e.tell.id);
    if (e.type !== 'hurt') return;
    expect(starts.has(e.tell.id)).toBe(true);
    const elapsed = fight.time - e.tell.t0;
    if (!fight.inView(e.tell.foe)) counts.hidden = Math.min(counts.hidden, elapsed);
    if (e.amount > fight.fighter.maxHp * .25) counts.costly = Math.min(counts.costly, elapsed);
    counts.hits++;
  });
  go(s, FISH_PUMP.gang);
  use(s, 'Confront the Carp leaning on the fishmongers');
  expect(fight.foes.some((f) => f.awake && f.den === PUMP_CREW)).toBe(true);
  // Use the route through the Food Deck and across the Car Deck entrance.
  go(s, { x: -16, y: 248, z: 56 });
  go(s, { x: -23.4, y: 246.96, z: 47 });
  go(s, { x: -43.7, y: 238, z: 50 });
  fight.dens.engage(camp);
  expect(fight.foes.some((f) => f.awake && f.den === camp)).toBe(true);
  // Keep the camera free so closing melee and the gun both get a turn.
  for (let i = 0; i < 900; i++) {
    // (he hardly defends himself, and would be down in eight seconds: a camp that starts further off had no time for its turn)
    if (i % 30 === 0) fight.fighter.hp = fight.fighter.maxHp;
    expect(fight.fighter.down).toBe(false);
    if (i % 100 === 0) {
      const visible = fight.foes.find((f) => f.awake && f.alive && f.kind.id === 'toll_shooter');
      if (visible) s.look.yaw = Math.atan2(s.hero.pos.x - visible.pos.x, s.hero.pos.z - visible.pos.z);
    }
    if (level === 3 && fight.fighter.hp < fight.fighter.maxHp * .34 && fight.director.tells.some(t =>
      !t.done && !t.struck && t.attack.strike !== 'shot' && t.strikeAt - fight.time <= .1)) s.hand.tap('dodge');
    // Turn away as a wind-up finishes. Depending on how the gang circles,
    // following the gunner can otherwise put every attacker in view.
    const swing = counts.hidden === Infinity && fight.director.tells.find(t =>
      t.locked && !t.struck && !t.done && t.attack.strike === 'arc' && t.strikeAt - fight.time <= .05);
    const bearing = s.look.yaw;
    if (swing) s.look.yaw = Math.atan2(swing.foe.pos.x - s.hero.pos.x, swing.foe.pos.z - s.hero.pos.z);
    s.tick();
    s.look.yaw = bearing;
    const claiming = new Set(fight.foes.filter((f) => f.act && !f.act.over && f.awake));
    for (const shot of fight.shots.live) if (shot.by !== 'hero') {
      claiming.add(shot.by);
      counts.flight++;
    }
    for (const f of claiming) sources.add(f.den ?? '');
    if (new Set([...claiming].map(f => f.den)).size > 1) counts.cross++;
    counts.most = Math.max(counts.most, claiming.size);
    expect(fight.director.tells.filter(tellLive).every((t) => t.foe.awake || t.flying > 0)).toBe(true);
    if (fight.foes.some((f) => f.awake && f.den === PUMP_CREW) && fight.foes.some((f) => f.awake && f.den === camp)) counts.overlap++;
  }
  console.info('pump overlap', { level, seed, ...counts, sources: [...sources] });
  return { ...counts, sources: [...sources].sort() };
}

// Eight fights of 15 seconds, and not one. Who may attack at once is a rule, and holds in each of them. Whether a certain camp comes to its
// turn, or a blow happens to land from behind the camera, is how one fight went: with one seed the test failed at every change
// to a foe's step or to the hero's dodge, while the rule had never been broken. So those are asked of all eight together.
it.each([3, 6])('counts the pump crew, the Car Deck camp and their shots in one attack budget at level %d (eight fights of 15 s, in which he is kept alive)', async (level) => {
  const all: Awaited<ReturnType<typeof both>>[] = [];
  for (let seed = 0; seed < 8; seed++) {
    const f = await both(level, seed), which = `seed ${seed}`;
    all.push(f);
    expect(f.overlap, which).toBeGreaterThan(60);
    expect(f.most, which).toBeLessThanOrEqual(level <= 3 ? 1 : 2);
    if (level <= 3) expect(f.cross, which).toBe(0);
    for (const den of f.sources) expect(['market-den-1', PUMP_CREW], which).toContain(den);
    expect(f.hidden, which).toBeGreaterThanOrEqual(.6 - 1e-6);
    expect(f.costly, which).toBeGreaterThanOrEqual(1.2 - 1e-6);
  }
  const some = (is: (f: (typeof all)[number]) => boolean): number => all.filter(is).length;
  expect(some((f) => f.most === (level <= 3 ? 1 : 2))).toBeGreaterThan(0);
  if (level > 3) expect(some((f) => f.cross > 0)).toBeGreaterThan(0);
  expect(some((f) => f.sources.length === 2), 'both camps came to their turn').toBeGreaterThanOrEqual(7);
  expect(some((f) => f.hidden < Infinity), 'a blow from outside the picture').toBeGreaterThan(0);
  expect(some((f) => f.costly < Infinity), 'a blow that cost a quarter').toBeGreaterThan(0);
  expect(some((f) => f.flight > 0), 'a shot on its way').toBeGreaterThan(0);
  expect(some((f) => f.hits > 0), 'a blow that landed').toBeGreaterThan(0);
}, 240_000);

it('cleans up a missed pump run and restarts with a different valve sequence', async () => {
  const s = await start(), p = s.game.chapter!.fishPump;
  s.game.save.seconds += 67;
  s.tick(3);
  expect(p.state.phase).toBe('missed');
  expect(p.state.oxygen).toBeLessThan(.2);
  s.game.save.seconds += 172;
  s.tick(3);
  use(s, 'Check the failed pump gauge');
  expect(p.state.order).toEqual(['outlet', 'intake', 'prime']);
});

it.each(['red-pole', 'forty-thousand'] as const)('does not change the story tanks during %s', async (mission) => {
  const s = await start(false, mission), pump = s.game.chapter!.fishPump;
  const before = s.game.save.fishPump!.run!.until - s.game.save.seconds;
  s.tick(132);
  expect(pump.objective).toBeNull();
  expect(pump.state.phase).toBe('idle');
  expect(pump.state.valves).toHaveLength(0);
  expect(pump.state.oxygen).toBe(1);
  expect(s.game.save.fishPump!.run!.until - s.game.save.seconds).toBeCloseTo(before);
  if (mission === 'red-pole') {
    go(s, PUMPS[0].pos);
    expect(s.game.prompt?.text).toBe('Open the spray valve');
  }
});
