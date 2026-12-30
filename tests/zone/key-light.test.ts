// The small lamp beside the lens in a talk (src/zone/city/key-light.ts).
import { expect, it } from 'vitest';
import { films, talkShown } from '../../src/game/talk-view';
import { pack } from '../../src/look/light/light';
import { Near } from '../../src/look/light/near';
import { KEY, KeyLight, keyAt } from '../../src/zone/city/key-light';
import type { Game } from '../../pages/one/types';
import { AtDoor, Doorway } from '../../src/one/m3/where';
import * as THREE from 'three/webgpu';

const eye = { x: 0, y: 251.7, z: 2.4 }, face = { x: 0, y: 251.55, z: 0 };
const told = () => { const at: number[][] = [], tint: number[][] = [], light = { fill: { value: 0 }, carry: (...q: number[]) => { at.push(q); }, near: { shade() { /* nothing in its way */ }, tint: (...q: number[]) => { tint.push(q); } } }; return { at, tint, light: light as unknown as Parameters<KeyLight['draw']>[1], fill: light.fill }; };

it('hangs between the face and the lens, over the eyes and to one side', () => {
  const [x, y, z] = keyAt(eye, [face]); expect(z).toBeGreaterThan(.8); expect(z).toBeLessThan(eye.z); expect(y).toBeGreaterThan(face.y); expect(Math.abs(x)).toBeGreaterThan(.3);
  // two in the picture: before the middle of them
  expect(keyAt(eye, [{ ...face, x: -1 }, { ...face, x: 1 }])).toEqual(keyAt(eye, [face]));
});
it('keeps the power of a moving close-up through the first picture of each new district list', () => {
  const key = new KeyLight(), near = new Near(pack([KEY]), () => {}), view = new THREE.Vector3().copy(eye);
  const light = { near, fill: { value: 0 }, carry: near.move.bind(near) } as unknown as Parameters<KeyLight['draw']>[1];
  const picture = (slot: number) => {
    key.draw(1 / 30, light, slot, { eye, faces: [face], much: .68 });
    near.follow(view, 1 / 30, Float32Array.of(1));
    let lit = 0;
    near.onFloor(0, 250, 0, (_dx, _h, _dz, e) => { lit += e; });
    return lit;
  };
  for (let i = 0; i < 20; i++) picture(0);
  const before = picture(0);
  expect(before).toBeGreaterThan(.05);
  near.set(pack([{ ...KEY, at: [180, 255, 0] }, KEY]));
  expect(picture(1)).toBeCloseTo(before, 5);
  near.set(pack([KEY]));
  expect(picture(0)).toBeCloseTo(before, 5);
  near.dispose();
});
it('comes up softly with a talk, is weaker by day, and is put away dark after it', () => {
  const k = new KeyLight(), t = told(); k.draw(.1, t.light, 7, null); expect(t.at, 'no talk: nothing is touched').toHaveLength(0);
  k.draw(.1, t.light, 7, { eye, faces: [face] }); k.draw(1, t.light, 7, { eye, faces: [face] }); expect(t.tint[0]![1]).toBeLessThan(t.tint[1]![1]! / 2); expect(t.at[1]!.slice(1)).toEqual(keyAt(eye, [face]));
  t.fill.value = 1; k.draw(.1, t.light, 7, { eye, faces: [face] }); expect(t.tint[2]![1]).toBeLessThan(t.tint[1]![1]!);
  k.draw(1, t.light, 7, null); expect(t.at.at(-1)!.slice(1)).toEqual([...KEY.at]); expect(t.tint.at(-1)!.slice(1)).toEqual([0, 0, 0]); const n = t.at.length; k.draw(1, t.light, 7, null); expect(t.at).toHaveLength(n);
});
it('hangs weaker where a scene asks for less, and goes when the scene is over', () => {
  const k = new KeyLight(), t = told(), full = told(); new KeyLight().draw(1, full.light, 7, { eye, faces: [face] }); expect(talkShown()).toBeNull();
  films({ eye, faces: [face], much: .4 }); k.draw(1, t.light, 7, talkShown()); expect(t.tint[0]![1]! / full.tint[0]![1]!).toBeCloseTo(.4);
  films(null); expect(talkShown()).toBeNull(); k.draw(1, t.light, 7, talkShown()); expect(t.tint.at(-1)!.slice(1)).toEqual([0, 0, 0]);
});
it('hangs low under a hat, and where it says so', () => {
  expect(keyAt(eye, [face], -.15)[1]).toBeCloseTo(face.y - .15); const k = new KeyLight(), t = told(); k.draw(1, t.light, 7, { eye, faces: [face], up: -.15 }); expect(t.at[0]!.slice(1)).toEqual(keyAt(eye, [face], -.15));
});
it('hangs in the city, before the face, in a place that counts in metres of its own', () => {
  // (the gate of mission 10 told its own metres: the lamp hung a hundred metres off, and his face was black)
  const door = new Doorway({ x: -65, y: 65, z: 90 }, 1.2), inner = new Doorway({ x: 3, y: 0, z: -4 }, -.4), city = { hero: { pos: face }, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera() } as unknown as Game, at = new AtDoor(city, door), deep = new AtDoor(at.game, inner);
  films({ eye, faces: [face], much: .4, up: 0 }, at.game); expect(talkShown()).toEqual({ eye: door.to(eye.x, eye.y, eye.z), faces: [door.to(face.x, face.y, face.z)], much: .4, up: 0 });
  // a place inside a place
  films({ eye, faces: [face] }, deep.game); const q = inner.to(face.x, face.y, face.z), f = talkShown()!.faces[0]!, w = door.to(q.x, q.y, q.z); expect(f.x).toBeCloseTo(w.x); expect(f.y).toBeCloseTo(w.y); expect(f.z).toBeCloseTo(w.z);
  // and the open city's are the city's already
  films({ eye, faces: [face] }, city); expect(talkShown()!.eye).toEqual(eye); films(null);
});
