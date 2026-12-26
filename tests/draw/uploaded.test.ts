import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { empties, GIVEN, gives, Uploaded } from '../../src/draw/uploaded';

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
test('list by list: what is there goes, what is not there yet is said, and what was not named stays', () => {
  const on = new Map<object, { version?: number }>(), g = new THREE.BoxGeometry(), { position, normal, uv } = g.attributes as Record<string, THREE.BufferAttribute>, r = { _attributes: on }, n = position!.count;
  expect(gives({ _attributes: null }, [position!])).toEqual([position]); on.set(position!, { version: 0 }); on.set(uv!, { version: 0 });
  expect(gives(r, [position!, normal!])).toEqual([normal]); expect([position!.array.length, position!.count, normal!.array.length, uv!.array.length]).toEqual([0, n, n * 3, n * 2]);
  on.set(normal!, { version: 0 }); expect(gives(r, [position!, normal!])).toEqual([]); expect(normal!.array.length).toBe(0);
});
test('of a shape that is still written all goes but the lists it is written in, as soon as each is there', () => {
  const on = new Map<object, { version?: number }>(), sent = new Uploaded({ _attributes: on }), g = new THREE.BoxGeometry(), { position, normal, uv } = g.attributes as Record<string, THREE.BufferAttribute>, n = position!.count; GIVEN.clear();
  sent.allBut(g, ['index', 'position'], 'stalls'); for (const a of [g.index!, position!, normal!]) on.set(a, { version: 0 }); sent.tick(); expect([g.index!.array.length > 0, position!.array.length, normal!.array.length, uv!.array.length]).toEqual([true, n * 3, 0, n * 2]);
  on.set(uv!, { version: 0 }); sent.tick(); expect(uv!.array.length).toBe(0); expect(GIVEN.get('stalls')).toBe(n * 5 * 4); position!.setY(0, 7); expect(position!.getY(0)).toBe(7);
});
test('whoever reads a list that has been given up is told so, and who gave it up', () => {
  const g = new THREE.BoxGeometry(), a = g.attributes.position as THREE.BufferAttribute, n = a.count; empties(g, false, 'the hall'); expect(() => a.getX(0)).toThrow(/given this list up.*the hall/); expect([a.count, a.array.length, a.array.BYTES_PER_ELEMENT, a.array.constructor === Float32Array, a.array instanceof Float32Array]).toEqual([n, 0, 4, true, true]);
});
