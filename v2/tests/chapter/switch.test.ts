import { describe, expect, it } from 'vitest';
import { Bot, ORDINARY } from '../../src/combat/bot';
import { tellLive } from '../../src/combat/events';
import { BREAKER } from '../../src/chapter/encounters';
import { VARIANTS } from '../../src/foes/variants';
import { read, settleIn, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { standOn } from '../../src/game/where';
import { world } from '../../src/ground/atlas';
import { vec } from '../../src/ground/city';
import { StackCity } from '../../src/ground/stack';
import type { P3 } from '../../src/places/build';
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
  expect(w.game.prompt?.text, `${JSON.stringify(w.hero.pos)} · ${w.hero.st}`).toContain(text);
  w.hand.tap('interact');
  w.tick();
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

describe('Switch House', () => {
  it('finds the feeder before the bounty, rides the lift, opens the vent and restores the flats in peace', async () => {
    const save = start();
    save.spot = { at: at([-74.8, 0, -43]), on: 'dragon-gate-square:fuse' };
    const w = await walk('switch peaceful', save);
    w.tick(25);
    use(w, 'Read the feeder sketch');
    expect(w.game.log.flag('switch-seen')).toBe(true);
    expect(w.game.log.flag('bounty')).toBe(false);
    move(w, SWITCH.entrance);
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

    const back = await reload(w);
    expect(state(back)).toMatchObject({ lift: true, vent: true, isolated: true, shortcut: true });
    expect(back.game.save.gear.rewards.filter((r) => r === 'switch-house')).toHaveLength(1);
    expect(back.game.fight.dens.has(BREAKER)).toBe(false);
  });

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
