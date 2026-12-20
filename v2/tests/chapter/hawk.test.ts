import { expect, it } from 'vitest';
import { HAWK_DEN } from '../../src/chapter/hawk';
import { BOSSES, HAWK_RIFLE } from '../../src/combat/boss';
import type { FightEvent } from '../../src/combat/events';
import type { Vec } from '../../src/core/hook';
import { read, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { M } from '../../src/metrics';
import { HAWK_ARENA as a } from '../../src/places/stack/hawk';
import { walk } from './walk';

type Play = Awaited<ReturnType<typeof walk>>;
const blow = { amount: 9000, poise: 4, knock: 0, heavy: true, dx: 0, dz: -1 };
const dist = (p: Vec, q: Vec) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);

async function start(part: 0 | 1 | 2 = 0) {
  const fixture = await walk('Hawk quest'), save = freshSave();
  const step = fixture.game.log.get('hawk').steps.findIndex((s) => s.goal.do === 'fight' && s.goal.den === HAWK_DEN);
  expect(step).toBeGreaterThanOrEqual(0);
  save.quests.done.push('dead-drop', 'price-on-your-arm', 'red-pole', 'eighteen-down', 'the-surgeon');
  save.quests.flags.push('bounty', 'market-open', 'steps-open', 'ward-open', 'vein-open');
  if (part > 0) save.quests.flags.push('hawk-duel');
  if (part > 1) save.quests.flags.push('hawk-pipe');
  save.quests.on.hawk = step;
  save.spot = a.checkpoints[part];
  save.progress.level = 6;
  const s = await walk('Hawk active', save);
  s.tick(12);
  return s;
}

function place(s: Play, p: Vec) {
  expect(s.nav.nearest(p, .7), JSON.stringify(p)).toBeTruthy();
  s.hero.teleport({ ...p, y: p.y + .14 });
  s.tick(10);
}

function until(s: Play, seconds: number, check: () => boolean): void {
  const { fight } = s.game;
  for (let i = 0; i < seconds / M.tick && !check(); i++) {
    fight.fighter.hp = fight.fighter.maxHp;
    s.tick();
  }
  expect(check(), JSON.stringify({ hero: s.hero.pos, state: s.game.chapter!.hawk.state,
    foe: fight.boss.foe && { pos: fight.boss.foe.pos, st: fight.boss.foe.st, routing: fight.boss.foe.routing } })).toBe(true);
}

it('blocks the sighted shot with a real pipe pack', async () => {
  const s = await start(), { game, look } = s, { fight } = game, hawk = game.chapter!.hawk;
  const f = fight.dens.of(HAWK_DEN)[0];
  const near = { x: -30, y: 206, z: 27.4 }, cover = { x: -26.7, y: 206, z: 27.25 };
  place(s, near);
  look.yaw = Math.PI;
  const heard: FightEvent[] = [];
  fight.on((e) => heard.push(e));
  until(s, 5, () => !!hawk.state.shot);
  expect(f.act?.tell.attack.id).toBe(HAWK_RIFLE);
  expect(hawk.state.shot?.blocked).toBe(false);
  place(s, cover);
  expect(fight.clear(f.chest, s.hero.eye)).toBe(false);
  expect(hawk.state.shot?.blocked).toBe(true);
  s.tick(100);
  expect(heard.some((e) => e.type === 'hurt' && e.tell.attack.id === HAWK_RIFLE)).toBe(false);
}, 30000);

it('walks the same Hawk up two floors after a precise parry breaks the first exchange', async () => {
  const s = await start(), { game, look, hand, nav } = s, { fight } = game, hawk = game.chapter!.hawk;
  const f = fight.dens.of(HAWK_DEN)[0], heard: FightEvent[] = [];
  fight.on((e) => heard.push(e));
  expect(fight.boss.foe).toBe(f);
  expect(fight.boss.part).toBe(0);
  expect(nav.path(a.posts[0], a.posts[1], 4000)).toBeTruthy();
  expect(nav.path(a.posts[1], a.posts[2], 4000)).toBeTruthy();
  place(s, { ...f.pos, z: f.pos.z + 2.05 });
  look.yaw = 0;
  f.hold(0);
  f.begin(f.boss!.parts[0].attacks[0], fight.time + 1);
  const stroke = f.act!.tell;
  until(s, 1, () => stroke.strikeAt - fight.time <= .064);
  hand.tap('parry');
  until(s, .3, () => game.log.flag('hawk-duel'));
  expect(heard).toContainEqual(expect.objectContaining({ type: 'parry', precise: true, near: true }));
  expect(hawk.state.travelling).toBe(true);
  expect(fight.dens.of(HAWK_DEN)[0]).toBe(f);
  until(s, 22, () => fight.boss.part === 1);
  expect(dist(f.pos, a.posts[1])).toBeLessThan(2);
  expect(fight.boss.foe).toBe(f);

  place(s, a.checkpoints[1].at);
  expect(f.hit(blow).killed).toBe(false);
  until(s, 22, () => fight.boss.part === 2);
  expect(dist(f.pos, a.posts[2])).toBeLessThan(2);
  expect(fight.boss.foe).toBe(f);
  expect(fight.dens.of(HAWK_DEN)).toHaveLength(1);

  f.hold(3);
  s.tick(75);
  f.begin(f.kind.attacks[0], fight.time + 1);
  expect(fight.fighter.hurt(f.act!.tell, 100, { x: 1, y: 0, z: 0 }, 0, true)).toBe(true);
  for (let i = 0; i < 180 && (fight.fighter.down || fight.boss.part !== 2 || fight.boss.foe === f); i++) s.tick();
  expect(game.downs).toBe(1);
  const returned = fight.boss.foe!;
  expect(fight.boss.part).toBe(2);
  expect(returned).not.toBe(f);
  expect(dist(returned.pos, a.posts[2])).toBeLessThan(2);
  expect(returned.hp).toBe(Math.floor(returned.maxHp * .35));
}, 30000);

