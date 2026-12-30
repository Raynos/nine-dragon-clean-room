import { Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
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
