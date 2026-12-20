import { describe, expect, it } from 'vitest';
import { Bot, ORDINARY } from '../../src/combat/bot';
import { tellLive } from '../../src/combat/events';
import type { Site } from '../../src/chapter/directions';
import { BREAKER, COLLECTOR } from '../../src/chapter/encounters';
import type { Vec } from '../../src/core/hook';
import { VARIANTS } from '../../src/foes/variants';
import { read, settleIn, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { standOn } from '../../src/game/where';
import { world } from '../../src/ground/atlas';
import { vec } from '../../src/ground/city';
import { StackCity } from '../../src/ground/stack';
import type { P3 } from '../../src/places/build';
import { RACK } from '../../src/places/stack/rack';
import { SWITCH } from '../../src/places/stack/switch-house';
import { walk } from './walk';

type Walk = Awaited<ReturnType<typeof walk>>;
const at = (p: P3) => vec(world(p));
const puzzle = ({ game }: Walk) => game.chapter!.switchPuzzle;
const state = (w: Walk) => puzzle(w).state;
const city = new StackCity();
const start = () => {
  standOn(city);
  const save = freshSave();
  save.spot = { at: at(SWITCH.entrance), on: 'dragon-gate-square:switch-house' };
  return save;
};

function use(w: Walk, text: string): void {
  w.tick(3);
  expect(w.game.prompt?.text ?? '', `${JSON.stringify(w.hero.pos)} · ${w.hero.st}`).toContain(text);
  const hold = w.game.prompt!.hold;
  if (hold) {
    w.hand.press('interact');
    w.tick(Math.ceil(hold * 60) + 2);
    w.hand.release('interact');
  } else {
    w.hand.tap('interact');
    w.tick();
  }
}

function move(w: Walk, [x, , z]: P3, r = .24): void {
  const { hand, look, hero, tick } = w;
  let d = 0;
  for (let i = 0; i < 300; i++) {
    const dx = x - hero.pos.x, dz = z - hero.pos.z;
    d = Math.hypot(dx, dz);
    if (d <= r) break;
    look.yaw = Math.atan2(-dx, -dz);
    hand.move.y = d < .7 ? .32 : 1;
    tick();
  }
  hand.move.y = 0;
  tick(14);
  expect(d, `walking to ${x},${z} from ${JSON.stringify(hero.pos)}`).toBeLessThanOrEqual(r);
}

async function reload(w: Walk): Promise<Walk> {
  const loaded = read(write(w.game.kept()));
  if (!loaded || loaded === 'newer') throw new Error('Switch House save did not read back');
  const settled = settleIn(loaded, w.nav);
  if (w.hero.pos.y > at(SWITCH.liftTop).y - .2) {
    expect(settled.y, `kept ${JSON.stringify(loaded.save.spot)} standing at ${JSON.stringify(w.hero.pos)} · exact ${loaded.sure}`).toBeCloseTo(w.hero.pos.y, 1);
  }
  loaded.save.spot.at = settled;
  const next = await walk('switch restored', loaded.save);
  next.tick(20);
  return next;
}

function gallery(w: Walk): void {
  const lift = w.rides.get(SWITCH.liftId);
  move(w, [-75.35, -8, -32]);
  move(w, [-75.35, -8, -31.1]);
  for (let i = 0; i < 240 && lift.at !== 0; i++) w.tick();
  expect(lift.at).toBe(0);
  move(w, SWITCH.liftBase);
  expect(w.rides.carrying?.spec.id, JSON.stringify(w.hero.pos)).toBe(lift.spec.id);
  use(w, 'Ride to the fan gallery');
  for (let i = 0; i < 240 && lift.at !== 1; i++) w.tick();
  expect(lift.at).toBe(1);
  expect(w.hero.pos.y).toBeCloseTo(at(SWITCH.liftTop).y, 1);
  move(w, SWITCH.westLip, .35);
}

function cross(w: Walk): void {
  w.look.yaw = -Math.PI / 2;
  w.look.pitch = -.14;
  w.tick(4);
  expect(w.hero.hook?.id).toBe(SWITCH.hookId);
  w.hand.tap('grapple');
  w.tick(90);
  expect(w.hero.pos.y).toBeCloseTo(at(SWITCH.land).y, 1);
  expect(w.hero.pos.x).toBeGreaterThan(SWITCH.land[0] - .6);
  move(w, SWITCH.vent);
  use(w, 'Open the vent');
  move(w, SWITCH.breaker);
}

function follow(w: Walk, point: Vec, prompt?: string, site?: Site): void {
  const { game, hand, hero, look, tick } = w, d = game.directions;
  const plot = d.preview(site ?? { kind: 'street', name: prompt ?? 'Walking stop', district: 'square', at: point });
  if (plot.reason !== 'You’re here.') expect(plot.reason).toBeUndefined();
  d.follow(plot.path ?? null);
  const done = () => prompt ? game.prompt?.text === prompt : Math.hypot(point.x - hero.pos.x, point.y - hero.pos.y, point.z - hero.pos.z) < .65;
  for (let i = 0; i < 2100 && !done(); i++) {
    const p = d.active ? d.target()?.go ?? point : point;
    const dx = p.x - hero.pos.x, dz = p.z - hero.pos.z;
    look.yaw = Math.atan2(-dx, -dz);
    hand.move.y = Math.hypot(dx, dz) < .75 ? .3 : .85;
    tick();
  }
  hand.move.y = 0;
  tick(8);
  const here = { prompt: game.prompt?.text, hero: hero.pos, route: d.active?.target, fighting: game.fight.fighting };
  expect(done(), JSON.stringify(here)).toBe(true);
  if (!site) d.follow(null);
}

function finishTalk(w: Walk): string[] {
  const lines: string[] = [];
  for (let i = 0; i < 55 && w.game.box; i++) {
    if (w.game.box.now) lines.push(w.game.box.now.id);
    w.tick(20);
    w.hand.tap('interact');
    w.tick();
  }
  expect(w.game.box).toBeNull();
  return lines;
}

const balance = ({ game }: Walk) => ({ coins: game.progress.save.coins, xp: game.progress.totalXp,
  parts: game.save.gear.parts, rewards: [...game.save.gear.rewards] });

describe('Switch House', () => {
  it('explores from a fresh Square through the radio and Switch House, then comes back for lunch', async () => {
    let w = await walk('quiet');
    w.tick(25);
    follow(w, w.game.folk.of('shan').pos, 'Talk to Shan');
    use(w, 'Talk to Shan');
    expect(finishTalk(w)).toContain('shan.bucket');
    const radio = w.game.directions.sites().find(s => s.name === 'Pigeon Roofs radio')!;
    const purse = balance(w);
    follow(w, radio.at, 'Tune the rooftop set', radio);
    use(w, 'Tune the rooftop set');
    expect(w.game.directions.active?.site.name).toBe(radio.name);
    w.game.chapter!.signals.tune(956);
    expect(w.game.chapter!.signals.lock()).toBe(true);
    expect(w.game.directions.active?.site.name).toBeUndefined();
    expect(balance(w)).toEqual({ ...purse, coins: purse.coins + 8 });
    expect(w.game.directions.words).toBe('Meet Qiao at the noodle house');
    follow(w, at(RACK.ladder), 'Kick down the laundry ladder');
    use(w, 'Kick down the laundry ladder');
    const onRoof = balance(w);
    w = await reload(w);
    expect(w.hero.pos.y).toBeCloseTo(at(RACK.ladder).y, 1);
    expect(balance(w)).toEqual(onRoof);
    expect(w.game.log.flag('day-fishing')).toBe(true);
    expect(w.game.log.flag('radio-square')).toBe(true);
    expect(w.game.log.flag('ladder')).toBe(true);
    follow(w, radio.at, 'Replay · Flat thirty-one');
    use(w, 'Replay · Flat thirty-one');
    expect(balance(w)).toEqual(onRoof);
    follow(w, at(RACK.ladder), 'Climb down the laundry ladder');
    use(w, 'Climb down the laundry ladder');
    w.tick(250);
    expect(w.hero.pos.y).toBeCloseTo(at(RACK.foot).y, 1);
    expect(w.game.log.save.on['dead-drop']).toBe(0);

    const mei = () => w.game.folk.of('mei').pos;
    follow(w, mei(), 'Talk to Mei');
    use(w, 'Talk to Mei');
    expect(finishTalk(w)).toContain('mei.heard');
    expect(w.game.log.step('under-paint')?.text).toBe('Search behind the fuse cupboard sketch');
    const fuse = w.game.at('dragon-gate-square:fuse');
    follow(w, fuse, 'Take the notices');
    use(w, 'Take the notices');
    follow(w, fuse, 'Read the feeder sketch');
    use(w, 'Read the feeder sketch');
    expect(w.game.log.flag('switch-seen')).toBe(true);
    expect(w.game.log.flag('bounty')).toBe(false);
    follow(w, at(SWITCH.entrance));
    expect(w.hero.pos.y).toBeCloseTo(at(SWITCH.entrance).y, 1);
    expect(w.game.fight.dens.of(BREAKER)[0]?.awake).toBe(false);
    move(w, [-55, -8, -33]);
    move(w, SWITCH.selector);
    expect(state(w).lift).toBe(false);
    use(w, 'Divert the shutter feed');
    gallery(w);
    expect(w.hero.hook?.id).not.toBe(SWITCH.hookId);
    use(w, 'Brake the fan');
    expect(state(w).braked).toBe(true);
    cross(w);
    expect(w.game.fight.dens.of(BREAKER)[0]?.awake).toBe(false);
    use(w, 'Restore residential power');
    expect(w.game.log.flag('switch-peace')).toBe(true);
    expect(w.game.log.flag('fuse-door')).toBe(true);
    expect(w.game.save.gear.rewards.filter((r) => r === 'switch-house')).toHaveLength(1);

    const beforeLeaving = balance(w);
    w = await reload(w);
    expect(state(w)).toMatchObject({ lift: true, vent: true, isolated: true, shortcut: true });
    expect(balance(w)).toEqual(beforeLeaving);
    expect(w.game.fight.dens.has(BREAKER)).toBe(false);
    follow(w, at(SWITCH.ladder), 'Climb to Covered Road');
    use(w, 'Climb to Covered Road');
    w.tick(30);
    expect(w.hero.pos.y).toBeCloseTo(at(SWITCH.exit).y, 1);

    const blackout = () => w.game.chapter!.blackout;
    const beforeCable = balance(w);
    follow(w, blackout().feeder, 'Volunteer for the feeder repair');
    use(w, 'Volunteer for the feeder repair');
    use(w, 'Run a spare cable to the stalls');
    follow(w, blackout().spool, 'Pick up the spare cable');
    use(w, 'Pick up the spare cable');
    w = await reload(w);
    expect(blackout().state.phase).toBe('carry');
    follow(w, blackout().socket, 'Feed the cable into the stall socket');
    use(w, 'Feed the cable into the stall socket');
    expect(blackout().state).toMatchObject({ phase: 'idle', last: 'cable', paid: 8 });
    expect(balance(w)).toEqual({ ...beforeCable, coins: beforeCable.coins + 8 });

    const beforeMei = balance(w), paint = w.game.log.get('under-paint');
    follow(w, mei(), 'Talk to Mei');
    use(w, 'Talk to Mei');
    expect(finishTalk(w)).toContain('mei.air');
    expect(w.game.log.isDone('under-paint')).toBe(true);
    expect(balance(w)).toEqual({ ...beforeMei, coins: beforeMei.coins + paint.coins, xp: beforeMei.xp + paint.xp });
    expect(w.game.log.flag('broadcast')).toBe(true);
    expect(w.game.log.flag('chalk')).toBe(false);
    expect(w.game.log.flag('shot')).toBe(false);
    expect(w.game.log.save.on['dead-drop']).toBe(0);
    expect(w.game.downs).toBe(0);
    expect(w.game.progress.save.level).toBeLessThanOrEqual(2);
    expect(w.game.fight.dens.of(COLLECTOR).every(f => !f.awake)).toBe(true);
    expect(w.game.connections!.isOpen('station')).toBe(false);
    expect(w.game.directions.words).toBe('Meet Qiao at the noodle house');

    follow(w, w.game.at('dragon-gate-square:qiao'), 'Sit down with Shan');
    use(w, 'Sit down with Shan');
    for (let i = 0; i < 30 && !w.game.box; i++) w.tick();
    expect(w.game.box?.scene).toBe('the-table');
    finishTalk(w);
    expect(w.game.log.flag('shot')).toBe(true);
    expect(w.game.log.flag('bounty')).toBe(false);
    const afterShot = balance(w);
    w = await reload(w);
    expect(balance(w)).toEqual(afterShot);
    expect(w.game.log.flag('broadcast')).toBe(true);
    expect(w.game.log.isDone('under-paint')).toBe(true);
    expect(blackout().state.last).toBe('cable');
    expect(w.game.folk.of('shan').pos.y).toBeLessThan(0);
    expect(w.game.log.step('dead-drop')?.text).toBe('Hold the noodle house');
    const run = w.run(165, () => w.game.log.isDone('dead-drop'));
    expect(w.game.log.isDone('dead-drop'), JSON.stringify(run)).toBe(true);
    expect(w.game.log.flag('bounty'), JSON.stringify(run.trail)).toBe(true);
    for (let i = 0; i < 45 && !w.game.connections!.isOpen('station'); i++) w.tick();
    expect(w.game.connections!.isOpen('station')).toBe(true);
    expect(w.game.directions.words).toContain('Seven');
    expect(w.game.save.gear.rewards.filter(r => r === 'switch-house')).toHaveLength(1);
  }, 30_000);

  it('wakes Dimming Sun by choice and offers the ground breaker after combat', async () => {
    const save = start();
    save.progress.level = 4;
    const w = await walk('switch fighting', save);
    w.tick(25);
    move(w, SWITCH.guard, 2.6);
    use(w, 'Challenge Dimming Sun');
    const sun = w.game.fight.dens.of(BREAKER)[0];
    expect(sun.awake).toBe(true);
    const bot = new Bot(w.game.fight, ORDINARY, 'switch fighting');
    for (let i = 0; i < 1800 && sun.alive; i++) {
      bot.think();
      w.game.tick(bot.hand, bot.look);
    }
    expect(w.game.log.flag('switch-sun-down')).toBe(true);
    move(w, SWITCH.groundBreaker);
    use(w, 'Restore residential power');
    expect(w.game.log.flag('switch-fight')).toBe(true);
    const back = await reload(w);
    expect(state(back)).toMatchObject({ vent: true, isolated: true, charged: false, shortcut: true });
    expect(back.game.fight.dens.has(BREAKER)).toBe(false);
    expect(back.game.save.gear.rewards.filter((r) => r === 'switch-house')).toHaveLength(1);
  });

  it('warns before the copper goes live and lets the ground panel cut the charge during combat', async () => {
    const save = start();
    save.progress.level = 4;
    save.spot.at = at([-51.1, -8, -34.45]);
    const w = await walk('live copper', save);
    w.tick(25);
    use(w, 'Challenge Dimming Sun');
    const { fight } = w.game, sun = fight.dens.of(BREAKER)[0];
    const charge = VARIANTS.dimming_sun.attacks.find((a) => a.id === 'live_rail')!;
    const hp = fight.fighter.hp;
    sun.begin(charge, fight.time + charge.wind);
    const tell = sun.act!.tell;
    expect(state(w)).toMatchObject({ warning: true, charged: false });
    for (let i = 0; i < 95 && !state(w).charged; i++) w.tick();
    expect(state(w)).toMatchObject({ warning: false, charged: true });
    expect(fight.fighter.hp).toBeLessThan(hp);

    for (let i = 0; i < 140 && !tell.done; i++) w.tick();
    expect(tell.done).toBe(true);
    expect(state(w).charged).toBe(true);
    expect(tellLive(tell)).toBe(true);
    expect(fight.director.attackers).toBe(1);
    move(w, SWITCH.groundBreaker);
    sun.begin(charge, fight.time + charge.wind);
    use(w, 'Ground the live rail');
    expect(state(w)).toMatchObject({ warning: false, charged: false, isolated: true });
    expect(tellLive(tell)).toBe(false);
  });

  it('keeps residential power and the shortcut through an abandoned or reloaded switch test', async () => {
    const save = start();
    save.quests.flags.push('switch-lit', 'fuse-door');
    const w = await walk('switch test', save);
    w.tick(25);
    move(w, [-55, -8, -33]);
    move(w, SWITCH.selector);
    use(w, 'Run the switch test');
    expect(state(w)).toMatchObject({ lift: false, vent: false, shortcut: true });
    expect(w.game.log.flag('switch-lit')).toBe(true);
    move(w, [-55, -8, -33]);
    move(w, SWITCH.entrance);
    use(w, 'End the switch test');
    expect(state(w)).toMatchObject({ lift: true, vent: true, shortcut: true });
    expect(w.game.log.flag('switch-tested')).toBe(false);

    move(w, [-55, -8, -33]);
    move(w, SWITCH.selector);
    use(w, 'Run the switch test');
    use(w, 'Divert the shutter feed');
    gallery(w);
    use(w, 'Brake the fan');
    const mid = await reload(w);
    expect(mid.game.save.switch?.test).toBe(true);
    expect(mid.hero.pos.y).toBeCloseTo(at(SWITCH.westLip).y, 1);
    expect(state(mid)).toMatchObject({ lift: true, vent: false, braked: true, shortcut: true });
    cross(mid);
    use(mid, 'Complete the switch test');
    expect(mid.game.log.flag('switch-tested')).toBe(true);
    expect(mid.game.log.flag('switch-clean')).toBe(true);
    const back = await reload(mid);
    expect(back.game.log.flag('switch-clean')).toBe(true);
    expect(back.game.save.switch?.test).toBe(false);
    expect(back.game.save.gear.rewards.filter((r) => r === 'switch-house')).toHaveLength(1);

    move(back, [-53.4, -8, -33]);
    move(back, SWITCH.ladder);
    use(back, 'Climb to Covered Road');
    expect(back.hero.pos.y).toBeCloseTo(at(SWITCH.exit).y, 1);
    use(back, 'Climb into the Switch House');
    expect(back.hero.pos.y).toBeCloseTo(at(SWITCH.ladder).y, 1);
  });

  it('leaves a walkback after a missed hook and lets the test finish without the clean reward', async () => {
    const save = start();
    save.quests.flags.push('switch-lit');
    const w = await walk('switch walkback', save);
    w.tick(25);
    move(w, [-55, -8, -33]);
    move(w, SWITCH.selector);
    use(w, 'Run the switch test');
    use(w, 'Divert the shutter feed');
    gallery(w);
    use(w, 'Brake the fan');
    w.look.yaw = -Math.PI / 2;
    w.look.pitch = -.14;
    w.tick(4);
    w.hand.tap('grapple');
    w.tick(15);
    expect(w.hero.st).toBe('zip');
    w.hand.tap('jump');
    w.tick(75);
    expect(w.hero.pos.y).toBeCloseTo(at(SWITCH.entrance).y, 1);
    expect(w.game.save.switch?.clean).toBe(false);
    move(w, [-72, -8, -28.8]);
    move(w, [-72, -8, -32]);
    gallery(w);
    use(w, 'Brake the fan');
    cross(w);
    use(w, 'Complete the switch test');
    expect(w.game.log.flag('switch-tested')).toBe(true);
    expect(w.game.log.flag('switch-clean')).toBe(false);
    expect(w.game.log.flag('switch-lit')).toBe(true);
  });
});