it('warns before an actual steam launch and keeps the lower landing and the pipe checkpoint playable', async () => {
  const s = await start(1), { fight } = s.game, hawk = s.game.chapter!.hawk;
  expect(fight.boss.part).toBe(1);
  place(s, a.riser);
  const vent = () => hawk.state.vents.find((v) => v.lift)!;
  expect(vent().phase).toBe('hiss');
  expect(s.hero.place.updraft(s.hero.pos)).toBe(0);
  until(s, 2, () => s.hero.vel.y > 10);
  expect(vent().phase).toBe('blow');
  expect(s.hero.place.updraft(s.hero.pos)).toBeGreaterThan(0);
  s.look.yaw = -Math.PI / 2;
  s.hand.press('jump');
  until(s, 1.15, () => s.hero.st === 'glide');
  s.hand.release('jump');
  until(s, 3.2, () => s.hero.pos.x > -21.5 && s.hero.pos.y > 215);

  const pipe = await start(2), next = pipe.game.chapter!.hawk, boss = pipe.game.fight.boss;
  expect(boss.part).toBe(2);
  expect(pipe.nav.path(a.lowerStairs, a.checkpoints[2].at, 4000)).toBeTruthy();
  const f = boss.foe!;
  f.overboard();
  pipe.tick(10);
  expect(f.alive).toBe(true);
  expect(boss.foe).toBe(f);
  place(pipe, { x: 22, y: 215, z: 55.15 });
  pipe.look.yaw = 0;
  pipe.hand.move.y = -.62;
  until(pipe, 1.6, () => pipe.hero.pos.y < 211 && pipe.hero.grounded);
  pipe.hand.move.y = 0;
  expect(next.objective?.at).toEqual(a.lowerStairs);
  expect(pipe.game.downs).toBe(0);
  expect(pipe.game.fight.boss.foe).toBe(f);

  pipe.game.fight.revive(next.checkpoint!.at);
  pipe.tick(14);
  expect(boss.part).toBe(2);
  expect(boss.foe).not.toBe(f);
  expect(boss.foe?.hp).toBe(Math.floor(boss.foe!.maxHp * .35));
  const saved = read(write(pipe.game.kept()));
  if (!saved || saved === 'newer') throw Error('lost pipe checkpoint');
  expect(saved.save.spot).toEqual(a.checkpoints[2]);
  const resumed = await walk('Hawk resumed on red main', saved.save);
  resumed.tick(15);
  const returned = resumed.game.fight.boss.foe!;
  expect(resumed.game.fight.boss.part).toBe(2);
  expect(returned.hit(blow).killed).toBe(false);
  resumed.tick(4);
  expect(resumed.game.log.flag('hawk-yielded')).toBe(true);
  expect(resumed.game.fight.boss.verdict).toBe(returned);
  expect(returned.alive && !returned.awake).toBe(true);
  const yielded = read(write(resumed.game.kept()));
  if (!yielded || yielded === 'newer') throw Error('lost Hawk verdict');
  const verdict = await walk('Hawk verdict after reload', yielded.save);
  verdict.tick(12);
  expect(verdict.game.log.flag('hawk-yielded')).toBe(true);
  expect(verdict.game.fight.dens.of(HAWK_DEN)).toHaveLength(0);
  expect(verdict.game.fight.boss.resolve('finish', HAWK_DEN)).toBe(true);
  expect(resumed.game.fight.boss.resolve('spare', HAWK_DEN)).toBe(true);
  expect(resumed.game.fight.boss.resolve('finish', HAWK_DEN)).toBe(false);
}, 30000);

it('preserves the legacy Hawk plans and entrances', async () => {
  const s = await walk('Hawk in the old ring');
  const f = s.game.fight.spawn('neon_hawk', 6, s.hero.pos, { den: 'hawk', boss: true });
  expect(f.boss).toBe(BOSSES.neon_hawk);
  expect(f.boss?.enters).toBe(true);
  expect(f.boss?.parts[2].jets).toBe(true);
});
