// Count the land assignment, actual street bounds, open volume and described routes separately.
// Every run reads the current game and refreshes geometry. The outputs stay out of the client.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { withCity, landmarks } from './input.mjs';
import { mapFloors, reach } from './paths.mjs';
import { field, bit, classify } from './volume.mjs';
import { raster } from './geometry.mjs';
import { scene } from './scene.mjs';
import { inventory, layers, volumes } from './layers.mjs';
import { bodySpace, channels } from './body-space.mjs';

const inBounds = ([x, y, z]) => x >= -250 && x < 250 && y >= 0 && y < 500 && z >= -250 && z < 250;
function find(boxes, [x, y, z], strict = true) {
  for (const { min: l, max: h, key } of boxes) {
    if (x < l.x || y < l.y || z < l.z) continue;
    if (strict ? x < h.x && y < h.y && z < h.z : x <= h.x && y <= h.y && z <= h.z) return key;
  }
  return '';
}
export function boundaries({ cards, banks }) {
  const keys = Object.keys(banks);
  const boxes = Object.entries(banks).flatMap(([key, bb]) => bb.map(b => ({ ...b, key })));
  const streets = cards.filter(c => keys.includes(c.partOf ?? c.id))
    .flatMap(c => (c.walk ?? [c.box]).map(s => ({ ...s, key: c.id, main: !c.partOf })));
  const primary = streets.filter(o => o.main), groups = new Map();
  function nearby(p) {
    const x = Math.floor(p[0] / 20), y = Math.floor(p[1] / 20), z = Math.floor(p[2] / 20);
    const key = x * 4000 + y * 50 + z;
    if (!groups.has(key)) groups.set(key, streets.filter(({ min: l, max: h }) =>
      l.x < (x + 1) * 20 && l.y < (y + 1) * 20 && l.z < (z + 1) * 20 &&
      h.x >= x * 20 && h.y >= y * 20 && h.z >= z * 20));
    return groups.get(key);
  }
  return {
    boxes, streets,
    territory: p => find(boxes, p),
    street: p => find(nearby(p), p, false),
    parent: p => find(primary, p, false),
  };
}

export function routes(graph, marks, { hooks, climbs }, bounds, world) {
  const { points, snap } = graph;
  const land = hooks.filter(h => h.before).map(h => h.land), ledges = climbs.flatMap(c => c.points);
  const pins = marks.map(t => snap(t.p));
  const more = [...land, ...ledges].map(([x, y, z]) => snap({ x, y, z }));
  const byFoot = reach(graph, pins), linked = reach(graph, [...pins, ...more]);
  const back = reach({ points, from: graph.to, outgoing: graph.incoming }, pins);
  const totals = {}, byDistrict = {}, feet = new Uint8Array(world.bins.length), gaps = [];
  const over = (p, ...names) => {
    const bank = bounds.territory(p), card = bounds.street(p), main = bounds.parent(p), inside = inBounds(p);
    for (const name of names) {
      if (!name) continue;
      const v = totals[name] ??= { n: 0, inside: 0, territory: 0, main: 0, card: 0, both: 0 };
      v.n++;
      if (!inside) continue;
      v.inside++;
      if (bank) v.territory++;
      if (main) v.main++;
      if (card) v.card++;
      if (bank && card) v.both++;
    }
    if (!inside || !names.includes('union')) return;
    const [x, y, z] = p, i = world.at(x, y + .05, z);
    if (i >= 0) feet[i] |= names.includes('foot') ? 1 : 2;
    if (!bank || !card) gaps.push([x, y, z, bank, card]);
    const t = byDistrict[bank || 'none'] ??= { n: 0, part: 0, foot: 0, main: 0 };
    t.n++;
    if (card) t.part++;
    if (main) t.main++;
    if (names.includes('foot')) t.foot++;
  };
  for (const h of hooks) over(h.land, h.before && 'hook', h.after && 'post');
  for (const p of ledges) over(p, 'climb');
  for (const { p } of marks) over([p.x, p.y, p.z], 'spot');
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    let step = false;
    if (byFoot[i]) for (let k = graph.from[i]; k < graph.from[i + 1]; k++) {
      if (Math.abs(points[graph.outgoing[k]][1] - p[1]) > .12) { step = true; break; }
    }
    over(p, 'nav', linked[i] && 'union', byFoot[i] && 'foot', byFoot[i] && back[i] && 'return', step && 'step');
  }
  return { feet, gaps, linked, byFoot, back, floors: { totals, byDistrict, missed: {
    pins: pins.filter(i => i < 0).length, hooks: more.slice(0, land.length).filter(i => i < 0).length,
    climbs: more.slice(land.length).filter(i => i < 0).length,
  } } };
}

