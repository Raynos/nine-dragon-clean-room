import { expect, it } from 'vitest';
import { RULES } from '../../src/combat/data';
import { newGear, PERKS, perkOf, stow, UNIQUE_REWARDS, wear, wornOf } from '../../src/game/items';
import { M } from '../../src/metrics';
import { ring, type Ring } from './ring';

function wearReward(r: Ring, id: keyof typeof PERKS, usePerk = true): void {
  const gear = newGear(), item = { id: gear.next++, ...UNIQUE_REWARDS[id] };
  expect(stow(gear, item)).toBe(true); expect(perkOf(item)).toBe(PERKS[id].text);
  expect(wear(gear, item.id)).toBe(true);
  const w = wornOf(gear, r.fighter.level);
  r.fighter.worn = usePerk ? w : { ...w, perks: [] };
}

it('makes the Braided Grip counter hit harder after a real parry', async () => {
  const amounts = [];
  for (const perk of [false, true]) {
    const r = await ring({ level: 6 });
    wearReward(r, 'red-thread', perk);
    const [f] = r.face(['cleaver_boy'], 1.85), chop = f.kind.attacks.find((a) => a.id === 'chop')!;
    const at = r.fight.time + chop.wind;
    f.begin(chop, at);
    expect(r.run(3, () => r.fight.time >= at - .08)).toBe(true);
    r.hand.tap('parry'); r.run(.32);
    expect(r.of('parry')).toHaveLength(1);
    r.hand.tap('attack'); r.run(.65);
    const hit = r.of('hit').find((e) => e.hit.move === 'counter')!;
    amounts.push(hit.hit.amount);
  }
  expect(amounts[1]).toBeGreaterThan(amounts[0] * 1.2);
});

it('gives a less tiring dodge, local sight in smoke and a quicker follow-up hook', async () => {
  const r = await ring({ level: 6 });
  wearReward(r, 'bell-runner');
  r.hero.stamina = M.dodgeCost - 3;
  r.hand.tap('dodge'); r.run(.05);
  expect(r.hero.st).toBe('dodge');
  expect(r.hero.dodgeCost).toBe(M.dodgeCost - PERKS['bell-runner'].dodge);
  r.run(.8);
  const h = r.hero.pos, near = r.fight.spawn('cleaver_boy', 6, { x: h.x, y: h.y, z: h.z - 5 });
  r.fight.smoke(near.pos, 2);
  expect(r.fight.hidden(near)).toBe(true);
  wearReward(r, 'pale-sister');
  expect(r.fight.hidden(near)).toBe(false);

  const s = await ring({ level: 6 });
  wearReward(s, 'flood-archive');
  s.fight.spawn('cleaver_boy', 6, { x: 0, y: 50, z: -7 }).wake = () => {};
  s.run(.15);
  s.hand.tap('grapple');
  expect(s.run(.3, () => s.of('yank').length > 0)).toBe(true);
  expect(s.fighter.hookCool).toBeCloseTo(RULES.hookRest * PERKS['flood-archive'].recovery);
});

it('conducts a charged crossbow bolt through an extra wet target only with the Arc-bolt Mod', async () => {
  for (const perk of [false, true]) {
    const r = await ring({ level: 6, wet: () => true });
    wearReward(r, 'glass-eel', perk);
    for (let i = 0; i < 5; i++) r.fight.spawn('cleaver_boy', 6, { x: i * 3.8, y: 50, z: -9 }).wake = () => {};
    r.hand.tap('holster'); r.run(.3);
    r.hand.tap('aim'); r.run(1);
    r.hand.tap('fire'); r.run(.5);
    expect(r.of('arc')).toHaveLength(perk ? 4 : 3);
  }
});

it('insulates shock and heat separately and visibly reduces shoves in the Conductor Coat', async () => {
  const damaged = async (element: 'heat' | 'shock', prize: keyof typeof PERKS) => {
    const r = await ring({ level: 6 }), [f] = r.face(['cleaver_boy'], 1.8);
    wearReward(r, prize);
    const chop = { ...f.kind.attacks.find((a) => a.id === 'chop')!, knock: 7, element };
    f.begin(chop, r.fight.time + chop.wind);
    expect(r.run(3, () => r.of('hurt').length > 0)).toBe(true);
    r.run(.31);
    return { damage: r.of('hurt')[0].amount, shoved: Math.hypot(r.hero.pos.x, r.hero.pos.z) };
  };
  const electrical = await damaged('shock', 'switch-house'), heated = await damaged('heat', 'blue-rupture');
  const dry = await damaged('shock', 'blue-rupture'), bare = await damaged('heat', 'switch-house');
  expect(electrical.damage).toBeLessThan(dry.damage);
  expect(heated.damage).toBeLessThan(bare.damage);
  const coat = await damaged('heat', 'night-porter');
  expect(coat.damage).toBe(bare.damage);
  expect(coat.shoved).toBeLessThan(bare.shoved * .85);
});

it('gives each thing of a side story what its card says: slower time, a quicker bolt, a quicker climb, a softer fall', async () => {
  const bolt = async (perk: boolean): Promise<number> => { const r = await ring({ level: 7 }); wearReward(r, 'crossbow-string', perk); r.hand.tap('nextRanged'); r.run(0.6); r.hand.press('aim'); let t = 0; r.run(3, () => { t = r.fight.time; return r.fighter.charge >= 1; }); return t; };
  expect(await bolt(true)).toBeLessThan(await bolt(false));
  const r = await ring({ level: 16 }); wearReward(r, 'riggers-gloves'); expect(r.hero.climbs).toBe(PERKS['riggers-gloves'].climb); expect(r.hero.falls).toBe(1);
  wearReward(r, 'signalmans-coat'); expect(r.hero.climbs).toBe(1); expect(r.hero.falls).toBe(PERKS['signalmans-coat'].falls);
  wearReward(r, 'slow-watch', false); expect(r.hero.falls).toBe(1);
});
