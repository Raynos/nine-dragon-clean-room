import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { Uploaded } from '../../src/draw/uploaded';

test('the page gives up its copy once all of a shape is on the chip, and keeps what three still asks for', () => {
  const on = new Map<object, { version?: number }>(), sent = new Uploaded({ _attributes: on }), g = new THREE.BoxGeometry(), all = [g.index!, ...Object.values(g.attributes)] as THREE.BufferAttribute[], corners = g.attributes.position!.count, numbers = g.index!.count;
  sent.add(g); sent.tick(); expect(g.index!.array.length).toBe(numbers);
  for (const a of all.slice(1)) on.set(a, { version: a.version }); sent.tick(); expect(g.attributes.position!.array.length).toBe(corners * 3);
  // (it was changed after it was sent: the chip has the old one)
  on.set(g.index!, { version: 0 }); g.index!.needsUpdate = true; sent.tick(); expect(sent.left).toBe(1);
  on.set(g.index!, { version: g.index!.version }); sent.tick(); expect(sent.left).toBe(0);
  for (const a of all) expect(a.array.length).toBe(0); expect([g.attributes.position!.count, g.index!.count, g.index!.array instanceof Uint16Array]).toEqual([corners, numbers, true]);
});
test('before there is a renderer it waits', () => { const g = new THREE.BoxGeometry(), sent = new Uploaded({ _attributes: null }); sent.add(g); sent.tick(); expect(sent.left).toBe(1); });
test('what is given back before anybody saw it does not wait here with its corners', () => { const g = new THREE.BoxGeometry(), other = new THREE.BoxGeometry(), sent = new Uploaded({ _attributes: new Map() }); sent.add(g, other); g.dispose(); expect(sent.left).toBe(1); expect(g.index!.array.length).toBeGreaterThan(0); });
