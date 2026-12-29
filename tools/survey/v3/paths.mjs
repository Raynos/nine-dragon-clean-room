// Offline walks on the same half-metre floors as TileNav. Never infer that a step is reversible.
import { floorCell, xyz } from './space.mjs';

export function reverseGraph(points, adjacent) {
  const n = points.length;
  const from = new Uint32Array(n + 1), to = new Uint32Array(n + 1), outgoing = new Uint32Array(n * 8);
  for (let i = 0, k = 0; i < n; i++) {
    for (const j of adjacent(i)) if (j >= 0) {
      if (j >= n || k - from[i] >= 8) throw new Error('Invalid floor edge ' + i + ' to ' + j);
      outgoing[k++] = j;
      to[j + 1]++;
    }
    from[i + 1] = k;
  }
  for (let i = 0; i < n; i++) to[i + 1] += to[i];
  const cursor = to.slice(), incoming = new Uint32Array(from[n]);
  for (let i = 0; i < n; i++) for (let k = from[i]; k < from[i + 1]; k++) incoming[cursor[outgoing[k]]++] = i;
  return { points, from, to, outgoing, incoming };
}

/** Compact the sparse tile IDs once. All isolated tiles are retained, including islands with no marks. */
export function mapFloors(nav) {
  const index = new Map(), ids = new Uint32Array(nav.floors), points = new Array(nav.floors);
  let count = 0;
  for (const tile of nav.loaded) {
    const length = nav.tile(tile).cm.length;
    const first = nav.code(tile, 0);
    for (let n = 0; n < length; n++) {
      const id = first + n;
      index.set(id, count);
      ids[count] = id;
      points[count++] = xyz(nav.point(id));
    }
  }
  const buffer = new Int32Array(8);
  const graph = reverseGraph(points, (i) => {
    const next = nav.beside(ids[i]); // borrowed scratch, consume it immediately
    if (next.length > buffer.length) throw new Error('Too many floor edges at ' + ids[i]);
    for (let j = 0; j < next.length; j++) {
      const v = next[j] < 0 ? -1 : index.get(next[j]);
      if (v === undefined) throw new Error('Missing floor ' + next[j]);
      buffer[j] = v;
    }
    return next.length === buffer.length ? buffer : buffer.subarray(0, next.length);
  });
  return { ...graph, ids, snap: (p, r = 1.5) => index.get(nav.nearestId(p, r)) ?? -1 };
}

export function reach({ points, from, outgoing }, starts) {
  const visited = new Uint8Array(points.length), queue = new Uint32Array(points.length);
  let n = 0;
  const add = (node) => {
    if (node >= 0 && node < points.length && !visited[node]) {
      visited[node] = 1;
      queue[n++] = node;
    }
  };
  for (const start of starts) add(start);
  for (let i = 0; i < n; i++) {
    const u = queue[i];
    for (let k = from[u]; k < from[u + 1]; k++) add(outgoing[k]);
  }
  return visited;
}

const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
const TOL = 1e-7;

/** Reverse Dijkstra. Keep up to 'depth' distinct groups at each node (e.g. two streets, even
 * if there are ten closer marks on one of them). One-way arcs stay one-way. */
export function distances({ points, to, incoming }, anchors, reached, Heap, depth = 1) {
  const size = points.length * depth;
  const cost = new Float64Array(size).fill(Infinity), target = new Int32Array(size).fill(-1), next = new Int32Array(size).fill(-1);
  const heap = new Heap();
  const groups = anchors.map((a, i) => a?.group ?? i), starts = anchors.map((a) => a?.node ?? a);
  const offer = (v, price, source, onward) => {
    const a = depth * v;
    let slot = a;
    for (let j = a; j < a + depth; j++) {
      if (target[j] < 0 || groups[source] === groups[target[j]]) { slot = j; break; }
      if (cost[j] > cost[slot]) slot = j;
    }
    if (price >= cost[slot] - TOL) return;
    cost[slot] = price;
    target[slot] = source;
    next[slot] = onward;
    heap.push(price, slot);
  };
  starts.forEach((v, i) => { if (reached[v]) offer(v, 0, i, -1); });
  while (heap.size) {
    const j = heap.pop(), v = Math.floor(j / depth);
    if (heap.poppedCost !== cost[j]) continue;
    for (let k = to[v]; k < to[v + 1]; k++) {
      const u = incoming[k];
      if (reached[u]) offer(u, cost[j] + gap(points[u], points[v]), target[j], v);
    }
  }
  for (let a = 0; a < size; a += depth) for (let j = a + 1; j < a + depth; j++) {
    for (let i = j; i > a && cost[i] < cost[i - 1]; i--) {
      for (const data of [cost, target, next]) {
        const old = data[i]; data[i] = data[i - 1]; data[i - 1] = old;
      }
    }
  }
  return { cost, target, next, depth, starts, groups };
}

