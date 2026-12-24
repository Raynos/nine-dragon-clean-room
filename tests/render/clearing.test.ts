import * as T from 'three/webgpu';
import { expect, it } from 'vitest';
import { covers, COVERS, beforeLens, fadeBodies, givesWay, stays, staysOf, talksTo } from '../../src/town/clearing';

it('clears a market cook and the pan in her hand from the same place', () => {
  const person = new T.Group();
  person.position.set(-15.8, 248, 45.8);
  const coat = new T.Mesh(undefined, givesWay(new T.MeshStandardNodeMaterial(), 'body'));
  const pan = new T.Mesh(undefined, givesWay(new T.MeshStandardNodeMaterial(), 'body'));
  pan.position.set(.76, 1.16, 0);
  person.add(coat, pan);
  const eye = new T.Vector3(-16.265, 248.961, 43.913);
  const to = new T.Vector3(-16, 249.15, 48);
  expect(stays(pan.getWorldPosition(new T.Vector3()), eye, to)).toBe(1);
  const frame = new T.NodeFrame();
  for (const part of [coat, pan]) {
    const roots = new Set<T.Node>();
    frame.object = part;
    part.material.maskNode!.traverse(n => {
      if (n.updateType !== T.NodeUpdateType.OBJECT || !('value' in n) || !(n.value instanceof T.Vector3)) return;
      n.update(frame);
      expect(n.value).toEqual(person.position);
      expect(stays(n.value.clone().setY(249), eye, to)).toBe(0);
      roots.add(n);
    });
    expect(roots.size).toBe(1);
  }
});

it('keeps the intended remainder of an actor when the eye and target coincide', () => {
  const p = new T.Vector3(0, 1, 0);
  expect(stays(p, p, p, .45)).toBe(.45);
  expect(stays(p, p, p, 1)).toBe(1);
});

const lens = (x: number, z: number, aspect = 16 / 9): T.PerspectiveCamera => { const c = new T.PerspectiveCamera(50, aspect, 0.1, 100); c.position.set(x, 1.6, z); c.updateMatrixWorld(true); return c; };
const ren = { x: 0, y: 0, z: 0 };

it('takes whoever stands in the lens out of the picture, in a scene too, and lets them come back softly', () => {
  beforeLens(lens(0, 4), null);
  expect(staysOf({ x: 0.3, y: 0, z: 4.4 })).toBe(0);
  expect(staysOf({ x: 0, y: 0, z: 3.2 })).toBeGreaterThan(0.05); expect(staysOf({ x: 0, y: 0, z: 3.2 })).toBeLessThan(0.95);
  expect(staysOf({ x: 0, y: 0, z: 2.9 })).toBe(1);
  // (on the floor above or below nobody is in it)
  expect(staysOf({ x: 0, y: 4, z: 4 })).toBe(1);
});

it('under his own lens takes out whoever covers more than a quarter of the picture before him, and nobody beside or behind him', () => {
  beforeLens(lens(0, 4), ren);
  expect(staysOf({ x: 0, y: 0, z: 3.05 })).toBeLessThan(0.1); expect(staysOf({ x: 0, y: 0, z: 1.6 })).toBe(1); expect(staysOf({ x: 2.6, y: 0, z: 3 })).toBe(1); expect(staysOf(ren)).toBe(1);
  // (upright a man covers as much from farther off; and with the lens close behind him, whoever he faces stays)
  beforeLens(lens(0, 4, 390 / 844), ren); expect(staysOf({ x: 0, y: 0, z: 2 })).toBeLessThan(0.1);
  beforeLens(lens(0, 1.4, 390 / 844), ren); expect(staysOf({ x: 0, y: 0, z: 0 })).toBe(1); expect(staysOf({ x: 0, y: 0, z: -0.9 })).toBe(1);
});

it('never takes out the man he talks to, takes out only a part of one he fights, and gives a body back what it carries', () => {
  const body = (z: number): T.Group => { const g = new T.Group(), skin = new T.Mesh(), bag = new T.Mesh(); skin.name = 'skin'; skin.userData.gone = { value: 0 }; g.add(skin, bag); g.position.set(0.1, 0, z); return g; };
  const scene = new T.Scene(), him = body(0), foe = body(3.7), beaten = body(4.3); scene.add(him, foe, beaten); const gone = (g: T.Group): number => g.children[0].userData.gone.value as number;
  beforeLens(lens(0, 4), ren); fadeBodies(scene, him, [foe.position]);
  expect([gone(him), gone(beaten)]).toEqual([0, 1]); expect(gone(foe)).toBeCloseTo(COVERS.most); expect(COVERS.most).toBeLessThan(0.75); expect(foe.children[1].visible).toBe(true); expect(beaten.children[1].visible).toBe(false); expect(beaten.children[0].visible).toBe(true);
  talksTo(beaten.position); fadeBodies(scene, him, [foe.position]); expect(gone(beaten)).toBe(0); expect(beaten.children[1].visible).toBe(true); talksTo(null);
});

it('thins out a fighter only if he stands before him, at any height of the lens that he covers', () => {
  beforeLens(lens(0, 4, 390 / 844), ren);
  expect(covers({ x: 0, y: 0, z: 1.5 })).toBeGreaterThan(0.6); expect(covers({ x: 0.6, y: 0, z: 1.5 })).toBe(0); expect(covers({ x: 0, y: 0, z: 0.3 })).toBe(0); expect(covers({ x: 0, y: 0, z: -1.5 })).toBe(0); expect(covers({ x: 0, y: 0, z: 4.6 })).toBe(0);
  // (the lens looks over his head; he stands a floor lower)
  const high = lens(0, 3); high.position.y = 6; high.updateMatrixWorld(true); beforeLens(high, ren); expect(covers({ x: 0, y: 0, z: 1.8 })).toBe(0); beforeLens(lens(0, 4), ren); expect(covers({ x: 0, y: -4, z: 1.5 })).toBe(0);
  // (in a scene nobody is asked)
  beforeLens(lens(0, 4), null); expect(covers({ x: 0, y: 0, z: 1.5 })).toBe(0);
});
