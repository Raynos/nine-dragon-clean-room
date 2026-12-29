// Walk the existing, post-cut structure in world metres. Only the plain city's
// surviving, visible, upright solids are candidates for new wall openings.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { yaw, vertices } from '../geometry.mjs';
import { json } from '../input.mjs';
import { xyz } from '../space.mjs';

const span = (value) => Math.floor(value / 6);
const key = (x, y, z) => (y * 256 + z) * 256 + x;
function limits(b) {
  const { x, y, z, hx, hy, hz } = b;
  if (!b.rot && !b.hull) return [x - hx, y - hy, z - hz, x + hx, y + hy, z + hz];
  const pts = vertices(b), low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const p of pts) for (let i = 0; i < 3; i++) {
    low[i] = Math.min(low[i], p[i]); high[i] = Math.max(high[i], p[i]);
  }
  return [...low, ...high];
}

// Short lists for the exact oriented-box checks, including the roofs of rooms below.
export function blocks() {
  const bins = new Map();
  let visit = 0;
  function forEach([a, b, c, d, e, f], use) {
    for (let i = span(a); i <= span(d); i++) for (let j = span(b); j <= span(e); j++)
      for (let k = span(c); k <= span(f); k++) if (use(key(i, j, k))) return true;
    return false;
  }
  function put(box, data) {
    const area = limits(box), record = { box, data, area, seen: 0 };
    if (!area.every(Number.isFinite)) throw new Error('Invalid occupied space');
    forEach(area, (k) => {
      const rows = bins.get(k);
      if (rows) rows.push(record); else bins.set(k, [record]);
    });
  }
  function any(box, test) {
    const query = limits(box), [a, b, c, d, e, f] = query, epoch = ++visit;
    return forEach(query, (k) => {
      const rows = bins.get(k);
      if (!rows) return;
      for (const q of rows) {
        if (q.seen === epoch) continue;
        q.seen = epoch;
        const u = q.area;
        if (a < u[3] && d > u[0] && b < u[4] && e > u[1] && c < u[5] && f > u[2] && test(q.box, q.data)) return true;
      }
    });
  }
  return { put, any };
}

export const upright = (b) => !b.hull && (!b.rot || Math.abs(b.rot.x) + Math.abs(b.rot.z) < 1e-5);
export function* sides(b) {
  if (!upright(b) || b.hy < 1.08) return;
  const turn = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0;
  for (let side = 0; side < 4; side++) {
    const along = side % 2 ? b.hz : b.hx, depth = side % 2 ? b.hx : b.hz;
    if (along < 1.35 || depth < .038) continue;
    const a = turn + side * Math.PI / 2, s = Math.sin(a), c = Math.cos(a);
    yield { x: b.x + s * depth, z: b.z + c * depth, low: b.y - b.hy, high: b.y + b.hy, along, depth, a, s, c };
  }
}

export async function walls({ root, load, cards, city }) {
  const [{ undress }, { builtCity }, { hollowed, ROOMS }, { withRooms, spread, inside, EVERY, whose },
    { bodyOf, hollows }, { sortCity, kindAt }, { beforeDoors }, { overlap, cutRooms }, { namedBy }] = await Promise.all([
    'src/zone/city/undress.ts', 'src/page/city-file.ts', 'src/zone/city/cuts-now.ts', 'src/zone/city/district.ts',
    'src/zone/city/bodies.ts', 'src/page/kinds.ts', 'src/zone/city/before-doors.ts', 'src/zone/city/cut.ts',
    'src/zone/city/cuts-bake.ts',
  ].map(load));
  const film = json(join(root, 'pages/city/now.json'));
  const packed = JSON.parse(gunzipSync(readFileSync(join(root, '.vite/films', basename(film.file)))));
  undress(packed);
  const built = builtCity(packed, json(join(root, 'pages/city/places.json')));
  const sorted = sortCity(packed.drawn, built.geo.solids), trim = cards.flatMap((c) => [...(c.covers ?? []), ...(c.gone ?? [])]);
  const solids = blocks(), walls = [], decks = [], tally = {};
  const keep = (b, source, cut = false, support = false) => {
    if (b.hollow) return;
    const q = { source, cut };
    if (support && !b.edge && b.hy >= 1.08 && Math.max(b.hx, b.hz) >= 1.35 && upright(b)) walls.push({ b, source, cut });
    if (support && !b.edge && b.hy >= .045 && Math.min(b.hx, b.hz) >= .78 && Math.max(b.hx, b.hz) >= 1.76 && upright(b))
      decks.push({ b, source });
    solids.put(b, q);
    tally[source] = (tally[source] ?? 0) + 1;
  };
  for (const b of hollowed(hollows(built.geo.solids))) {
    const area = spread(b.was ?? b), hidden = !b.near && trim.some((k) => inside(area, k));
    const layer = b.nth === undefined ? 'cut' : kindAt(sorted, b.nth);
    const cut = !hidden && !b.edge && !b.room && !b.since && layer !== 'cut';
    keep(b, 'city/' + layer, cut, cut);
  }
  const dir = join(root, 'src/zone/city/bodies', city);
  if (existsSync(dir)) for (const f of readdirSync(dir).sort()) if (f.endsWith('.json'))
    for (const b of hollowed(json(join(dir, f)).map(bodyOf))) keep(b, f.slice(0, -5) + '/body', false, true);
  const open = new Set(EVERY.filter((c) => c.open).map((c) => c.id));
  // A district collider may support an adjoining addition. Never cut a district
  // mesh with the plain city's cutter. Include the cheaper touch shapes as blockers.
  for (const { id } of cards) {
    const dir = 'src/districts/' + id + '/';
    if (existsSync(join(root, dir + 'floors.ts'))) {
      const { floors } = await load(dir + 'floors.ts');
      if (floors) for (const b of hollowed(floors())) keep(b, id + '/floor', false, true);
    }
    if (!existsSync(join(root, dir + 'shapes.ts'))) continue;
    const { shapes } = await load(dir + 'shapes.ts');
    if (!shapes) continue;
    for (const phone of [false, true]) {
      const shape = withRooms(beforeDoors(shapes({ phone }), ROOMS, id), ROOMS.filter((r) => r.group === id));
      const [x, y, z] = shape.at ? xyz(shape.at) : [0, 0, 0];
      const local = (b) => ({ ...b, x: b.x + x, y: b.y + y, z: b.z + z });
      if (open.has(id)) for (const b of shape.ground.solids) keep(local(b), id + '/shape', false, !phone);
      for (const b of shape.look.lens ?? []) {
        const q = local(b); if (!q.rot && q.yaw) q.rot = yaw(q.yaw);
        keep(q, id + '/lens');
      }
    }
  }
  const { spot } = await load('src/districts/west-market/where.ts');
  const { TOWERS } = await load('src/districts/west-market/plan.ts');
  return { walls, decks, solids, tally, land: built.land, overlap, cutRooms, uses: namedBy(EVERY), whose, spot, towers: TOWERS };
}
