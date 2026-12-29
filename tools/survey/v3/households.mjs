// Re-run on one checkout and on its parent with identical compressed fronts and room cuts.
// Counts the generated private bays with their actual wall and hanging pieces. These totals
// cost every cell once, irrespective of where the player stands. They are not frame times.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { runnerImport } from 'vite';

const file = process.argv[2];
if (!file) throw new Error('Supply a new output file outside the repository.');
const root = process.cwd();
const read = async name => (await runnerImport(resolve(root, 'src', name + '.ts'), {
  configFile: false, root, logLevel: 'error',
})).module;
const { city } = JSON.parse(readFileSync('pages/city/now.json'));
const { CityFronts } = await read('fronts/plain'), { Passages } = await read('fronts/passages');
const { EVERY } = await read('zone/city/district'), { ROOMS } = await read('zone/city/cuts-now');
const { Maker } = await read('fronts/make'), { Block } = await read('look/kit/block');
const { Middle } = await read('fronts/middle');
const household = existsSync('src/fronts/households.ts')
  ? (await read('fronts/households')).household : () => undefined;
const streets = new CityFronts(gunzipSync(readFileSync('src/zone/city/fronts/' + city + '.fronts')));
const doors = new Passages(ROOMS, EVERY.flatMap(c => c.interiors ?? []));
const result = { city, cells: streets.cells.length, cuts: ROOMS.length, bays: 0, homes: {}, screens: {}, pairs: 0, singles: 0, custom: 0, forms: {}, cellsWithWindows: {} };
const stages = [false, true].map(phone => ({ phone, maker: new Maker(streets, phone, doors) }));
const kinds = ['walls', 'leaves', 'washing', 'awnings', 'goods', 'rock'];
const count = (o, k, i = 1) => { o[k] = (o[k] ?? 0) + i; };
const errors = [], log = console.error;
console.error = (...args) => { errors.push(args); log(...args); };
for (const cell of streets.cells) {
  const built = {};
  for (const f of streets.in(cell)) {
    const bays = doors.bays(f).filter(b => b.hole && (b.fill.is === 'window' || b.fill.is === 'balcony'));
    if (!bays.length) continue;
    count(result, 'bays', bays.length);
    const flats = new Map();
    for (const b of bays) {
      count(result.homes, b.fill.behind.home);
      const plan = household(b);
      if (!plan) { result.custom++; continue; }
      count(result.screens, plan.partition);
      const key = b.row + '/' + plan.flat;
      const flat = flats.get(key);
      if (!flat) flats.set(key, { ...plan, count: 1 });
      else {
        if (flat.finish !== plan.finish || flat.side === plan.side || flat.count !== 1) {
          throw new Error('Inconsistent flat at ' + f.id + '/' + key);
        }
        flat.count++;
      }
    }
    for (const { count } of flats.values()) count === 2 ? result.pairs++ : result.singles++;
    for (const { phone, maker } of stages) {
      const tier = phone ? 'phone' : 'desktop', plain = new Middle([0, 0, 0]);
      for (const b of bays) plain.bay(f, b, 0x948074, phone);
      count(built, tier + 'Flat', (plain.length + plain.smalls + plain.bars.length + plain.bars.smalls) / 3);
      for (const level of [1, 0]) {
        const block = new Block(), key = tier + (level ? 'Far' : 'Near');
        for (const b of bays) {
          const label = b.fill.is + '.' + (b.fill.kind ?? b.fill.rail);
          const p = block.walls.panes.length, start = block.triangles;
          // Same worker path as Maker.near and Maker.far, one face at a time to bound memory.
          maker.bay(block, { f, b, cell, rgb: 0x948074 }, level);
          if (block.walls.panes.length !== p + 1) throw new Error(f.id + ' ' + b.col + ',' + b.row + ' lost a pane');
          const tris = block.triangles - start + 2;
          count(built, key, tris);
          const family = result.forms[label] ??= {};
          count(family, key, tris);
          if (!phone && !level) count(family, 'bays');
        }
        for (const k of kinds) count(built, key + '.' + k, block[k].triangles);
        count(built, key + '.panes', block.walls.panes.length * 2);
        count(built, key + '.lamps', block.walls.lamps.length);
      }
    }
  }
  if (!Object.keys(built).length) continue;
  result.cellsWithWindows[cell] = built;
  for (const [key, n] of Object.entries(built)) count(result, key, n);
}
console.error = log;
if (errors.length) throw new Error('A worker filler failed');
for (const key of ['desktopNear', 'desktopFar', 'phoneNear', 'phoneFar']) {
  if (result[key + '.panes'] !== result.bays * 2 || !Number.isFinite(result[key])) throw new Error('Missing data for ' + key);
}
writeFileSync(file, JSON.stringify(result) + '\n', { flag: 'wx' });
const baseline = process.argv[3] && JSON.parse(readFileSync(process.argv[3], 'utf8'));
if (baseline) {
  for (const key of ['city', 'cells', 'cuts', 'bays', 'homes']) {
    if (JSON.stringify(baseline[key]) !== JSON.stringify(result[key])) throw new Error('Different population for ' + key);
  }
  for (const key of ['desktopNear', 'desktopFar', 'desktopFlat', 'phoneNear', 'phoneFar', 'phoneFlat']) {
    const deltas = Object.entries(result.cellsWithWindows).map(([id, totals]) =>
      totals[key] - baseline.cellsWithWindows[id][key]);
    const higher = deltas.filter(n => n > 0).length, change = result[key] - baseline[key];
    console.log({ key, change, higher, peak: Math.max(...deltas), saving: Math.min(...deltas) });
    if (change > 0 || !Number.isFinite(change)) throw new Error('Extra cost for ' + key);
    for (const group of ['.panes', '.lamps']) {
      if (baseline[key + group] !== result[key + group]) throw new Error('Lost ' + key + group);
    }
  }
}
console.log({ ...result, cellsWithWindows: Object.keys(result.cellsWithWindows).length });
