// Re-run each affected stair façade with actual cuts. The road’s generator
// owns the edit, this check refuses changes to stairs, covers, unrelated
// window records and tables used by the other districts.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { isDeepStrictEqual } from 'node:util';
import { runnerImport } from 'vite';

const root = resolve(import.meta.dirname, '../../../..');
const load = async path => (await runnerImport(join(root, path + '.ts'), {
  root, configFile: false, logLevel: 'error',
})).module;
const [file, mode] = process.argv.slice(2);
if (!file || mode && mode !== '--write')
  throw new Error('Usage: node tools/survey/v3/rooms/baked-gaps.mjs <film.city.gz> [--write]');
const { CARDS } = await load('src/zone/city/district');
const { raise } = await load('src/zone/city/undress');
const { ROOMS } = await load('src/zone/city/cuts-now');
const { overlap } = await load('src/zone/city/cut');
const { housesOf } = await load('tools/zone/baked-houses');
const film = JSON.parse(gunzipSync(readFileSync(file)));
const city = { pieces: film.city.pieces, rows: film.drawn.rows, bars: film.drawn.bars, palette: film.palette };
for (const { at, to } of CARDS.flatMap(c => c.raised ?? [])) city.pieces = city.pieces.map(p => raise(p, at, to));

/** Preserve the exact packed pattern, dye and orientation at other windows. */
function records(list, bytes) {
  const out = [];
  let from = 0;
  for (const [group, rows] of Object.entries(list)) for (const { n, span, wide } of rows) {
    for (let i = 0; i < n; i++) {
      let row = group + '/' + span + '/' + wide + '/';
      for (const [base, stride] of [[0, 8], [8, 8], [16, 8], [24, 4], [28, 4], [32, 4]]) {
        const at = from + n * base + stride * i;
        row += bytes.toString('hex', at, at + stride);
      }
      out.push(row);
    }
    from += 36 * n;
  }
  if (from !== bytes.length) throw new Error('Unexpected tower record width');
  return out;
}

const edits = [];
for (const id of ['station-road-north', 'stair-to-red-door', 'gold-street']) {
  const path = 'src/districts/' + id;
  const { bake } = await load(path + '/bake');
  const now = bake(city), read = f => readFileSync(join(root, path, f)), json = f => JSON.parse(read(f));
  for (const name of ['stair', 'covers']) if (!isDeepStrictEqual(json(name + '.json'), now[name]))
    throw new Error('Unexpected change to ' + id + '/' + name);
  const houses = housesOf(id), source = read('towers.bin'), table = read('towers.json');
  const before = records(JSON.parse(table), gunzipSync(source)), after = records(now.list, Buffer.from(now.bytes));
  if (process.env.SAYS) console.log(JSON.parse(table), now.list, before[0], after[0]);
  const kept = new Set(after), doors = new Set(), missed = [];
  for (const [i, b] of houses.entries()) {
    const rooms = ROOMS.filter(r => overlap(b, r.box));
    if (rooms.length) {
      for (const r of rooms) doors.add(r.id);
      if (kept.has(before[i])) throw new Error('Blocked door ' + rooms[0].id);
    } else if (!kept.has(before[i])) missed.push(i);
  }
  console.log(id, before.length, '→', after.length, 'blocks. Changed at', [...doors], 'other changes', missed);
  if (missed.length) throw new Error('Unexpected change to other tower panels');
  if (!doors.size) {
    if (!isDeepStrictEqual(before, after) || !isDeepStrictEqual(JSON.parse(table), now.list))
      throw new Error('Changed without openings at ' + id);
    continue;
  }
  edits.push([join(root, path, 'towers.bin'), source, gzipSync(now.bytes, { level: 9 })]);
  edits.push([join(root, path, 'towers.json'), table, JSON.stringify(now.list)]);
}
if (mode === '--write') {
  for (const [path, source] of edits) if (!readFileSync(path).equals(source)) throw new Error('Changed during inspection ' + path);
  for (const [path, , bytes] of edits) writeFileSync(path, bytes);
}
