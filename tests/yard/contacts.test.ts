import { expect, it } from 'vitest';
import { fightCues } from '../../src/audio/fight-cues';
import type { SfxId } from '../../src/audio/types';
import type { Hit } from '../../src/combat/events';
import { OWN } from '../../src/foes/kinds';
import { turn } from '../../src/core/physics';
import type { Ride } from '../../src/core/rides';
import { Deck } from '../../src/move/deck';
import { Contact } from '../../src/yard/contact';
import { ring } from '../combat/ring';

async function stage() {
  const { fight } = await ring(), lamp = Contact.lamp(), marks = new Contact(fight, lamp);
  const at = { x: 0, y: 50, z: 1.7 };
  const man = fight.spawn('cleaver_boy', 1, at);
  const guard = fight.spawn('cleaver_boy', 1, at, { own: OWN.baton });
  const drone = fight.spawn('cleaver_boy', 4, at, { own: OWN.gundrone });
  const mirror = fight.spawn('lookout', 4, at, { variant: 'drone' });
  const heard: SfxId[] = [];
  fightCues(fight, { play: id => heard.push(id) });
  const hit = (foe: typeof man, more: Partial<Hit> = {}) => {
    heard.length = 0;
    fight.emit({ type: 'hit', hit: { foe, weapon: 'jian', move: 'cut', dx: 0, dz: 1, at: foe.chest, amount: 10,
      killed: false, blocked: false, crit: false, heavy: false, behind: false, stop: 2, ...more } });
  };
  const tick = (dt: number) => { marks.update(dt); return marks.bits.mesh.count; };
  return { fight, lamp, hit, tick, man, guard, drone, mirror, heard };
}

it('the gun drone and the Mirror Drone both sound and shed metal, leaving no blood on the street', async () => {
  const { hit, tick, drone, mirror, heard } = await stage();
  for (const foe of [drone, mirror]) {
    hit(foe);
    expect(heard).toEqual(['hit_metal', 'blade_clash']);
    expect(tick(.033)).toBeGreaterThan(6);
    expect(tick(.3)).toBe(0);
  }
});

it('a dry roof takes the weight quietly, while a wet one throws more water from the high landing', async () => {
  const { fight, guard, lamp, tick } = await stage();
  const pose = { x: 0, y: 47.1, z: 0, rot: turn('y', 0), yaw: 0 };
  guard.nav = new Deck({ cars: [{ pose }] } as unknown as Ride, 0, 2.9, 2.6, 7.5);
  const land = (speed: number, wet: number) => {
    fight.emit({ type: 'deck_impact', foe: guard, at: guard.pos, speed, wet });
    return tick(.05);
  };
  expect(land(20, 0)).toBe(0);
  const drop = land(21, 1);
  expect(drop).toBeGreaterThan(12);
  expect(lamp.intensity).toBe(0);
  expect(tick(.72)).toBe(0);
  const vault = land(8, 1);
  expect(vault).toBeLessThan(drop);
  expect(vault).toBeGreaterThan(0);
  expect(tick(.72)).toBe(0);
});

it('a cut across a breastplate raises fewer and shorter marks than a cut through cloth', async () => {
  const { hit, tick, guard, man } = await stage();
  hit(guard);
  const plate = tick(.033);
  expect(plate).toBeGreaterThan(0);
  expect(tick(.3)).toBe(0);
  hit(man);
  expect(tick(.033)).toBeGreaterThan(plate);
  expect(tick(.3)).toBeGreaterThan(0);
});

it('a single stopped cut produces one shower at the weapon and an identical pulse at 30 and 120 Hz', async () => {
  const sample = async (fps: number) => {
    const { fight, hit, tick, guard, lamp } = await stage();
    fight.emit({ type: 'clang' });
    hit(guard, { blocked: true, amount: 0 });
    expect(tick(1 / fps)).toBe(14);
    const peak = lamp.intensity;
    for (let i = 1; i < fps / 15; i++) tick(1 / fps);
    expect(lamp.position.z).toBeCloseTo(.95, 4);
    expect(lamp.intensity).toBeGreaterThan(0);
    expect(lamp.intensity).toBeLessThan(peak);
    const value = lamp.intensity;
    tick(.1);
    expect(lamp.intensity).toBe(0);
    return value;
  };
  expect(await sample(30)).toBeCloseTo(await sample(120), 4);
});
