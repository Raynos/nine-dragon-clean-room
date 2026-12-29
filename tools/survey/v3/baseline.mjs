import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { complete, different, floorBin, floorCell, owners, vec } from './space.mjs';
import { distances, mapFloors, reach, splitFloors, trace, verify } from './paths.mjs';
import { json, landmarks } from './input.mjs';

const dist2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
const rounded = (n) => Number.isFinite(n) ? Math.round(n * 10) / 10 : null;
const sample = (points, nodes) => {
  const mean = [0, 0, 0];
  for (const v of nodes) for (let j = 0; j < 3; j++) mean[j] += points[v][j] / nodes.length;
  return nodes.reduce((a, b) => dist2(points[b], mean) < dist2(points[a], mean) ? b : a);
};

export function describeFloors(city, graph, anchors) {
  const { points, snap } = graph;
  const marks = anchors.marks.map((m) => ({ ...m, node: snap(m.p), group: m.district }));
  const targets = anchors.targets.map((m) => ({ ...m, node: snap(m.p) }));
  const reached = reach(graph, marks.map((m) => m.node));
  const classify = (t) => t.node < 0 ? 'no floor within 1.5 m' : !reached[t.node] ? 'separate floor' : 'on marked graph';
  for (const target of targets) {
    target.status = classify(target);
    target.floor = points[target.node] ?? null;
  }
  const nearest = distances(graph, targets, reached, city.FloorHeap);
  verify(graph, nearest, reached);
  const streets = distances(graph, marks, reached, city.FloorHeap, 2);
  verify(graph, streets, reached);
  const levels = splitFloors(graph, reached);
  return { nearest, streets, reached, levels, marks, targets };
}

export function addFloorDetails(grid, city, graph, walks) {
  const { points, snap } = graph;
  const { nearest, streets, reached, levels, marks, targets } = walks;
  const outside = [], bins = new Set();
  let n = 0, none = 0, far60 = 0, far120 = 0, components = 0;
  for (let i = 0; i < points.length; i++) {
    if (!reached[i]) continue;
    n++;
    const m = floorBin(points[i]);
    if (m < 0) { outside.push(points[i]); continue; }
    bins.add(m);
    const d = nearest.cost[i];
    if (!Number.isFinite(d)) none++;
    else { if (d > 60) far60++; if (d > 120) far120++; }
  }
  const goal = (node) => ({
    at: points[node], metres: rounded(nearest.cost[node]), target: targets[nearest.target[node]]?.key ?? null,
  });
  for (const [i, groups] of levels) {
    const row = grid[i];
    row.levels = groups.map(({ nodes }, id) => {
      components++;
      const mid = sample(points, nodes);
      let low = mid, high = mid, far = mid, near = mid, missing = 0;
      for (const v of nodes) {
        if (points[v][1] < points[low][1]) low = v;
        if (points[v][1] > points[high][1]) high = v;
        if (nearest.cost[v] > nearest.cost[far]) far = v;
        if (nearest.cost[v] < nearest.cost[near]) near = v;
        if (!Number.isFinite(nearest.cost[v])) missing++;
      }
      const ends = [];
      for (let k = 2 * mid; k < 2 * mid + 2; k++) {
        const mark = marks[streets.target[k]];
        if (mark) ends.push({ district: mark.district, mark: mark.key, metres: rounded(streets.cost[k]), at: points[mark.node] });
      }
      if (missing) row.flags.push('no-path');
      if (!missing && nearest.cost[near] > 120) row.flags.push('far-level');
      if (!row.ground && ends.length < 2) row.flags.push('missing-end');
      return { id: row.id + '/' + (id + 1), count: nodes.length, stand: points[mid], over120: !missing && nearest.cost[near] > 120,
        low: points[low], high: points[high], nearest: goal(near), farthest: goal(far), missing, ends };
    });
    if (groups.length > 1) row.flags.push('multiple-levels');
    row.samples = groups.reduce((sum, level) => sum + level.nodes.length, 0);
    if (row.levels.every((l) => l.over120)) row.flags.push('long');
    if (Math.round(row.samples / 4) !== row.floor || !row.stand) row.flags.push('floor-change');
    if (row.stand) {
      const v = snap(vec(row.stand));
      if (v >= 0 && reached[v] && floorCell(points[v]) === i) row.route = goal(v);
      else row.flags.push('stale-stand');
    }
  }
  for (const row of grid) {
    if (row.stand && !row.levels) row.flags.push('floor-change');
    row.flags = different(row.flags);
    Object.assign(row, owners(row, city));
  }
  return { all: points.length, reached: n, detached: points.length - n, outside,
    inBounds: n - outside.length, metreBins: bins.size, none, far60, far120, components };
}

