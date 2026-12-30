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
  const index = geometry.index?.array; if (!index) throw new Error('tilesOf needs an index');
  const lists = cells(geometry.attributes.position, index, size);
  return lists ? parted(geometry, lists) : [geometry];
}
/** Index lists in the original mesh, or null if this cut would keep them together. */
function cells(place: THREE.BufferGeometry['attributes'][string], index: THREE.BufferAttribute['array'], size: number, span = Infinity): Uint32Array[] | null {
  const n = index.length / 3, xs = new Float32Array(n), zs = new Float32Array(n), min = [Infinity, Infinity], max = [-Infinity, -Infinity];
  // Long beams, slabs and whole walls pull a dense tile's bounds across the street. Let them share a draw, apart from their fittings.
  const long = Number.isFinite(span) ? new Uint8Array(n) : undefined;
  let apart = false;
  for (let t = 0; t < n; t++) {
    const a = index[t * 3]!, b = index[t * 3 + 1]!, c = index[t * 3 + 2]!;
    const ax = place.getX(a), bx = place.getX(b), cx = place.getX(c), az = place.getZ(a), bz = place.getZ(b), cz = place.getZ(c);
    if (long) {
      const ay = place.getY(a), by = place.getY(b), cy = place.getY(c);
      if (Math.max(ax, bx, cx) - Math.min(ax, bx, cx) > span || Math.max(az, bz, cz) - Math.min(az, bz, cz) > span || Math.max(ay, by, cy) - Math.min(ay, by, cy) > span) {
        long[t] = 1; apart = true; continue;
      }
    }
    const x = xs[t] = (ax + bx + cx) / 3, z = zs[t] = (az + bz + cz) / 3;
    if (x < min[0]!) min[0] = x; if (x > max[0]!) max[0] = x; if (z < min[1]!) min[1] = z; if (z > max[1]!) max[1] = z;
  }
  const [wide, deep] = [0, 1].map((k) => Math.max(1, Math.round((max[k]! - min[k]!) / size)) || 1) as [number, number]; if (wide * deep === 1 && !apart) return null;
  const at = (v: number, k: 0 | 1, of: number): number => Math.min(of - 1, Math.max(0, Math.floor((v - min[k]!) / (max[k]! - min[k]! || 1) * of))) || 0, key = (t: number): number => long?.[t] ? -1 : at(xs[t]!, 0, wide) * deep + at(zs[t]!, 1, deep), full = new Map<number, number>();
  /* (counted first: lists that grow took more room than the geometry itself) */ for (let t = 0; t < n; t++) { const k = key(t); full.set(k, (full.get(k) ?? 0) + 3); } if (full.size < 2) return null;
  const tiles = new Map([...full].map(([k, many]) => [k, { corners: new Uint32Array(many), used: 0 }])); for (let t = 0; t < n; t++) { const mine = tiles.get(key(t))!; for (let k = 0; k < 3; k++) mine.corners[mine.used++] = index[t * 3 + k]!; }
  return [...tiles.values()].map((t) => t.corners);
}
/** One geometry as several: for each list the triangles it names, by their corners. All of it in one list: the geometry as it is. (A list of numbers of its own, a Uint32Array, is used up) */
export function parted(geometry: THREE.BufferGeometry, lists: readonly (readonly number[] | Uint32Array)[]): THREE.BufferGeometry[] {
  if (lists.length < 2) return [geometry];
  const place = geometry.attributes.position!, own = new Int32Array(place.count), old = new Uint32Array(place.count);
  return lists.map((corners) => {
    const next = corners instanceof Uint32Array ? corners : Uint32Array.from(corners);
    own.fill(-1); let many = 0; for (let i = 0; i < next.length; i++) { const v = next[i]!; if (own[v]! < 0) { own[v] = many; old[many++] = v; } next[i] = own[v]!; } const out = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(geometry.attributes)) {
      const from = attribute as THREE.BufferAttribute, n = from.itemSize, was = from.array, now = new (was.constructor as new (length: number) => typeof was)(many * n);
      for (let i = 0; i < many; i++) for (let k = 0; k < n; k++) now[i * n + k] = was[old[i]! * n + k]!;
      out.setAttribute(name, new THREE.BufferAttribute(now, n, from.normalized));
    }
    out.setIndex(new THREE.BufferAttribute(many > 65535 ? next : new Uint16Array(next), 1)); return out;
  });
}
/** Cut by storeys, each from one of these heights up to the next, so that a square of the one below is not drawn for whoever walks over it */
export function storeys(geometry: THREE.BufferGeometry, floors: readonly number[]): THREE.BufferGeometry[] {
  const index = geometry.index?.array, place = geometry.attributes.position; if (!index || !place) throw new Error('storeys needs an index'); const up = [...floors].sort((a, b) => a - b), lists = new Map<number, number[]>();
  for (let i = 0; i < index.length; i += 3) { const y = (place.getY(index[i]!) + place.getY(index[i + 1]!) + place.getY(index[i + 2]!)) / 3; let k = 0; while (k < up.length && y >= up[k]!) k++; const l = lists.get(k); if (l) l.push(index[i]!, index[i + 1]!, index[i + 2]!); else lists.set(k, [index[i]!, index[i + 1]!, index[i + 2]!]); }
  return parted(geometry, [...lists.values()]);
}
interface Grain { most: number; fine: number }
/** Cut busy tiles once more at `fine` metres when they hold over `most` triangles. Where a few structural spans
 *  keep thousands of small parts in view, `span` isolates triangles wider or taller than that many metres.
 *  `packed` gives a smaller step to the busiest clusters. */
export function finely(geometry: THREE.BufferGeometry, size: number, { most, fine, span, packed }: Grain & { span?: number; packed?: Grain }): THREE.BufferGeometry[] {
  const index = geometry.index?.array, place = geometry.attributes.position; if (!index) throw new Error('tilesOf needs an index');
  const step = (n: number): number => packed && n > packed.most ? packed.fine : n > most ? fine : size;
  const first = cells(place, index, size, span);
  if (!first) { const next = step(index.length / 3); return next < size ? tilesOf(geometry, next) : [geometry]; }
  // Subdivide before copying attributes. A corner travels only once per final tile.
  return parted(geometry, first.flatMap((list) => {
    const next = step(list.length / 3);
    return next < size ? cells(place, list, next) ?? [list] : [list];
  }));
}
