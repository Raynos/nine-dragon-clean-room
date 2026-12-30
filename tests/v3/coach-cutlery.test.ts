import { MeshStandardNodeMaterial, Vector3, type Mesh } from 'three/webgpu';
import { expect, it } from 'vitest';
import { Wire } from '../../src/one/wire';
import { pail } from '../../src/foes/clips/inspection';
import { cutlery } from '../../src/foes/clips/cutlery';

it('rests both knives and the scissors on the pail floor and against its rolled lip', () => {
  const a = new Vector3(), b = new Vector3(), p = new Vector3();
  const tools = cutlery();
  expect(tools).toHaveLength(3);
  for (const item of tools) {
    let rim = Infinity, floor = Infinity, hand = Infinity, wall = Infinity, top = -Infinity;
    for (const piece of [...item.iron, ...item.wood]) {
      piece.rotateX(item.lean).translate(0, -.416, item.foot).rotateY(item.yaw);
      const { position } = piece.attributes, index = piece.index!;
      // Sample where each long edge passes through the mouth, even
      // if its actual ends are both clear of the pail.
      for (let i = 0; i < index.count; i++) {
        a.fromBufferAttribute(position, index.getX(i));
        b.fromBufferAttribute(position, index.getX(i % 3 === 2 ? i - 2 : i + 1));
        const cuts = Math.max(1, Math.ceil(a.distanceTo(b) / .003));
        for (let j = 0; j <= cuts; j++) {
          p.lerpVectors(a, b, j / cuts);
          const radius = Math.hypot(p.x, p.z);
          rim = Math.min(rim, Math.hypot(radius - .135, p.y + .175) - .0055);
          if (p.y < -.18) wall = Math.min(wall, .1 + .14 * (p.y + .425) - radius);
          floor = Math.min(floor, p.y + .417);
          if (p.y > -.167) hand = Math.min(hand, Math.abs(p.z));
          top = Math.max(top, p.y);
        }
      }
    }
    expect(floor).toBeGreaterThanOrEqual(0);
    expect(floor).toBeLessThan(.0008);
    expect(rim).toBeGreaterThanOrEqual(0);
    expect(rim).toBeLessThan(.0008);
    expect(wall).toBeGreaterThan(.003);
    expect(hand).toBeGreaterThan(.036);
    expect(top).toBeGreaterThan(-.12);
    expect(top).toBeLessThan(-.078);
  }
});

it.each([24, 30, 60, 90])('leans off the lip and rings once on the return at %i Hz', hz => {
  const plain = new MeshStandardNodeMaterial(), bucket = pail(1, plain, plain);
  const grip = (bucket.children[3] as Mesh).geometry.getAttribute('position');
  const point = (i: number) => new Vector3().fromBufferAttribute(grip, i);
  const still = point(0), at = grip.count - 1, start = point(at);
  const wire = new Wire(), sounds: [number, string][] = [];
  let most = 0, strike = 0;
  for (let i = 0; i < hz * 2.5; i++) {
    const t = i / hz, z = t * 2.45;
    // The carriage has been moving all along. The hand makes
    // one quick sideways correction and stops.
    const x = t < .51 ? 0 : .12 * (1 - Math.cos(Math.min(1, (t - .51) / .335) * Math.PI));
    bucket.position.set(x, 0, z);
    bucket.updateMatrixWorld();
    const hit = bucket.userData.rattle(bucket, 1 / hz);
    // A redraw for a pause or photograph must preserve the load.
    if (t >= .55 && t <= .92) {
      const before = point(at);
      expect(bucket.userData.rattle(bucket, 0)).toBe(0);
      expect(point(at).distanceTo(before)).toBe(0);
    }
    const sound = wire.step(1 / hz, bucket.position, { x, y: -.175, z }, hit);
    if (sound) sounds.push([t, sound]);
    strike = Math.max(strike, hit);
    most = Math.max(most, point(at).distanceTo(start));
    expect(point(0).distanceTo(still)).toBe(0);
    if (t < .5) expect(most).toBe(0);
  }
  expect(strike).toBeGreaterThan(1);
  expect(most).toBeGreaterThan(.02);
  expect(most).toBeLessThan(.033);
  expect(point(at).distanceTo(start)).toBeLessThan(.0004);
  expect(sounds.map(([, name]) => name)).toEqual(['pail-blades']);
  expect(sounds[0][0]).toBeGreaterThan(.77);
  expect(sounds[0][0]).toBeLessThan(.85);
});
