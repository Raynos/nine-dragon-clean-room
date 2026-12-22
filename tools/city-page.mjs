// The planned city for the public page pages/city: only what the page draws and he touches, and none of the plan's words.
//
//   node tools/city-page.mjs <city.json> <city-drawn.json> --out <folder> [--seen <city>.seen]
//        writes <city>-<print>.city.gz, prints its name and size, and writes pages/city/now.json, which says which file the page takes.
//        Both files come from the join (docs/research/v2-for-real/big/tools/join: togame.py and drawn.py), the list of what shows
//        from where tools/seen.mjs makes from the first of them
//   gh release upload films <file>     then ship pages/city/now.json: the publish job fetches the file (tools/films.mjs)
//
// The file is public, and the plan gives the story away: names of pieces and buildings become numbers, notes, owners and the
// places of the missions stay behind. The names one reads on the page stand in pages/city/places.json, by hand.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

/** a plain copy of what the page reads of a piece (src/page/pieces.ts: CityPiece) */
const KINDS = new Set(['slab', 'bridge', 'truss', 'shell']);
export function plain(city, drawn) {
  if (city.city !== drawn.city) throw new Error(`the painted parts are of city ${drawn.city}, the pieces of ${city.city}`);
  const houses = new Map(), house = (g) => { if (!houses.has(g)) houses.set(g, String(houses.size)); return houses.get(g); };
  const pieces = city.pieces.map((p, n) => ({
    id: String(n), kind: KINDS.has(p.kind) ? p.kind : '', g: house(p.g), dist: 0, shape: p.shape, c: p.c, size: p.size, yaw: p.yaw,
    ...(p.arch ? { arch: p.arch } : {}), ...(p.ends ? { ends: p.ends } : {}), ...(p.thick ? { thick: p.thick } : {}), ...(p.steps ? { steps: stepsOf(p.steps) } : {}),
    ...(['steel', 'lattice', 'timber'].includes(p.mat) ? { mat: p.mat } : {}), ...(p.look ? { look: { surface: p.look.surface } } : {}),
  }));
  const { step, n, rock, rooms, water = [] } = city.land;
  return {
    city: { city: city.city, counts: { pieces: pieces.length }, pieces, land: { step, n, heights: [], rock, rooms: rooms?.map(({ c, half, yaw }) => ({ c, half, yaw })), water: water.map(({ c, half, yaw, top, area, depth }) => ({ c, half, yaw, top, area, depth })) } },
    // (the eighth number of a row is its owner)
    drawn: { city: drawn.city, counts: { rows: drawn.rows.length, bars: drawn.bars.length }, rows: drawn.rows.map((r) => r.with(7, 0)), bars: drawn.bars.map((r) => r.with(7, 0)) },
  };
}
const stepsOf = ({ n, deep, wide, first, last, uneven }) => (uneven ? { uneven, wide } : { n, deep, wide, first, last });

/** Every word in it that is not one of the page's own. Must be none */
export function words(value, found = new Set()) {
  if (typeof value === 'string') { if (!/^\d*$/.test(value) && !OWN.has(value)) found.add(value); }
  else if (value && typeof value === 'object') for (const one of Object.values(value)) words(one, found);
  return found;
}
const OWN = new Set([...KINDS, 'box', 'homes', 'arch', 'bar', 'steel', 'lattice', 'timber', 'N', 'E', 'S', 'W', 'NE', 'NW', 'SE', 'SW']);

if (process.argv[1] === import.meta.filename) {
  const args = process.argv.slice(2), take = (name) => { const at = args.indexOf(name); return at < 0 ? null : args.splice(at, 2)[1]; }, out = take('--out'), seen = take('--seen'), [one, two] = args;
  if (!one || !two || !out) { console.error('usage: node tools/city-page.mjs <city.json> <city-drawn.json> --out <folder> [--seen <city>.seen]'); process.exit(2); }
  const is = plain(JSON.parse(readFileSync(one, 'utf8')), JSON.parse(readFileSync(two, 'utf8'))), id = is.city.city;
  if (!/^[0-9a-f]{8}$/.test(id)) throw new Error(`a city is called by its print, not "${id}"`);
  const left = words({ ...is, city: { ...is.city, city: '' }, drawn: { ...is.drawn, city: '' } }); if (left.size) throw new Error(`words of the plan are left in it: ${[...left].slice(0, 8).join(', ')}`);
  const bytes = gzipSync(JSON.stringify({ ...is, seen: seen ? readFileSync(seen).toString('base64') : null }), { level: 9 }), name = `${id}-${createHash('sha256').update(bytes).digest('hex').slice(0, 8)}.city.gz`;
  mkdirSync(out, { recursive: true }); writeFileSync(join(out, name), bytes);
  writeFileSync(resolve(import.meta.dirname, '../pages/city/now.json'), `${JSON.stringify({ city: id, file: `https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/${name}`, bytes: bytes.length, pieces: is.city.pieces.length }, null, 2)}\n`);
  console.log(`${name}: ${(bytes.length / 1e6).toFixed(1)} MB, ${is.city.pieces.length} pieces, ${is.drawn.rows.length + is.drawn.bars.length} painted parts${seen ? '' : ', without a list of what shows'}`);
}
