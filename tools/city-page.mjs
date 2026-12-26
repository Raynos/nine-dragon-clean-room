// The planned city for the public page pages/city: only what the page draws and he touches, and none of the plan's words.
//
//   node tools/city-page.mjs <city.json> <city-drawn.json> --out <folder> [--seen <city>.seen] [--coloured]
//        writes <city>-<print>.city.gz, prints its name and size, and writes pages/city/now.json, which says which file the page takes.
//        Both files come from the join (docs/research/v2-for-real/big/tools/join: togame.py and drawn.py), the list of what shows
//        from where tools/seen.mjs makes from the first of them. --coloured: in the drawn file a colour (0xrrggbb, each the root of
//        the light it gives back) stands where the owner's number was. Its evening's and noon's light is then worked out too, about a minute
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
export function plain(city, drawn, coloured = false) {
  if (city.city !== drawn.city) throw new Error(`the painted parts are of city ${drawn.city}, the pieces of ${city.city}`);
  const houses = new Map(), house = (g) => { if (!houses.has(g)) houses.set(g, String(houses.size)); return houses.get(g); };
  const root = (c) => c.reduce((n, v) => n * 256 + Math.round(Math.sqrt(Math.min(1, Math.max(0, v))) * 255), 0);
  const colours = coloured ? fewer([...city.pieces.map((p) => root(p.look?.colour ?? [0.4, 0.385, 0.365])), ...drawn.rows.map((r) => r[7]), ...drawn.bars.map((r) => r[7])]) : null, tint = (c) => (colours ? colours.of.get(c) : 0);
  const pieces = city.pieces.map((p, n) => ({
    id: String(n), kind: KINDS.has(p.kind) ? p.kind : '', g: house(p.g), dist: 0, shape: p.shape, c: p.c, size: p.size, yaw: p.yaw,
    ...(p.arch ? { arch: p.arch } : {}), ...(p.ends ? { ends: p.ends } : {}), ...(p.thick ? { thick: p.thick } : {}), ...(p.steps ? { steps: stepsOf(p.steps) } : {}),
    ...(['steel', 'lattice', 'timber'].includes(p.mat) ? { mat: p.mat } : {}), ...(p.look ? { look: { surface: p.look.surface, ...(colours ? { tint: tint(root(p.look.colour)) } : {}) } } : colours ? { look: { surface: 0, tint: tint(root([0.4, 0.385, 0.365])) } } : {}),
    ...(p.homes?.first ? { homes: { first: p.homes.first } } : {}),
  }));
  const { step, n, rock, rooms, water = [] } = city.land;
  return {
    city: { city: city.city, counts: { pieces: pieces.length }, pieces, land: { step, n, heights: [], rock, rooms: rooms?.map(({ c, half, yaw }) => ({ c, half, yaw })), water: water.map(({ c, half, yaw, top, area, depth }) => ({ c, half, yaw, top, area, depth })) } },
    // (the eighth number of a row is its owner)
    drawn: { city: drawn.city, counts: { rows: drawn.rows.length, bars: drawn.bars.length }, ...(colours ? { tints: true } : {}), rows: drawn.rows.map((r) => r.with(7, tint(r[7]))), bars: drawn.bars.map((r) => r.with(7, tint(r[7]))) },
    ...(colours ? { palette: colours.list } : {}),
  };
}
/** At most 256 colours for all of them: rounded, the commonest kept, and every other one goes to the nearest of those */
export function fewer(all, most = 256) {
  const many = new Map(), parts = (c) => [c >> 16, (c >> 8) & 255, c & 255], round = (c) => parts(c).reduce((n, v) => n * 256 + Math.min(255, Math.round(v / 9) * 9), 0);
  for (const c of all) many.set(round(c), (many.get(round(c)) ?? 0) + 1);
  const list = [...many].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, most).map(([c]) => c), near = (c) => { const p = parts(c); let best = 0, least = Infinity; list.forEach((d, i) => { const q = parts(d), r = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (r < least) { least = r; best = i; } }); return best; };
  return { list, of: new Map([...new Set(all)].map((c) => [c, near(c)])) };
}
const stepsOf = ({ n, deep, wide, first, last, uneven }) => (uneven ? { uneven, wide } : { n, deep, wide, first, last });

