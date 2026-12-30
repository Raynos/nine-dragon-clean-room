import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { fightCues } from '../../src/audio/fight-cues';
import type { SfxId } from '../../src/audio/types';
import type { Hit } from '../../src/combat/events';
import { OWN } from '../../src/foes/kinds';
import { turn } from '../../src/core/physics';
import type { Ride } from '../../src/core/rides';
import { Deck } from '../../src/move/deck';
import { Contact } from '../../src/yard/contact';
import { box } from '../bot';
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
  return { fight, lamp, hit, tick, man, guard, drone, mirror, heard, marks };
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

it('a wet handrail sheds droplets from shoulder height and carries them with the moving car', async () => {
  const { fight, marks, tick, lamp } = await stage();
  const pose = { x: 0, y: 47.1, z: 0, rot: turn('y', 0), yaw: 0 };
  const deck = new Deck({ cars: [{ pose }] } as unknown as Ride, 0, 2.9, 2.6, 7.5);
  const at = { x: 2.54, y: 51.1, z: 0 };
  const strike = (wet: number) => fight.emit({ type: 'rail_hit', at, deck, speed: 6, dx: 1, dz: 0, wet, chain: false, caught: false });
  strike(0);
  expect(tick(.04)).toBe(0);
  strike(.9);
  pose.z = 2;
  const n = tick(.045);
  expect(n).toBeGreaterThan(6);
  expect(n).toBeLessThan(24);
  const a = marks.bits.mesh.instanceMatrix.array;
  for (let i = 0; i < n; i++) {
    expect(a[16 * i + 13]).toBeGreaterThan(51);
    expect(Math.abs(a[16 * i + 14]! - 2)).toBeLessThan(.62);
  }
  expect(lamp.intensity).toBe(0);
  expect(tick(1)).toBe(0);
});

it('a guard plants one boot on the wet sheet and the spray follows his car', async () => {
  const { fight, guard, tick, marks } = await stage();
  const pose = { x: 0, y: 47.1, z: 0, rot: turn('y', 0), yaw: 0 };
  guard.nav = new Deck({ cars: [{ pose }] } as unknown as Ride, 0, 2.9, 2.6, 7.5);
  const plant = (wet: number) => {
    fight.emit({ type: 'deck_step', foe: guard, at: guard.pos, side: 'L', speed: 3.7, wet });
    return tick(.035);
  };
  expect(plant(0)).toBe(0);
  const n = plant(.64);
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThan(12);
  pose.x = 2;
  expect(tick(.04)).toBeGreaterThan(0);
  for (let i = 0; i < marks.bits.mesh.count; i++) expect(marks.bits.mesh.instanceMatrix.array[16 * i + 12]).toBeGreaterThan(1.6);
  expect(tick(.68)).toBe(0);
});

