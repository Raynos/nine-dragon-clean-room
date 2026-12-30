// One shader text for all who are made alike. three.js knows a text again by the nodes it was written from, not by what they say: a material that
// comes with nodes of its own has its text written anew, 4 to 8 ms in the middle of a picture. On his first lap round the Night Market that was so
// for 50 things, most of them the boards and signs of one district after another (24 December 2026). So nodes are made once, and what differs from
// one to the next, its picture, is looked up in the material it is worn by.
//
//   Object.assign(mat, once([boardMaterial, noise, sky], () => boardNodes(...)));     made the first time only, for this function, this noise and this sky
//   mat.userData.picture = page;  and in boardNodes()  ownPicture(page).rgb            the picture of whoever is being drawn
//
// Whoever wears such a node may put it into others (mul, mix), but never change the node itself. A material with a picture in its userData can't be cloned.
import * as THREE from 'three/webgpu';
import { materialReference } from './tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
const made = new WeakMap<object, any>(), IS = {};
/** what `make` gave for these the first time, for as long as all of them live */
export function once<T>(by: readonly object[], make: () => T): T {
  let at: WeakMap<object, any> = made; for (const k of by) { let next = at.get(k); if (!next) at.set(k, (next = new WeakMap())); at = next; }
  if (!at.has(IS)) at.set(IS, make()); return at.get(IS);
}

/** The picture of the material being drawn. Use its map for anything that gets cloned.
 * The first texture supplies the sampler even before a material is being worn. */
export function ownPicture(like: THREE.Texture, slot: 'map' | 'userData.picture' = 'userData.picture'): any {
  const n = materialReference(slot, 'texture');
  n.reference = slot === 'map' ? { map: like } : { userData: { picture: like } };
  n.setNodeType('texture'); n.node.value = like; return n;
}

/** a material of one's own with the nodes `make` gave for these the first time: it can hide, thin out and go by itself, and three knows its text */
export function twin(by: readonly object[], make: () => THREE.MeshStandardNodeMaterial): THREE.MeshStandardNodeMaterial {
  const is = once(by, make) as any, m = new THREE.MeshStandardNodeMaterial() as any; m.name = is.name; for (const k of Object.keys(is)) if (is[k]?.isNode) m[k] = is[k]; return m;
}
