import { expect, it } from 'vitest';
import { angDiff } from '../../src/core/rng';
import { canDiscard, type Fit, ROOM, worth } from '../../src/game/items';
import { gearPage } from '../../src/menu/pages/gear';
import { Haul } from '../../src/zone/haul';
import { ring } from '../combat/ring';
import { yard } from './bow-yard';

async function paid(fit: Fit) {
  const own = await yard();
  own.buy();
  const { r, shop, visit } = own;
  if (fit !== 'arc') expect(shop.buy('fit/' + fit)).toBe(true);
  expect(r.fighter.worn.fit).toBe(fit);
  expect(r.fighter.level).toBe(visit.earner.person.level);
  r.look.pitch = r.look.yaw = 0;
  r.log.length = 0;
  return own;
}

it('compares three paid builds against the same equal-level cleaver, with no equipment swaps in the fight', async () => {
  for (const fit of ['guard', 'runner', 'arc'] as const) {
    const { r, visit, haul } = await paid(fit);
    const coat = worth(visit.gear.worn.coat!, haul.level);
    expect(coat).toBeGreaterThan(0);
    expect(r.fighter.extra).toBe(fit === 'runner' ? Math.floor(coat * .5) : coat);
    expect(r.hero.dodgeScale).toBe(fit === 'guard' ? .75 : 1);
    const [foe] = r.face(['cleaver_boy'], 1.85, haul.level);
    expect(r.run(4, () => !!foe.act && foe.act.tell.strikeAt - r.fight.time < .14)).toBe(true);
    r.hand.tap('parry');
    expect(r.run(.3, () => !!r.of('parry').length)).toBe(true);
    const yaw = foe.facing;
    r.run(.35);
    expect(Math.abs(angDiff(yaw, foe.facing)) > Math.PI / 2).toBe(fit === 'guard');
    r.hand.tap('attack'); r.run(.36);
    const hit = r.of('hit').find(e => e.hit.foe === foe);
    expect(hit?.hit.behind).toBe(fit === 'guard');
    expect(r.fighter.arc?.ready).toBe(fit === 'arc');
  }
});

it('keeps the actual Wall payout through a paid fitting, return, dodge and second return', async () => {
  const { visit, haul, shop, buy, shelf } = await yard('m8');
  const quest = visit.quests.book.get('the-wall')!;
  expect(quest.pays).toBe('crossbow-string');
  expect(haul.reward(quest.pays!)).toBe(true);
  haul.leaves();
  // This Continue is really full. Fit the crossbow, sell one spare at the
  // counter, claim the string from Gear and put it on through the haul.
  expect(visit.gear.bag).toHaveLength(ROOM);
  const string = visit.gear.claimBox.find(i => i.base === quest.pays)!;
  expect(string.grade).toBe(2);
  buy();
  const claim = () => gearPage(visit.gear, haul.level, haul.harness).rows().find(r => 'act' in r && /crossbow string/i.test(r.act))!;
  const full = claim();
  expect('act' in full && full.off).toBe(true);
  expect(shop.sell!(visit.gear.bag.find(canDiscard)!.id)).toBe(true);
  const take = claim();
  expect('act' in take && take.off).toBe(false);
  if ('act' in take) take.do();
  expect(haul.wear(string.id)).toBe(true);
  expect(visit.gear.worn.bow).toBe(string);
  expect(visit.keep()).toBe('kept');
  const back = shelf.visit(), next = new Haul(back, quest);
  next.free = true;
  const r = await ring({ level: next.level });
  next.joins(r.fight);
  r.hand.tap('holster'); r.run(.25); r.hand.press('fire'); r.run(.64);
  expect(r.fighter.charge).toBeLessThan(1);
  expect(r.fighter.charge).toBeGreaterThan(.7);
  r.hand.tap('dodge'); r.run(.12); r.hand.release('fire'); r.run(.58);
  expect(r.fighter.arc?.banked).toBe(.55);
  expect(r.of('fire')).toHaveLength(0);
  r.hand.tap('holster'); r.run(.3); r.hand.press('fire'); r.run(.4);
  r.hand.release('fire'); r.run(.1);
  expect(r.of('fire').map(e => e.charged)).toEqual([true]);
  expect(back.keep()).toBe('kept');
  const again = shelf.visit();
  expect(again.gear.worn.bow).toEqual(string);
  expect(again.gear.bag.some(i => i.base === quest.pays)).toBe(false);
  expect(again.gear.claimBox.some(i => i.base === quest.pays)).toBe(false);
});

it('a real defeat cancels the held bolt and preserves a paid magazine on revival', async () => {
  const { r, haul } = await paid('arc');
  r.hand.tap('holster'); r.run(.3);
  r.hand.tap('fire'); r.run(.4);
  r.hand.press('fire'); r.run(.75);
  expect(r.fighter.charge).toBe(1);
  r.face(['cleaver_boy','cleaver_boy','cleaver_boy'], 2.3);
  expect(r.run(60, () => !r.fighter.alive)).toBe(true);
  r.hand.release('fire');
  expect([r.fighter.drawn, r.fighter.charge, r.fighter.sights]).toEqual(['melee', 0, 0]);
  r.fight.revive({ x: 0, y: 50, z: 0 });
  expect([r.fighter.worn.fit, r.fighter.ammo, haul.harness?.rounds]).toEqual(['arc', 3, 3]);
  expect(r.of('fire').filter(e => e.weapon === 'crossbow')).toHaveLength(1);
});
