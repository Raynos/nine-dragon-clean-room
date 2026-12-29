// Same level, sword, coat and opponent. Compare the response to the same inputs.
import { expect, it } from 'vitest';
import { Fight } from '../../src/combat/fight';
import { RULES } from '../../src/combat/data';
import { angDiff } from '../../src/core/rng';
import { GridNav } from '../../src/foes/nav';
import { newGear, wornOf, type Fit } from '../../src/game/items';
import { Climber } from '../../src/move/climber';
import { Ring, ring } from '../combat/ring';
import { box, yard } from '../move/hands';

const level = 6;

it.each([false, true])('keeps the cut pressed as a bullet is turned until the guard ends, dodge away %s', async dodge => {
  const r = await ring();
  const [gun] = r.face(['toll_shooter'], 9);
  const attack = gun.kind.attacks.find(a => a.id === 'toll')!, fire = r.fight.time + attack.wind;
  gun.begin(attack, fire);
  r.run(3, () => r.fight.time >= fire + .02);
  r.hand.tap('parry');
  expect(r.run(.4, () => r.of('parry').length > 0)).toBe(true);
  const contact = r.fight.time;
  r.hand.tap('attack');
  r.run(.14);
  if (dodge) r.hand.tap('dodge');
  r.run(.65);
  expect(r.of('hit').find(e => e.hit.move === 'sent back')?.hit.foe).toBe(gun);
  expect(r.of('swing').map(e => e.move)).toEqual(dodge ? [] : ['counter']);
  if (!dodge) {
    const time = r.of('swing')[0].t - contact;
    expect(time).toBeGreaterThanOrEqual(RULES.parryShots);
    if (process.env.TRACE) console.info('REPLY', time);
  }
  r.fight.phys.world.free();
});

function equip(r: Ring, fit?: Fit) {
  const gear = newGear();
  gear.worn.coat = { id: gear.next++, base: 'plate-coat', grade: 2, level };
  const worn = wornOf(gear, level, fit);
  r.fighter.worn = worn;
  r.fighter.grow(level, 0, worn.health);
}

async function parry(fit?: Fit, moving = false, delay = .35, post = false) {
  const r = await ring({ level });
  equip(r, fit);
  const [man] = r.face(['cleaver_boy'], 1.85);
  if (post) man.stayAtPost(true);
  const coming = r.run(4, () => !!man.act && man.act.tell.strikeAt - r.fight.time <= .14);
  expect(coming).toBe(true);
  if (moving) r.hand.move.x = 1;
  r.hand.tap('parry');
  expect(r.run(.3, () => r.of('parry').length > 0)).toBe(true);
  r.hand.move.x = 0;
  const facing = man.facing;
  r.run(delay);
  const turn = Math.abs(angDiff(facing, man.facing));
  r.hand.tap('attack');
  r.run(.36);
  const hit = r.of('hit').find(e => e.hit.foe === man)?.hit;
  expect(hit?.move).toBe('counter');
  expect(r.of('hurt')).toHaveLength(0);
  const result = { fit, moving, delay, post, turn, behind: hit?.behind, hp: r.fighter.maxHp };
  if (process.env.TRACE) console.info('PLANT', JSON.stringify(result));
  r.fight.phys.world.free();
  return result;
}

it('a planted Guard turns the attacker far enough to counter to his back', async () => {
  const plain = await parry(), guard = await parry('guard');
  expect(guard.turn).toBeGreaterThan(Math.PI * 2 / 3);
  expect(guard.behind).toBe(true);
  expect((await parry('guard', false, 0)).behind).toBe(true);
  for (const other of [plain, await parry('guard', true), await parry('guard', false, .35, true), await parry('runner'), await parry('arc')]) {
    expect(other.turn).toBeLessThan(.1);
    expect(other.behind).toBe(false);
    expect(other.hp < guard.hp).toBe(other.fit === 'runner');
  }
});

it('leaves every Guard tread underfoot, even for an angled dodge at the rail', async () => {
  const rise = .175, depth = .27, count = 17, length = depth * count;
  const stair = [
    box(0, 53.9, 1.5, .575, .1, 1.5),
    ...Array.from({ length: count }, (_, i) => box(0, 53.9 - rise * (i + 1), -depth * (i + .5), .575, .1, depth / 2)),
    box(0, 53.9 - count * rise, -length - .7, .575, .1, .7),
    box(0, 54.55 - count * rise, -length - 1.4, .575, .55, .05),
    ...[-1, 1].map(side => box(.605 * side, 53, -2, .04, 2, 5)),
  ];
  for (const side of [-.35, 0, .35]) for (const when of [0, 16]) {
    const place = await yard(stair);
    place.phys.step(); place.phys.refreshQueries();
    const hero = new Climber(place, { x: 0, y: 54.03, z: 1 }, Math.PI);
    const nav = new GridNav(place.phys, { min: { x: -1, y: 49, z: -7 }, max: { x: 1, y: 56, z: 3 } });
    const r = new Ring(new Fight({ place, nav, hero, level }));
    r.run(.15); equip(r, 'guard');
    r.hand.move.x = side; r.hand.move.y = 1;
    let high = 0, far = 0, tick = 0, dodged = false;
    r.run(1.7, () => {
      if (tick++ === when) r.hand.tap('dodge');
      dodged ||= hero.dodging >= 0;
      const tread = 54 - rise * Math.max(0, Math.min(count, Math.ceil(-hero.pos.z / depth)));
      high = Math.max(high, hero.pos.y - tread);
      far = Math.max(far, -hero.pos.z);
      return false;
    });
    expect(dodged).toBe(true);
    expect(high).toBeLessThan(.6);
    expect(far).toBeLessThan(length + 1.4);
    expect(hero.grounded && hero.pos.y > 50.95 && !hero.dead).toBe(true);
    place.phys.world.free();
  }
});

