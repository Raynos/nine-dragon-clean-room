// Finds paving with nothing under it: a floor that a district draws, beside one he walks on and level with it, and he falls through. (Black Streets had eight.)
//
//   node tools/zone/bare-floor.mjs [<id>,<id>] [<the city's file, .city.gz>]      without a name, all that are open; writes nothing, ends with 1 if there is one
//
// It asks the game's own physics: the city's cells as they are after the cards have taken pieces away, the land, and what the districts lay down themselves.
// It looks at what a district draws in its shapes.ts and at nothing else: what the city draws, and what a look.ts puts there later, it doesn't know.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { createServer } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..'), args = process.argv.slice(2), wanted = args.find((a) => !a.endsWith('.gz'))?.split(',');
const { city } = JSON.parse(readFileSync(join(ROOT, 'pages/city/now.json'), 'utf8')), films = join(ROOT, '.vite/films');
const film = args.find((a) => a.endsWith('.gz')) ?? (existsSync(films) ? readdirSync(films).filter((f) => f.startsWith(`${city}-`) && f.endsWith('.city.gz')).map((f) => join(films, f))[0] : undefined);
if (!film?.includes(city)) { console.error(`Give the file of the city that is out now, ${city}`); process.exit(2); }

/** m: how finely it looks, how far from a floor he walks on, how far off its height, how deep a fall counts, and the room his body needs beside him */
const STEP = 0.25, BESIDE = 1.5, LEVEL = 0.15, FALL = 0.6, BODY = 0.3;
/** m2, the smallest hole that is told */
const LEAST = 0.25;

const server = await createServer({ configFile: false, root: ROOT, logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null } }), load = (path) => server.ssrLoadModule(join(ROOT, path));
const [{ Physics }, { Place }, { cellOf }, { Cells }, { builtCity }, { undress }, { CARDS, EVERY }, { Ways }, { TileNav }, { hollowed }] = await Promise.all(['src/core/physics.ts', 'src/core/place.ts', 'src/core/space.ts', 'src/page/cells.ts', 'src/page/city-file.ts', 'src/zone/city/undress.ts', 'src/zone/city/district.ts', 'src/ways/bundle.ts', 'src/ways/nav.ts', 'src/zone/city/cuts-now.ts'].map(load));
const packed = JSON.parse(gunzipSync(readFileSync(film)).toString()), places = JSON.parse(readFileSync(join(ROOT, 'pages/city/places.json'), 'utf8')); undress(packed, EVERY);
const built = builtCity(packed, places); built.geo.solids = hollowed(built.geo.solids); const cells = new Cells(built), ways = new Ways(new Uint8Array(gunzipSync(readFileSync(join(ROOT, `src/zone/city/ways/${city}.ways`)))).buffer), nav = new TileNav();
for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id, t); }
const has = (id, file) => existsSync(join(ROOT, 'src/districts', id, file)), ids = wanted ?? CARDS.filter((c) => c.open).map((c) => c.id);

