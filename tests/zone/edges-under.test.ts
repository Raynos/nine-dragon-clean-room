// An unseen edge over a railing (src/zone/city/edges) ends under the floor above it. On the square one from five metres below stood beside the head of the Night Market's stair, and whoever turned left there
// ran into nothing. Only the edges that tools/zone/rails.mjs has laid are asked, not those a district lays itself.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { FILES } from '../../src/zone/city/edges-files';
import { under } from '../../tools/zone/find-rails';

it('no unseen edge comes through a floor that somebody walks on', () => {
  const nav = new TileNav(), ways = new Ways(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/ways/${now.city}.ways`))).buffer); for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id, t); }
  let all = 0; const through: string[] = [];
  for (const [file, rows] of Object.entries(FILES)) { if (!file.includes(`/${now.city}/`)) continue; for (const r of rows) { all++; const up = under(nav, r); if (up < r[4] - 0.02) through.push(`${file.split('/').pop()} ${JSON.stringify(r)}: at most ${up.toFixed(2)}`); } }
  expect(all).toBeGreaterThan(1000); expect(through, 'node tools/zone/rails.mjs <id> lays them anew').toEqual([]);
}, 60_000);
