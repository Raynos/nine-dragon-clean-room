import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { OneMesh } from '../../src/draw/one-mesh';
import { personOf } from '../../src/look/ready';
import { Gate } from '../../src/look/turns';
import type { Site } from '../../src/zone/city/painted';
import rails from '../../src/zone/city/painters/side-rails';

it('lights the short handrails with the shadowed iron program already used on the district stairs', async () => {
  const scene = new THREE.Scene(), skin = new THREE.MeshStandardNodeMaterial();
  const painter = await rails.opens({ scene, skin } as unknown as Site);
  const meshes = scene.children as THREE.Mesh[];
  const short = meshes.find(m => m.name === 'railing beside a way: the-well')!;
  expect(short).toBeDefined();
  expect(meshes.every(m => m.material === skin && m.receiveShadow && !m.castShadow)).toBe(true);
  const g = short.geometry, gate = new Gate(personOf);
  const steps = new OneMesh(skin, { vertices: g.getAttribute('position').count, indices: g.index!.count, name: 'district stairs, near' });
  expect(steps.put('corner', g)).toBe(true);
  expect(gate.lets(steps.mesh, skin)).toBe(true);
  gate.mode = 'slow';
  expect(gate.lets(short, skin)).toBe(true);
  gate.mode = 'all';
  steps.dispose();
  painter.end!();
  expect(scene.children).toHaveLength(0);
  skin.dispose();
});
