import * as THREE from 'three/webgpu';
import { afterEach, test, expect, vi } from 'vitest';
import { fieldOf } from '../../src/foes/field';
import { Ears } from '../../src/kit/ears';
import { EarsView } from '../../src/kit/ears-view';
import { ring } from '../combat/ring';

afterEach(() => vi.unstubAllGlobals());

async function room() {
  const { fight } = await ring(), field = fieldOf(fight), before = fight.heard;
  const scene = new THREE.Scene(), lamp = new THREE.PointLight(0xff4400, 3.5);
  scene.add(lamp);
  const wall = scene.background = new THREE.Color(.6, .3, .2);
  const edges = new Set();
  vi.stubGlobal('document', {
    body: { append(node: unknown) { edges.add(node); } },
    createElement: () => ({ style: {}, remove() { edges.delete(this); } }),
  });
  return { scene, lamp, wall, fight, field, edges, before };
}

test('the dark warning leaves its two meshes and three edge marks behind only while active', async () => {
  const { scene, lamp, wall, fight, before, edges } = await room();
  const lit = wall.clone();
  try {
    for (let i = 0; i < 3; i++) {
      const ears = new Ears(fight), view = new EarsView(ears, scene);
      expect(edges.size).toBe(3);
      const released = vi.fn();
      for (const mesh of scene.children.slice(1) as THREE.InstancedMesh[]) {
        mesh.addEventListener('dispose', released);
        mesh.geometry.addEventListener('dispose', released);
        (mesh.material as THREE.Material).addEventListener('dispose', released);
      }
      ears.k = .9; view.draw(.016, fight.hero.pos);
      expect(lamp.intensity).toBeLessThan(2);
      expect(wall.r).toBeLessThan(.3);
      view.stop(); view.stop(); ears.end();
      expect(released).toHaveBeenCalledTimes(6);
      expect(edges.size).toBe(0);
      expect(scene.children).toEqual([lamp]);
      expect(lamp.intensity).toBe(3.5);
      expect(wall.equals(lit)).toBe(true);
      expect((ears as unknown as { ears: unknown[] }).ears).toHaveLength(0);
      expect(fight.heard).toBe(before);
    }
  } finally { fight.phys.world.free(); }
});

test('leaving an old room respects the next scene’s light, background and hearing rule', async () => {
  const { scene, lamp, fight, field, edges } = await room();
  try {
    const earlier = () => false, later = () => true;
    field.dark = earlier;
    const loan = new Ears(fight, () => false);
    loan.end();
    expect(field.dark).toBe(earlier);
    const ears = new Ears(fight, () => false), view = new EarsView(ears, scene);
    ears.k = .8; view.draw(.016, fight.hero.pos);
    field.dark = later;
    const next = scene.background = new THREE.Color(.3, .1, .7);
    lamp.intensity = 4;
    view.stop(); ears.end();
    expect(scene.background).toBe(next);
    expect(next.r).toBe(.3);
    expect(lamp.intensity).toBe(4);
    expect(field.dark).toBe(later);
    expect(edges.size).toBe(0);
  } finally { fight.phys.world.free(); }
});
