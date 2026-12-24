import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Moves } from '../../src/faces/own';
import { create } from '../../src/hero/hero';
import type { HeroUniforms } from '../../src/hero/materials';
import { PUBLIC } from '../../src/one/m4/folk';

it('makes one shader for all painted heads: what is a person\'s own is read from the mesh', () => {
  const faces = [new THREE.Texture(), new THREE.Texture()], [a, b] = faces.map((face, i) => create(PUBLIC[i]!.params, PUBLIC[i]!.seed, 'npc', { outfit: PUBLIC[i]!.outfit, face }).head!), of = (m: THREE.SkinnedMesh) => m.userData as { own: HeroUniforms; moves: Moves };
  expect(a!.material).toBe(b!.material); expect([of(a!).own.face, of(b!).own.face]).toEqual(faces); expect(of(a!).own.face).not.toBe(of(b!).own.face);
  // (three writes the numbers of these into the key by which it finds a finished shader)
  for (const m of [a!, b!]) { expect(m.geometry.morphAttributes).toEqual({}); expect(of(m).moves.count).toBe(20); expect(m.morphTargetInfluences).toBe(of(m).moves.much); }
  expect(of(a!).moves.picture).not.toBe(of(b!).moves.picture);
});

it('gives a new picture of the moves to whoever is drawn again after his shape was given back', () => {
  const { params, seed, outfit } = PUBLIC[2]!, head = create(params, seed, 'npc', { outfit, face: new THREE.Texture() }).head!, { moves } = head.userData as { moves: Moves }, was = moves.picture; expect(moves.picture).toBe(was);
  head.geometry.dispose(); expect(moves.picture).not.toBe(was);
});

it('moves the face as before: what his lips do is in the numbers the shader reads', () => {
  const { params, seed, outfit } = PUBLIC[0]!, body = create(params, seed, 'npc', { outfit, face: new THREE.Texture() }), { much } = body.head!.userData.moves as Moves; let most = 0;
  for (let i = 0; i < 90; i++) { body.update(1 / 60, { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false, face: { wide: 1 } }); most = Math.max(most, ...much); }
  expect(most).toBeGreaterThan(0.05); expect([...much].slice(0, 20)).toEqual([...body.anim.face.weights]);
});
