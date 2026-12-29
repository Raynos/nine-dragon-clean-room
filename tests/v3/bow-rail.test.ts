import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { bowHands, bowLens } from '../../src/bow/play';
import { trainWith } from '../../src/bow/rail';
import { Hand } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import { Framing } from '../../src/combat/framing';
import type { Vec } from '../../src/core/hook';

import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { OWN } from '../../src/foes/kinds';
import { Carrier } from '../../src/kit/carry';
import { M } from '../../src/metrics';
import { CityKing } from '../../src/rides/city-king';
import { AHEAD, CityTrain, TRACK } from '../../src/rides/city-train';
import { RoofLens } from '../../src/rides/roof-lens';
import { Run } from '../../src/rides/run';
import { NINE } from '../../src/rides/train';
import { ring } from '../combat/ring';
import { yard } from './bow-yard';

it('refuses the original M2, a loan, a pending sale and the campaign fight itself', async () => {
  const trial = (await ring()).fight;
  const m2 = await yard('m1');
  expect(trainWith(m2.r.fight, trial, m2.haul.harness)).toBe(false);
  const own = await yard();
  expect(trainWith(own.r.fight, trial, own.haul.harness)).toBe(false);
  const loan = own.demonstrate();
  expect(own.r.fighter.arc?.ready).toBe(true);
  expect(trainWith(own.r.fight, trial, own.haul.harness)).toBe(false);
  loan.close();
  expect(trial.fighter.arc).toBeUndefined();
  const paid = await yard(); paid.buy();
  expect(trainWith(paid.r.fight, paid.r.fight, paid.haul.harness)).toBe(false);
  expect(paid.r.fighter.arc?.rehearsal).toBe(false);
});

async function line() {
  const own = await yard();
  own.buy();
  const { r, visit, haul, shelf } = own;
  expect(visit.keep()).toBe('kept');
  const saved = new Map(shelf.entries);
  const before = structuredClone({ gear: visit.gear, purse: visit.earner.person, harness: haul.harness, hp: r.fighter.hp, pos: r.hero.pos, kit: r.fighter.keepWeapons() });
  const spawn = { x: 165, y: TRACK.y + 6, z: TRACK.z };
  const place = new Place(await Physics.create(), { solids: [{ tone: 'floor', x: 0, y: TRACK.y - .55, z: TRACK.z, hx: 260, hy: .5, hz: 4 }], anchors: [], updrafts: [], labels: [], spawn });
  const hero = new Carrier(place, spawn), rides = new Rides(place.phys, []), hand = new Hand(), look = { yaw: 0, pitch: 0 };
  let king: CityKing | undefined;
  const fight: Fight = new Fight({ place, hero, level: haul.level, seed: '6:10', nav: { nearest: () => null, path: () => null, lineClear: () => false },
    aboard: () => train.aboard, moved: () => { rides.tick(hero); train.moved(); king?.tick(); } });
  const train = new CityTrain(place.phys, rides, fight);
  expect(trainWith(r.fight, fight, haul.harness)).toBe(true);
  expect(fight.fighter.arc?.rehearsal).toBe(true);
  expect(fight.fighter.worn).toEqual(r.fighter.worn);
  train.stands(165 + AHEAD);
  train.nine.hatch(false); train.nine.door(false);
  const stand = ({ at, facing }: { at: Vec; facing: number }) => {
    hero.teleport(at, facing); train.ride.aboard = NINE; look.yaw = facing + Math.PI;
  };
  const meets = () => {
    king = new CityKing(train, fight, fight.fighter.level);
    stand(king.mine); king.begins();
    return king;
  };
  const go = (s: number) => {
    for (let i = 0; i < Math.round(s / M.tick); i++) { hand.now += M.tick; fight.tick(hand, look); }
  };
  const shoot = (target: Vec) => {
    const p = fight.fighter.eye;
    look.yaw = Math.atan2(p.x - target.x, p.z - target.z);
    look.pitch = Math.atan2(target.y + 1.35 - p.y, Math.hypot(p.x - target.x, p.z - target.z));
    hand.tap('fire'); go(.25);
  };
  const stop = () => {
    king?.end(); train.end();
    expect(fight.fighter.ammo).toBeLessThan(r.fighter.ammo);
    expect({ gear: visit.gear, purse: visit.earner.person, harness: haul.harness, hp: r.fighter.hp, pos: r.hero.pos, kit: r.fighter.keepWeapons() }).toEqual(before);
    expect(shelf.entries).toEqual(saved);
    expect(visit.quests.done('m3')).toBe(true);
  };
  return { hero, train, fight, meets, hand, stand, go, shoot, stop };
}

