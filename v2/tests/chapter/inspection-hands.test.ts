import { Quaternion, Vector3 } from 'three/webgpu';
import { beforeAll, expect, it } from 'vitest';
import { lengthOf, wordsOf } from '../../src/audio/voices/files';
import { CHECK } from '../../src/chapter/direction';
import { inspectionHands, takeElbow } from '../../src/chapter/inspection-hands';
import { coach, handle, seated } from '../../src/chapter/coach';
import { commuters } from '../../src/chapter/passengers';
import { drawn, fromCar, toCar, type Rides } from '../../src/core/rides';
import { BENCH, LEVERS, STRAPS } from '../../src/course/car-plan';
import { create, type Hero } from '../../src/hero/hero';
import { COURIER } from '../../src/hero/params';
import type { HeroState } from '../../src/hero/state';
import { Score, type ActorPose } from '../../src/scene/score';
import type { Figure } from '../../src/town/view';
import { walk } from './walk';

let rides: Rides;
beforeAll(async () => {
  rides = (await walk('Give us your elbow')).rides;
});
const at = (h: Hero, name: 'gripL' | 'gripR') => h.sockets[name].getWorldPosition(new Vector3());

function solve(h: Hero, p: ActorPose) {
  const st: HeroState = { ...p, action: p.action as HeroState['action'], grounded: true, mode: p.seat ? 'sit' : 'move' };
  // Body.update settles a newly leased seated rig before its first draw.
  if (p.seat) h.update(0.6, st);
  h.update(1 / 30, st);
  h.group.updateMatrixWorld(true);
}

it.each([1, 2])('takes the live elbow, releases it before the close shot and braces at both straps, take %i', take => {
  const score = new Score(CHECK, { take: () => take, length: lengthOf, words: wordsOf });
  const car = rides.get('monorail').cars[2],
    base = drawn(car, 1);
  const live = { base, aspect: 402 / 874, hero: { pos: base, facing: 0, vel: { x: 0, y: 0, z: 0 } } };
  const ride = create(COURIER, 7, 'hero'),
    guest = create({ age: 65, sex: 1 }, 24, 'npcPhone'),
    inspector = create({ age: 31, sex: 0 }, 41, 'npc');
  const line = (id: string) => score.lines.find(l => l.id === id)!.t;
  const atTime = (t: number) => {
    const cast = new Map(Object.keys(CHECK.cast).map(id => [id, score.actor(id, t, live)]));
    inspectionHands(t, score, cast, rides, 1);
    return cast;
  };
  let gripMax = 0,
    worst = 0;
  for (const offset of [1.26, 2.41, 3.19, 4.73]) {
    const c = atTime(line('tenant.cover') + offset),
      hero = c.get('courier')!,
      tenant = c.get('tenant')!;
    solve(ride, hero);
    takeElbow(tenant, ride);
    solve(guest, tenant);
    const elbow = ride.bones[ride.rig.id.foreR].getWorldPosition(new Vector3());
    expect(tenant.contact!.weight).toBe(1);
    const hand = at(guest, 'gripL');
    worst = Math.max(worst, hand.distanceTo(elbow));
    gripMax = Math.max(gripMax, hand.distanceTo(new Vector3().copy(tenant.contact!.left!)));
  }
  expect(gripMax).toBeLessThan(0.024);
  expect(worst).toBeLessThan(0.081);
  expect(atTime(line('tenant.girl') - 0.29).get('tenant')!.contact).toBeUndefined();
  expect(atTime(line('tenant.duck') + 0.29).get('tenant')!.low).toBe(true);
  for (const [t, z] of [
    [line('tenant.cover') + 1.13, 2.4],
    [line('tenant.window') + 0.32, 1.7],
  ]) {
    const guard = atTime(t).get('guard')!;
    solve(inspector, guard);
    const target = fromCar(car.pose, { x: -STRAPS.x, y: STRAPS.ring - STRAPS.r, z });
    expect(at(inspector, 'gripL').distanceTo(new Vector3().copy(target))).toBeLessThan(0.026);
  }
  // The portrait composition changes framing, never the checked lens path.
  for (const shot of CHECK.shots!) {
    expect(shot.tall?.from).toBeUndefined();
    expect(shot.tall?.to).toBeUndefined();
  }
});

it('plants each seated rider on the cushion and the driver on the controls', () => {
  const people: Figure[] = [];
  commuters(rides, 0.45, people);
  const driver = people.find(a => a.key === 'rail/driver')!;
  expect(people).toHaveLength(7);
  const h = create({ sex: 1, age: 49 }, 9, 'npcPhone');
  for (const p of people) {
    const frame = coach(rides.get('monorail').cars[p === driver ? 0 : +p.key.split('/')[1]], 0.45);
    const support = toCar(frame, { ...p.pos, y: p.pos.y + p.seat! });
    expect(support.y).toBeCloseTo(BENCH.seat, 5);
    solve(h, { ...p, vel: { x: 0, y: 0, z: 0 }, action: null, gaze: null, lookAt: p.look ?? null, line: null, face: {} });
    for (const side of ['L', 'R'] as const) {
      const contact = side === 'L' ? p.contact!.left : p.contact!.right;
      if (!contact) continue;
      if (p === driver) expect(toCar(frame, contact).z).toBeCloseTo(LEVERS.z, 4);
      expect(at(h, ('grip' + side) as 'gripL' | 'gripR').distanceTo(new Vector3().copy(contact)), p.key).toBeLessThan(0.032);
    }
  }
});

it('uses the actual body rotation between physics steps on a graded bend', () => {
  const a = { x: 9, y: 13, z: -3, yaw: 0, rot: new Quaternion() },
    b = { ...a, z: 9, rot: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.24) };
  const frame = coach({ ...rides.get('monorail').cars[2], prev: a, pose: b }, 0.5);
  const grip = handle(frame, -0.62, 1.59, 2.4, [0, 0, 1], [0, 1, 0], [1, 0, 0]);
  expect(grip.y).toBeCloseTo(13 + 1.59 * Math.cos(0.12) - 2.4 * Math.sin(0.12), 5);
  const p = seated(frame, { x: 1.17, y: 0.45, z: 2.85 });
  expect(p.y).toBeCloseTo(13 + 0.45 * (Math.cos(0.12) - 1) - 2.85 * Math.sin(0.12), 5);
});
