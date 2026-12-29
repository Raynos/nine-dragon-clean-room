import { createHash } from 'node:crypto';
import { closeSync, openSync, readSync, writeSync } from 'node:fs';
import { bit } from './volume.mjs';
import { indexOf } from './space.mjs';
import { add, basis } from './geometry.mjs';

export const signature = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const round = (q) => Math.round(q * 1000) / 1000;
const nearby = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
export const directions = [
  [0, 0, 1], [1, 0, 1], [1, 0, 0], [1, 0, -1], [0, 0, -1], [-1, 0, -1], [-1, 0, 0], [-1, 0, 1],
  [0, 1, 0], [0, -1, 0],
];
export const movement = ['turn', 'up', 'down', 'slow in', 'slow out', 'real speed'];
export const conditions = ['dry dusk', 'working night', 'rain', 'post-cut'];
const extra = ['story closed', 'story open'];
const clear = (p) => p.map(round);

/** Keep the full sight line, including clear air and everything before a hit. An occluding
 * building can disappear later, so the build signature also includes all source trees. */
export function probe(eye, world, index) {
  const visited = new Set(), hits = [];
  let nearest = Infinity, worst = 0, sky = 0;
  if (world.at(...eye) < 0) return { visited: [], hits, sky, worst, nearest: null, outside: true };
  for (let j = 0; j < directions.length; j++) {
    const hit = index.ray(eye, directions[j], 900, visited);
    if (hit) {
      hits.push([j, hit.face, hit.side, round(hit.metres), hit.group]);
      nearest = Math.min(nearest, hit.metres);
      const src = index.sources[hit.group].source;
      if (src.id === 'city' || src.flat || src.layer === 'panes') worst++;
    } else sky++;
  }
  return { visited: [...visited].sort((a, b) => a - b), hits, sky, worst, nearest: Number.isFinite(nearest) ? round(nearest) : null };
}

function extras(grid, scene, campaigns) {
  const jobs = grid.map(() => []), outside = [], { records } = scene;
  const put = (name, kind, at, target, detail = {}) => {
    const id = indexOf(...at);
    const job = { name, kind, at, target, ...detail };
    if (id < 0) outside.push(job); else jobs[id].push(job);
  };
  const both = (name, kind, a, b, detail) => {
    put(name + '/entry', kind, a, b, detail); put(name + '/return', kind, b, a, detail);
  };
  const flow = (name, kind, points, detail = {}) => {
    // A new cell deserves a look from both sides. A long climb within one cell still gets
    // the turn at either end, and an additional camera every eight metres.
    let previous = points[0];
    for (let i = 1; i < points.length; i++) {
      const p = points[i];
      if (i + 1 < points.length && indexOf(...p) === indexOf(...previous) && nearby(previous, p) < 8) continue;
      both(name + '/' + i, kind, previous, p, detail);
      previous = p;
    }
  };
  for (const d of records.doors) both('door/' + d.id, 'threshold', d.street, d.inner, { frame: d.frame });
  for (const t of records.transitions) both('boundary/' + t.id, 'boundary', t.a, t.b, { forward: t.forward, backward: t.backward });
  for (const { id, box } of records.cuts) {
    const axes = basis(box.rot), p = [box.x, box.y, box.z];
    for (const k of [0, 2]) for (const s of [-1, 1]) {
      const r = k ? box.hz : box.hx;
      both('cut/' + id + '/' + k + '/' + s, 'cut', add(p, axes[k], (r + .9) * s), add(p, axes[k], Math.max(0, r - .9) * s), { air: true });
    }
  }
  for (const h of records.hooks) both('hook/' + h.id, 'hook', h.ring, h.land, { phases: [h.before, h.after] });
  for (const c of records.climbs) flow('climb/' + c.id, 'climb', c.points);
  for (const ride of records.rides) {
    flow('ride/' + ride.id, ride.kind, ride.path);
    if (ride.roof) flow('roof/' + ride.id, 'moving roof', ride.path.map((p) => add(p, [0, ride.roof, 0])));
    for (const s of ride.stops) put('station/' + ride.id + '/' + s.id, 'boarding', s.at, null);
  }
  for (const r of campaigns) for (const leg of r.legs) {
    const a = r.stops[leg.from], b = r.stops[leg.to], key = 'm' + r.mission + '/' + leg.from;
    const detail = { story: r.mission, issue: leg.issue, stage: [a.name, b.name] };
    both(key, leg.move, a.at, b.at, detail);
    if (leg.path?.length > 1) flow(key + '/out', 'walk', leg.path, detail);
    if (leg.back?.path.length > 1) flow(key + '/back', 'walk', leg.back.path, detail);
  }
  return { jobs, outside };
}