/** every floor he gets to on foot from the spots of its card (those of a stair or a lift lie at both its ends) */
function reached(card) {
  const next = Object.values(card.spots).map(({ at }) => nav.nearestId(at, BESIDE)).filter((f) => f >= 0), all = new Set(next);
  while (next.length) for (const f of nav.beside(next.pop())) if (f >= 0 && !all.has(f)) { all.add(f); next.push(f); }
  return all;
}
/** where its floors are drawn, one point for each STEP: what looks up, of every triangle */
function drawn(look) {
  const all = new Map();
  for (const shape of [...Object.values(look.shapes), look.wet, look.rock]) {
    if (!shape?.triangles) continue; const g = shape.build(), p = g.attributes.position, index = g.index; if (!index) continue;
    for (let i = 0; i < index.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => { const n = index.getX(i + k); return [p.getX(n), p.getY(n), p.getZ(n)]; });
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], ny = uz * vx - ux * vz, size = Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx);
      if (!size || ny / size < 0.9) continue; const det = ux * vz - uz * vx; if (Math.abs(det) < 1e-9) continue;
      const lo = (k) => Math.ceil(Math.min(a[k], b[k], c[k]) / STEP), hi = (k) => Math.floor(Math.max(a[k], b[k], c[k]) / STEP);
      for (let ix = lo(0); ix <= hi(0); ix++) for (let iz = lo(2); iz <= hi(2); iz++) {
        const x = ix * STEP - a[0], z = iz * STEP - a[2], s = (x * vz - z * vx) / det, t = (ux * z - uz * x) / det; if (s < 0 || t < 0 || s + t > 1) continue;
        const y = a[1] + s * uy + t * vy; all.set(`${ix},${Math.round(y / LEVEL)},${iz}`, [ix, y, iz]);
      }
    }
  }
  return [...all.values()];
}
/** those that hang together, each a hole */
function holes(points) {
  const left = new Map(points.map((q) => [`${q[0]},${q[2]},${Math.round(q[1])}`, q])), all = [];
  while (left.size) {
    const [[key, first]] = left; left.delete(key); const one = [first], next = [first];
    while (next.length) { const [x, y, z] = next.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${x + a},${z + b},${Math.round(y)}`, q = left.get(k); if (q) { left.delete(k); one.push(q); next.push(q); } } }
    all.push(one);
  }
  return all;
}

let found = 0;
for (const id of ids) {
  const card = EVERY.find((c) => c.id === id); if (!card) { console.log(`${id}: no such district`); found++; continue; }
  if (!has(id, 'shapes.ts')) { console.log(`${id}: NOT JUDGED, it has no shapes.ts`); continue; }
  const { look, ground } = (await load(`src/districts/${id}/shapes.ts`)).shapes({ phone: false }), points = drawn(look).map(([ix, y, iz]) => [ix, y, iz]);
  const phys = await Physics.create(), place = new Place(phys), near = new Set(), { min, max } = card.box, [a, lo, c] = cellOf(min.x, min.y, min.z).split(',').map(Number), [b, hi, d] = cellOf(max.x, max.y, max.z).split(',').map(Number);
  for (let i = a - 1; i <= b + 1; i++) for (let j = lo - 1; j <= hi + 1; j++) for (let k = c - 1; k <= d + 1; k++) near.add(`${i},${j},${k}`);
  for (const cell of near) if (cells.has(cell)) place.addCell(cell, cells.solid(cell));
  phys.addStatic(ground?.solids ?? []); for (const { id: other } of EVERY) if (other !== id && has(other, 'floors.ts')) phys.addStatic((await load(`src/districts/${other}/floors.ts`)).floors());
  phys.refreshQueries();
  let level = 0, away = 0; const bare = [], his = reached(card);
  for (const [ix, y, iz] of points) {
    const x = ix * STEP, z = iz * STEP, n = nav.nearestId({ x, y, z }, BESIDE), floor = n < 0 ? null : nav.point(n); if (!floor || Math.abs(floor.y - y) > LEVEL || Math.hypot(floor.x - x, floor.z - z) > BESIDE) continue; level++;
    if (phys.cast(x, y + 0.9, z, 0, -1, 0, 0.9 + FALL)) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => phys.cast(x, y + 0.9, z, dx, 0, dz, BODY))) continue; if (his.has(n)) bare.push([ix, y, iz]); else away++;
  }
  const all = holes(bare).filter((h) => h.length * STEP * STEP >= LEAST).sort((p, q) => q.length - p.length); found += all.length;
  console.log(`${id}: ${level ? (all.length ? `${all.length} HOLES` : 'none') : 'NOT JUDGED, nothing it draws lies level with a floor he walks on'} (${level} points of floor looked at${away ? `; ${(away * STEP * STEP).toFixed(1)} m2 more where he doesn't get to on foot` : ''})`);
  for (const h of all) { const at = (k) => h.reduce((n, q) => n + q[k], 0) / h.length, side = (k) => (Math.max(...h.map((q) => q[k])) - Math.min(...h.map((q) => q[k])) + 1) * STEP; console.log(`   ${(h.length * STEP * STEP).toFixed(1)} m2 round ${(at(0) * STEP).toFixed(1)}, ${at(1).toFixed(2)}, ${(at(2) * STEP).toFixed(1)}, ${side(0).toFixed(1)} by ${side(2).toFixed(1)} m`); }
}
await server.close(); process.exit(found ? 1 : 0);
