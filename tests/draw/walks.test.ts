import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { TURNS, walksSeen } from '../../src/draw/walks';

const thing = (x: number, ...kids: THREE.Object3D[]): THREE.Group => { const g = new THREE.Group(); g.position.x = x; if (kids.length) g.add(...kids); return g; };
const at = (o: THREE.Object3D): number => o.matrixWorld.elements[12];

it('works out what is seen for every picture, and what is hidden in turns', () => {
  const scene = new THREE.Scene(), leaf = thing(1), seen = thing(10, leaf), dark = thing(1), hidden = thing(100, dark), all = thing(0, seen, hidden); scene.add(all); hidden.visible = false; walksSeen(scene);
  scene.updateMatrixWorld(); expect([at(leaf), at(dark)]).toEqual([11, 101]); // (new: at once, though hidden)
  leaf.position.x = 2; dark.position.x = 2; scene.updateMatrixWorld(); expect(at(leaf)).toBe(12);
  for (let i = 0; i < TURNS; i++) scene.updateMatrixWorld(); expect(at(dark)).toBe(102);
});
it('has a hidden thing right in the picture in which it is shown, with all that moved over it', () => {
  const scene = new THREE.Scene(), dark = thing(1), still = thing(5, dark), hidden = thing(100, still), all = thing(0, hidden); scene.add(all); hidden.visible = false; for (const o of [hidden, still, dark]) { o.updateMatrix(); o.matrixAutoUpdate = false; } walksSeen(scene);
  scene.updateMatrixWorld(); expect(at(dark)).toBe(106);
  for (let turn = 0; turn < TURNS * 2; turn++) { all.position.x += 1000; hidden.visible = false; scene.updateMatrixWorld(); all.position.x += 7; scene.updateMatrixWorld(); hidden.visible = true; scene.updateMatrixWorld(); expect(at(dark)).toBe(all.position.x + 106); }
});
it('leaves a skin and a lens their own work', () => {
  const scene = new THREE.Scene(), lens = new THREE.PerspectiveCamera(), post = thing(3, lens); scene.add(post); walksSeen(scene); scene.updateMatrixWorld(); expect(at(lens)).toBe(3); expect(lens.matrixWorldInverse.elements[12]).toBe(-3);
});
it('tells of each thing on the way: the seen ones in every picture, a new hidden one at once', () => {
  const scene = new THREE.Scene(), lens = new THREE.PerspectiveCamera(), held = thing(1), seen = thing(1, lens), dark = thing(1), hidden = thing(1, dark); lens.add(held); hidden.visible = false; scene.add(seen, hidden); let met: THREE.Object3D[] = []; walksSeen(scene, (o) => met.push(o));
  scene.updateMatrixWorld(); expect(met).toHaveLength(6); expect(new Set(met)).toEqual(new Set([scene, seen, lens, held, hidden, dark]));
  met = []; const late = thing(1); seen.add(late); scene.updateMatrixWorld(); expect(met).toContain(late); expect(met.slice(0, 5)).toEqual([scene, seen, lens, held, late]);
});