function same(r, v, target) {
  const a = v * r.depth;
  for (let i = a; i < a + r.depth; i++) if (r.target[i] === target) return i;
  return -1;
}

/** Check Bellman inequalities and every witness against the original directions, independently
 * of the search. A greedy Euclidean choice or reversed one-way edge must fail here. */
export function verify({ points, from, outgoing }, r, reached) {
  const { depth, cost, target, next, starts, groups } = r;
  const canImprove = (v, label, value) => {
    const a = depth * v;
    for (let i = a; i < a + depth; i++) if (target[i] >= 0 && groups[label] === groups[target[i]]) return value + TOL < cost[i];
    return value + TOL < cost[a + depth - 1];
  };
  starts.forEach((u, label) => { if (reached[u] && canImprove(u, label, 0)) throw new Error('Missed anchor ' + label); });
  for (let u = 0; u < points.length; u++) {
    if (!reached[u]) {
      if (target[depth * u] !== -1) throw new Error('False connection to ' + u);
      continue;
    }
    for (let k = from[u]; k < from[u + 1]; k++) {
      const v = outgoing[k];
      if (!reached[v]) throw new Error('Incomplete flood from ' + u);
      const edge = gap(points[u], points[v]);
      for (let j = v * depth; j < (v + 1) * depth; j++)
        if (target[j] >= 0 && canImprove(u, target[j], edge + cost[j])) throw new Error('Shorter walk from ' + u + ' via ' + v);
    }
    for (let j = u * depth; j < (u + 1) * depth; j++) {
      const v = next[j];
      if (target[j] < 0) {
        if (cost[j] !== Infinity || v !== -1) throw new Error('Incomplete result at ' + j);
      } else if (v === -1) {
        if (cost[j] !== 0 || u !== starts[target[j]]) throw new Error('Wrong destination at ' + j);
      } else {
        let exists = false;
        for (let k = from[u]; k < from[u + 1]; k++) if (outgoing[k] === v) exists = true;
        const i = same(r, v, target[j]);
        if (!exists || i < 0 || cost[i] >= cost[j] || Math.abs(cost[j] - cost[i] - gap(points[u], points[v])) > TOL)
          throw new Error('Broken step from ' + u + ' via ' + v);
      }
    }
  }
}

export function trace({ points }, roads, u, rank = 0) {
  let j = u * roads.depth + rank;
  if (rank < 0 || rank >= roads.depth || !(roads.target[j] >= 0)) return null;
  const target = roads.target[j], metres = roads.cost[j], path = [points[u]];
  while (roads.next[j] !== -1) {
    const v = roads.next[j], k = same(roads, v, target);
    if (k < 0 || roads.cost[k] >= roads.cost[j]) throw new Error('Missing or cyclic path');
    path.push(points[v]); j = k;
  }
  return { metres, points: path, target };
}

/** Connected within the cell itself, so two storeys joined only by a stair outside it do not share
 * a review. Directional exits are retained by the graph, not inferred from this partition. */
export function splitFloors({ points, from, outgoing }, reached) {
  const parent = new Int32Array(points.length), cell = new Int32Array(points.length).fill(-1);
  for (let i = 0; i < points.length; i++) { parent[i] = i; if (reached[i]) cell[i] = floorCell(points[i]); }
  const root = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  for (let u = 0; u < points.length; u++) if (cell[u] >= 0) {
    for (let k = from[u]; k < from[u + 1]; k++) {
      const v = outgoing[k];
      if (cell[v] === cell[u]) parent[root(v)] = root(u);
    }
  }
  const zones = new Map(), groups = new Map();
  for (let u = 0; u < points.length; u++) if (cell[u] >= 0) {
    const i = root(u), c = cell[u];
    if (!groups.has(i)) {
      if (!zones.has(c)) zones.set(c, []);
      const level = { nodes: [] };
      groups.set(i, level);
      zones.get(c).push(level);
    }
    groups.get(i).nodes.push(u);
  }
  return zones;
}