export function inspection(file, build, world, grid, bins, foot, scene, routes, index) {
  const { jobs, outside } = extras(grid, scene, routes);
  const devices = scene.report.tier.startsWith('touch') ? ['touch portrait', 'touch landscape'] : ['desktop'];
  const report = { cameras: 0, rays: 0, hits: 0, sequenceCount: 0, shortBoom: 0, solidEyes: 0,
    noHits: 0, outside, kinds: {}, directionOrder: directions, devices, movement, conditions: [...conditions, ...extra],
    signature: build.signature, rows: [] };
  const fd = openSync(file, 'wx');
  let offset = 0;
  try {
    for (const [i, row] of grid.entries()) {
      const nav = foot.perCell[i], record = bins.rows[i], channels = record.channels, poses = jobs[i];
      for (const [j, c] of channels.entries()) {
        poses.push({ name: 'channel/' + (j + 1), kind: c.kind, at: c.at, extremes: c.extremes, air: true,
          issue: c.obstructed ? 'no unobstructed centre in channel' : undefined });
      }
      for (const l of row.levels ?? []) {
        poses.push({ name: 'level/' + l.id, kind: 'standing', at: l.stand, extremes: [l.low, l.high] });
        poses.push({ name: 'low/' + l.id, kind: 'low camera', at: l.stand, eyeHeight: .48 });
        poses.push({ name: 'distance/' + l.id, kind: 'farthest', at: l.farthest.at, target: l.nearest.at });
      }
      for (const d of nav.islands ?? []) poses.push({ name: 'shelf/' + d.node, kind: 'detached', at: d.at });
      for (const name of ['centre', 'lens', 'noDeck', 'oneWay', 'twoWalls', 'head', 'transition', 'stair']) {
        const q = nav.examples[name];
        if (q) poses.push({ name: 'check/' + name, kind: name, at: q.at, issue: name });
      }
      if (!poses.length) poses.push({ name: 'core', kind: 'verify enclosure', at: row.mid, air: true });
      const first = offset, hash = createHash('sha256'), neighbours = new Set();
      let worst = 0, closest = Infinity, rank = null, close = null;
      const cache = new Map();
      for (const [j, job] of poses.entries()) {
        const eye = add(job.at, [0, job.eyeHeight ?? (job.air ? 0 : 1.52), 0]);
        const key = eye.join(',');
        if (!cache.has(key)) cache.set(key, probe(eye, world, index));
        const sight = cache.get(key);
        const solidEye = !!(world.bins[world.at(...eye)] & bit.solid);
        report.cameras++; report.rays += sight.outside ? 0 : directions.length; report.hits += sight.hits.length;
        if (solidEye) report.solidEyes++;
        if (sight.nearest !== null && sight.nearest < .4) report.shortBoom++;
        if (!sight.hits.length) report.noHits++;
        report.kinds[job.kind] = (report.kinds[job.kind] ?? 0) + 1;
        const dependencies = sight.visited.map((v) => [grid[v].id, bins.rows[v].hash]);
        for (const v of sight.visited) if (v !== i) neighbours.add(v);
        const variants = job.story || record.uses.changes || job.kind === 'threshold' || job.kind === 'cut' ? [...conditions, ...extra] : conditions;
        report.sequenceCount += variants.length * devices.length;
        const id = row.id + '/' + (j + 1);
        const pose = { id, cell: row.id, owner: record.owner, ...job, eye: clear(eye), solidEye, sight, variants, devices };
        const dependency = signature([build.signature, record.hash, dependencies, pose, directions, movement]);
        const data = Buffer.from(JSON.stringify({ ...pose, dependency }) + '\n');
        if (writeSync(fd, data) !== data.length) throw new Error('Short inspection record');
        hash.update(data); offset += data.length;
        if (sight.worst > worst || !rank) { worst = sight.worst; rank = id; }
        if (sight.nearest !== null && sight.nearest < closest) { closest = sight.nearest; close = id; }
      }
      report.rows.push({ id: row.id, owner: record.owner, jobs: poses.length, offset: first, bytes: offset - first, hash: hash.digest('hex'),
        worst: rank, close, neighbours: [...neighbours].sort((a, b) => a - b).map((v) => grid[v].id) });
    }
  } finally {
    closeSync(fd);
  }
  return report;
}

export function readViews(file, row) {
  const fd = openSync(file, 'r');
  try {
    const b = Buffer.alloc(row.bytes);
    if (readSync(fd, b, 0, b.length, row.offset) !== b.length || createHash('sha256').update(b).digest('hex') !== row.hash)
      throw new Error('Missing or changed camera data for ' + row.id);
    const jobs = b.toString().trimEnd().split('\n').map((line) => JSON.parse(line));
    if (jobs.length !== row.jobs || jobs.some((p, i) => p.id !== row.id + '/' + (i + 1))) throw new Error('Broken camera index');
    return jobs;
  } finally {
    closeSync(fd);
  }
}
