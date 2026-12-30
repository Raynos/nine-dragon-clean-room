// The gestures of the street reach the face on the same beat. A speaker,
// a listener and the seller who spots the same customer behave differently.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { Body, Bones } from '../../src/crowd/body';
import { make, wanted } from '../../src/crowd/cut';
import { MAT } from '../../src/hero/geo';

const shop = { ...wanted(1), figure: undefined };
const cast = await make(shop);
const seller = (): Body => new Body(shop, cast, new Bones(64, 1), 0, new THREE.Texture(), new THREE.MeshBasicMaterial());
const advance = (b: Body, frames: number): void => { for (let i = 0; i < frames; i++) b.update(1 / 60, null); };

it('moves cheeks, lids and brows with a laugh, then shuts the mouth to listen', () => {
  const b = seller();
  b.pose = 'laughs'; advance(b, 43);
  const { face } = b.anim;
  expect(face.cur.smile).toBeGreaterThan(.55);
  expect(face.cur.squint).toBeGreaterThan(.19);
  expect(face.jaw).toBeGreaterThan(.038);
  b.pose = 'listen'; advance(b, 46);
  expect(face.cur.smile).toBeLessThan(.25);
  expect(face.jaw).toBeLessThan(.01);
  b.pose = 'scolds'; advance(b, 40);
  expect(face.cur.browDown).toBeGreaterThan(.36);
  expect(face.cur.frown).toBeGreaterThan(.2);
});

it('acknowledges a customer above the bowl and respects a spoken performance', () => {
  const b = seller();
  b.pose = 'pot'; b.serving = true;
  advance(b, 43); const { face } = b.anim;
  expect(face.cur.smile).toBeLessThan(.15);
  b.st.lookAt = { x: .21, y: 1.52, z: 1.34 };
  advance(b, 27);
  expect(face.cur.smile).toBeGreaterThan(.21);
  expect(face.cur.browUp).toBeGreaterThan(.13);
  b.st.face = { frown: .9, jaw: .22 };
  advance(b, 46);
  expect(face.cur.smile).toBeLessThan(.008);
  expect(face.cur.frown).toBeCloseTo(.9, 2);
  expect(face.jaw).toBeCloseTo(.22 * .24, 3);
});

it('keeps the face shapes inside one existing vertex buffer and leaves every other surface alone', () => {
  const { mat, head, idx } = cast.body, used = new Set(idx);
  let brow = 0, smile = 0;
  for (let v = 0; v < mat.length; v++) {
    const id = Math.floor(mat[v]!), part = mat[v]! - id;
    if (part === 0) continue;
    if (part >= .0625 || v < head[0] || v >= head[1] || (id !== MAT.face && id !== MAT.hair)) throw new Error(`a face move altered material ${id}, point ${v}`);
    if (!used.has(v)) continue;
    const word = part * 2 ** 20;
    if (word & 15) smile++;
    if (word & 0xf00) brow++;
  }
  expect(smile).toBeGreaterThan(8);
  expect(brow).toBeGreaterThan(8);
  const b = seller(), mesh = b.group.getObjectByName('resident') as THREE.Mesh;
  expect(Object.keys(mesh.geometry.attributes).length).toBeLessThanOrEqual(8);
});

it('follows a light overhead with a quick intake, then relaxes into a quieter look', () => {
  const b = seller();
  b.st.lookAt = b.st.gaze = { x: .2, y: 4.1, z: 3.1 };
  advance(b, 35);
  b.st.stare = 1;
  advance(b, 17);
  const { face } = b.anim, brow = face.cur.browUp, jaw = face.jaw;
  expect(brow).toBeGreaterThan(.27);
  expect(face.cur.wideEyes).toBeGreaterThan(.2);
  expect(jaw).toBeGreaterThan(.023);
  b.st.lookAt.x = .84;
  advance(b, 115);
  expect(face.cur.browUp).toBeLessThan(brow * .65);
  expect(face.jaw).toBeLessThan(jaw * .56);
  expect(face.cur.smile).toBeGreaterThan(.08);
  b.st.stare = 0; b.st.lookAt = null; b.st.gaze = null;
  advance(b, 49);
  expect(face.cur.wideEyes).toBeLessThan(.01);
  b.st.stare = 1; b.st.lookAt = { x: -.5, y: 4, z: 3 };
  b.st.face = { press: .9 };
  advance(b, 17);
  expect(face.cur.wideEyes).toBeLessThan(.01);
  expect(face.cur.press).toBeGreaterThan(.8);
});
