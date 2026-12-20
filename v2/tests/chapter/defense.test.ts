import { expect, it } from 'vitest';
import { DEFENSE_DEN, readDefense } from '../../src/chapter/defense';
import type { FightEvent, Tell } from '../../src/combat/events';
import type { Vec } from '../../src/core/hook';
import { read, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { M } from '../../src/metrics';
import { GAUGE } from '../../src/places/stack/defense';
import { walk } from './walk';

type Play = Awaited<ReturnType<typeof walk>>;
const all = (s: Play) => s.game.fight.foes.filter((f) => f.den === DEFENSE_DEN && f.alive);
const blow = { amount: 15000, poise: 8, knock: 0, heavy: true, dx: 0, dz: -1 };

async function start(repaired = false) {
  const fixture = await walk('Engineer quest'), save = freshSave();
  const i = fixture.game.log.get('the-engineer').steps.findIndex((s) => s.goal.do === 'activity' && s.goal.id === 'gauge-copy');
  expect(i).toBeGreaterThanOrEqual(0);
  save.quests.done.push('dead-drop', 'price-on-your-arm', 'red-pole', 'eighteen-down', 'the-surgeon', 'hawk');
  save.quests.flags.push('bounty', 'market-open', 'steps-open', 'ward-open', 'vein-open', 'hawk-names-ma');
  if (repaired) save.quests.flags.push('heat-crawlway', 'heat-balanced', 'battery-lift');
  save.quests.on['the-engineer'] = i;
  save.spot = { at: GAUGE.start, on: 'dragon-vein/V5' };
  save.progress.level = 6;
  save.seconds = 125;
  save.surge = { next: 0, route: 0, run: { until: 160, vented: true } };
  const s = await walk('The Gauge Yard defense', save);
  s.tick(12);
  return s;
}

function until(s: Play, seconds: number, check: () => boolean): void {
  for (let i = 0; i < seconds / M.tick && !check(); i++) {
    s.game.fight.fighter.hp = s.game.fight.fighter.maxHp;
    s.tick();
  }
  expect(check(), JSON.stringify({ player: s.hero.pos, defense: s.game.chapter!.defense.state,
    foes: all(s).map((f) => ({ pos: f.pos, kind: f.kind.id, attack: f.act?.tell.attack.id })) })).toBe(true);
}
function place(s: Play, p: Vec): void {
  expect(s.nav.nearest(p, .7), JSON.stringify(p)).toBeTruthy();
  s.hero.teleport({ ...p, y: p.y + .12 });
  s.tick(12);
}
function use(s: Play, label: string, held = 0): void {
  s.tick(2);
  expect(s.game.prompt?.text).toBe(label);
  if (held) { s.hand.press('interact'); s.tick(held); s.hand.release('interact'); }
  else { s.hand.tap('interact'); s.tick(); }
}
function saveAgain(s: Play) {
  const saved = read(write(s.game.kept()));
  if (!saved || saved === 'newer') throw Error('lost the Gauge Yard checkpoint');
  return saved.save;
}

it('warns of uncovered approaches, then holds all three waves with no previous repairs', async () => {
  const s = await start(), { game } = s, { defense, surge } = game.chapter!;
  const paused = surge.state.seconds;
  expect(defense.state.phase).toBe('ready');
  expect(surge.state.draft).toBe(false);
  use(s, 'Connect Ling’s copier', 38);
  expect(defense.state.incoming.map((i) => i.lane)).toEqual(['west', 'east']);
  expect(defense.state.defenses.filter((d) => d.available).map((d) => d.id)).toEqual(['manual']);
  expect(all(s)).toHaveLength(0);
  until(s, 6, () => all(s).length === 3);
  expect(surge.state.seconds).toBeCloseTo(paused, 2);
  for (const f of all(s)) f.hit(blow);
  until(s, 23, () => defense.state.wave === 2);
  const saved = saveAgain(s);
  expect(saved.defense?.wave).toBe(1);
  expect(saved.spot.at).toEqual(GAUGE.start);

  const next = await walk('Gauge Yard after first wave', saved), resumed = next.game.chapter!.defense;
  next.tick(10);
  expect(resumed.state.copy).toBeCloseTo(1 / 3);
  expect(resumed.state.incoming.map((i) => i.lane)).toEqual(['west', 'south', 'east']);
  until(next, 7, () => all(next).length === 4);
  for (const f of all(next)) f.hit(blow);
  until(next, 23, () => resumed.state.wave === 3);
  until(next, 7, () => all(next).length === 5);
  for (const f of all(next)) f.hit(blow);
  until(next, 23, () => resumed.state.phase === 'copied');
  expect(next.game.log.flag('gauge-held')).toBe(true);
  expect(resumed.state.copy).toBe(1);
  expect(all(next)).toHaveLength(0);
}, 30000);

it('pays each guard once across saving mid-wave and restarting after a defeat', async () => {
  expect(readDefense({ wave: 1, active: true })).toEqual({ wave: 1, active: true, retry: false, paid: 0 });
  const s = await start();
  use(s, 'Connect Ling’s copier', 38);
  until(s, 6, () => all(s).length === 3);
  expect(all(s)[0].hit(blow).killed).toBe(true);
  const saved = saveAgain(s);
  expect(saved.defense?.paid).toBe(1);

  const next = await walk('Gauge Yard mid-wave reload', saved);
  until(next, 6, () => all(next).length === 3);
  const { game } = next, { fight } = game;
  const earnings = () => [game.progress.totalXp, game.progress.save.bankedXp, game.progress.save.coins, game.save.gear.parts, game.save.gear.next];
  const first = earnings(), [again, second, third] = all(next);
  expect(again.hit(blow).killed).toBe(true);
  expect(earnings()).toEqual(first);
  expect(second.hit(blow).killed).toBe(true);
  expect(earnings()).not.toEqual(first);
  expect(game.save.defense?.paid).toBe(3);

  third.begin(third.kind.attacks[0], fight.time + 1);
  expect(fight.fighter.hurt(third.act!.tell, 100, { x: 0, y: 0, z: 1 }, 0, true)).toBe(true);
  for (let i = 0; i < 180 && fight.fighter.down; i++) next.tick();
  expect(game.downs).toBe(1);
  expect(game.chapter!.defense.state.phase).toBe('retry');
  use(next, 'Reset Ling’s copier', 38);
  until(next, 6, () => all(next).length === 3);
  const before = earnings(), [firstAgain, secondAgain, last] = all(next);
  expect(firstAgain.hit(blow).killed).toBe(true);
  expect(secondAgain.hit(blow).killed).toBe(true);
  expect(earnings()).toEqual(before);
  expect(last.hit(blow).killed).toBe(true);
  expect(earnings()).not.toEqual(before);
  expect(game.save.defense?.paid).toBe(7);
}, 30000);

it('can parry the visible saboteur and can spend earlier repairs on working defenses', async () => {
  const s = await start(true), { game } = s, d = game.chapter!.defense;
  use(s, 'Connect Ling’s copier', 38);
  expect(d.state.defenses.filter((v) => v.available)).toHaveLength(3);
  place(s, GAUGE.power);
  use(s, 'Power the east shutter', 39);
  expect(d.state.shutter).toBe(true);
  const p = GAUGE.shutter;
  expect(s.phys.cast(p.x - 1, p.y + 1.35, p.z, 1, 0, 0, 2)).toBeTruthy();
  const events: FightEvent[] = [];
  game.fight.on((e) => events.push(e));
  let tell: Tell | undefined;
  until(s, 18, () => !!(tell = all(s).find((f) => f.act?.tell.attack.id === 'gauge_sabotage')?.act?.tell));
  expect(tell!.spot).toEqual(GAUGE.target);
  expect(tell!.strikeAt - tell!.t0).toBeGreaterThan(1.3);
  const f = tell!.foe;
  const dx = GAUGE.target.x - f.pos.x, dz = GAUGE.target.z - f.pos.z, r = Math.hypot(dx, dz);
  place(s, { x: f.pos.x + dx / r * 1.42, y: f.pos.y, z: f.pos.z + dz / r * 1.42 });
  s.look.yaw = Math.atan2(dx, dz);
  until(s, 2.45, () => tell!.strikeAt - game.fight.time <= .064);
  s.hand.tap('parry');
  until(s, .38, () => events.some((e) => e.type === 'parry' && e.tell === tell && e.precise));
  s.tick(14);
  expect(events.some((e) => e.type === 'raid_strike' && e.tell === tell)).toBe(false);
  expect(d.state.integrity).toBe(1);
  expect(d.state.shutter).toBe(false);
  place(s, GAUGE.pressure);
  use(s, 'Open the pressure diversion', 28);
  expect(d.state.defenses.find((v) => v.id === 'pressure')?.cooldown).toBeGreaterThan(16);
}, 30000);

it('keeps the west guard in the defense when the player uses the far side of the yard', async () => {
  const s = await start(), { game } = s;
  use(s, 'Connect Ling’s copier', 38);
  place(s, { x: 53.5, y: GAUGE.start.y, z: 51 });
  const retreats: string[] = [];
  game.fight.on((e) => { if (e.type === 'give_up' && e.foe.den === DEFENSE_DEN) retreats.push(e.foe.kind.id); });
  until(s, 6, () => all(s).length === 3);
  const west = all(s).find((f) => f.kind.id === 'visor_blade')!;
  for (let i = 0; i < 480; i++) { game.fight.fighter.hp = game.fight.fighter.maxHp; s.tick(); }
  expect(west.awake).toBe(true);
  expect(retreats).toEqual([]);
  expect(game.chapter!.defense.state.phase).toBe('fighting');
}, 30000);

it('lets an unchallenged saboteur break the copier and resets only the contested wave', async () => {
  const s = await start(), { game } = s, d = game.chapter!.defense;
  use(s, 'Connect Ling’s copier', 38);
  until(s, 6, () => all(s).length === 3);
  for (const f of all(s)) f.hit(blow);
  until(s, 23, () => d.state.wave === 2);

  place(s, { x: 38, y: 190, z: 59 });
  until(s, 24, () => d.state.interrupted);
  expect(d.state.integrity).toBeLessThan(1);
  until(s, 29, () => d.state.phase === 'retry');
  expect(d.state.wave).toBe(2);
  expect(d.state.copy).toBeCloseTo(1 / 3);
  expect(all(s)).toHaveLength(0);
  const next = await walk('Gauge Yard retry checkpoint', saveAgain(s)), resumed = next.game.chapter!.defense;
  next.tick(8);
  expect(resumed.state.phase).toBe('retry');
  use(next, 'Reset Ling’s copier', 38);
  expect(resumed.state.integrity).toBe(1);
  expect(resumed.state.wave).toBe(2);
  until(next, 7, () => all(next).length === 4);
}, 30000);