it('a single wet plant follows the supporting panel and never splashes in the cabin or over the edge', async () => {
  const { fight, marks, tick } = await stage();
  const pose = { x: 0, y: 47.1, z: 0, rot: turn('y', 0), yaw: 0 };
  marks.deck = new Deck({ cars: [{ pose }] } as unknown as Ride, 0, 2.9, 2.6, 7.5);
  expect(fight.hero.grounded).toBe(true);
  fight.emit({ type: 'swing', weapon: 'jian', move: 'cut', heavy: false });
  expect(tick(.02)).toBe(0);
  const plant = (x: number, y: number, wet: boolean) => {
    marks.step({ pos: { x, y, z: 0 }, side: 'L', speed: 5, facing: 0, strength: .8, landing: false, surface: 'metal', wet });
    return tick(.035);
  };
  expect(plant(0, 50, false)).toBe(0);
  expect(plant(0, 47, true)).toBe(0);
  expect(plant(0, 50.4, true)).toBe(0);
  expect(plant(3, 50, true)).toBe(0);
  expect(plant(.1, 50, true)).toBeGreaterThan(2);
  pose.x = 2;
  const n = tick(.045);
  expect(n).toBeGreaterThan(2);
  for (let i = 0; i < n; i++) expect(marks.bits.mesh.instanceMatrix.array[16 * i + 12]).toBeGreaterThan(2.1);
  expect(tick(.7)).toBe(0);
  marks.deck = null;
  expect(plant(2, 50, true)).toBe(0);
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

it('a hard knock on the car displaces only the water underfoot, and a cut travels with that panel', async () => {
  const { fight, marks, tick, guard, man } = await stage();
  const pose = { x: 0, y: 47.1, z: 0, rot: turn('y', 0), yaw: 0 };
  marks.deck = new Deck({ cars: [{ pose }] } as unknown as Ride, 0, 2.9, 2.6, 7.5);
  let wet = 0;
  marks.water = () => wet;
  const strike = (foe: typeof guard) => {
    const tell = { id: 1, foe, attack: foe.kind.attacks[0], at: foe.pos, yaw: 0, t0: 0, strikeAt: 1, flying: 0,
      spot: null, to: null, locked: true, struck: true, cancelled: false, done: true };
    fight.emit({ type: 'hurt', tell, how: 'stagger', dx: 0, dz: 1, amount: 12, hp: 88 });
    return tick(.035);
  };
  expect(strike(guard)).toBe(0);
  wet = .33;
  const light = strike(guard);
  expect(light).toBeGreaterThan(0);
  expect(tick(.78)).toBe(0);
  wet = .93;
  expect(strike(guard)).toBeGreaterThan(light);
  expect(tick(.78)).toBe(0);
  wet = 0;
  expect(strike(man)).toBeGreaterThan(0);
  marks.deck = null; // The player has left. The cut stays on this roof.
  pose.x = 6;
  const n = tick(.1);
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) expect(marks.bits.mesh.instanceMatrix.array[16 * i + 12]).toBeGreaterThan(5.5);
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

it.each([-1,1])('sends splinters down the real path of the steel and leaves that groove (sign %i)', async sign => {
  const r = await ring({ boxes:[{ ...box(3,52,-1,2,2,.1),floor:'wood' }] });
  try {
    const mark = new Contact(r.fight), mesh = mark.bits.mesh;
    // As in HeroBody.edge, keep the same two vectors and pose them again.
    const steel = [new Vector3(3-.4*sign,51.3,-.43),new Vector3(3-.4*sign,51.3,-.83)] as const;
    mark.update(.02,steel);
    steel[0].set(3,51,-.5); steel[1].set(3,51,-.9);
    const at = { x:3,y:51,z:-.9 }, normal = { x:0,y:0,z:1 };
    r.fight.emit({ type:'clang', wall:{ at,normal,floor:'wood',heavy:false } });
    mark.update(.02,steel);
    const a = mesh.instanceMatrix.array;
    let shift = 0;
    for (let i=0;i<mesh.count;i++) shift += a[i*16+12]-at.x;
    expect(sign*shift/mesh.count).toBeGreaterThan(.012);
    mark.update(1);
    expect(mesh.count).toBe(2);
    expect(a[8]*sign).toBeGreaterThan(.08);
    expect(a[9]/a[8]).toBeCloseTo(-.75*sign,3);
  } finally { r.fight.phys.world.free(); }
});

it('checks the ends of a vertical score against the top of the actual board', async () => {
  const r = await ring({ boxes:[{ ...box(0,50.53,-1,4,.53,.1),floor:'wood' }] });
  try {
    const marks = new Contact(r.fight);
    marks.update(.03,[new Vector3(0,51.5,-.5),new Vector3(0,51.5,-.9)]);
    const at = { x:0,y:51,z:-.9 }, normal = { x:0,y:0,z:1 };
    r.fight.emit({ type:'clang',wall:{ at,normal,floor:'wood',heavy:false } });
    marks.update(.03,[new Vector3(0,51,-.5),new Vector3(0,51,-.9)]);
    expect(marks.bits.mesh.count).toBeGreaterThan(0);
    marks.update(1);
    expect(marks.bits.mesh.count).toBe(0);
  } finally { r.fight.phys.world.free(); }
});

it.each(['wood','stone','tile','metal','dirt','wet'] as const)('a checked swing leaves the right trace on %s', async floor => {
  const r = await ring({ boxes:[{ ...box(-.95,52,0,.1,2,6), floor }] });
  try {
    const lamp = Contact.lamp(), marks = new Contact(r.fight,lamp);
    r.hand.tap('attack');
    expect(r.run(.4,()=>!!r.of('clang').length)).toBe(true);
    const { at } = r.of('clang')[0].wall!;
    const { mesh } = marks.bits;
    marks.update(.041);
    const light = floor === 'metal' || floor === 'stone';
    expect(lamp.intensity > 0).toBe(light);
    if (light) expect(lamp.position.x).toBeCloseTo(at.x,3);
    // The first fragments move back out towards the street. Leave out
    // the dust the plant foot kicked up at the start of the swing.
    const particles = mesh.instanceMatrix.array;
    let loose = 0;
    for (let i=0;i<mesh.count;i++) {
      const x=particles[16*i+12], y=particles[16*i+13];
      if (y > at.y-.5 && x > at.x+.01 && x < at.x+.36) loose++;
      expect(x).toBeGreaterThanOrEqual(at.x-.001);
    }
    expect(loose).toBeGreaterThan(2);
    marks.update(6);
    expect(lamp.intensity).toBe(0);
    const permanent = floor !== 'wet' && floor !== 'dirt';
    expect(mesh.count).toBe(permanent ? 2 : 0);
    for (let i=0;i<mesh.count;i++) {
      expect(particles[i*16+12]).toBeCloseTo(at.x,2);
      expect(Math.abs(particles[i*16+8])).toBeLessThan(.001);
      expect(Math.abs(particles[i*16+10])).toBeGreaterThan(.06);
    }
    marks.update(60);
    expect(mesh.count).toBe(0);
  } finally { r.fight.phys.world.free(); }
});

it.each([['wood',.025,0],['metal',.2,0],['metal',.5,2]] as const)('keeps the groove on a broad surface (%s, half width %d)', async (floor, width, lines) => {
  const r = await ring();
  try {
    // Like Laid, put the entire pedestal on one body after the floor.
    r.fight.phys.addStatic([{ ...box(-.95,52,0,.1,2,width), floor }]);
    r.fight.phys.refreshQueries();
    const marks = new Contact(r.fight);
    const hit = r.fight.phys.cast(0,51,0,-1,0,0,1)!;
    expect(hit.floor).toBe(floor);
    r.fight.emit({ type:'clang', wall:{ at:{ x:-hit.t,y:51,z:0 }, normal:{ x:1,y:0,z:0 }, floor, heavy:true } });
    marks.update(.02);
    expect(marks.bits.mesh.count).toBeGreaterThan(0);
    marks.update(1);
    expect(marks.bits.mesh.count).toBe(lines);
  } finally { r.fight.phys.world.free(); }
});
