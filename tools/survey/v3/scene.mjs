// Read the game's city, shape worker inputs, baked colliders and rooms. This is the offline
// structural pass. Dynamic page-only additions remain on the live inspection list.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { waters } from '../water.mjs';
import { json } from './input.mjs';
import { xyz } from './space.mjs';
import { bit } from './volume.mjs';
import { add, sub, yaw } from './geometry.mjs';

const RAD = Math.PI / 180, ZERO = [0, 0, 0];
const vector = (p) => Array.isArray(p) ? p : xyz(p);
const from = (b, [x, y, z]) => ({ ...b, x: b.x + x, y: b.y + y, z: b.z + z });
const disk = (root, id, name) => join(root, 'src/districts', id, name);
export function markLine(world, a, b, mask) {
  const u = sub(b, a), n = Math.max(1, Math.ceil(Math.hypot(...u) * 4));
  if (!Number.isFinite(n)) throw new Error('Bad route endpoints');
  for (let j = 0; j <= n; j++) world.mark(add(a, u, j / n), mask);
}

function towers(root, id, draw, tag) {
  const data = gunzipSync(readFileSync(disk(root, id, 'towers.bin')));
  const all = json(disk(root, id, 'towers.json'));
  let at = 0;
  for (const { n, span, wide } of Object.values(all).flat()) {
    for (let j = 0; j < n; j++) {
      const point = (k) => data.readInt16LE(at + j * 8 + k) / 32767 * span;
      const half = (k) => data.readUInt16LE(at + n * 8 + j * 8 + k) / 65535 * wide;
      const off = at + n * 24 + j * 4;
      const rot = yaw(Math.atan2(-data.readInt16LE(off + 2), data.readInt16LE(off)));
      draw.box({ x: point(0), y: point(2), z: point(4), hx: half(0), hy: half(2), hz: half(4), rot }, 0, bit.skin, tag);
    }
    at += n * 36;
  }
  if (at !== data.length) throw new Error('Unrecognised tower packing in ' + id);
}

export function surfaces(draw, index, id, look, at) {
  const layers = ['green', 'cloth', 'awnings', 'goods', 'rock', 'wet'];
  const known = new Set();
  const tri = (s, name) => {
    if (!s || known.has(s)) return;
    known.add(s);
    if (s.triangles) {
      const painted = index.group({ id, layer: name }), plain = index.group({ id, layer: name, flat: true });
      const g = s.build(), p = g.attributes.position, surf = g.attributes.aSurf;
      const world = (i) => [p.getX(i) + at[0], p.getY(i) + at[1], p.getZ(i) + at[2]];
      for (let i = 0; i < g.index.count; i += 3) {
        const j = g.index.getX(i), flat = surf && surf.getX(j) * (surf.normalized ? 255 : 1) > 254 && surf.getZ(j) < .2;
        draw.triangle(world(j), world(g.index.getX(i + 1)), world(g.index.getX(i + 2)), bit.skin, flat ? plain : painted);
      }
      g.dispose();
    }
    for (const field of ['panes', 'boards', 'bills']) if (s[field]?.length) {
      const tag = index.group({ id, layer: field });
      for (const q of s[field]) {
        const a = add(q.at, at), b = add(a, q.right, q.wide), c = add(b, q.up, q.tall), d = add(a, q.up, q.tall);
        draw.triangle(a, b, c, bit.skin, tag); draw.triangle(a, c, d, bit.skin, tag);
      }
    }
  };
  for (const [name, shape] of Object.entries(look.shapes ?? {})) tri(shape, name);
  for (const name of layers) tri(look[name], name);
}

function shores(world, water) {
  const { bins, width, plane } = world;
  for (const { top, low, i, k } of water.sheets) {
    for (let j = low; j < top && j < width; j++) bins[plane * j + width * k + i] |= bit.water;
  }
  for (const { top, i, k } of water.sheets) {
    const m = plane * Math.floor(top - .001) + width * k + i;
    for (const v of [i && -1, i < width - 1 && 1, k && -width, k < width - 1 && width]) {
      if (!v || bins[m + v] & bit.water) continue;
      bins[m] |= bit.shore; bins[m + v] |= bit.shore;
    }
  }
}

