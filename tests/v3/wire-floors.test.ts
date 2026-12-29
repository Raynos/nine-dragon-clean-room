import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { settle, whose } from '../../src/zone/city/district';
import { HANDLES } from '../../src/zone/parts/wire';
import { walks, gap } from '../../src/zone/wire/routes';
import { along, distances, walk } from '../../src/zone/wire/path';

const { city } = JSON.parse(readFileSync('pages/city/now.json', 'utf8'));
const ways = new Ways(new Uint8Array(gunzipSync(readFileSync('src/zone/city/ways/'+city+'.ways'))).buffer);
const nav = new TileNav();
for (const id of ways.ids) { const tile = ways.tile(id); if (tile) nav.put(id, tile); }
settle(() => true);
for (const id of HANDLES) it(id + ' walks both shifts over the actual city floors', () => {
  const faults: string[] = [];
  for (const plan of walks[id]) {
    const { district, stops, up } = plan;
    for (const { at, name } of [...stops, up]) {
      const p = nav.nearest(at, 5);
      const owner = p && whose(p, null)?.id;
      if (!p || gap(p,at) > .7 || owner !== district) faults.push(name + ' in ' + owner + ' ' + JSON.stringify(p) + ' for ' + JSON.stringify(at));
    }
    for (let leg = 0; leg < 2; leg++) {
      const a = stops[leg]!, b = stops[leg+1]!;
      const path = walk(nav, a.at, b.at);
      if (!path) { faults.push(a.name+' to '+b.name); continue; }
      const lengths = distances(path);
      for (let d = 0; d <= lengths.at(-1)!; d += .25) {
        const { at } = along(path, lengths, d), support = nav.nearest(at, .7);
        if (!support || gap(at,support) > .7) { faults.push('open air at '+JSON.stringify(at)); break; }
      }
    }
  }
  expect(faults).toEqual([]);
});
