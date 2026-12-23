// What mission 10 leaves behind: new bars welded across the gate, and the two halves of the old sword over Lo's door. Nobody goes through any more.
import * as THREE from 'three/webgpu';
import { GATE, HOUSE, LEAF } from './hall';
import { FLOOR } from './where';

export function scars(): { group: THREE.Group; end(): void } {
  const group = new THREE.Group(), steel = new THREE.MeshStandardNodeMaterial({ color: 0x9a9c9e, roughness: .38, metalness: .85 }), one = new THREE.BoxGeometry(1, 1, 1), put = (x: number, y: number, z: number, wide: number, high: number, deep: number, lean = 0, turn = 0): void => { const m = new THREE.Mesh(one, steel); m.position.set(x, y, z); m.rotation.set(0, turn, lean, 'YXZ'); m.scale.set(wide, high, deep); m.castShadow = m.receiveShadow = true; group.add(m); };
  const middle = (LEAF.x0 + LEAF.x1) / 2, wide = LEAF.x1 - LEAF.x0 + .7; group.name = 'after the gate'; group.position.set(GATE.x, FLOOR, GATE.z); group.rotation.y = GATE.turn * Math.PI / 180;
  for (const [y, lean] of [[.9, .015], [2.35, -.02], [3.9, .01]] as const) put(middle, y, .82, wide, .16, .1, lean);
  // the old sword: broken in two, one half over the other
  for (const [k, lean] of [[-.24, .12], [.26, -.1]] as const) put(HOUSE.x - .05, 2.85 + k * .3, HOUSE.door + k, .52, .045, .014, lean, Math.PI / 2);
  return { group, end() { steel.dispose(); one.dispose(); group.clear(); } };
}
