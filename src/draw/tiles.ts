// Cuts one large geometry into tiles, by where the middle of each triangle lies over the ground. A whole street in one mesh is drawn whole, also
// behind the lens and once more in every shadow picture; in tiles, what is out of view is left out.
//
//   for (const [i, q] of tilesOf(shape.build(), 20).entries()) pieces.add(`street ${i}`, q, one);
//
// No triangle is cut or lost, and the corners two tiles share are there twice. All tiles keep the geometry's attributes, in its own numbers.
import * as THREE from 'three/webgpu';

/** `size` in metres, near enough: a side of 119 m is one tile of 80, one of 121 m two of 60. The grid begins where the geometry does. Counted from the world's zero it cut a square of 60 m
 *  into four, and each of its materials was drawn up to four times. A geometry that fits into one tile comes back as it is; one without an index is an error */
export function tilesOf(geometry: THREE.BufferGeometry, size: number): THREE.BufferGeometry[] {
  const index = geometry.index?.array, place = geometry.attributes.position; if (!index) throw new Error('tilesOf needs an index');
  const n = index.length / 3, xs = new Float32Array(n), zs = new Float32Array(n), min = [Infinity, Infinity], max = [-Infinity, -Infinity];
  for (let t = 0; t < n; t++) {
    const a = index[t * 3]!, b = index[t * 3 + 1]!, c = index[t * 3 + 2]!, x = xs[t] = (place.getX(a) + place.getX(b) + place.getX(c)) / 3, z = zs[t] = (place.getZ(a) + place.getZ(b) + place.getZ(c)) / 3;
    if (x < min[0]!) min[0] = x; if (x > max[0]!) max[0] = x; if (z < min[1]!) min[1] = z; if (z > max[1]!) max[1] = z;
  }
  const [wide, deep] = [0, 1].map((k) => Math.max(1, Math.round((max[k]! - min[k]!) / size)) || 1) as [number, number]; if (wide * deep === 1) return [geometry];
  const at = (v: number, k: 0 | 1, of: number): number => Math.min(of - 1, Math.max(0, Math.floor((v - min[k]!) / (max[k]! - min[k]! || 1) * of))) || 0, tiles = new Map<number, number[]>();
  for (let t = 0; t < n; t++) { const key = at(xs[t]!, 0, wide) * deep + at(zs[t]!, 1, deep), mine = tiles.get(key), i = t * 3; if (mine) mine.push(index[i]!, index[i + 1]!, index[i + 2]!); else tiles.set(key, [index[i]!, index[i + 1]!, index[i + 2]!]); }
  return parted(geometry, [...tiles.values()]);
}
/** One geometry as several: for each list the triangles it names, by their corners. All of it in one list: the geometry as it is */
export function parted(geometry: THREE.BufferGeometry, lists: readonly number[][]): THREE.BufferGeometry[] {
  if (lists.length < 2) return [geometry];
  const own = new Int32Array(geometry.attributes.position!.count);
  return lists.map((corners) => {
    own.fill(-1); const old: number[] = [], next = corners.map((v) => { if (own[v]! < 0) { own[v] = old.length; old.push(v); } return own[v]!; }), out = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(geometry.attributes)) {
      const from = attribute as THREE.BufferAttribute, n = from.itemSize, was = from.array, now = new (was.constructor as new (length: number) => typeof was)(old.length * n);
      old.forEach((v, i) => { for (let k = 0; k < n; k++) now[i * n + k] = was[v * n + k]!; });
      out.setAttribute(name, new THREE.BufferAttribute(now, n, from.normalized));
    }
    out.setIndex(new THREE.BufferAttribute(old.length > 65535 ? new Uint32Array(next) : new Uint16Array(next), 1)); return out;
  });
}
/** Cut by storeys, each from one of these heights up to the next, so that a square of the one below is not drawn for whoever walks over it */
export function storeys(geometry: THREE.BufferGeometry, floors: readonly number[]): THREE.BufferGeometry[] {
  const index = geometry.index?.array, place = geometry.attributes.position; if (!index || !place) throw new Error('storeys needs an index'); const up = [...floors].sort((a, b) => a - b), lists = new Map<number, number[]>();
  for (let i = 0; i < index.length; i += 3) { const y = (place.getY(index[i]!) + place.getY(index[i + 1]!) + place.getY(index[i + 2]!)) / 3; let k = 0; while (k < up.length && y >= up[k]!) k++; const l = lists.get(k); if (l) l.push(index[i]!, index[i + 1]!, index[i + 2]!); else lists.set(k, [index[i]!, index[i + 1]!, index[i + 2]!]); }
  return parted(geometry, [...lists.values()]);
}
/** As `tilesOf`, and what is full of triangles cut once more: a coarser step begins for a whole tile at its nearest corner, so all the goods of the Night Market in one tile of 98 m were drawn
 *  to the last orange from everywhere in it (24 December 2026). `most`: triangles that a tile may have before it is cut again, to `fine` metres */
export const finely = (geometry: THREE.BufferGeometry, size: number, { most, fine }: { most: number; fine: number }): THREE.BufferGeometry[] => tilesOf(geometry, size).flatMap((t) => (t.index!.count / 3 > most && fine < size ? tilesOf(t, fine) : [t]));
