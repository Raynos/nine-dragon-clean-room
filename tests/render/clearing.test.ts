import * as T from 'three/webgpu';
import { expect, it } from 'vitest';
import { givesWay, stays } from '../../src/town/clearing';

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
