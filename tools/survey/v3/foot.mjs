// One record per half-metre node. Triangles, colliders, marks and lighting are distinct
// observations. Warnings are for inspection, never independently judged camera failures.
import { writeFileSync } from 'node:fs';
import { bit } from './volume.mjs';
import { floorBin, floorCell } from './space.mjs';
import { splitFloors } from './paths.mjs';

export const flags = Object.freeze({
  marked: 1, outside: 2, curb: 4, stair: 8, oneWay: 16, transition: 32, noReturn: 64, noGoal: 128,
  centre: 256, tight: 512, lens: 1024, head: 2048, noDeck: 4096, twoWalls: 8192, flat: 16384,
  closeLight: 32768, resident: 65536, opening: 131072, longWalk: 262144, landing: 524288,
});
const labels = Object.keys(flags);
export const columns = ['x', 'y', 'z', 'flags', 'goal', 'metres', 'street', 'returnMetres', 'tileNav', 'downFace'];
const down = [0, -1, 0];
const inactive = -1;
const totals = (c) => Object.fromEntries(labels.map((name, i) => [name, c[i]]));
const add = (c, f) => { for (let q = f; q; q &= q - 1) c[31 - Math.clz32(q & -q)]++; };

// Keep a separate pair of cameras for each change of local layer or drawn floor
// material. The crossing itself is directional. A reverse view need not be a legal step.
export function transitions(graph, levels, reached, material) {
  const { points, from, outgoing } = graph;
  const level = new Uint32Array(points.length);
  let serial = 0;
  for (const rows of levels.values()) for (const { nodes } of rows) {
    serial++;
    for (const node of nodes) level[node] = serial;
  }
  const pairs = new Map();
  for (let v = 0; v < points.length; v++) if (reached[v] && level[v]) {
    for (let k = from[v]; k < from[v + 1]; k++) {
      const u = outgoing[k];
      if (!level[u] || (level[v] === level[u] && material[v] === material[u])) continue;
      const [a, b] = level[v] < level[u] || (level[v] === level[u] && material[v] < material[u]) ? [v, u] : [u, v];
      const key = [level[a], level[b], material[a], material[b]].join('/');
      let pair = pairs.get(key);
      if (!pair) {
        pair = { id: key, a: points[a], b: points[b], forward: 0, backward: 0 };
        pairs.set(key, pair);
      }
      if (a === v) pair.forward++; else pair.backward++;
    }
  }
  return [...pairs.values()];
}

export function edgeFlags(graph, node) {
  const { from, outgoing, points } = graph;
  let f = from[node + 1] - from[node] < 8 ? flags.curb : 0;
  const here = floorCell(points[node]);
  for (let k = from[node]; k < from[node + 1]; k++) {
    const v = outgoing[k], p = points[v];
    if (Math.abs(p[1] - points[node][1]) > .12) f |= flags.stair;
    if (floorCell(p) !== here) f |= flags.transition;
    let reverse = false;
    for (let j = from[v]; j < from[v + 1]; j++) if (outgoing[j] === node) { reverse = true; break; }
    if (!reverse) f |= flags.oneWay;
  }
  return f;
}

function lampBins(world, lights, r = 5) {
  const lit = new Uint8Array(world.bins.length);
  for (const { at: [x, y, z] } of lights) {
    for (let a = Math.floor(x) - r; a <= x + r; a++) for (let b = Math.floor(z) - r; b <= z + r; b++) {
      const sq = r ** 2 - (a + .5 - x) ** 2 - (b + .5 - z) ** 2;
      if (sq < 0) continue;
      const q = Math.sqrt(sq);
      for (let c = Math.ceil(y - q - .5); c <= y + q - .5; c++) {
        const i = world.at(a, c, b); if (i >= 0) lit[i] = 1;
      }
    }
  }
  return lit;
}