/** Every word in it that is not one of the page's own. Must be none */
export function words(value, found = new Set()) {
  if (typeof value === 'string') { if (!/^\d*$/.test(value) && !OWN.has(value)) found.add(value); }
  else if (value && typeof value === 'object') for (const one of Object.values(value)) words(one, found);
  return found;
}
const OWN = new Set([...KINDS, 'box', 'homes', 'arch', 'bar', 'steel', 'lattice', 'timber', 'N', 'E', 'S', 'W', 'NE', 'NW', 'SE', 'SW']);

/** What works out a city's light beforehand (tools/city-light.ts), for `pack`: from its plan, its painted parts and its colours, with the lamps of its signs and stalls (tools/city-lamps.ts) */
export async function lighter() {
  const { runnerImport } = await import('vite'), of = async (file) => (await runnerImport(resolve(import.meta.dirname, file), { configFile: false, root: resolve(import.meta.dirname, '..'), logLevel: 'error' })).module;
  const { lightOf } = await of('city-light.ts'), { cityLamps } = await of('city-lamps.ts');
  return (city, drawn, palette) => { const { signs, stalls } = cityLamps({ city, drawn, palette }); console.log(`${signs.length} signs that burn, ${stalls.length} open stalls`); return lightOf(city, drawn, undefined, [...signs, ...stalls]); };
}

/** The public file of a city, from the join's own two: its bytes, its name, and what pages/city/now.json says of it */
export function pack(one, two, { seen = null, coloured = false, light = null } = {}) {
  const is = plain(JSON.parse(readFileSync(one, 'utf8')), JSON.parse(readFileSync(two, 'utf8')), coloured), id = is.city.city;
  if (!/^[0-9a-f]{8}$/.test(id)) throw new Error(`a city is called by its print, not "${id}"`);
  const left = words({ ...is, city: { ...is.city, city: '' }, drawn: { ...is.drawn, city: '' } }); if (left.size) throw new Error(`words of the plan are left in it: ${[...left].slice(0, 8).join(', ')}`);
  const bytes = gzipSync(JSON.stringify({ ...is, seen: seen ? readFileSync(seen).toString('base64') : null, ...(light ? { light: light(is.city, is.drawn, is.palette) } : {}) }), { level: 9 }), name = `${id}-${createHash('sha256').update(bytes).digest('hex').slice(0, 8)}.city.gz`;
  return { id, name, bytes, is, city: is.city, drawn: is.drawn, now: { city: id, file: `https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/${name}`, bytes: bytes.length, pieces: is.city.pieces.length } };
}

if (process.argv[1] === import.meta.filename) {
  const args = process.argv.slice(2), take = (name) => { const at = args.indexOf(name); return at < 0 ? null : args.splice(at, 2)[1]; }, out = take('--out'), seen = take('--seen'), coloured = args.includes('--coloured'), [one, two] = args.filter((a) => a !== '--coloured');
  if (!one || !two || !out) { console.error('usage: node tools/city-page.mjs <city.json> <city-drawn.json> --out <folder> [--seen <city>.seen] [--coloured]'); process.exit(2); }
  const { name, bytes, now, is } = pack(one, two, { seen, coloured, light: coloured ? await lighter() : null });
  mkdirSync(out, { recursive: true }); writeFileSync(join(out, name), bytes);
  writeFileSync(resolve(import.meta.dirname, '../pages/city/now.json'), `${JSON.stringify(now, null, 2)}\n`);
  console.log(`${name}: ${(bytes.length / 1e6).toFixed(1)} MB, ${is.city.pieces.length} pieces, ${is.drawn.rows.length + is.drawn.bars.length} painted parts, ${is.palette?.length ?? 'no'} colours${seen ? '' : ', without a list of what shows'}`);
}