it('draws with an earned fitting and hits the Rail King while both are carried west', async () => {
  const { hero, train, fight, hand, meets, shoot, go, stop } = await line();
  const { foe } = meets(), x = hero.pos.x, y = foe.pos.x;
  go(.15); hand.tap('holster'); go(.5);
  expect([fight.fighter.drawn, train.aboard]).toEqual(['ranged', true]);
  expect(train.v).toBeGreaterThan(0);
  expect(hero.pos.x).toBeLessThan(x);
  expect(foe.pos.x).not.toBe(y);
  const hp = foe.hp;
  shoot(foe.pos);
  expect(foe.hp).toBeLessThan(hp);
  stop();
});

it('lands a shot on a moving thief inside closed car nine, and a bolt into the side wall stays there', async () => {
  const { hero, train, fight, hand, stand, shoot, go, stop } = await line();
  stand(train.nine.mark('start'));
  const { at, facing } = train.nine.mark('first');
  const foe = fight.spawn('cleaver_boy', fight.fighter.level, at, { nav: train.nine, facing, own: OWN.cleaver, unpaid: true });
  const x = hero.pos.x;
  foe.wake(); train.goes('west', 3); go(.2); hand.tap('holster'); go(.3);
  expect(train.nine.on(hero.pos)).toBe(true);
  expect(hero.pos.x).toBeLessThan(x);
  shoot({ ...hero.pos, z: hero.pos.z + 6 });
  expect(fight.shots.live).toHaveLength(0);
  expect(foe.hp).toBe(foe.maxHp);
  go(.45); shoot(foe.pos);
  expect(foe.hp).toBeLessThan(foe.maxHp);
  expect(fight.fighter.ammo).toBe(2);
  stop();
});

it('lowers a charged bow before the overhead arm and preserves the ordinary duck on the fast roof', async () => {
  const own = await yard(); own.buy();
  const run = await Run.open({ from: 360, line: { crossings: 3, power: true }, against: null });
  const { hero, fight, passing } = run;
  expect(trainWith(own.r.fight, fight, own.haul.harness)).toBe(true);
  const hand = Object.assign(new Hand(), { rangedMode: false, releases: 0, blocked: false }), cam = new SpringCamera(fight.phys);
  const lens = new RoofLens(run, cam, new Framing(cam, fight), null);
  cam.yaw = run.ride.cars[NINE].pose.yaw + Math.PI;
  run.onTurn = by => { cam.yaw += by; };
  const g = { fight, hero: { people: [], swordFree: true }, rides: { carrying: null }, armed: true, cam };
  const seen: string[] = [];
  passing.on(e => seen.push(e.type));
  const advance = (s: number, until?: () => boolean) => {
    for (let i = 0; i < s * 60; i++) {
      hand.now += M.tick;
      bowHands(g, hand, 'all', lens.freeHands);
      lens.before(); run.tick(hand, cam); lens.update(M.tick, 1, 16 / 9);
      if (until?.()) return;
    }
  };
  advance(.2); hand.tap('holster'); advance(.26); hand.press('fire'); advance(.76);
  expect(fight.fighter.charge).toBe(1);
  expect(bowLens(fight.fighter.arc, lens.here, lens.turned)?.hero).toBe(false);
  advance(9, () => !!fight.fighter.arc?.restriction);
  expect(fight.fighter.arc?.restriction).toMatch(/beam/i);
  expect(fight.fighter.drawn).toBe('melee');
  expect(bowLens(fight.fighter.arc, lens.here, lens.turned)).toBeNull();
  hand.release('fire');
  advance(4, () => (passing.due(hero.pos)?.t ?? Infinity) < .5);
  hand.tap('dodge'); advance(1.2);
  expect(seen).toContain('ducked');
  expect(seen).not.toContain('struck');
  expect(fight.fighter.ammo).toBe(4);
  expect(fight.fighter.arc?.restriction).toBe('');
});