export async function scene(city, world, draw, index, collision, { phone = false } = {}) {
  const { root, load, cards } = city;
  const [{ undress }, { builtCity, waterOf }, { hollowed, ROOMS }, { withRooms, spread, inside, EVERY }, { gather },
    { bodyOf, hollows }, { sortCity, kindAt, OWNERS }, { beforeDoors }, room, { hookOf, allHooks }, { places }, { M }] =
    await Promise.all(['src/zone/city/undress.ts', 'src/page/city-file.ts', 'src/zone/city/cuts-now.ts', 'src/zone/city/district.ts',
      'src/zone/gather.ts', 'src/zone/city/bodies.ts', 'src/page/kinds.ts', 'src/zone/city/before-doors.ts',
      'src/zone/rooms/card.ts', 'src/zone/hooks.ts', 'src/zone/city/climb.ts', 'src/metrics.ts'].map(load));
  const trim = cards.flatMap((c) => [...(c.covers ?? []), ...(c.gone ?? [])]);
  const { width, half, bins, plane } = world;
  const film = json(join(root, 'pages/city/now.json'));
  const packed = JSON.parse(gunzipSync(readFileSync(join(root, '.vite/films', basename(film.file)))));
  undress(packed);
  const built = builtCity(packed, json(join(root, 'pages/city/places.json')));
  const report = {
    tier: phone ? 'touch geometry' : 'desktop geometry', dropped: built.dropped, covered: 0, hollow: 0,
    rockRooms: packed.city.land.rooms?.length ?? 0, roomCuts: ROOMS.length, painted: 0,
    bodies: 0, rules: 0, veils: 0, districts: 0, failures: [], outside: [], surfaces: draw.stats, lanes: [],
    capsule: { radius: M.bodyRadius, half: M.bodyHalfHeight, skin: M.bodySkin },
  };
  const records = { doors: [], actors: [], lights: [], hooks: [], climbs: [], cuts: ROOMS };
  const mark = (id, at, mask) => {
    if (!at.every(Number.isFinite)) throw new Error('Bad position in ' + id);
    if (world.mark(at, mask) < 0) report.outside.push({ id, at });
  };
  const solid = (b, title, mask = 0, tag = 0) => {
    const real = !b.edge && !b.hollow;
    if (real) { collision?.put(b, title); report.bodies++; }
    else if (b.edge) report.rules++; else report.hollow++;
    draw.box(b, real ? bit.solid : 0, mask | (real ? bit.hull : bit.changes), tag);
  };
  const rock = index.group({ id: 'city', layer: 'terrain' });
  for (let k = 0; k < width; k++) for (let i = 0; i < width; i++) {
    const top = Math.min(width, Math.floor(built.land.height(i + .5 - half, k + .5 - half) + .5));
    for (let j = 0; j < top; j++) bins[plane * j + width * k + i] |= bit.solid;
  }
  for (const r of packed.city.land.rooms ?? []) {
    const [x, y, z] = r.c, [hx, hy, hz] = r.half;
    draw.box({ x, y, z, hx, hy, hz, rot: yaw((r.yaw ?? 0) * RAD) }, bit.room, 0, 0, bit.solid);
  }
  built.land.mesh(([a, b, c]) => draw.triangle(a, b, c, bit.skin | bit.hull, rock));
  // Cut the same openings as the all-rooms nav bake. Preserve the cut footprint for the
  // closed inspection. Re-add the actual colliders of everything left in the opening.
  for (const cut of ROOMS) draw.box(cut.box, bit.room | bit.changes, bit.changes);
  const sorted = sortCity(packed.drawn, built.geo.solids);
  for (const b of hollowed(hollows(built.geo.solids))) {
    const area = spread(b.was ?? b);
    const hidden = !b.near && trim.some((k) => inside(area, k));
    if (hidden) report.covered++;
    const layer = b.nth === undefined ? 'cut' : kindAt(sorted, b.nth);
    const tag = hidden ? 0 : index.group({ id: 'city', layer, trade: OWNERS[layer], paint: b.paint?.as });
    solid(b, 'city/' + layer, hidden ? 0 : bit.skin, tag);
    if (!hidden) report.painted++;
  }
  const bodyDir = join(root, 'src/zone/city/bodies', city.city);
  if (existsSync(bodyDir)) for (const file of readdirSync(bodyDir).sort()) if (file.endsWith('.json')) {
    for (const b of hollowed(json(join(bodyDir, file)).map(bodyOf))) solid(b, file.slice(0, -5) + '/body');
  }
  const first = EVERY.filter((c) => c.open).map((c) => c.id);
  console.log('Static city, including rock and cuts', index.count(), 'triangles,', report.bodies, 'solids');
  const loadOwn = (id, suffix) => existsSync(disk(root, id, suffix + '.ts')) ? load('src/districts/' + id + '/' + suffix + '.ts') : {};
  const irons = json(join(root, 'src/zone/city/hooks', city.city + '.json'));
  const own = [], cityHooks = irons.map(hookOf).map((h) => ({ ...h, id: 'city/' + h.id }));
  const light = (id, at, l) => {
    mark(id, at, bit.light);
    records.lights.push({ id, at, colour: l.colour, power: l.power, hours: l.hours });
  };
  const actor = (id, path, person) => {
    if (!path.length) throw new Error('Empty patrol ' + id);
    const timed = person.hours || person.beaten || path.length > 1, mask = bit.person | (timed ? bit.changes : 0);
    for (let i = 0; i < path.length; i++) {
      mark(id, path[i], mask);
      if (i) markLine(world, path[i - 1], path[i], mask);
    }
    records.actors.push({ id, path, hours: person.hours, beaten: person.beaten, role: person.does, speed: person.speed });
  };
  const guard = async (id, label, f) => {
    try { await f(); } catch (error) { report.failures.push({ id, label, reason: error.message }); }
  };
  for (const { id, climb } of cards) {
    await guard(id, 'floors', async () => {
      const mod = await loadOwn(id, 'floors');
      if (mod.floors) for (const b of hollowed(mod.floors())) solid(b, id + '/floor');
      if (mod.lanes?.length) report.lanes.push({ id, lanes: mod.lanes });
    });
    await guard(id, 'shapes', async () => {
      const mod = await loadOwn(id, 'shapes');
      if (!mod.shapes) return;
      const s = withRooms(beforeDoors(mod.shapes({ phone }), ROOMS, id), ROOMS.filter((r) => r.group === id));
      const origin = s.at ? xyz(s.at) : ZERO;
      surfaces(draw, index, id, s.look, origin);
      if (first.includes(id)) for (const b of s.ground.solids) solid(from(b, origin), id + '/shape');
      for (const b of s.look.lens ?? []) {
        const q = from(b, origin); if (!q.rot && q.yaw) q.rot = yaw(q.yaw);
        draw.box(q, 0, bit.changes); collision?.put(q, id + '/lens', true); report.veils++;
      }
      for (const q of s.lamps ?? []) light(id, add(vector(q.at), origin), q);
      report.districts++;
    });
    await guard(id, 'towers', async () => {
      if (existsSync(disk(root, id, 'towers.bin'))) towers(root, id, draw, index.group({ id, layer: 'tower' }));
    });
    await guard(id, 'people', async () => {
      const { people: p } = await loadOwn(id, 'people');
      if (!p) return;
      const more = p.crowd ? gather(p, p.crowd) : { stands: [], rounds: [] };
      for (const a of [...p.stands, ...more.stands]) actor(id, [xyz(a.at)], a);
      for (const a of [...p.rounds, ...more.rounds]) actor(id, a.along.map(xyz), a);
    });
    await guard(id, 'doors', async () => {
      const { indoors = [] } = await loadOwn(id, 'indoors');
      for (const c of indoors) {
        const key = id + '/' + c.id;
        draw.box(room.hull(c), bit.room, bit.room | bit.changes);
        const street = xyz(room.goesOut(c).at), inner = xyz(room.comesIn(c).at);
        markLine(world, street, inner, bit.portal | bit.changes);
        records.doors.push({ id: key, street, inner, frame: c.door.at, actions: c.does.map((a) => a.id) });
        for (const q of c.lives ?? []) actor(key, [xyz(room.placeIn(c, ...q.at))], q);
        for (const q of c.lamps) light(key, xyz(room.placeIn(c, q.at[0], q.at[2], q.at[1])), q);
      }
    });
    await guard(id, 'hooks', async () => {
      const { hooks = [], without = [] } = await loadOwn(id, 'hooks');
      own.push([id, { hooks, without }]);
      if (climb) {
        const points = [climb.from, ...places(climb, [...hooks, ...cityHooks])];
        if (points.some((p) => !p)) throw new Error('Missing iron on ' + climb.name);
        for (let j = 1; j < points.length; j++) markLine(world, points[j - 1], points[j], bit.travel);
        records.climbs.push({ id, name: climb.name, points, steps: climb.steps });
      }
    });
    if (report.districts && report.districts % 30 === 0)
      console.log('Districts', report.districts, 'faces', index.count(), 'index entries', index.entries());
  }
  const active = allHooks(irons, own), after = allHooks(irons, own, () => true);
  const early = new Set(active.map((h) => h.id)), late = new Set(after.map((h) => h.id));
  for (const h of [...active, ...after.filter((h) => !early.has(h.id))]) {
    const ring = xyz(h), land = xyz(h.land);
    markLine(world, ring, land, bit.travel | (early.has(h.id) === late.has(h.id) ? 0 : bit.changes));
    records.hooks.push({ id: h.id, ring, land, before: early.has(h.id), after: late.has(h.id) });
  }
  const wet = await waters(waterOf(packed), load, (i, j, k) => !!(bins[j * plane + k * width + i] & bit.solid), width, half);
  shores(world, wet);
  report.waters = wet.many; report.waterColumns = wet.sheets.length;
  for (const [k, a] of Object.entries(records)) report[k] = a.length;
  return { report, records, M };
}