export function mapWalking(file, world, grid, graph, walks, scene, collision, index) {
  const { points, ids } = graph;
  const { reached, streets, nearest } = walks;
  const { records, M } = scene;
  const { bins, at } = world;
  const all = new Uint32Array(labels.length), marked = all.slice();
  const fileData = Buffer.allocUnsafe(columns.length * 4 * points.length);
  const perCell = Array.from({ length: grid.length }, () => ({ n: 0, marked: 0, flags: 0, examples: {} }));
  const detached = new Uint8Array(points.length), exteriors = [], floorFace = new Map();
  const material = new Int32Array(points.length).fill(-1);
  const lit = lampBins(world, records.lights);
  const flat = index.sources.map(({ source }) => source.id === 'city' || source.flat);
  const stance = M.bodyHalfHeight * 2 + 2 * M.bodyRadius;
  let cursor = 0;
  const f32 = (n) => { fileData.writeFloatLE(Number.isFinite(n) ? n : inactive, cursor); cursor += 4; };
  const int = (n) => { fileData.writeUInt32LE(n >>> 0, cursor); cursor += 4; };
  for (let v = 0; v < points.length; v++) {
    const p = points[v], i = floorCell(p), m = floorBin(p), [x, y, z] = p;
    let f = edgeFlags(graph, v);
    if (reached[v]) f |= flags.marked;
    else detached[v] = 1;
    if (streets.target[v * 2] < 0) f |= flags.noReturn;
    if (nearest.target[v] < 0) f |= flags.noGoal;
    else if (nearest.cost[v] > 120) f |= flags.longWalk;
    let face = inactive;
    if (m < 0) { f |= flags.outside; exteriors.push({ v, p }); }
    else {
      const eye = y + stance - .2, head = at(x, eye, z);
      const neighbours = (a, c) => bins[at(a, eye, c)] & bit.solid;
      if (bins[head] & bit.solid) f |= flags.head;
      if ((neighbours(x - 1, z) || neighbours(x + 1, z)) && (neighbours(x, z - 1) || neighbours(x, z + 1))) f |= flags.twoWalls;
      if (lit[head]) f |= flags.closeLight;
      const uses = bins[m] | bins[head];
      if (uses & bit.person) f |= flags.resident;
      if (uses & (bit.portal | bit.changes)) f |= flags.opening;
      if (uses & bit.travel) f |= flags.landing;
      const contact = collision.probe(p);
      if (contact?.centre) f |= flags.centre;
      else if (contact?.body) f |= flags.tight;
      if (contact?.lens) f |= flags.lens;
      if (reached[v]) {
        // Retain a downward witness in every distinct reached floor metre. Never reuse it
        // for a different metre or treat this sample as a picture of a whole floor.
        let below = floorFace.get(m);
        if (!below) {
          const q = index.ray([x, y + .45, z], down, 1.05);
          below = { face: q?.face ?? inactive, flat: q && flat[q.group], group: q?.group ?? inactive };
          floorFace.set(m, below);
        }
        if (below.face === inactive) f |= flags.noDeck;
        else if (below.flat) f |= flags.flat;
        face = below.face;
        material[v] = below.group;
      }
      bins[m] |= reached[v] ? bit.floor : bit.detached;
      const row = perCell[i];
      row.n++; row.marked += reached[v];
      const fresh = f & ~row.flags;
      if (fresh) for (const name of labels) if (fresh & flags[name]) row.examples[name] = { node: v, at: p, ...(contact && { contact }) };
      row.flags |= f;
    }
    add(all, f); if (reached[v]) add(marked, f);
    f32(x); f32(y); f32(z); int(f); int(nearest.target[v]); f32(nearest.cost[v]);
    int(streets.target[2 * v]); f32(streets.cost[2 * v]); int(ids[v]); int(face);
  }
  if (cursor !== fileData.length) throw new Error('Floor table ended early');
  writeFileSync(file, fileData, { flag: 'wx' });
  const separate = splitFloors(graph, detached);
  let islands = 0;
  for (const [i, groups] of separate) {
    perCell[i].islands = groups.map(({ nodes }) => {
      islands++;
      return { node: nodes[0], at: points[nodes[0]], n: nodes.length };
    });
  }
  const mismatches = [];
  for (let i = 0; i < grid.length; i++) if (perCell[i].marked !== (grid[i].samples ?? 0)) mismatches.push(grid[i].id);
  const boundaries = transitions(graph, walks.levels, reached, material);
  const report = { count: points.length, columns, flags, metreRays: floorFace.size, outside: exteriors, all: totals(all), marked: totals(marked),
    transitions: boundaries.length, oneWayGroups: boundaries.filter((t) => !t.forward || !t.backward).length,
    detachedLayers: islands, changes: mismatches, speeds: { walk: M.walkSpeed, run: M.runSpeed, sprint: M.sprintSpeed } };
  return { perCell, report, boundaries };
}
