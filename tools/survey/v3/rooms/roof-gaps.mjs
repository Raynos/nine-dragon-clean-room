// Keep every rooftop placement still present in the game. The new street
// approaches retire a few raw records already omitted by standing(). These
// cannot remain reserved for a later roof refresh or a flight landing.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { runnerImport } from 'vite';

const root = resolve(import.meta.dirname, '../../../..');
const load = async file => (await runnerImport(join(root, file), { configFile: false, root, logLevel: 'error' })).module;
const [expected, ...requested] = process.argv.slice(2), write = requested.includes('--write');
const names = requested.filter(n => n !== '--write');
if (!/^\d+$/.test(expected) || !names.length || new Set(names).size !== names.length)
  throw new Error('Usage: node tools/survey/v3/rooms/roof-gaps.mjs <expected count> <child-id> [...] [--write]');
const { EVERY } = await load('src/zone/city/district.ts');
const { standing, KINDS } = await load('src/zone/city/roofs.ts');
const { city } = JSON.parse(readFileSync(join(root, 'pages/city/now.json'), 'utf8'));
const file = join(root, 'src/zone/city/roofs', city + '.json');
const source = readFileSync(file, 'utf8'), rows = JSON.parse(source);
const format = values => '[\n' + values.map(r => JSON.stringify(r)).join(',\n') + '\n]\n';
if (format(rows) !== source) throw new Error('Unknown rooftop record layout');
const doors = names.flatMap(id => {
  const card = EVERY.find(c => c.id === id);
  if (!card?.interiors?.length || !card.open) throw new Error('Expected a measured room card ' + id);
  return Object.entries(card.spots).map(([key, { at }]) => ({ at, id: id + '/' + key }));
});
const visible = standing(rows, EVERY), live = new Set(visible);
const keep = rows.filter(row => {
  const [k, x, y, z] = row;
  const near = doors.filter(({ at }) => Math.abs(at.y - y) < 1.5 && Math.hypot(at.x - x, at.z - z) < 2);
  if (!near.length) return true;
  if (live.has(row)) throw new Error('Still in use at ' + near[0].id + ', inspect its actual ground');
  console.log(JSON.stringify({ kind: KINDS[k].name, row, doors: near.map(n => n.id) }));
  return false;
});
const count = rows.length - keep.length, after = standing(keep, EVERY);
if (after.length !== visible.length || after.some((r, i) => r !== visible[i])) throw new Error('Changed a loaded placement');
if (count !== Number(expected)) throw new Error('Found ' + count + ', expected ' + expected);
console.log(rows.length + ' listed, ' + count + ' obsolete, ' + after.length + ' still standing in the same order');
if (write && count) {
  if (readFileSync(file, 'utf8') !== source) throw new Error('Rooftop records changed during inspection');
  writeFileSync(file, format(keep));
}
