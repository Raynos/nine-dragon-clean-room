import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { carShape } from '../../src/rides/cable-look';
import { Line } from '../../src/one/m1/line';
import { openingCar } from '../../src/move/cars';
import { boardingStops } from '../../src/districts/dragon-gate/boarding';
import { Crossing, entrance, GATE, TRAVEL } from '../../src/rides/entrance';

const barrier = (o: THREE.Object3D, x: number, y: number) => {
  o.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(new THREE.Vector3(x, y, 8.15), new THREE.Vector3(0, 0, -1), .01, 1.2);
  return ray.intersectObject(o, true).length > 0;
};

it('opens a walkable hole in just the end that serves the lookout', () => {
  const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const end = (boarding: boolean) => {
    const { steel, glass } = carShape({ boarding });
    return new THREE.Group().add(...[steel, glass].map((s) => new THREE.Mesh(s.build(), material)));
  };
  const open = end(true);
  expect(barrier(end(false), 0, .62)).toBe(true);
  for (const x of [-.44, 0, .44]) for (const y of [.15, .62, 1, 1.72, 2.05]) expect(barrier(open, x, y)).toBe(false);
  expect(barrier(open, -.94, .61)).toBe(true);
  expect(barrier(open, 1.54, 1.36)).toBe(true);
  expect(barrier(open, 0, 2.46)).toBe(true);
});

it('carries his body down the steps and through a real passage in the car hull', () => {
  const car = openingCar(GATE);
  expect(car.doors).toHaveLength(1);
  expect(car.doors[0]!.hx).toBeCloseTo(GATE);
  const rail = boardingStops().find((s) => Math.abs(s.z - 74.12) < .01 && s.tone === 'wall')!;
  expect(rail.edge).toBe(-1);
  for (const x of [-2.19, .3, 2.15]) {
    const from = { x, y: .44, z: 10.84 }, path = new Crossing(from);
    let prev = from;
    for (let i = 0; i <= 180; i++) {
      const { feet, door, gate } = path.at(i / 60);
      expect(Math.hypot(feet.x - prev.x, feet.y - prev.y, feet.z - prev.z)).toBeLessThan(.115);
      if (Math.abs(feet.z - 7.5) < .38) {
        expect(Math.abs(feet.x) + .3).toBeLessThan(GATE);
        expect(door).toBeGreaterThan(.9);
        expect(gate).toBeGreaterThan(.88);
      }
      prev = feet;
    }
    expect(prev.x).toBeCloseTo(0);
    expect(prev.z).toBeCloseTo(3.4);
    expect(prev.y).toBeCloseTo(.05);
  }
});

it('slides both leaves clear of the frame and retracts the fixed barrier only when someone boards', () => {
  const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const doors = entrance({ steel: m, glass: m });
  for (const x of [-.63, -.25, .25, .63]) expect(barrier(doors.car, x, .38)).toBe(true);
  doors.set(1, 0);
  for (const x of [-.63, -.25, .25, .63]) expect(barrier(doors.car, x, .38)).toBe(false);
  doors.quay.position.z = 7.72;
  expect(barrier(doors.quay, -.34, .76)).toBe(true);
  doors.set(1, 1);
  expect(barrier(doors.quay, -.34, .76)).toBe(false);
  expect(TRAVEL).toBeGreaterThan(GATE);
});

it('from the limits of the prompt the eye never cuts through a jamb, the barrier or the closing leaves', () => {
  for (const x of [-2.23, 0, 2.23]) for (const z of [8.02, 9.6, 11.32]) {
    const entry = new Crossing({ x, y: .2, z });
    expect(entry.duration).toBeLessThan(3);
    let crossed = false;
    for (let n = 0; n <= 180; n++) {
      const p = entry.at(n * entry.duration / 180);
      expect(p.eye.y).toBeGreaterThan(1.47);
      if (p.eye.z < 7.9 && p.eye.z > 6.98) {
        crossed = true;
        expect(Math.abs(p.eye.x)).toBeLessThan(.37);
        expect(p.gate).toBeGreaterThan(.98);
        expect(p.door).toBeGreaterThan(.98);
      }
    }
    expect(crossed).toBe(true);
    const end = entry.at(entry.duration);
    // Let the recorded impact decay before the officer's opening word.
    expect(entry.at(entry.duration - .3).door).toBe(0);
    expect(end.door).toBe(0);
    expect(end.gate).toBe(0);
    expect(end.eye.z).toBeCloseTo(3.05);
  }
});

function enter() {
  const calls: string[] = [], sounds: string[] = [], state: number[][] = [];
  const events: { id: string; open: number }[] = [];
  const line = {
    stands: (to: string) => calls.push(to),
    game: { put: (to: string) => calls.push(to) },
    city: { hero: { pos: { x: -10, y: 249, z: 75 }, teleport() {}, carry() {} },
      fight: { phys: { opens: () => () => calls.push('shut') } }, sound: (id: string) => {
        sounds.push(id); events.push({ id, open: state.at(-1)?.[0] ?? 1 });
      } },
    rides: { get: () => ({ spec: { stops: [{ doors: [] }] } }) },
    pose: { x: -8.9, y: 249, z: 66.4, yaw: 0, rot: { x: 0, y: 0, z: 0, w: 1 } },
    openDoor: 1, doors: { set: (a: number, b: number) => state.push([a, b]) },
  };
  const trip = Line.prototype.board.call(line as unknown as Line);
  return { calls, sounds, state, events, trip };
}

it('sounds the steel catch with the two panels touching, once, after the last step', () => {
  const { events, trip } = enter();
  for (let i = 0; i < 500; i++) if (trip.tick(1 / 90) === 'done') break;
  trip.stop();
  expect(events.filter(e => e.id === 'cabin-seal')).toEqual([{ id: 'cabin-seal', open: 0 }]);
  expect(events.at(-1)?.id).toBe('cabin-seal');
  expect(events.filter(e => e.id === 'cabin-slide')).toHaveLength(1);
  expect(events.find(e => e.id === 'cabin-slide')!.open).toBeGreaterThan(.95);
});

it('boards exactly once on skip, closes the doors and leaves no queued footsteps', () => {
  const { calls, sounds, state, trip } = enter();
  expect(trip.tick(.12)).toBe('on');
  trip.skip!();
  expect(trip.tick(.016)).toBe('done');
  trip.stop();
  expect(calls).toEqual(['home', 'seat', 'shut']);
  expect(state.at(-1)).toEqual([0, 0]);
  expect(sounds.filter((s) => s.startsWith('step_'))).toEqual([]);
  expect(sounds.filter((s) => s.startsWith('cabin-'))).toEqual([]);
});
