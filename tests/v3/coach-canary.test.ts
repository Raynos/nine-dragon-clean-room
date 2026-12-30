import { PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { Canary } from '../../src/one/canary';
import { STRAPS } from '../../src/look/kit/car';
import { Aisle } from '../../src/one/aisle';
import { OneSound } from '../../src/one/sound';
import type { Vec } from '../../src/core/hook';

const dt = 1 / 60;
function ride() {
  const game = {
    scene: new Scene(), camera: new PerspectiveCamera(), sound: vi.fn(),
    hero: { pos: { x: 0, y: .03, z: 3.4 } }, car: { x: -8.9, y: 249, z: 66.4 },
    cityOf(p: { x: number; y: number; z: number }) {
      return { x: this.car.x + p.x, y: this.car.y + p.y, z: this.car.z + p.z };
    },
  };
  const cage = new Canary(game);
  return { game, cage };
}

it('hangs between straps, accelerates with the car and keeps both feet on the perch except for one ballistic hop', () => {
  const { game, cage } = ride();
  const { group, bird } = cage;
  expect(group.position.x).toBeCloseTo(-STRAPS.x);
  expect(group.position.y).toBeCloseTo(STRAPS.y);
  for (let i = 0; i <= 10; ++i) {
    if (i !== STRAPS.free) expect(Math.abs(-group.position.z - STRAPS.at(i))).toBeGreaterThan(.17 + .09 + .12);
  }
  const step = (t: number | null) => {
    cage.tick(dt, t);
    cage.draw(false);
  };
  step(null);
  const rest = bird.position.clone();
  const points = bird.geometry.getAttribute('position'), v = new Vector3();
  let high = 0, air = 0, angle = 0, radius = 0, spread = 0, folded = 0;
  for (let i = 0; i < 140; ++i) {
    game.car.z -= 2.5 * dt;
    step(i * dt);
    const rise = bird.position.y - rest.y;
    if (rise > .00001) air += dt;
    expect(Math.abs(bird.position.x)).toBeLessThan(.09);
    high = Math.max(high, rise);
    angle = Math.max(angle, Math.abs(group.rotation.x));
    if (i < 55) for (let j = 0; j < points.count; ++j) {
      v.fromBufferAttribute(points, j).multiply(bird.scale).add(bird.position);
      radius = Math.max(radius, Math.hypot(v.x + .007, v.z));
      const wing = Math.abs(v.x - bird.position.x);
      if (rise > .005) spread = Math.max(spread, wing);
      if (i > 47) folded = Math.max(folded, wing);
    }
  }
  expect(air).toBeGreaterThan(.14);
  expect(air).toBeLessThan(.21);
  expect(Math.abs(high - 9.81 * air ** 2 / 8)).toBeLessThan(.008);
  expect(high).toBeGreaterThan(.036);
  expect(radius).toBeLessThan(.157); // inside the bamboo bars including during the wingbeat
  expect(spread).toBeGreaterThan(.108);
  expect(folded).toBeLessThan(.038);
  expect((group.geometry.index!.count + bird.geometry.index!.count) / 3).toBeLessThan(2800);
  expect(bird.position.x - rest.x).toBeGreaterThan(.06);
  expect(bird.position.y).toBeCloseTo(rest.y);
  expect(angle).toBeGreaterThan(.018);
  expect(angle).toBeLessThan(.13);
  expect(game.sound.mock.calls.map(([id]) => id)).toEqual(['cage-wings', 'cage-chirp']);
  const [, where] = game.sound.mock.calls[1]!;
  expect(Math.abs(where.z - (66.4 + group.position.z - .51 * 2.5))).toBeLessThan(.08);
  expect(where.y).toBeCloseTo(249 + 1.7, 1);
  expect(game.scene.children).toContain(group);
  const dispose = vi.spyOn(bird.geometry, 'dispose');
  cage.stop();
  expect(dispose).toHaveBeenCalledOnce();
  expect(game.scene.children).not.toContain(group);
});

it('catches its owner’s eye in the pause after the officer calls to Ho', () => {
  const p = { who: {}, pos: { x: -2.16, y: 0, z: -3.2 }, seat: .45, look: null as Vec | null, gaze: null as Vec | null };
  const a = new Aisle([p]);
  a.canary = { x: -STRAPS.x, y: 1.7, z: -STRAPS.at(STRAPS.free) };
  const until = (seconds: number) => {
    while ((a.officer ?? 0) < seconds) {
      a.hear('other', dt, 0, p.pos);
      a.direct(p, 0, dt, ['young', 'pail', 'sword', 'chief', 'tao']);
    }
  };
  until(.35);
  expect(p.look).not.toBe(a.canary);
  until(.58);
  expect(p.gaze).toBe(a.canary);
  until(.85);
  expect(p.look).toBe(a.canary);
  until(1.26);
  expect(p.gaze).toBe(a.chief);
});

it('answers twice, on the right side of a turned listener, then disconnects', () => {
  const pan = { value: 0 }, side = { pan, connect() {}, disconnect: vi.fn() };
  const param = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
  const at = new Set<number>();
  const ctx = {
    currentTime: 0, createStereoPanner: () => side, createGain: () => ({ gain: param, connect() {} }),
    createOscillator: () => ({ frequency: param, start: (t: number) => at.add(t), stop() {}, connect() {} }),
  };
  const engine = { play: vi.fn(), into: vi.fn(() => ({ ctx, to: {} })) };
  const sound = new OneSound(engine as never);
  Object.assign(sound, { eye: { eye: { x: 0, y: 1.7, z: 0 }, look: { yaw: Math.PI } } });
  vi.useFakeTimers();
  try {
    sound.sound('cage-chirp', { x: -1.68, y: 1.7, z: -3.05 });
    expect(engine.into).toHaveBeenCalledWith('ambience');
    expect(side.pan.value).toBeGreaterThan(.3);
    expect(at.size).toBe(2);
    expect(Math.abs(Math.max(...at) - .21)).toBeLessThan(.014);
    vi.advanceTimersByTime(650);
    expect(side.disconnect).toHaveBeenCalledOnce();
  } finally { vi.useRealTimers(); }
});

it('does not answer a skipped line, block a turned lens or keep drawing from the street', () => {
  const { game, cage } = ride(), { group } = cage;
  for (let i = 0; i < 100; ++i) cage.tick(dt, i < 5 ? i * dt : null);
  expect(game.sound).not.toHaveBeenCalled();
  game.camera.position.copy(group.position).add(new Vector3(0, -.32, 0));
  cage.draw(true);
  expect(group.visible).toBe(false);
  game.camera.position.set(0, 1.9, 2);
  cage.draw(true);
  expect(group.visible).toBe(true);
  game.camera.position.z = 52;
  cage.draw(false);
  expect(group.visible).toBe(false);
  cage.stop();
});

it('swings freely on departure, with clearance for the handles, then settles when a skip moves the cabin', () => {
  const { game, cage } = ride();
  let peak = 0;
  for (let i = 0; i < 240; ++i) {
    game.car.z -= Math.min(i * dt * 4, 2.5) * dt;
    cage.tick(dt, null);
    peak = Math.max(peak, Math.abs(cage.group.rotation.x));
  }
  expect(peak).toBeGreaterThan(.11);
  expect(peak).toBeLessThan(.22);
  expect(Math.abs(cage.group.rotation.x)).toBeLessThan(.016);
  game.car.z += 5;
  cage.tick(1, null);
  expect(cage.group.rotation.x).toBe(0);
  cage.stop();
});
