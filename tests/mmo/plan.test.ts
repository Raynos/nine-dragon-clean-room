import { afterEach, expect, it, vi } from 'vitest';
import { G_WORLD, type Physics } from '../../src/core/physics';
import { Plan } from '../../src/mmo/hud/plan';

afterEach(() => vi.unstubAllGlobals());

it('cuts a dense storey in short paths and fills each layer as a single unbroken outline', () => {
  let longest = 0;
  class Ink {
    readonly commands: (number[] | null)[] = [];
    moveTo(x: number, z: number) { this.commands.push([x, z]); }
    lineTo(x: number, z: number) { this.commands.push([x, z]); }
    closePath() {
      this.commands.push(null);
      longest = Math.max(longest, this.commands.length);
    }
    addPath(other: Ink) { this.commands.push(...other.commands); }
  }
  const layers: Ink[] = [];
  const ctx = { setTransform() {}, clearRect() {}, stroke() {}, fill(p: Ink) { layers.push(p); } };
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) });
  vi.stubGlobal('Path2D', Ink);
  const v: number[] = [], expected: (number[] | null)[] = [];
  for (let n = 0; n < 101; n++) {
    const x = n % 11, z = Math.floor(n / 11);
    v.push(x, 0, z, x, 0, z + 1, x + 1, 0, z);
    expected.push([x + 20, z + 20], [x + 20, z + 21], [x + 21, z + 20], null);
  }
  // A wall crosses the slice from x=4 to x=5, 1.15 m up its sides.
  v.push(4, 0, 2, 4, 2.3, 2, 6, 0, 2);
  const here = { x: 0, y: 0, z: 0 };
  const mesh = {
    collisionGroups: () => G_WORLD << 16, isEnabled: () => true, handle: 7,
    shapeType: () => 6, translation: () => here,
    shape: { vertices: Float32Array.from(v), indices: Uint32Array.from({ length: v.length / 3 }, (_, i) => i) },
  };
  const phys = { world: {
    collidersWithAabbIntersectingAabb(_p: unknown, _r: unknown, add: (x: unknown) => void) { add(mesh); },
  } } as unknown as Physics;
  new Plan(20, 1).cut(phys, here);
  expect(layers).toHaveLength(4);
  expect(layers[1]!.commands).toEqual(expected);
  const wall = layers[3]!.commands;
  expect(wall).toHaveLength(2);
  expect(wall[0]).toEqual([24, 22]);
  expect(wall[1]![0]).toBeCloseTo(25);
  expect(longest).toBeLessThanOrEqual(32 * 4);
});