async function dodge(fit?: Fit, stairs = false) {
  const floor = Array.from({ length: 8 }, (_, i) => box(0, 49.5 - (stairs ? i * .45 : 0), -i * 2.5, 4, .5, 1.25));
  const place = await yard(floor);
  place.phys.step(); place.phys.refreshQueries();
  const hero = new Climber(place, { x: 0, y: 50.05, z: 0 }, Math.PI);
  const nav = new GridNav(place.phys, { min: { x: -4, y: 44, z: -19 }, max: { x: 4, y: 55, z: 2 } });
  const r = new Ring(new Fight({ place, nav, hero, level }));
  r.run(.12); equip(r, fit);
  r.hand.move.y = 1;
  r.hand.tap('dodge');
  expect(r.run(.2, () => hero.dodging >= 0)).toBe(true);
  let ticks = 0, safe = 0;
  r.run(.6, () => {
    if (r.fighter.safe) safe++;
    ticks++;
    return hero.dodging < 0;
  });
  const distance = -hero.pos.z;
  r.hand.move.y = 0; r.run(.32);
  expect(hero.grounded && hero.st === 'move' && Math.abs(hero.pos.x) < .02).toBe(true);
  const result = { fit, stairs, distance, ticks, safe, cost: hero.dodgeCost };
  if (process.env.TRACE) console.info('DODGE', JSON.stringify(result));
  place.phys.world.free();
  return result;
}

it.each([true, false])('Guard trades distance for the turn, keeping dodge timing and footing, stairs %s', async stairs => {
  const ordinary = await dodge(undefined, stairs), guard = await dodge('guard', stairs);
  expect(guard.distance / ordinary.distance).toBeCloseTo(.75, 2);
  expect([guard.ticks, guard.safe, guard.cost]).toEqual([ordinary.ticks, ordinary.safe, ordinary.cost]);
  for (const fit of ['runner', 'arc'] as const) expect((await dodge(fit, stairs)).distance).toBeCloseTo(ordinary.distance, 2);
});

async function chase(fit?: Fit, delay = 0, obstacle?: 'gap' | 'wall' | 'swap' | 'release') {
  // An actual grapple press, wind-up, zip, vault and landing before the cut.
  const land = { x: 0, y: 54, z: -8 };
  const ground = obstacle === 'gap' ? [box(0, 53.5, -4, 4, .5, 7), box(0, 53.5, -16, 4, .5, 3)] : [box(0, 53.5, -8, 4, .5, 12)];
  if (obstacle === 'wall') ground.push(box(0, 55, -10.6, 4, 1, .3));
  const place = await yard(ground, {
    anchors: [{ id: 'lamp', x: 0, y: 56, z: -7, land, faces: Math.PI, first: true }],
  });
  place.phys.step(); place.phys.refreshQueries();
  const hero = new Climber(place, { x: 0, y: 54.05, z: 0 }, Math.PI);
  const nav = new GridNav(place.phys, { min: { x: -4, y: 50, z: -19 }, max: { x: 4, y: 58, z: 2 } });
  const r = new Ring(new Fight({ level, hero, place, nav }));
  equip(r, fit);
  const target = r.fight.spawn('cleaver_boy', level, { x: 0, y: 54.05, z: -14.25 });
  target.wake(); target.hold(6);
  r.run(.2);
  expect(hero.hook?.id).toBe('lamp');
  r.hand.tap('grapple');
  if (obstacle === 'release') {
    r.run(.24);
    expect(hero.st).toBe('zip');
    r.hand.tap('jump');
  } else expect(r.run(1.5, () => hero.st === 'vault')).toBe(true);
  expect(r.run(1.2, () => hero.grounded && hero.st === 'move')).toBe(true);
  if (obstacle === 'release') expect(Math.abs(hero.pos.z - land.z)).toBeGreaterThan(.3);
  else expect(Math.abs(hero.pos.z - land.z)).toBeLessThan(.3);
  if (obstacle === 'swap') { equip(r, 'guard'); equip(r, 'runner'); }
  r.run(delay);
  const from = hero.pos.z;
  r.hand.tap('attack'); r.tick();
  const lunge = r.fighter.act?.lunge;
  r.run(.6);
  const result = { fit, obstacle, delay, lunge, travel: from - hero.pos.z, hits: r.of('hit').length, grounded: hero.grounded };
  if (process.env.TRACE) console.info('CHASE', JSON.stringify(result));
  place.phys.world.free();
  return result;
}

it('Runner can carry a clean hook landing into a longer light cut on safe ground', async () => {
  const runner = await chase('runner');
  expect(runner.lunge).toBeCloseTo(RULES.stepMost + 1.4, 1);
  expect(runner.hits).toBe(1);
  for (const other of [await chase(), await chase('arc'), await chase('guard'), await chase('runner', 1.2),
    await chase('runner', 0, 'gap'), await chase('runner', 0, 'wall'), await chase('runner', 0, 'swap'), await chase('runner', 0, 'release')]) {
    expect(other.grounded).toBe(true);
    expect(other.hits).toBe(0);
    expect(other.travel).toBeLessThanOrEqual(RULES.stepMost + .05);
  }
});
