import { Group, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Body } from '../../src/crowd/body';
import { carry } from '../../src/crowd/poses';
import type { Live } from '../../src/crowd/view';
import { Animator } from '../../src/hero/anim/animator';
import { resolveParams } from '../../src/hero/params';
import { buildRig, sockets } from '../../src/hero/skeleton';
import { Doll } from '../../src/town/jobs';
import { pivot } from '../../src/zone/neighbourhood/new-tower/bench';
import { HINGE, period, swing } from '../../src/zone/neighbourhood/new-tower/fitter';
import { width } from '../../src/zone/neighbourhood/new-tower/joinery';
import { mallet, strikes } from '../../src/zone/neighbourhood/new-tower/sound';
import { stops } from '../../src/zone/neighbourhood/new-tower/stops';
import { apprentice, brothers, cut, gauge, porter } from '../../src/zone/neighbourhood/new-tower/trial';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import type { Zone } from '../../src/zone/open';
import { guestsIn } from '../../src/zone/people';
import { streetLife } from '../../src/zone/street-life';
import hours from '../../story/city-hours.json';
import { SaveShelf } from './saves/shelf';

test('the six bowls clear the moving leaf for the whole loaded turn', () => {
  const walk = porter();
  let gap = Infinity;
  for (let tick = 0; tick < period * 90; tick++) {
    const t = tick / 90, p = walk(t), a = swing(t, 12, false) * Math.PI * .497;
    const c = Math.cos(p.facing), s = Math.sin(p.facing);
    const x = p.pos.x + .365 * s - pivot.x, z = p.pos.z + .365 * c - pivot.z;
    const u = Math.max(0, Math.min(width, -x * Math.cos(a) - z * Math.sin(a)));
    gap = Math.min(gap, Math.hypot(x + u * Math.cos(a), z + u * Math.sin(a)) - .395);
    if (t === 4.4) expect(p.pos.x).toBeGreaterThan(pivot.x + .3);
  }
  expect(gap).toBeGreaterThan(.025);
  const path = apprentice();
  for (const t of strikes) for (const i of [0, 1, 392])
    expect(path(t + i * period, 19)?.pos).toEqual(gauge);
});

function room() {
  const scene = new Group(), visit = new SaveShelf('red-door').visit();
  const { clock } = visit.city;
  clock.tick(clock.until(12)); clock.tick(period - clock.now % period);
  const life = streetLife(visit);
  const o = { visit, game: { scene }, near: () => true } as unknown as Zone;
  const street = new Scenery(o, life);
  brothers(street); street.draw();
  const [tray, hammer, blade, pan] = scene.children[0].children;
  const [g] = guestsIn(scene);
  return { scene, street, life, visit, clock, tray, hammer, blade, pan, all: () => g.now(0) };
}

function hands() {
  const params = resolveParams({ height: 1.68, sex: 0, age: 40 } as Parameters<typeof resolveParams>[0], 5);
  const rig = buildRig(params, .02, false), doll = new Doll(rig), group = new Group();
  const anim = new Animator(rig, sockets(rig), 5, 1), zero = { x: 0, y: 0, z: 0 };
  anim.update(1 / 30, { pos: zero, facing: 0, vel: zero, grounded: true, mode: 'move' }, null);
  return (actor: Live) => {
    if (!actor.inHands || typeof actor.pose !== 'function') throw Error('Missing gesture');
    const { pos, facing, pose } = actor;
    group.position.set(pos.x, pos.y, pos.z); group.rotation.y = facing;
    doll.set(anim.S.localQ, anim.S.hipsPos);
    doll.solve(); carry(doll, .4, 0, pose); doll.solve(); pose(doll, 0); doll.solve();
    actor.inHands({ doll, group } as Body);
    return (side: string) => group.localToWorld(doll.wp[rig.id['hand' + side]].clone());
  };
}

test('tray handles follow both solved wrists, the mallet strikes brass, tools retire with their owners', () => {
  const q = room(), grip = hands();
  q.clock.tick(strikes[0]);
  const [porter, yuen] = q.all();
  const wrist = grip(porter);
  expect(q.tray.localToWorld(new Vector3(.301, 0, 0)).distanceTo(wrist('L'))).toBeLessThan(.001);
  expect(q.tray.localToWorld(new Vector3(-.301, 0, 0)).distanceTo(wrist('R'))).toBeLessThan(.001);
  grip(yuen); q.street.draw();
  expect(q.hammer.visible && q.tray.visible).toBe(true);
  expect(q.hammer.localToWorld(new Vector3(0, -.057, .163)).distanceTo(new Vector3(mallet.x, mallet.y, mallet.z))).toBeLessThan(.02);
  q.clock.tick(.02); q.street.draw();
  expect(q.tray.visible || q.hammer.visible).toBe(false);
  q.clock.tick(4.5);
  grip(q.all()[1]);
  expect(q.blade.visible).toBe(true);
  q.clock.tick(3.5); q.street.draw(); grip(q.all()[1]);
  expect(q.pan.visible).toBe(true);
  q.visit.quests.save.on[hours.quiet] = 'first';
  expect(q.all()).toHaveLength(0);
  q.street.draw(); expect(q.pan.visible).toBe(false);
  delete q.visit.quests.save.on[hours.quiet];
  q.clock.tick(q.clock.until(21)); expect(q.all()).toHaveLength(0);
  q.street.end();
  expect([...guestsIn(q.scene)]).toHaveLength(0);
  expect(q.scene.children).toHaveLength(0);
});

test.each([0, 5])('Yuen steps aside and the porter finishes his turn after %i missed passes', laps => {
  const q = room();
  q.life.start(HINGE, { occurrence: 1, step: 'pin' });
  q.clock.tick(6 + period * laps); const [porter] = q.all();
  const x = porter.pos.x;
  expect(x).toBeGreaterThan(cut.x);
  expect(q.life.advance(HINGE, 1, { step: 'fit' })).toBe(true);
  expect(q.all()[0].pos.x).toBeCloseTo(x);
  q.clock.tick(1.6);
  expect(q.all()[1].pos.x).toBeCloseTo(cut.x);
  q.street.end();
});

test.each(['table', 'shelf'])('only the folding table changes the porter’s evening run after %s', choice => {
  const q = room();
  q.life.start(HINGE, { occurrence: 1, step: 'fit' });
  q.life.finish(HINGE, 1, { choice, result: 'won' });
  q.clock.tick(period + 7);
  expect(q.all()[0].pos.x).toBeCloseTo(stops.load.x);
  q.clock.tick(q.clock.until(16)); q.clock.tick(7);
  const at = q.all()[0];
  expect(at.pos.x).toBeCloseTo(choice === 'table' ? stops.table.x : stops.load.x);
  hands()(at);
  if (choice === 'table') {
    expect(q.tray.position.z).toBeGreaterThan(146.5);
    expect(q.tray.position.y).toBeGreaterThan(250.83);
  }
  q.street.end();
});