/** Keep the real sequence for a builder. A nearby district as the crow flies may be on another floor. */
export function routeFrom(graph, walks, position) {
  const i = graph.snap(vec(position));
  if (i < 0 || !walks.reached[i]) return null;
  const way = (roads, rank, places) => {
    const t = trace(graph, roads, i, rank);
    return t && { to: places[t.target].key, metres: rounded(t.metres), path: t.points };
  };
  return { from: graph.points[i], nearest: way(walks.nearest, 0, walks.targets),
    streets: [0, 1].map((rank) => way(walks.streets, rank, walks.marks)).filter(Boolean) };
}

export function census(grid, totals, walk, { targets, marks }) {
  const floor = grid.filter((row) => row.floor >= 4);
  const surface = grid.filter((row) => ['stand-in', 'half', 'real by data'].includes(row.state));
  const warning = (row) => row.flags.filter((f) => ['people', 'lamp', 'bare'].includes(f)).length;
  const diff = (row) => row.ground !== row.surveyGround;
  const outside = (row) => !row.surveyGround;
  const check = floor.filter(warning);
  return {
    city: totals.city, total: grid.length, material: totals.sums, scope: 'Desktop, opening cards, static floors',
    unknown: totals.faults, states: { ...totals.trust },
    surfaces: surface.length, floors: floor.length, thin: grid.filter((c) => c.flags.includes('thin')).length,
    offGround: { surfaces: surface.filter(outside).length, floors: floor.filter(outside).length,
      unnamed: floor.filter((c) => outside(c) && !c.nearby).length },
    boundaries: { centres: grid.filter(diff).length, surfaces: surface.filter(diff).length, floors: floor.filter(diff).length },
    warnings: { ...totals.lacks, anyFloor: check.length, allThree: check.filter((c) => warning(c) === 3).map((c) => c.id),
      onEarly: check.filter((c) => c.early.length).length, picturesOnFloor: floor.filter((c) => c.flags.includes('pictures')).length },
    discrepancies: Object.fromEntries(['floor-change', 'stale-stand', 'missing-end'].map((f) => [f, grid.filter((c) => c.flags.includes(f)).map((c) => c.id)])),
    cellsOver120: grid.filter((c) => c.flags.includes('long')).length,
    walk, marks: marks.length, missingMarks: marks.filter((m) => m.node < 0).map((m) => m.key),
    finds: targets.filter((t) => t.kind === 'find').length,
    views: targets.filter((t) => t.kind === 'view').length,
    onMarkedGraph: targets.filter((t) => t.status === 'on marked graph').length,
    manual: targets.filter((t) => t.status !== 'on marked graph').map(({ key, district, status, p }) => ({ key, district, status, p })),
    assignments: grid.filter((c) => c.districts.length && c.trades.length).length, independentPasses: 0,
  };
}

export function workRows(grid) {
  const rows = [['cell', 'level', 'state', 'owner', 'other owners', 'trades', 'survey', 'game', 'near', 'stand xyz', 'air xyz',
    'floor samples', 'warning', 'nearest goal', 'walk m', 'distant point', 'goal from there', 'walk m', 'named ends and distance m',
    'early mission estimate', 'ground stand-in %', 'flight stand-in %', 'inspection']];
  for (const c of grid) for (const l of c.levels ?? [null]) {
    rows.push([c.id, l?.id, c.state, c.districts[0], c.districts.slice(1), c.trades, c.surveyGround, c.ground, c.nearby,
      l?.stand ?? c.stand, c.fly, l?.count, c.flags, l?.nearest.target, l?.nearest.metres, l?.farthest.at, l?.farthest.target,
      l?.farthest.metres, l?.ends.map((e) => e.mark + ' ' + e.metres), c.early, ...c.grades, 'Open']);
  }
  return rows.map((r) => r.map((v) => String(v ?? '').replace(/[\t\n\r]/g, ' ')).join('\t')).join('\n') + '\n';
}

export async function baseline(out, city, data = join(out, 'base')) {
  const totals = json(join(data, 'totals.json'));
  if (totals.city !== city.city || !totals.sorter) throw new Error('Rerun the sorted survey for ' + city.city);
  const grid = complete(json(join(data, 'cubes.json')), totals.sums, city);
  const anchors = await landmarks(city);
  const graph = mapFloors(city.nav);
  console.log('Checking directed steps on', graph.points.length, 'floor nodes');
  const walks = describeFloors(city, graph, anchors);
  const walk = addFloorDetails(grid, city, graph, walks);
  const report = census(grid, totals, walk, walks);
  const routes = {};
  for (const c of grid) if (c.stand && (c.flags.includes('seam') || report.warnings.allThree.includes(c.id))) {
    routes[c.id] = routeFrom(graph, walks, c.stand);
  }
  const put = (name, value, pretty = false) => writeFileSync(join(out, name + '.json'), JSON.stringify(value, null, pretty ? 1 : 0));
  put('cells', grid); put('report', report, true); put('approaches', walks.targets, true); put('routes', routes);
  writeFileSync(join(out, 'work.tsv'), workRows(grid));
  return { graph, walks, grid, report };
}
