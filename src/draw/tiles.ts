// Cuts one large geometry into tiles, by where the middle of each triangle lies over the ground. A whole street in one mesh is drawn whole, also
// behind the lens and once more in every shadow picture; in tiles, what is out of view is left out.
//
//   for (const [i, q] of tilesOf(shape.build(), 20).entries()) pieces.add(`street ${i}`, q, one);
//
// No triangle is cut or lost, and the corners two tiles share are there twice. All tiles keep the geometry's attributes, in its own numbers.
import * as THREE from 'three/webgpu';

/** `size` in metres. A geometry that fits into one tile comes back as it is; one without an index is an error */
export function tilesOf(geometry: THREE.BufferGeometry, size: number): THREE.BufferGeometry[] {
  const index = geometry.index?.array, place = geometry.attributes.position; if (!index) throw new Error('tilesOf needs an index');
  const tiles = new Map<string, number[]>();
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i]!, b = index[i + 1]!, c = index[i + 2]!, x = (place.getX(a) + place.getX(b) + place.getX(c)) / 3, z = (place.getZ(a) + place.getZ(b) + place.getZ(c)) / 3, key = `${Math.floor(x / size)} ${Math.floor(z / size)}`;
    const mine = tiles.get(key); if (mine) mine.push(a, b, c); else tiles.set(key, [a, b, c]);
  }
  if (tiles.size < 2) return [geometry];
  const own = new Int32Array(place.count);
  return [...tiles.values()].map((corners) => {
    own.fill(-1); const old: number[] = [], next = corners.map((v) => { if (own[v]! < 0) { own[v] = old.length; old.push(v); } return own[v]!; }), out = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(geometry.attributes)) {
      const from = attribute as THREE.BufferAttribute, n = from.itemSize, was = from.array, now = new (was.constructor as new (length: number) => typeof was)(old.length * n);
      old.forEach((v, i) => { for (let k = 0; k < n; k++) now[i * n + k] = was[v * n + k]!; });
      out.setAttribute(name, new THREE.BufferAttribute(now, n, from.normalized));
    }
    out.setIndex(new THREE.BufferAttribute(old.length > 65535 ? new Uint32Array(next) : new Uint16Array(next), 1)); return out;
  });
}
