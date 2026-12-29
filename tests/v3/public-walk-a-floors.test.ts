import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { settle, whose } from '../../src/zone/city/district';
import { stops } from '../../src/zone/public/shifts';
import { distance } from '../../src/zone/public/work';

const { city } = JSON.parse(readFileSync('pages/city/now.json', 'utf8'));
const ways = new Ways(new Uint8Array(gunzipSync(readFileSync('src/zone/city/ways/'+city+'.ways'))).buffer);
const nav = new TileNav();
for (const id of ways.ids) { const tile = ways.tile(id); if (tile) nav.put(id, tile); }
settle(() => true);
test('every returning piece in Walk A can be reached in its own district on the published city floor', () => {
  const faults: string[] = [];
  for (const [name, { at, stand, district }] of Object.entries(stops)) {
    const p = nav.nearest(at, 5), owner = p && whose(p, null)?.id;
    if (!p || distance(p, at) > .65 || Math.abs(p.y-at.y) > .14 || distance(p,stand.at) > 1.58 || owner !== district)
      faults.push(name + ' in ' + owner + ' ' + JSON.stringify(p) + ' for ' + JSON.stringify(at));
  }
  expect(faults).toEqual([]);
});

test('all four trolley wheels stand on one level before the first ward stair', () => {
  const { at, facing } = stops.ward.stand;
  for (const x of [-.318,.318]) for (const z of [-.144,.144]) {
    const wheel = { x: at.x+x*Math.cos(facing)+z*Math.sin(facing), y: at.y, z:at.z-x*Math.sin(facing)+z*Math.cos(facing) };
    const p = nav.nearest(wheel,.7);
    expect(p, JSON.stringify(wheel)).toBeTruthy();
    expect(Math.abs(p!.y-at.y),JSON.stringify(p)).toBeLessThan(.11);
  }
});
