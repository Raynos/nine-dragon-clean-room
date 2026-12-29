// The nearest two jurisdictions by reversible steps, starting at every
// surveyed exterior floor section. The search may cross the first district
// to reach the second. It cannot take a one-way drop. No route is an art pass.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { withCity } from './input.mjs';
import { boundaries } from './coverage.mjs';
import { reverseGraph, distances, mapFloors, verify, trace } from './paths.mjs';
import { cellId, indexOf, vec } from './space.mjs';

export function reversible({ points, from, outgoing }) {
  // Filter in both directions. A travelled edge may go out of bounds,
  // but such an excursion cannot be part of a route through the cube.
  const inside = Uint8Array.from(points, p => +(indexOf(...p) >= 0));
  const adj = new Int32Array(8), empty = adj.subarray(0, 0);
  return reverseGraph(points, i => {
    if (!inside[i]) return empty;
    let n = 0;
    for (let a = from[i]; a < from[i + 1]; a++) {
      const j = outgoing[a];
      if (!inside[j]) continue;
      for (let b = from[j]; b < from[j + 1]; b++) {
        if (outgoing[b] === i) { adj[n++] = j; break; }
      }
    }
    return n ? adj.subarray(0, n) : empty;
  });
}

export function closest(graph, bounds, owners, Heap) {
  const g = reversible(graph);
  const { points, from, outgoing } = g;
  const group = Uint8Array.from(points, p => owners.indexOf(bounds.territory(p)));
  const entries = [];
  for (let i = 0; i < points.length; i++) if (group[i]) {
    for (let k = from[i]; k < from[i + 1]; k++) {
      if (group[i] !== group[outgoing[k]]) { entries.push({ node: i, group: group[i] }); break; }
    }
  }
  const reached = new Uint8Array(points.length).fill(1);
  const roads = distances(g, entries, reached, Heap, 2);
  verify(g, roads, reached);
  return p => {
    const node = graph.snap(vec(p), .05);
    if (node < 0 || group[node] || Math.hypot(...p.map((x, i) => x - points[node][i])) > 1e-4)
      throw new Error('Missing exterior origin ' + p);
    return [0, 1].map(k => {
      const t = trace(g, roads, node, k);
      if (!t) return null;
      const owner = owners[entries[t.target].group];
      const via = [...new Set(t.points.map(bounds.territory).filter(v => v && v !== owner))];
      return { owner, via, distance: +t.metres.toFixed(2), path: t.points };
    });
  };
}

const tidy = p => p.map(c => +c.toFixed(3));
const read = f => JSON.parse(readFileSync(f, 'utf8'));
const hash = d => createHash('sha256').update(d).digest('hex');
export async function report(city, source, waysFile) {
  const data = read(join(source, 'layers.json'));
  if (data.city !== city.city || data.ground !== hash(readFileSync('src/districts/ground.ts'))) throw new Error('Changed geography');
  const bytes = readFileSync(waysFile ?? ('src/zone/city/ways/' + city.city + '.ways'));
  if (data.ways !== hash(bytes)) throw new Error('Way file differs from the map');
  const { TileNav } = await city.load('src/ways/nav.ts'), { Ways } = await city.load('src/ways/bundle.ts');
  const nav = new TileNav(), pack = new Ways(new Uint8Array(gunzipSync(bytes)).buffer);
  for (const i of pack.ids) if (pack.tile(i)) nav.put(i, pack.tile(i));
  const find = closest(mapFloors(nav), boundaries(city), data.owners, city.FloorHeap);
  const head = 'cell,section,x,y,z,samples,outsideStreets';
  const cols = 'owner,via,metres,x,y,z';
  const rows = [head + ',' + ['A','B'].map(suffix => cols.split(',').map(n => n + suffix).join(',')).join(',')];
  const trips = [];
  const totals = [0, 0, 0];
  for (const r of data.levels) if (!r[1]) {
    const p = r.slice(8, 11), paths = find(p);
    const section = data.levels.filter(a => a[0] === r[0] && !a[1]).sort((a, b) => b[3] - a[3] || b[2] - a[2]).indexOf(r);
    const label = cellId(r[0]);
    totals[paths.filter(Boolean).length]++;
    rows.push([label, section, ...tidy(p), r[2], r[3], ...paths.flatMap(t => t
      ? [t.owner, t.via.join('/'), t.distance, ...tidy(t.path.at(-1))] : Array(6).fill(''))].join(','));
    trips.push({ label, section, paths });
  }
  writeFileSync(join(source, 'outside.csv'), rows.join('\n') + '\n');
  writeFileSync(join(source, 'outside.json'), JSON.stringify({ ways: data.ways, ground: data.ground, trips }));
  console.log('No approach / one / two distinct territories', totals);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw new Error('Usage: node tools/survey/v3/approaches.mjs <map scratch> [matching packed ways]');
  const dir = resolve(process.argv[2]);
  await withCity(dir, city => report(city, dir, process.argv[3]));
}
