import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { baseline } from './baseline.mjs';
import { json } from './input.mjs';
import { field, classify, writeBins } from './volume.mjs';
import { triangleIndex } from './sights.mjs';
import { raster } from './geometry.mjs';
import { scene } from './scene.mjs';
import { collisionIndex } from './collision.mjs';
import { mapWalking } from './foot.mjs';
import { chapters, measureRoutes } from './campaign.mjs';
import { transit } from './rides.mjs';
import { inspection, signature } from './views.mjs';
import { assigned } from './space.mjs';
import { digest } from './ledger.mjs';

const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');

export function requireBaseline(folder, start) {
  const base = json(join(folder, 'build.json'));
  if (!base.stable || ['city', 'file', 'film', 'tree', 'ways', 'fronts'].some((k) => base.start[k] !== start[k]))
    throw new Error('Game and baseline differ. Make the sorted survey on this revision first.');
  const sources = new Map(start.survey);
  for (const [path, digest] of base.start.survey) {
    if (!path.startsWith('v3') && path !== 'pass.mjs' && sources.get(path) !== digest)
      throw new Error('Regenerate the baseline with the new ' + path);
  }
  return base;
}

export function reconcile(grid, rows) {
  const groups = { formerAirWithSkin: [], formerSolidWithSkin: [], formerSolidWithAir: [], surfaceWithoutSkin: [],
    water: [], pockets: [], floorInsideCore: [], needsView: [], pilots: [] };
  for (let i = 0; i < grid.length; i++) {
    const row = grid[i], u = rows[i].uses;
    if (row.id !== rows[i].id) throw new Error('Broken volume index');
    if (row.state === 'air' && u.skin) groups.formerAirWithSkin.push(row.id);
    if (row.state === 'solid' && u.skin) groups.formerSolidWithSkin.push(row.id);
    if (row.state === 'solid' && u.air) groups.formerSolidWithAir.push(row.id);
    if (row.state !== 'air' && row.state !== 'solid' && !u.skin) groups.surfaceWithoutSkin.push(row.id);
    if (u.water) groups.water.push(row.id);
    if (u.pocket) groups.pockets.push(row.id);
    if (u.floor && !u.air && !u.pocket) groups.floorInsideCore.push(row.id);
    if (u.skin || u.air || u.pocket || u.floor || u.detached || u.room || u.travel || u.person) groups.needsView.push(row.id);
    if (assigned[row.id]) groups.pilots.push(row.id);
  }
  return groups;
}

export async function scan(out, base, city, start, phone = false) {
  const begun = Date.now();
  const tell = (...args) => console.log(Math.round((Date.now() - begun) / 1000) + 's',
    Math.round(process.memoryUsage().rss / 1e6) + ' MB', ...args);
  const put = (name, o) => writeFileSync(join(out, name + '.json'), JSON.stringify(o));
  requireBaseline(base, start);
  const world = field(), index = triangleIndex(world), draw = raster(world, index);
  const { M } = await city.load('src/metrics.ts');
  const collision = collisionIndex(world, M.bodyRadius, M.bodyHalfHeight, M.bodySkin);
  const routes = await chapters(city);
  const rides = await transit(city, world, M);
  tell(routes.length, 'missions and', rides.length, 'rides');
  const game = await scene(city, world, draw, index, collision, { phone });
  game.records.rides = rides;
  game.report.collision = collision.totals();
  tell('Scene', index.count(), 'triangles. Load errors', game.report.failures.length);
  const { graph, walks, grid } = await baseline(out, city, join(base, 'base'));
  put('marks', walks.marks);
  const campaign = measureRoutes(routes, graph, world, M, city.FloorHeap);
  put('campaign', routes);
  tell('Directed route walks', campaign.walks, 'manual approaches', campaign.manual);
  const foot = mapWalking(join(out, 'floors.bin'), world, grid, graph, walks, game, collision, index);
  game.records.transitions = foot.boundaries;
  put('scene', game.records);
  put('layers', foot.perCell);
  tell('Standing metre rays', foot.report.metreRays, 'detached levels', foot.report.detachedLayers);
  if (foot.report.changes.length) throw new Error('The floor survey changed during this run');
  classify(world);
  const volume = writeBins(join(out, 'bins.rle'), world, grid);
  const { rows, ...metres } = volume;
  put('bins', rows);
  const holes = reconcile(grid, rows);
  put('holes', holes);
  tell('Classified', volume.classified, 'metres, channels', volume.airways, 'pockets', volume.pockets);
  const { rows: cameras, ...views } = inspection(join(out, 'views.jsonl'), start, world, grid, volume, foot, game, routes, index);
  put('cameras', cameras);
  tell('Proposed cameras', views.cameras, 'rays', views.rays);
  const { sources, ...faces } = index.save(join(out, 'faces.bin'));
  metres.hash = digest(join(out, 'bins.rle'));
  foot.report.hash = digest(join(out, 'floors.bin'));
  put('sources', sources);
  const defects = Object.fromEntries(Object.entries(holes).map(([k, v]) => [k, v.length]));
  const data = { version: 1, game: start.signature, revision: start.commit, tier: game.report.tier,
    scene: game.report, campaign, metres, defects, floors: foot.report, views, faces, independentPasses: 0 };
  const hashes = Object.fromEntries(['cells', 'scene', 'campaign', 'bins', 'layers', 'cameras', 'sources', 'holes', 'marks', 'approaches']
    .map((name) => [name, hash(join(out, name + '.json'))]));
  data.hashes = hashes;
  data.dependency = signature(data);
  put('audit', data);
  tell('Unprobed faces', faces.unprobed, 'of', faces.count, 'inspection sequences', views.sequenceCount);
  if (game.report.failures.length || game.report.dropped.length)
    throw new Error('Scene data incomplete, see audit.json. No inspection can be credited.');
}