const blank = () => ({ m3: 0, open: 0, closed: 0, solid: 0, room: 0, blocked: 0, isolated: 0, connected: 0, downhill: 0 });
export function share(world, bounds, occupied, walk, glide) {
  const { bins, width: w, half, plane } = world, street = new Uint8Array(bins.length);
  const byDistrict = {}, totals = { all: blank(), district: blank(), primary: blank(), street: blank(), inStreet: blank() };
  function add(t, n, i) {
    t.m3 += n;
    const f = bins[i];
    if (f & bit.air) t.open += n;
    if (f & bit.pocket) t.closed += n;
    if (f & bit.solid) t.solid += n;
    if (f & bit.room) t.room += n;
    if (occupied[i]) t.blocked += n;
    else if (!walk[i]) t.isolated += n;
    else t.connected += n;
    if (glide[i]) t.downhill += n;
  }
  // Overlaps are common at a door. Count a centre in at most one street.
  const start = (v, d = 0) => Math.max(0, Math.min(w, Math.ceil(v + d - .5)));
  for (const { min: l, max: h, main } of bounds.streets) {
    const mask = main ? 3 : 1;
    for (let y = start(l.y); y < start(h.y); y++) for (let z = start(l.z, half); z < start(h.z, half); z++) {
      const base = plane * y + w * z;
      for (let i = base + start(l.x, half), end = base + start(h.x, half); i < end; i++) street[i] |= mask;
    }
  }
  for (let i = 0; i < bins.length; i++) {
    add(totals.all, 1, i);
    if (street[i]) add(totals.street, 1, i);
    if (street[i] & 2) add(totals.primary, 1, i);
  }
  // The 24 jurisdictions are disjoint by construction. Apportion a bin
  // cut by a half-metre boundary to each side by its exact overlap.
  for (const { key, min: l, max: h } of bounds.boxes) {
    const t = byDistrict[key] ??= blank();
    for (let y = Math.floor(l.y); y < h.y; y++) for (let z = Math.floor(l.z); z < h.z; z++) {
      const base = plane * y + w * (z + half) + half;
      const r = (Math.min(y + 1, h.y) - Math.max(l.y, y)) * (Math.min(z + 1, h.z) - Math.max(l.z, z));
      for (let x = Math.floor(l.x); x < h.x; x++) {
        const n = r * (Math.min(x + 1, h.x) - Math.max(l.x, x)), i = base + x;
        add(t, n, i); add(totals.district, n, i);
        if (street[i]) add(totals.inStreet, n, i);
      }
    }
  }
  return { byDistrict, totals };
}

export async function measure(city, out) {
  const { M } = await city.load('src/metrics.ts');
  const world = field(), body = bodySpace(world, M), bounds = boundaries(city);
  // The triangle ledger is separate and far larger. Reuse this exact
  // geometry/door assembly, while skipping non-colliding skin and pictures.
  const r = raster(world);
  const draw = { stats: r.stats, triangle() {}, box(b, fill, cover, tag, erase) {
    if (fill || erase) r.box(b, fill, 0, 0, erase);
  } };
  const { report, records } = await scene(city, world, draw, { count: () => 0, entries: () => 0, group: () => 0 }, body);
  if (report.failures.length || report.dropped.length) throw new Error(JSON.stringify([report.failures, report.dropped]));
  classify(world);
  const { marks } = await landmarks(city);
  const graph = mapFloors(city.nav);
  const { feet, gaps, floors, linked, byFoot, back } = routes(graph, marks, records, bounds, world);
  const levels = layers(graph, bounds, linked, byFoot, back);
  writeFileSync(join(out, 'gaps.json'), JSON.stringify(gaps));
  const { walk, glide, seeds, missed } = channels(world.width, body.blocked, feet, M);
  const volume = share(world, bounds, body.blocked, walk, glide);
  const sha = file => createHash('sha256').update(readFileSync(join(city.root, file))).digest('hex');
  const summary = { city: city.city, ways: sha('src/zone/city/ways/' + city.city + '.ways'),
    ground: sha('src/districts/ground.ts'), cards: city.cards.length, bodies: report.bodies, seeds, missed, floors, volume };
  inventory(out, summary, volumes(world, bounds, walk, glide), bounds, levels);
  writeFileSync(join(out, 'coverage.json'), JSON.stringify(summary, null, 2) + '\n');
  console.log(JSON.stringify([floors.totals.union, volume.totals.all, volume.totals.district]));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw new Error('Usage: node tools/survey/v3/coverage.mjs <scratch>');
  const out = resolve(process.argv[2]);
  mkdirSync(out, { recursive: true });
  await withCity(out, city => measure(city, out));
}
