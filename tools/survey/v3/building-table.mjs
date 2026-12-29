// Compact review queues from a pinned survey, plus a dry run of the release
// cutter in a disposable export of that same game. No change to actual cuts.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pinned } from '../v3.mjs';
import { json, root } from './input.mjs';

const bandsOf = (file) => readFileSync(file, 'utf8').trim().split('\n').map(s => JSON.parse(s));
const count = (map, id, make) => {
  id ??= 'unassigned';
  if (!map.has(id)) map.set(id, make(id));
  return map.get(id);
};
const ordered = map => [...map.values()].sort((a, b) => a.area.localeCompare(b.area, 'en'));
const zoneOf = area => ({ area, storey: 0, trim: 0, unknown: 0, approach: 0, within: 0, cut: 0 });
const doorsOf = area => ({ area, openShop: 0, openHome: 0, counter: 0, landing: 0, solid: 0, shortPath: 0,
  candidate: 0, registered: 0, fullFit: 0, smaller: 0, rejected: 0 });

export function inventory(bands, doors, dry) {
  const land = new Map(), entries = new Map(), byId = new Map(dry.map(q => [q.id, q]));
  if (byId.size !== dry.length) throw new Error('Duplicate cut result');
  for (const band of bands) {
    const row = count(land, band.ground, zoneOf);
    row[band.kind]++;
    if (band.beside?.twoWay) row.approach++;
    if (band.within?.twoWay) row.within++;
    if (band.cuts?.length) row.cut++;
  }
  const candidates = [];
  for (const door of doors) {
    const row = count(entries, door.district, doorsOf);
    row[door.kind]++;
    if (door.kind === 'counter') continue;
    if (door.address) row.registered++;
    if (door.approach) row.landing++;
    if (door.blockers?.length) row.solid++;
    if (door.twoWay) row.shortPath++;
    if (door.status === 'needs player check') row.candidate++;
    if (door.status === 'no fitted room') continue;
    const result = byId.get(door.id);
    if (!result) throw new Error('Missing dry cut for ' + door.id);
    byId.delete(door.id);
    const fit = result.faults.length ? 'rejected' : result.less ? 'smaller' : 'fullFit';
    row[fit]++;
    candidates.push({ ...door, fit, faults: result.faults, by: result.by, less: result.less, group: result.group });
  }
  if (byId.size) throw new Error('Unexpected dry cut');
  return { ground: ordered(land), entrances: ordered(entries), candidates };
}

function csv(file, rows) {
  const columns = Object.keys(rows[0]);
  const contents = [columns, ...rows.map(q => columns.map(k => q[k]))];
  if (contents.some(line => line.some(v => !/^[a-z0-9-]+$/i.test(String(v))))) throw new Error('Unexpected CSV field');
  writeFileSync(file, contents.map(q => q.join(',')).join('\n') + '\n', { flag: 'wx' });
}

async function main([input, target, ...rest]) {
  if (!input || !target || rest.length) throw new Error('Use building-table.mjs <buildings folder> <new folder>');
  const out = resolve(target), report = json(join(input, 'report.json')), original = json(join(input, 'build.json'));
  if (out === root || out.startsWith(root + '/')) throw new Error('Keep generated data outside the checkout');
  if (!original.stable || original.start.signature !== report.signature) throw new Error('Unstable inventory');
  mkdirSync(out);
  await pinned(out, report.commit, async (game, start) => {
    if (['commit', 'film', 'fronts', 'ways'].some(key => start[key] !== original.start[key]))
      throw new Error('Game and inventory disagree');
    const file = join(game.root, 'tools/zone/cuts.mjs');
    const script = spawnSync('git', ['show', start.commit + ':tools/zone/cuts.mjs'], { cwd: root });
    if (script.status !== 0) throw new Error('Missing cutter on ' + start.commit);
    mkdirSync(join(game.root, 'tools/zone'));
    writeFileSync(file, script.stdout, { flag: 'wx' });
    const result = spawnSync(process.execPath, [file, join(game.root, '.vite/films', start.file),
      resolve(input, 'painted-wanted.json'), '--dry', '--why', join(out, 'dry.json')], { stdio: 'inherit', cwd: game.root });
    if (result.status !== 0) throw new Error('Dry run failed');
    const { ground, entrances, candidates } = inventory(bandsOf(join(input, 'storeys.jsonl')),
      json(join(input, 'painted-doors.json')), json(join(out, 'dry.json')));
    csv(join(out, 'building-bands.csv'), ground);
    csv(join(out, 'building-doors.csv'), entrances);
    writeFileSync(join(out, 'candidates.json'), JSON.stringify(candidates) + '\n', { flag: 'wx' });
  });
}
if (import.meta.main) await main(process.argv.slice(2));
