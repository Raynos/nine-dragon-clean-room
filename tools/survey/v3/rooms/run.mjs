// Offline only. The accepted records are proposals for district authors.
// Nothing in the atlas is implicitly imported, opened or counted by the game.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { pinned } from '../../v3.mjs';
import { mapFloors } from '../paths.mjs';
import { root, json } from '../input.mjs';
import { pairedGround } from './ground.mjs';
import { walls } from './walls.mjs';
import { inventory } from './existing.mjs';
import { reserve } from './claims.mjs';
import { search } from './fit.mjs';
import { surfaces } from './surfaces.mjs';
import { choose } from './selection.mjs';

const write = (out, file, data) => writeFileSync(join(out, file + '.json'), JSON.stringify(data, null, 1), { flag: 'wx' });

export async function measure(out, city, start, desktop, touch) {
  const paired = pairedGround(desktop, touch);
  const old = json(join(desktop, 'build.json')).start;
  if (['commit', 'tree', 'film', 'ways', 'fronts'].some((key) => old[key] !== start[key]))
    throw new Error('Game differs from the paired measurement');
  const { floor, world } = paired;
  console.log('Floor samples', floor.count, 'available', floor.available);
  const before = await inventory(city);
  write(out, 'existing', before);
  const existing = await walls(city), claims = reserve(city, paired, existing, before);
  const graph = mapFloors(city.nav);
  if (graph.ids.length !== floor.count || graph.ids.some((id, i) => id !== floor.native(i)))
    throw new Error('The loaded walk graph differs from the floor records');
  console.log('Measured walls', existing.walls.length, 'horizontal supports', existing.decks.length);
  const ctx = { floor, world, groundOf: city.groundOf, claims, existing, graph };
  const { sites, ...counts } = search(ctx);
  console.log('Placement trials', counts.attempts, 'before testing both painted meshes', sites.length);
  const { clear, faults, first } = surfaces(paired, sites);
  write(out, 'refusals', { ...counts, faults, first });
  const { rows, ...results } = choose(clear, city, existing, graph);
  const proof = rows.map(({ data, q, reserve }) => ({
    id: data.id, reserve, measured: { foot: q.foot, turn: q.a * 180 / Math.PI }, source: q.source,
    support: q.support, hosted: !!q.part, wallsToCut: q.affected.length,
    entrance: q.landing.map((i) => [i, ...floor.point(i)]),
    ...(q.exit && { exit: q.exit.landing.map((i) => [i, ...floor.point(i)]) }),
    ...(q.pad && { coveredAfterBypassTest: q.pad }),
  }));
  write(out, 'doors', proof);
  write(out, 'sites', rows.map((r) => ({ ...r.data, reserve: r.reserve })));
  const tally = {
    revision: start.commit, survey: paired.signature, programme: start.signature,
    measured: floor.count, twoWay: floor.available, walls: existing.walls.length, decks: existing.decks.length,
    protected: claims.count, trials: counts.attempts, physical: sites.length, afterPaint: clear.length,
    selected: rows.filter((r) => !r.reserve).length, reserve: rows.filter((r) => r.reserve).length,
    built: 0, reviewed: 0, ...results,
  };
  write(out, 'report', tally);
  console.log('After mesh check', clear.length, 'selected', tally.selected, 'reserve', tally.reserve);
  for (const [id, r] of Object.entries(results.byOwner))
    console.log(id, r.selected + '/' + r.target, 'reserve', r.reserve, 'supports', r.supports);
}

async function main([folder, desk, phone, ...extra]) {
  if (!folder || !desk || !phone || extra.length)
    throw new Error('Use node tools/survey/v3/rooms/run.mjs <empty folder> <desktop volume> <touch volume>');
  const out = resolve(folder), desktop = resolve(desk), touch = resolve(phone);
  if (out === root || out.startsWith(root + '/')) throw new Error('Keep the atlas outside the checkout');
  mkdirSync(out, { recursive: true });
  if (readdirSync(out).length) throw new Error('Preserve previous evidence by using a fresh folder');
  const revision = json(join(desktop, 'build.json')).start.commit;
  await pinned(out, revision, async (source, start) => {
    const captured = await import(pathToFileURL(join(source.root, 'tools/survey/v3/rooms/run.mjs')).href);
    return source.withCity(out, (city) => captured.measure(out, city, start, desktop, touch));
  });
}

if (import.meta.main) await main(process.argv.slice(2));
