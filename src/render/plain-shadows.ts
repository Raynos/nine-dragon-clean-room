// What a thing's shadow needs of its colour. Three works out the whole surface for every point of a shadow, for the one number of how solid it is, and nobody reads
// that number unless the material is cut out by it (`alphaTest`: leaves, prints, wire). One wall's shadow so had 179 KB of shader (23 December 2026). Here whatever is not
// cut out casts its shape alone. A mask (`maskNode`, `maskShadowNode`) still cuts, and coloured shadows through glass (`castShadowNode`) stay three's own.
import * as THREE from 'three/webgpu';

type Of = THREE.Material & { map?: unknown; colorNode?: unknown; castShadowNode?: unknown };
interface Nodes { colorNode: unknown }
interface Gives { _getShadowNodes(m: Of): Nodes }
/** its colour says where it is and where it isn't */
export const cut = (m: Of): boolean => m.alphaTest > 0 || m.alphaHash || m.alphaToCoverage || !!m.castShadowNode;

/** Before the first shadow is drawn */
export function plainShadows(renderer: object): void {
  const r = renderer as Gives, was = r._getShadowNodes; /** the same material without its colour: one for each, or every picture would ask for a new shader */ const bare = new WeakMap<Of, Of>();
  r._getShadowNodes = function (m) {
    if (cut(m) || !(m.colorNode || m.map)) return was.call(this, m);
    let is = bare.get(m); if (!is) bare.set(m, (is = Object.create(m, { colorNode: { value: null }, map: { value: null } }) as Of)); return was.call(this, is);
  };
}
