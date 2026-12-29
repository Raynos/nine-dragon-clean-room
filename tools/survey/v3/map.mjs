// Produce the offline planning page's data and a short list of *staged*
// comparison cameras. This tool has no part in the shipped renderer.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { cellId } from './space.mjs';

export function leads({ levels, owners }) {
  const result = [];
  function add(r, name) {
    const [x, y, z] = r.slice(8, 11);
    const turn = Math.round(Math.atan2(-x, -z) * 12 / Math.PI) * 15;
    result.push([name, [x, +(y + .05).toFixed(3), z, turn], r[0], r[1], r[3], cellId(r[0])]);
  }
  for (let k = 1; k < owners.length; k++) {
    const row = levels.filter(r => r[1] === k && r[3]).sort((a, b) => b[3] - a[3])[0];
    if (row) add(row, owners[k]);
  }
  const stops = [];
  for (const r of levels.filter(r => !r[1] && r[3]).sort((a, b) => b[3] - a[3])) {
    if (stops.every(p => Math.hypot(p[0] - r[8], p[1] - r[9], p[2] - r[10]) > 75)) {
      stops.push(r.slice(8, 11));
      add(r, 'beyond' + stops.length);
    }
    if (stops.length === 8) break;
  }
  return result;
}

export function exportMap(source, out) {
  const input = JSON.parse(readFileSync(join(source, 'layers.json'), 'utf8'));
  const stops = leads(input);
  const { ways, ground, trips } = JSON.parse(readFileSync(join(source, 'outside.json'), 'utf8'));
  if (ways !== input.ways || ground !== input.ground || trips.length !== input.levels.filter(r => !r[1]).length)
    throw new Error('Rebuild the corresponding two-way approaches first');
  const roads = Object.fromEntries(trips.map(({ label, section, paths }) =>
    [label + '/' + section, paths.filter(Boolean).map(t => [t.owner, t.distance, t.via, t.path.at(-1)])]));
  const data = JSON.stringify({ ...input, stops, roads }).replaceAll('<', '\\u003c');
  const asScript = '// Generated from coverage.mjs by map.mjs. Measurements only.\nwindow.cityMap = ' + data + ';\n';
  if (Buffer.byteLength(asScript) > 1_990_000) throw new Error('Split the map before publishing.');
  writeFileSync(out, asScript);
  writeFileSync(join(source, 'cameras.json'), JSON.stringify(stops, null, 2) + '\n');
  console.log(input.blocks.length, 'slices,', input.levels.length, 'floor sections,', stops.length, 'leads');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2] || !process.argv[3]) throw new Error('Usage: node tools/survey/v3/map.mjs <coverage directory> <map-data.js>');
  exportMap(resolve(process.argv[2]), resolve(process.argv[3]));
}
