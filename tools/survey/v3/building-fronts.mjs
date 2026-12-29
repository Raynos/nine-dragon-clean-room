// Wall bands and dressed bays answer different questions. Every record
// here has a source cell, face, yaw, local rectangle, original seed and
// category. A window showing a bedroom cannot establish the existence
// of an apartment that a player can reach.
import { closeSync, openSync, readFileSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { doors as measure } from './building-doors.mjs';

const count = (row, key) => { row[key] = (row[key] ?? 0) + 1; };
const round = n => Math.round(n * 1e4) / 1e4;
export function classify(b) {
  const q = b.fill;
  if (q.is === 'shop') return q.enter ? 'openShop' : 'counter';
  if (q.is === 'door') return q.home ? 'openHome' : q.to ? 'transfer' : 'shutDoor';
  return q.is;
}

export async function facades(out, game, pieces, groups, openings) {
  const { root, load, city, cards } = game, offered = [];
  const [{ CityFronts, nameOf, keyOf }, { Passages }] = await Promise.all([
    'src/fronts/plain.ts', 'src/fronts/passages.ts',
  ].map(load));
  const file = join(root, 'src/zone/city/fronts', city + '.fronts');
  const fronts = new CityFronts(gunzipSync(readFileSync(file)));
  const doors = new Passages(openings, cards.flatMap(c => c.interiors ?? []));
  const owners = new Map(), record = {
    cells: fronts.cells.length, faces: 0, rawBays: 0, bays: 0, cutFaces: 0, cuts: {}, types: {}, views: {},
    pieces: 0, unique: 0, multiple: 0, painterOnly: 0, hung: {}, columns: [
      'col', 'row', 'x', 'y', 'wide', 'high', 'seed', 'kind', 'walk', 'use', 'light', 'figure', 'attachments',
    ],
  };
  for (const { c: [x, y, z], g, id } of pieces) {
    const key = nameOf({ x, y, z });
    let list = owners.get(key);
    if (!list) owners.set(key, list = []);
    list.push({ g, id });
  }
  const fd = openSync(join(out, 'facades.jsonl'), 'wx'), houses = new Set(), affected = new Set();
  try {
    for (const cell of fronts.cells) {
      const batch = [];
      for (const f of fronts.in(cell)) {
        const key = keyOf(f), source = owners.get(key) ?? [], bands = doors.bands(f), bays = doors.bays(f);
        const group = source.length === 1 ? groups.get(source[0].g) : undefined;
        houses.add(key);
        record.faces++;
        record.rawBays += f.bays.length;
        if (bands.length) {
          record.cutFaces++;
          for (const b of bands) { count(record.cuts, b.id); affected.add(b.id); }
        }
        if (!source.length) record.painterOnly++;
        else if (source.length > 1) record.multiple++;
        else record.unique++;
        if (group) group.fronts = (group.fronts ?? 0) + 1;
        const rows = [];
        for (const b of bays) {
          const q = b.fill, kind = classify(b), view = q.behind;
          record.bays++;
          count(record.types, kind);
          if (['openShop', 'openHome', 'counter'].includes(kind)) offered.push({ cell, f, b, kind });
          if (group) count(group.bays ??= {}, kind);
          if (view) count(record.views, view.home);
          for (const hung of b.hung) count(record.hung, hung.is);
          rows.push([b.col, b.row, round(b.x), round(b.y), round(b.wide), round(b.high), b.seed,
            kind, +!!b.walk, view?.home ?? q.trade ?? q.home ?? q.to ?? null,
            view ? round(view.lit) : null, +!!view?.somebody, b.hung.map(h => h.is)]);
        }
        batch.push(JSON.stringify({ cell, face: f.id, source, origin: f.at.map(round), turn: round(f.turn),
          frame: f.before ?? 0, cuts: bands.map(b => b.id), bays: rows }));
      }
      if (batch.length) writeSync(fd, batch.join('\n') + '\n');
    }
  } finally { closeSync(fd); }
  record.entry = await measure(out, game, offered, openings);
  record.pieces = houses.size;
  record.cutsMeetingFronts = affected.size;
  if (record.faces !== record.unique + record.multiple + record.painterOnly) throw new Error('Lost a front');
  if (record.bays !== Object.values(record.types).reduce((n, v) => n + v, 0)) throw new Error('Lost a bay');
  return record;
}
