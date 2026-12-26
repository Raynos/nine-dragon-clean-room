// The list of every cube: the city is 500 m each way, 25 x 25 x 25 cubes of 20 m, and for each it says what one sees there and which code draws it, sorted
// into what is real (scanned surfaces, leaves, cloth, goods) and what only stands in for it (painted boxes, painted windows, pictures of rooms).
//
//   nice -n 15 node tools/survey/survey.mjs <folder for what it writes> [--sorter <kinds.ts>] [--fronts <plain.ts> <fronts.bin>] [--lane <name>=<tree>]... [--shut <unmet.json>]
//
// It writes cubes.json (all of it), totals.json (the sums) and index.html (floor plans, one for each 20 m of height). No browser, no build: it asks the game's own data
// and runs the districts' own shapes.ts, as the worker does. What a look.ts adds in the page (things, movers) it doesn't know, and neither what a picture looks like:
// "real" here only means that real parts draw it. How sure each number is stands in totals.json under `trust`.
//
// `--sorter`: the file that names every painted box, bar and measured piece (kinds.ts: OWNERS, KINDS, sortDrawn, kindOfPiece). Without it they go by their surface alone.
// `--fronts`: the list of house fronts and what each bay is to become (shop, home, shutter, door), counted for each cube.
// `--lane`: a lane's own copy of the tree. What it has signed for (painters.mjs) is shown as "would be" and never counts: only what stands in this tree does.
//
// `--shut`: parts of one colour that lie shut in, with nothing but a wall less than 2 m before them: nobody sees them, on foot or flying, and they don't count. Nor does what lies under water (water.mjs).
//
// "Real by data" is not done. Done is only what somebody else than its builder has seen in a picture and passed: pass.mjs writes that down (seen.json), and it is worth nothing any more
// as soon as something else draws the cube. ways-1-6.tsv and .json are the work list for the ways of missions 1 to 6 (work.mjs).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { createServer } from 'vite';
import { page } from './page.mjs';
import { stations } from './missions.mjs';
import { painters, together } from './painters.mjs';
import { waters } from './water.mjs';
import { worklist } from './work.mjs';
import { baysOf, reckons } from './would.mjs';

const ROOT = resolve(import.meta.dirname, '../..'), args = process.argv.slice(2), said = args.indexOf('--sorter'), OUT = args[0] && !args[0].startsWith('--') ? resolve(args[0]) : null;
if (!OUT) { console.error('Say where to write: node tools/survey/survey.mjs <folder>'); process.exit(2); }
const listed = args.indexOf('--fronts'), shutBy = args.indexOf('--shut'), trees = args.filter((_, i) => args[i - 1] === '--lane').map((a) => ({ name: a.slice(0, a.indexOf('=')), root: resolve(a.slice(a.indexOf('=') + 1)) }));
const begun = Date.now(), told = (s) => console.log(`${((Date.now() - begun) / 1000).toFixed(0).padStart(4)} s  ${s}`);

const N = 25, EACH = 20, HALF = 250, V = 500;
/** what counts: m2 under which a cube is empty air; parts of what is seen from where on it is real, and under which it is a stand-in; m to somebody or a lamp; m2 of pictures of rooms that keep a cube from being real; m of room before a part under which it is shut in; what a look on foot weighs beside one from the air */
const RULE = { least: 2, real: 0.85, half: 0.15, people: 40, lamp: 25, pictures: 2, floor: 4, bare: 3, shut: 2, onFoot: .5 };

/** The kinds: what it is called, whether it only stands in, and the file that draws it */
const LOOK = 'pages/city/look.ts', KINDS = {
  'painted homes': [0, 'pages/city/facade.ts'], 'painted back wall': [0, 'pages/city/facade.ts'], 'painted office glass': [0, LOOK], 'painted shop front': [0, 'pages/city/fronts.ts'],
  'bare concrete': [0, LOOK], 'bare paving': [0, LOOK], 'bare tin': [0, LOOK], 'bare stone': [0, LOOK], 'bare wood': [0, LOOK], 'painted roof': [0, LOOK], 'painted sign': [0, LOOK], 'one-colour cloth': [0, LOOK], 'one-colour counter': [0, LOOK],
  'lamp strip': [0, LOOK], 'thin bars': [0, LOOK], 'painted rock': [0, LOOK], 'baked towers': [0, 'src/look/towers/paint.ts'], 'picture of a room': [0, 'src/look/parts/panes.ts'], 'picture of a shop': [0, 'src/look/parts/panes.ts'], 'one-colour part': [0, 'the district\'s shapes.ts, paint `plain`'],
  water: [1, 'src/page/water.ts, the districts\' own'],
  'scanned parts': [1, 'src/look/parts, src/look/kit'], 'leaves': [1, 'src/look/green'], 'cloth and washing': [1, 'src/look/green/washing.ts'], 'awnings': [1, 'src/look/kit/block.ts'], 'goods': [1, 'src/look/green/goods.ts'], 'scanned rock': [1, 'src/look/green/cliff.ts'], 'wet floor': [1, 'src/look/street'], 'signs': [1, 'src/look/signs.ts'],
};
/** whose work it is to replace it: the lanes' own names, for the kinds that the sorter doesn't know */
const LANE = { 'painted homes': 'fronts', 'painted back wall': 'fronts', 'painted roof': 'fronts', 'painted office glass': 'fronts', 'painted shop front': 'rooms', 'baked towers': 'fronts', 'picture of a room': 'fronts', 'picture of a shop': 'rooms', 'painted rock': 'surfaces', 'one-colour part': 'districts' };
const names = Object.keys(KINDS), kindOf = (name) => { const i = names.indexOf(name); if (i >= 0) return i; KINDS[name] = [0, LOOK]; names.push(name); return names.length - 1; };
const SURFACE = { 0: 'bare concrete', 2: 'bare paving', 3: 'bare tin', 22: 'bare tin', 4: 'painted sign', 5: 'bare stone', 6: 'painted roof', 9: 'painted office glass', 11: 'bare wood', 13: 'lamp strip', 14: 'one-colour cloth' };

// ---------------------------------------------------------------- the game's own data
const { city } = JSON.parse(readFileSync(join(ROOT, 'pages/city/now.json'), 'utf8')), films = join(ROOT, '.vite/films'), film = readdirSync(films).find((f) => f.startsWith(`${city}-`) && f.endsWith('.city.gz')); if (!film) { console.error(`The city's file ${city} isn't in .vite/films`); process.exit(2); }
const server = await createServer({ configFile: false, root: ROOT, logLevel: 'error', cacheDir: join(OUT, '.vite'), optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } }), load = (path) => server.ssrLoadModule(join(ROOT, path));
const [{ undress }, { CARDS, inside, spread }, { Ways }, { TileNav }, { builtCity }, { gather }] = await Promise.all(['src/zone/city/undress.ts', 'src/zone/city/district.ts', 'src/ways/bundle.ts', 'src/ways/nav.ts', 'src/page/city-file.ts', 'src/zone/gather.ts'].map(load)), { waterOf } = await load('src/page/city-file.ts');
const packed = JSON.parse(gunzipSync(readFileSync(join(films, film))).toString()); undress(packed);
const sorter = said >= 0 ? await server.ssrLoadModule(resolve(args[said + 1])) : null, sorted = sorter?.sortDrawn(packed.drawn), called = (k) => { const name = `city: ${k}`; if (!KINDS[name]) { kindOf(name); LANE[name] = sorter.OWNERS[k] ?? (k === 'girder' ? 'surfaces' : 'nobody'); } return name; };
const { land } = builtCity(packed, JSON.parse(readFileSync(join(ROOT, 'pages/city/places.json'), 'utf8')));
const districts = CARDS.filter((c) => c.box && c.id !== 'skyline'), covers = districts.flatMap((c) => c.covers ?? []);
told(`the city's file: ${packed.city.pieces.length} pieces, ${packed.drawn.rows.length} painted boxes, ${packed.drawn.bars.length} bars; ${districts.length} districts`);

// ---------------------------------------------------------------- the cubes
const cubes = new Map(), key = (x, y, z) => { const i = Math.floor((x + HALF) / EACH), j = Math.floor(y / EACH), k = Math.floor((z + HALF) / EACH); return i < 0 || j < 0 || k < 0 || i >= N || j >= N || k >= N ? -1 : (j * N + k) * N + i; };
const cube = (k) => { let c = cubes.get(k); if (!c) cubes.set(k, c = { seen: new Map(), skin: new Map(), solid: 0, air: 0, floor: 0, bare: 0, water: 0, count: new Map(), by: new Map(), lamps: 0, facets: [] }); return c; };
/** `as`: the number of its paint in the plain city (src/page/pieces.ts, paintOf) */
const adds = (k, kind, area, as) => { if (k < 0) return; const { seen, skin } = cube(k); seen.set(kind, (seen.get(kind) ?? 0) + area); if (as === undefined) return; const of = skin.get(kind) ?? skin.set(kind, new Map()).get(kind); of.set(as, (of.get(as) ?? 0) + area); };
const counts = (k, kind) => { if (k < 0) return; const { count } = cube(k); count.set(kind, (count.get(kind) ?? 0) + 1); };

// a grid of 1 m: what is solid, what a district draws, where one can be, and what stands about on a floor
const SOLID = 1, CLAD = 2, AIR = 4, THING = 8, WET = 16, grid = new Uint8Array(V * V * V), cell = (x, y, z) => { const i = Math.floor(x + HALF), j = Math.floor(y), k = Math.floor(z + HALF); return i < 0 || j < 0 || k < 0 || i >= V || j >= V || k >= V ? -1 : (j * V + k) * V + i; };
/** what one meets there, by its kind + 1. Bars and lamp strips don't count: one looks through between them */
const faced = new Uint8Array(V * V * V), wears = (x, y, z, kind, area) => { if (area < .2) return; const c = cell(x, y, z); if (c >= 0) faced[c] = kind + 1; };
const marks = (x, y, z, bit) => { const c = cell(x, y, z); if (c >= 0) grid[c] |= bit; };
const is = (x, y, z, bit) => { const c = cell(x, y, z); return c >= 0 && (grid[c] & bit) !== 0; };
const box = (x, y, z, l, h, w, yaw) => { const a = yaw * Math.PI / 180; return { x, y, z, hx: l / 2, hy: h / 2, hz: w / 2, yaw: a, c: Math.cos(a), s: Math.sin(a) }; };
const at = (b, u, v, w) => [b.x + u * b.c + w * b.s, b.y + v, b.z - u * b.s + w * b.c];
function fills(b, bit) {
  const hx = Math.max(b.hx, .5), hy = Math.max(b.hy, .5), hz = Math.max(b.hz, .5), rx = Math.abs(hx * b.c) + Math.abs(hz * b.s), rz = Math.abs(hx * b.s) + Math.abs(hz * b.c), lo = (v) => Math.max(0, Math.floor(v)), hi = (v) => Math.min(V - 1, Math.floor(v));
  for (let j = lo(b.y - hy); j <= hi(b.y + hy); j++) { if (Math.abs(j + .5 - b.y) > hy) continue;
    for (let k = lo(b.z - rz + HALF); k <= hi(b.z + rz + HALF); k++) for (let i = lo(b.x - rx + HALF); i <= hi(b.x + rx + HALF); i++) { const dx = i + .5 - HALF - b.x, dz = k + .5 - HALF - b.z; if (Math.abs(dx * b.c - dz * b.s) <= hx && Math.abs(dx * b.s + dz * b.c) <= hz) grid[(j * V + k) * V + i] |= bit; } }
}

// ---------------------------------------------------------------- 1. the plain city's bodies, without what a district covers
const hidden = (b) => covers.some((k) => inside(spread(b), k)), isBack = (h, l, w) => h > 5 && (Math.max(l, w) > 7 || (Math.max(l, w) > 5 && Math.min(l, w) < 1.5)), boxes = [];
for (const p of packed.city.pieces) {
  const [x, y, z] = p.c, [l, h, w] = p.size, b = box(x, y, z, l, h, w, p.yaw); if (hidden(b)) continue; const s = p.look?.surface ?? 0;
  const side = p.shape === 'homes' && s === 1 ? 'painted homes' : s === 0 && p.shape === 'box' && isBack(h, l, w) ? 'painted back wall' : p.shape === 'homes' ? 'painted homes' : p.shape === 'bar' ? 'thin bars' : SURFACE[s] ?? 'bare concrete';
  if (sorter) { const as = side === 'painted homes' ? 64 : side === 'painted back wall' ? 80 : 16 + s, own = called(sorter.kindOfPiece({ hx: b.hx, hy: b.hy, hz: b.hz, paint: { as }, tone: p.kind === 'slab' ? 'floor' : 'wall' })); boxes.push({ b, as, side: own, top: as >= 64 ? 'painted roof' : own }); }
  else boxes.push({ b, side, top: side === 'painted homes' || side === 'painted back wall' ? 'painted roof' : side, p: p.id }); if (p.shape === 'box' || p.shape === 'homes') fills(b, SOLID);
}
const height = land?.height?.bind(land), rooms = packed.city.land.rooms ?? [];
if (height) for (let k = 0; k < V; k++) for (let i = 0; i < V; i++) { const top = Math.min(V, Math.floor(height(i + .5 - HALF, k + .5 - HALF))); for (let j = 0; j < top; j++) grid[(j * V + k) * V + i] |= SOLID; }
for (const r of rooms) { const b = box(...r.c, r.half[0] * 2, r.half[1] * 2, r.half[2] * 2, r.yaw ?? 0), rx = Math.abs(b.hx * b.c) + Math.abs(b.hz * b.s), rz = Math.abs(b.hx * b.s) + Math.abs(b.hz * b.c); // (rooms are cut out of the rock: what stands in them is put back below)
  for (let y = b.y - b.hy + .5; y < b.y + b.hy; y++) for (let x = b.x - rx; x <= b.x + rx; x++) for (let z = b.z - rz; z <= b.z + rz; z++) { const dx = x - b.x, dz = z - b.z, c = cell(x, y, z); if (c >= 0 && Math.abs(dx * b.c - dz * b.s) <= b.hx && Math.abs(dx * b.s + dz * b.c) <= b.hz) grid[c] &= ~SOLID; } }
if (rooms.length) for (const { b, side } of boxes) if (side !== 'thin bars' && rooms.some((r) => Math.hypot(r.c[0] - b.x, r.c[2] - b.z) < Math.hypot(r.half[0], r.half[2]) + Math.hypot(b.hx, b.hz))) fills(b, SOLID);
// (no air under water: what is asked for its light there has none)
const water = await waters(waterOf(packed), load, (i, j, k) => (grid[(j * V + k) * V + i] & SOLID) !== 0, V, HALF), struck = { water: {}, shut: 0 }, sinks = (name, area) => { struck.water[name] = (struck.water[name] ?? 0) + area; };
for (const { top, low, i, k } of water.sheets) for (let j = low; j + 1 <= top + .3; j++) grid[(j * V + k) * V + i] |= WET;
told(`${boxes.length} pieces stand; ${rooms.length} rooms in the rock; ${water.many} waters, ${water.sheets.length} m2`);

/** parts of one colour that lie shut in: by the number each has when the districts are drawn in order. `mid` must be where it says, or the list is of another day and the part counts */
const shutIn = new Map((shutBy >= 0 ? JSON.parse(readFileSync(resolve(args[shutBy + 1]), 'utf8')) : []).filter((q) => q.free < RULE.shut).map((q) => [q.nr, q])), runs = new Map(); let stale = 0, partNo = 0, numbering = shutIn.size > 0;
if (numbering) { const P = (await load('src/look/parts/shape.ts')).Shape.prototype; let deep = 0; for (const how of ['box', 'quad', 'sweep']) { const was = P[how]; P[how] = function (...a) {
  if (deep || !numbering || (how === 'quad' ? a[4] : a[2])?.scan !== 'plain') { deep++; try { return was.apply(this, a); } finally { deep--; } }
  const from = this.points; deep++; try { return was.apply(this, a); } finally { deep--; const q = shutIn.get(partNo++); if (q) (runs.get(this) ?? runs.set(this, []).get(this)).push({ from, to: this.points, q }); }
}; } }

// ---------------------------------------------------------------- 2. the districts' own look
const panes = [], glass = [], lamps = [], people = [], faults = [], each = {}, kindsOf = { green: 'leaves', cloth: 'cloth and washing', awnings: 'awnings', goods: 'goods', rock: 'scanned rock', wet: 'wet floor' };
function triangles(shape, zero, name, id) {
  if (!shape?.triangles) return; const g = shape.build(), p = g.attributes.position, surf = g.attributes.aSurf, tint = g.attributes.aTint, index = g.index, fixed = kindOf(kindsOf[name] ?? 'scanned parts'), plain = kindOf('one-colour part'), walls = !kindsOf[name], own = each[id], tags = new Map(); for (const { from, to, q } of runs.get(shape) ?? []) for (let i = from; i < to; i++) tags.set(i, q);
  for (let t = 0; t < index.count; t += 3) {
    const i = index.getX(t), j = index.getX(t + 1), k = index.getX(t + 2), ax = p.getX(i) + zero.x, ay = p.getY(i) + zero.y, az = p.getZ(i) + zero.z, ux = p.getX(j) + zero.x - ax, uy = p.getY(j) + zero.y - ay, uz = p.getZ(j) + zero.z - az, vx = p.getX(k) + zero.x - ax, vy = p.getY(k) + zero.y - ay, vz = p.getZ(k) + zero.z - az;
    const area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; if (!(area > 1e-5)) continue;
    // (flat colour is right for a tube, a lamp's glass or a bolt; from a hand's breadth on it is a surface without a material)
    const kind = walls && surf && surf.getX(i) * (surf.normalized ? 255 : 1) > 254 && area > .03 && surf.getZ(i) < .2 ? plain : fixed, n = Math.max(1, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz)) / 1)), big = area > 1; let many = 0; const spots = [], q = tags.get(i); if (q && !q.said) { q.said = true; q.right = q.district === id && Math.hypot(q.mid[0] - ax, q.mid[1] - ay, q.mid[2] - az) < .2; if (!q.right) stale++; } const shut = q?.right && kind === plain; if (shut) struck.shut += area;
    for (let a = 0; a < n; a++) for (let b = 0; b < n - a; b++) { const s = (a + 1 / 3) / n, r = (b + 1 / 3) / n; spots.push(ax + s * ux + r * vx, ay + s * uy + r * vy, az + s * uz + r * vz); many++; }
    for (let q = 0; q < spots.length; q += 3) { const x = spots[q], y = spots[q + 1], z = spots[q + 2], sunk = !shut && water.under(x, y, z); if (sunk) sinks(names[kind], area / many); else if (!shut) { adds(key(x, y, z), kind, area / many); if (big) wears(x, y, z, kind, 1); } marks(x, y, z, big ? CLAD : THING); if (big && y - Math.floor(y) > .1) marks(x, y, z, THING); }
    own.area += area; if (kind === plain) own.plain += area;
  }
  void tint;
}
for (const card of districts) {
  const { id } = card, own = each[id] = { name: card.name, open: !!card.open, story: !!card.story, area: 0, plain: 0, panes: 0, shops: 0, people: 0, lamps: 0 };
  if (existsSync(join(ROOT, 'src/districts', id, 'shapes.ts'))) try {
    const { look, lamps: its = [], at: zero = { x: 0, y: 0, z: 0 } } = (await load(`src/districts/${id}/shapes.ts`)).shapes({ phone: false });
    for (const [name, s] of Object.entries(look.shapes ?? {})) triangles(s, zero, name, id); for (const name of Object.keys(kindsOf)) triangles(look[name], zero, name, id);
    for (const s of Object.values(look.shapes ?? {})) {
      for (const q of s.panes ?? []) { const m = [0, 1, 2].map((i) => q.at[i] + q.right[i] * q.wide / 2 + q.up[i] * q.tall / 2), k = key(m[0] + zero.x, m[1] + zero.y, m[2] + zero.z), kind = kindOf(q.room >= 8 ? 'picture of a shop' : 'picture of a room'); adds(k, kind, q.wide * q.tall); counts(k, kind); glass.push({ k, m2: q.wide * q.tall, x: m[0] + zero.x, y0: m[1] + zero.y - Math.abs(q.up[1]) * q.tall / 2, y1: m[1] + zero.y + Math.abs(q.up[1]) * q.tall / 2, z: m[2] + zero.z, nx: q.right[1] * q.up[2] - q.right[2] * q.up[1], nz: q.right[0] * q.up[1] - q.right[1] * q.up[0] }); for (let a = .5; a <= Math.ceil(q.wide); a++) for (let b = .5; b <= Math.ceil(q.tall); b++) { const f = [0, 1, 2].map((i) => q.at[i] + q.right[i] * Math.min(a, q.wide) + q.up[i] * Math.min(b, q.tall)); panes.push([f[0] + zero.x, f[1] + zero.y, f[2] + zero.z, kind]); } if (q.room >= 8) own.shops++; else own.panes++; }
      for (const q of [...(s.boards ?? []), ...(s.bills ?? [])]) { const m = [0, 1, 2].map((i) => q.at[i] + q.right[i] * q.wide / 2 + q.up[i] * q.tall / 2), k = key(m[0] + zero.x, m[1] + zero.y, m[2] + zero.z); adds(k, kindOf('signs'), q.wide * q.tall); counts(k, kindOf('signs')); }
    }
    for (const l of its) { const [x, y, z] = Array.isArray(l.at) ? l.at : [l.at.x, l.at.y, l.at.z]; lamps.push([x + zero.x, y + zero.y, z + zero.z]); own.lamps++; }
  } catch (e) { faults.push(`${id}: its shapes did not come: ${e.message}`); }
  if (existsSync(join(ROOT, 'src/districts', id, 'towers.bin'))) towersOf(id);
  if (existsSync(join(ROOT, 'src/districts', id, 'people.ts'))) try {
    const p = (await load(`src/districts/${id}/people.ts`)).people; if (p) { const more = p.crowd ? gather(p, p.crowd) : { stands: [], rounds: [] };
      for (const s of [...p.stands, ...more.stands]) { people.push({ at: [s.at.x, s.at.y, s.at.z], hours: !!s.hours || !!s.beaten }); own.people++; }
      for (const r of [...p.rounds, ...more.rounds]) { const m = r.along[r.along.length >> 1]; people.push({ at: [m.x, m.y, m.z], along: r.along.map((v) => [v.x, v.y, v.z]), hours: !!r.hours || !!r.beaten }); own.people++; } }
  } catch (e) { faults.push(`${id}: its people did not come: ${e.message}`); }
}
/** the houses worked out beforehand (src/look/towers/mesh.ts, `lists`): 36 bytes each, list after list */
function towersOf(id) {
  const bytes = gunzipSync(readFileSync(join(ROOT, 'src/districts', id, 'towers.bin'))), list = JSON.parse(readFileSync(join(ROOT, 'src/districts', id, 'towers.json'), 'utf8')), data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength); let from = 0;
  for (const { n, span, wide } of Object.values(list).flat()) {
    const p = new Int16Array(data, from, n * 4), size = new Uint16Array(data, from + n * 8, n * 4), turn = new Int16Array(data, from + n * 24, n * 2); from += n * 36;
    for (let i = 0; i < n; i++) { const b = { x: p[i * 4] / 32767 * span, y: p[i * 4 + 1] / 32767 * span, z: p[i * 4 + 2] / 32767 * span, hx: size[i * 4] / 65535 * wide, hy: size[i * 4 + 1] / 65535 * wide, hz: size[i * 4 + 2] / 65535 * wide, c: turn[i * 2] / 32767, s: -turn[i * 2 + 1] / 32767 }; boxes.push({ b, side: 'baked towers', top: 'baked towers', baked: true }); }
  }
}
told(`the districts: ${lamps.length} lamps, ${people.length} people; ${faults.length} faults`); for (const f of faults) told(`   ${f}`);

// ---------------------------------------------------------------- 3. where one can be: air that hangs together with the sky
{
  const ring = new Int32Array(1 << 25), mask = ring.length - 1; let head = 0, tail = 0; const goes = (c) => { if (grid[c] & (SOLID | AIR | WET)) return; grid[c] |= AIR; ring[tail++ & mask] = c; if (tail - head > mask) throw new Error('the list of air is too short'); };
  for (let k = 0; k < V; k++) for (let i = 0; i < V; i++) goes(((V - 1) * V + k) * V + i);
  while (head < tail) { const c = ring[head++ & mask], i = c % V, k = ((c - i) / V) % V, j = Math.floor(c / (V * V)); if (i) goes(c - 1); if (i < V - 1) goes(c + 1); if (k) goes(c - V); if (k < V - 1) goes(c + V); if (j) goes(c - V * V); if (j < V - 1) goes(c + V * V); }
  for (let j = 0; j < V; j++) for (let k = 0; k < V; k++) for (let i = 0; i < V; i++) { const g = grid[(j * V + k) * V + i], q = (Math.floor(j / EACH) * N + Math.floor(k / EACH)) * N + Math.floor(i / EACH); if (g & SOLID) cube(q).solid++; else if (g & AIR) cube(q).air++; }
}
told('where one can be');

// ---------------------------------------------------------------- 4. what of the plain city is seen: a face counts where there is air before it, and no district's wall
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], free = (x, y, z, nx, ny, nz) => { if (Math.abs(x + nx) > HALF || Math.abs(z + nz) > HALF) return false; /* (that side is the outside of the whole cube) */ if (!is(x + nx * 1.1, y + ny * 1.1, z + nz * 1.1, AIR)) return false; return !(is(x + nx * .4, y + ny * .4, z + nz * .4, CLAD) || is(x + nx * 1.2, y + ny * 1.2, z + nz * 1.2, CLAD)); };
function faces(b, side, top, step, as) {
  const own = kindOf(side), up = kindOf(top); let any = 0;
  for (const [u, v, w] of SIDES) {
    const [p, q] = u ? [b.hz, b.hy] : v ? [b.hx, b.hz] : [b.hx, b.hy], n = Math.max(1, Math.round(p * 2 / step)), m = Math.max(1, Math.round(q * 2 / step)), area = 4 * p * q / (n * m); if (area < 1e-4) continue; const nx = u * b.c + w * b.s, nz = -u * b.s + w * b.c;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const s = ((i + .5) / n * 2 - 1) * p, t = ((j + .5) / m * 2 - 1) * q, [x, y, z] = at(b, u ? u * b.hx : s, u ? t : v ? v * b.hy : t, u ? s : v ? t : w * b.hz); if (!free(x, y, z, nx, v, nz) && !(v > 0 && water.under(x, y, z))) continue; if (water.under(x, y, z)) { sinks(names[v > 0 ? up : own], area); continue; } adds(key(x, y, z), v > 0 ? up : own, area, as); wears(x, y, z, v > 0 ? up : own, area); any += area; }
  }
  if (any > .02) counts(key(b.x, b.y, b.z), own);
}
for (const { b, side, top, as } of boxes) faces(b, side, top, 2, as);
const { rows, bars } = packed.drawn, uses = { sort: 0, own: 0 };
rows.forEach((r, i) => {
  const [x, y, z, l, h, w, yaw, , s] = r, b = box(x, y, z, l, h, w, yaw), given = sorter ? called(sorter.KINDS[sorted.kind[i]]) : null; if (given) uses.sort++; else uses.own++;
  const side = given ?? (s === 1 ? 'painted homes' : s === 8 ? (h > 1.6 ? 'painted shop front' : 'one-colour counter') : s === 0 && isBack(h, l, w) ? 'painted back wall' : SURFACE[s] ?? 'bare concrete'); if (s === 13) lamps.push([x, y, z]);
  faces(b, side, ['city: house', 'city: back wall'].includes(given) ? 'painted roof' : given ?? (side === 'painted homes' || side === 'painted back wall' ? 'painted roof' : side), 1, s === 1 ? 64 : s === 0 && isBack(h, l, w) ? 80 : 16 + s); if (h > .2 && h < 3 && Math.max(l, w) < 5) for (let v = -h / 2 + .1; v <= h / 2; v += 1) marks(x, y + v, z, THING);
});
bars.forEach((r, i) => { const [x0, y0, z0, x1, y1, z1, thick, , s] = r, long = Math.hypot(x1 - x0, y1 - y0, z1 - z0), n = Math.max(1, Math.round(long / 2)), kind = kindOf(sorter ? called(sorter.KINDS[sorted.kind[sorted.rows + i]]) : (s === 13 ? 'lamp strip' : 'thin bars')); if (s === 13) lamps.push([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]); let seen = false;
  for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = x0 + t * (x1 - x0), y = y0 + t * (y1 - y0), z = z0 + t * (z1 - z0); if (is(x, y, z, CLAD)) continue; if (water.under(x, y, z)) { sinks(names[kind], 4 * thick * long / n); continue; } adds(key(x, y, z), kind, 4 * thick * long / n); marks(x, y, z, THING); seen = true; } if (seen) counts(key((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), kind); });
let ground = 0; if (land?.mesh) { const kind = kindOf('painted rock'); land.mesh((t) => {
  const p = t.p ?? t, [a, b, c] = Array.isArray(p[0]) ? p : [[p[0], p[1], p[2]], [p[3], p[4], p[5]], [p[6], p[7], p[8]]], u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], size = Math.hypot(...n); if (!(size > 1e-6)) return; const m = Math.max(1, Math.ceil(Math.max(Math.hypot(...u), Math.hypot(...v)) / 1.5)), many = m * (m + 1) / 2;
  for (let i = 0; i < m; i++) for (let j = 0; j < m - i; j++) { const s = (i + 1 / 3) / m, r = (j + 1 / 3) / m, x = a[0] + s * u[0] + r * v[0], y = a[1] + s * u[1] + r * v[1], z = a[2] + s * u[2] + r * v[2]; if (water.under(x, y, z)) { sinks('painted rock', size / 2 / many); continue; } if (free(x, y, z, n[0] / size, n[1] / size, n[2] / size) || free(x, y, z, -n[0] / size, -n[1] / size, -n[2] / size)) { adds(key(x, y, z), kind, size / 2 / many); wears(x, y, z, kind, 1); ground += size / 2 / many; } }
}); }
for (const [x, y, z, kind] of panes) wears(x, y, z, kind, 1);
told(`the plain city; ${uses.sort} painted boxes named by the sorter, ${uses.own} by their surface; ${Math.round(ground)} m2 of rock`);
const WATER = kindOf('water'); for (const { top, i, k } of water.sheets) { const x = i + .5 - HALF, z = k + .5 - HALF; if (!is(x, top + 1.1, z, AIR)) continue; const c = cell(x, top - .001, z); if (!faced[c]) faced[c] = WATER + 1; const q = key(x, top, z); if (q >= 0) cube(q).water++; }
told(`not counted: under water ${Object.entries(struck.water).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, a]) => `${n} ${Math.round(a)}`).join(', ')} m2; shut in ${Math.round(struck.shut)} m2`); if (stale) { faults.push(`${stale} of ${shutIn.size} parts of --shut aren't where it says: it is of another day, and they count`); told(faults.at(-1)); }

// ---------------------------------------------------------------- 5. floors, and who and what is near whoever stands there
const ways = new Ways(new Uint8Array(gunzipSync(readFileSync(join(ROOT, `src/zone/city/ways/${city}.ways`)))).buffer), nav = new TileNav(); for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id, t); }
const spots = districts.flatMap((c) => Object.values(c.spots ?? {}).map((s) => s.at)), reached = new Set(spots.map((p) => nav.nearestId(p, 1.5)).filter((f) => f >= 0)), next = [...reached];
while (next.length) for (const f of nav.beside(next.pop())) if (f >= 0 && !reached.has(f)) { reached.add(f); next.push(f); }
for (const f of reached) { const p = nav.point(f), k = key(p.x, p.y + .05, p.z); if (k < 0) continue; const c = cube(k); c.floor += .25; let near = false;
  for (let dx = -RULE.bare; dx <= RULE.bare && !near; dx++) for (let dz = -RULE.bare; dz <= RULE.bare && !near; dz++) if (is(p.x + dx, p.y + .7, p.z + dz, THING | SOLID)) near = true; if (!near) c.bare += .25; if (c.facets.length < 400 || c.floor % 5 === 0) c.facets.push(p); }
const sees = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.ceil(d / .5); for (let i = 3; i < n - 3; i++) { const t = i / n; if (is(a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2]), SOLID)) return false; } return true; };
const near = (list, r) => { const by = new Map(), k = (x, y, z) => `${Math.floor(x / r)},${Math.floor(y / r)},${Math.floor(z / r)}`; for (const q of list) { const g = k(...q); (by.get(g) ?? by.set(g, []).get(g)).push(q); } return (p) => { const out = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let l = -1; l <= 1; l++) for (const q of by.get(k(p[0] + i * r, p[1] + j * r, p[2] + l * r)) ?? []) if (Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < r) out.push(q); return out; }; };
const heads = near(people.filter((p) => !p.hours).map((p) => [p.at[0], p.at[1] + 1.5, p.at[2]]), RULE.people), lit = near(lamps, RULE.lamp);
for (const c of cubes.values()) { if (!c.facets.length) continue; c.people = 0; c.lamps = 0; const m = c.facets.reduce((s, p) => [s[0] + p.x, s[1] + p.y, s[2] + p.z], [0, 0, 0]).map((v) => v / c.facets.length), by = [...c.facets].sort((a, b) => Math.hypot(a.x - m[0], a.y - m[1], a.z - m[2]) - Math.hypot(b.x - m[0], b.y - m[1], b.z - m[2]));
  // (four places on its floors, from its middle outwards: the best of them counts)
  for (const p of [by[0], by[by.length >> 2], by[by.length >> 1], by[by.length - 1]]) { const eye = [p.x, p.y + 1.6, p.z]; c.people = Math.max(c.people, heads(eye).filter((q) => sees(eye, q)).length); if (!c.lamps) c.lamps = lit(eye).filter((q) => sees(eye, q)).length; } c.stands = [by[0].x, by[0].y, by[0].z].map((v) => Math.round(v * 10) / 10); }
told(`${Math.round(reached.size / 4)} m2 of floor one gets to`);
/** does one walk before an opening from y0 to y1 that looks along (nx, nz): a floor from knee-deep under its sill to a metre under its top, within 2 m */
const floorsAt = new Map(); for (const f of reached) { const p = nav.point(f), c = Math.floor(p.z + HALF) * V + Math.floor(p.x + HALF); (floorsAt.get(c) ?? floorsAt.set(c, []).get(c)).push(p.y); }
const atFloor = (x, y0, y1, z, nx, nz) => { for (const d of [.6, 1.3, 2]) for (const y of floorsAt.get(Math.floor(z + nz * d + HALF) * V + Math.floor(x + nx * d + HALF)) ?? []) if (y > y0 - 1.6 && y < y1 - 1) return true; return false; };
const lowGlass = new Map(), glassSum = { all: 0, low: 0, faces: 0 }; for (const g of glass) { if (g.k < 0) continue; glassSum.all += g.m2; if (is(g.x + g.nx * 1.5, (g.y0 + g.y1) / 2, g.z + g.nz * 1.5, AIR)) glassSum.faces += g.m2; if (atFloor(g.x, g.y0, g.y1, g.z, g.nx, g.nz)) { glassSum.low += g.m2; lowGlass.set(g.k, (lowGlass.get(g.k) ?? 0) + g.m2); } } told(`pictures of rooms: ${Math.round(glassSum.all)} m2, ${Math.round(glassSum.low)} at a floor; ${Math.round(100 * glassSum.faces / glassSum.all)}% have air before them`);

// ---------------------------------------------------------------- 6. what each is, and the sums
/** What the eye meets, by rays all round over the grid (or in the picture of a lens that looks along `facing`): each kind's part of all that isn't sky, and of the whole how much is sky */
const RAYS = Array.from({ length: 600 }, (_, i) => { const y = 1 - 2 * (i + .5) / 600, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [r * Math.cos(a), y, r * Math.sin(a)]; }), FARTHEST = 200;
/** a body met between two of the points where its faces were asked: the nearest face round there, first the one towards the eye */
const ROUND = [-1, 0, 1].flatMap((j) => [-1, 0, 1].flatMap((k) => [-1, 0, 1].map((i) => [i, j, k]))).concat([[0, 2, 0], [0, -2, 0], [2, 0, 0], [-2, 0, 0], [0, 0, 2], [0, 0, -2]]);
function beside(c, x, z) { let best = 0, low = Infinity; for (const [i, j, k] of ROUND) { const q = c + (j * V + k) * V + i; if (q < 0 || q >= faced.length || !faced[q]) continue; const d = Math.abs(i) + Math.abs(j) * 1.2 + Math.abs(k) + .3 * (i * x + k * z); if (d < low) { low = d; best = faced[q]; } } return best; }
function view(eye, facing, tells, far = FARTHEST) {
  const by = new Map(); let sky = 0, wet = 0, all = 0, close = 0, closeBad = 0, badly = 0;
  for (const [x, y, z] of RAYS) {
    if (facing !== undefined && (Math.abs(y) > .45 || x * Math.sin(facing) + z * Math.cos(facing) < .75 * Math.hypot(x, z))) continue; all++; let hit = 0, d = 1.5;
    for (; d < far; d += .7) { const c = cell(eye[0] + x * d, eye[1] + y * d, eye[2] + z * d); if (c < 0) break; if (faced[c]) { hit = faced[c]; break; } if (grid[c] & SOLID) { hit = beside(c, x, z) || kindOf(sorter ? called('wall') : 'bare concrete') + 1; break; } }
    if (!hit) { sky++; continue; } if (hit === WATER + 1) { wet++; continue; } by.set(hit - 1, (by.get(hit - 1) ?? 0) + 1); const poor = !KINDS[names[hit - 1]][0]; if (poor) { badly++; tells?.(key(eye[0] + x * d, eye[1] + y * d, eye[2] + z * d), hit - 1); } if (d < 40) { close++; if (poor) closeBad++; }
  }
  const met = all - sky - wet, part = (a, b) => (b ? Math.round(100 * a / b) : 0); return { standIn: part(badly, met), close: part(closeBad, close), sky: part(sky, all), water: part(wet, all), of: [...by].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => [names[k], part(n, met)]) };
}
/** where whoever flies looks from: the clear air nearest to the middle of the cube */
const STEPS = [0, 3, -3, 6, -6, 8, -8], AROUND = STEPS.flatMap((a) => STEPS.flatMap((b) => STEPS.map((c) => [a, b, c]))).sort((p, q) => Math.hypot(...p) - Math.hypot(...q)), clear = (x, y, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const q = cell(x + a, y + b, z + c); if (q < 0 || !(grid[q] & AIR) || grid[q] & (CLAD | THING)) return false; } return true; };
/** from how many eyes, and by cube and by lane how many of their rays end on a stand-in: on foot and from the air apart, for whoever plays flies a lot */
const looks = { foot: { eyes: 0, rays: 0, by: new Map(), lanes: {} }, air: { eyes: 0, rays: 0, by: new Map(), lanes: {} } }, notes = (o) => (k, kind) => { o.rays++; o.by.set(k, (o.by.get(k) ?? 0) + 1); const l = LANE[names[kind]] ?? 'nobody'; o.lanes[l] = (o.lanes[l] ?? 0) + 1; };
for (const [k, c] of cubes) {
  if (c.stands) { c.view = view([c.stands[0], c.stands[1] + 1.6, c.stands[2]], undefined, notes(looks.foot)); looks.foot.eyes++; } if (c.air < 400) continue;
  const m = [(k % N) * EACH - HALF + 10, Math.floor(k / (N * N)) * EACH + 10, (Math.floor(k / N) % N) * EACH - HALF + 10], to = AROUND.find((d) => clear(m[0] + d[0], m[1] + d[1], m[2] + d[2])); if (to) { const eye = m.map((v, i) => v + to[i]); c.fly = { at: eye, ...view(eye, undefined, notes(looks.air), 400) }; looks.air.eyes++; }
}
/** how much of all that one sees of stand-ins lies in this cube, in thousandths: on foot, from the air, and both by their weight */
const share = (k) => { const [f, a] = [looks.foot, looks.air].map((o) => (o.rays ? 1000 * (o.by.get(k) ?? 0) / o.rays : 0)); return [f, a, RULE.onFoot * f + (1 - RULE.onFoot) * a].map((v) => Math.round(v * 100) / 100); };
told('what one sees from each');
let bays = new Map(); if (listed >= 0) try { const { CityFronts } = await server.ssrLoadModule(resolve(args[listed + 1])); bays = baysOf(new CityFronts(new Uint8Array(readFileSync(resolve(args[listed + 2])))), key, atFloor); told('the fronts'); } catch (e) { faults.push(`the list of fronts did not come: ${e.message}`); told(faults.at(-1)); }

numbering = false;
// who has signed for what: in this tree, which counts, and in the lanes' copies, which is only shown
const here = painters(ROOT), signed = trees.map((t) => ({ ...t, has: painters(t.root) })), main = { name: 'main', has: here }, later = signed.length ? together([main, ...signed]) : null, alone = signed.map((s) => ({ name: s.name, has: together([main, s]) })); faults.push(...(later ?? here).faults);
/** m2 of pictures of rooms that a lane's own copy of a district no longer has: by lane, by cube */
const fewer = new Map(), picturesOf = async (from, id) => {
  const { look, at: zero = { x: 0, y: 0, z: 0 } } = (await from(`src/districts/${id}/shapes.ts`)).shapes({ phone: false }), out = new Map();
  for (const s of Object.values(look.shapes ?? {})) for (const q of s.panes ?? []) { const m = [0, 1, 2].map((i) => q.at[i] + q.right[i] * q.wide / 2 + q.up[i] * q.tall / 2), k = key(m[0] + zero.x, m[1] + zero.y, m[2] + zero.z); out.set(k, (out.get(k) ?? 0) + q.wide * q.tall); } return out;
};
const wordsOf = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.ts')).sort().map((f) => f + readFileSync(join(dir, f), 'utf8')).join('') : '');
for (const { name, root } of trees) {
  const its = districts.filter(({ id }) => existsSync(join(root, 'src/districts', id, 'shapes.ts')) && wordsOf(join(root, 'src/districts', id)) !== wordsOf(join(ROOT, 'src/districts', id))), less = new Map(); fewer.set(name, less); if (!its.length) continue;
  const other = await createServer({ configFile: false, root, logLevel: 'error', cacheDir: join(OUT, '.vite', name), optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  for (const { id } of its) try { const now = await picturesOf(load, id), then = await picturesOf((p) => other.ssrLoadModule(join(root, p)), id); let all = 0; for (const [k, a] of now) { const d = a - (then.get(k) ?? 0); if (d > .5) { less.set(k, (less.get(k) ?? 0) + d); all += d; } } if (all) told(`${name}: ${id} has ${Math.round(all)} m2 less of pictures of rooms`); } catch (e) { faults.push(`${name}: its ${id} did not come: ${e.message}`); }
  await other.close();
}
const drawn = reckons((name) => !!KINDS[name]?.[0], bays, (k) => lowGlass.get(k) ?? 0), stateOf = (all, solid, part, lack, wet) => (all < RULE.least ? (wet >= RULE.floor ? 'water' : solid > 7000 ? 'solid' : 'air') : part < RULE.half ? 'stand-in' : part >= RULE.real && !lack.length ? 'real by data' : 'half');
const passedBefore = new Map((existsSync(join(OUT, 'seen.json')) ? JSON.parse(readFileSync(join(OUT, 'seen.json'), 'utf8')) : []).map((s) => [s.id, s])), passes = { passed: 0, refused: 0, again: 0, against: 0 };
/** the rooms behind glass, reckoned in the shader: in this tree they count once somebody has passed them by a picture (pass.mjs, with this name for a cube), and that runs out when they are written anew */
const BEHIND = 'room-behind', itsFile = join(ROOT, 'src/look/parts/room-behind.ts'), marksOf = existsSync(itsFile) ? { [BEHIND]: createHash('sha1').update(readFileSync(itsFile)).digest('hex').slice(0, 10) } : {}; { const p = passedBefore.get(BEHIND); here.behind &&= !!p?.passed && p.mark === marksOf[BEHIND]; }
const three = () => ({ 'stand-in': 0, half: 0, 'real by data': 0 }), would = later && { all: three(), withNear: three(), alone: Object.fromEntries(alone.map(({ name }) => [name, three()])) }, idOf = (...v) => ['x', 'y', 'z'].map((n, i) => n + String(v[i]).padStart(2, '0')).join('-');
const { TERRITORY } = await load('src/districts/ground.ts'), within = ({ min, max }, x, y, z) => x >= min.x && x <= max.x && y >= min.y && y <= max.y && z >= min.z && z <= max.z;
const whose = (x, y, z) => { let best = null, size = Infinity; for (const c of districts) for (const { min, max } of c.walk ?? [c.box]) { if (x < min.x - EACH / 2 || x > max.x + EACH / 2 || y < min.y - EACH / 2 || y > max.y + EACH / 2 || z < min.z - EACH / 2 || z > max.z + EACH / 2) continue; const v = (max.x - min.x) * (max.y - min.y) * (max.z - min.z); if (v < size) { size = v; best = c.id; } } return best; }, groundOf = (x, y, z) => Object.entries(TERRITORY).find(([, all]) => all.some((b) => within(b, x, y, z)))?.[0] ?? null;
const lanesOf = (seen) => { const o = {}; for (const [q, a] of seen) if (!KINDS[names[q]][0]) { const l = LANE[names[q]] ?? 'nobody'; o[l] = Math.round(((o[l] ?? 0) + a) * 10) / 10; } return o; };
const list = [], sums = { air: 0, solid: 0, water: 0, ...three() }, walked = three(), by = names.map(() => ({ cubes: 0, m2: 0, n: 0, first: 0, walked: 0 })), lacks = { people: 0, lamp: 0, bare: 0, pictures: 0 };
for (let k = 0; k < N ** 3; k++) {
  const c = cubes.get(k) ?? { seen: new Map(), solid: 0, air: 8000, floor: 0, bare: 0, count: new Map(), facets: [] }, i = k % N, l = Math.floor(k / N) % N, j = Math.floor(k / (N * N)), seen = [...c.seen].filter(([, a]) => a > .05).sort((a, b) => b[1] - a[1]), all = seen.reduce((n, [, a]) => n + a, 0), what = seen.map(([q, a]) => [names[q], a, c.skin?.get(q)]), { real, pictures } = drawn(k, what, here), mid =[i * EACH - HALF + 10, j * EACH + 10, l * EACH - HALF + 10];
  const floor = Math.round(c.floor), lack = []; if (floor >= RULE.floor) { if (!c.people) lack.push('people'); if (!c.lamps) lack.push('lamp'); if (c.bare > c.floor * .5) lack.push('bare'); } if (pictures > RULE.pictures) lack.push('pictures');
  const part = all ? real / all : 0, state = stateOf(all, c.solid, part, lack, c.water ?? 0), id = idOf(i, j, l);
  let then = null; if (would && all >= RULE.least) {
    const lacks = (q) => lack.filter((w) => w !== 'pictures').concat(q.pictures > RULE.pictures ? ['pictures'] : []), less = (name) => fewer.get(name)?.get(k) ?? 0, q = drawn(k, what, later, trees.reduce((n, t) => n + less(t.name), 0)), be = stateOf(all, 0, q.real / all, lacks(q)); would.all[be]++; would.withNear[stateOf(all, 0, (q.real + q.close) / all, lacks(q))]++;
    for (const { name, has } of alone) { const p = drawn(k, what, has, less(name)); would.alone[name][stateOf(all, 0, p.real / all, lacks(p))]++; } then = { state: be, real: Math.round(100 * q.real / all), near: Math.round(100 * (q.real + q.close) / all) };
  }
  // (what draws it now: as soon as that changes somebody has to look again)
  const mark = createHash('sha1').update(JSON.stringify([!!here.near, here.behind, ...what.filter(([, a]) => a > 5).map(([n, a]) => [n, Math.round(a / 10), here.kinds.has(n.slice(6))].join()).sort()])).digest('hex').slice(0, 10), look = passedBefore.get(id), passed = !!look?.passed && look.mark === mark && state === 'real by data'; if (look) passes[passed ? 'passed' : !look.passed ? 'refused' : look.mark !== mark ? 'again' : 'against']++;
  sums[state]++; if (floor >= RULE.floor && state in walked) walked[state]++; if (all >= RULE.least) { for (const w of lack) lacks[w]++; const bad = seen.filter(([q]) => !KINDS[names[q]][0]); bad.forEach(([q, a], n) => { const s = by[q] ??= { cubes: 0, m2: 0, n: 0, first: 0, walked: 0 }; s.cubes++; s.m2 += a; s.n += c.count.get(q) ?? 0; if (!n) s.first++; if (floor >= RULE.floor) s.walked++; }); }
  if (state !== 'air' || floor) list.push({ id, at: [i, j, l], mid, state, passed, look: look ? { by: look.by, when: look.when, why: look.why, fresh: look.mark === mark } : null, then, mark, solid: Math.round(c.solid / 80), real: Math.round(part * 100), m2: Math.round(all), floor, empty: Math.round(c.bare), people: c.people ?? null, lamps: c.lamps ?? null, stands: c.stands ?? null, view: c.view ?? null, fly: c.fly ?? null, share: share(k), water: c.water ?? 0, fronts: bays.get(k)?.n ?? null, of: whose(...mid), ground: groundOf(...mid), lack, lanes: lanesOf(seen), seen: seen.slice(0, 12).map(([q, a]) => [names[q], Math.round(a * 10) / 10, c.count.get(q) ?? 0]) });
}
const kinds = names.map((name, i) => ({ name, standIn: !KINDS[name][0], file: name.startsWith('city: ') ? 'src/page/drawn.ts, cells.ts, pages/city/look.ts' : KINDS[name][1], lane: LANE[name] ?? 'nobody', ...(by[i] ?? {}) })).filter((q) => q.standIn && q.cubes).map((q) => ({ ...q, m2: Math.round(q.m2) })).sort((a, b) => b.cubes - a.cubes);

// ---------------------------------------------------------------- 7. the ways of missions 1 to 6
const at3 = new Map(list.map((c) => [c.at.join(), c])), legs = await stations(load, CARDS), onWay = new Map(), legsOf = new Map(), routes = [];
for (const { mission, stops, flies } of legs) for (let n = 0; n + 1 < stops.length; n++) {
  const a = stops[n], b = stops[n + 1], way = flies?.includes(n) ? null : walk(a, b), points = way ?? Array.from({ length: Math.ceil(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / 5) + 1 }, (_, i, all) => { const t = Math.min(1, i * 5 / Math.max(.1, Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z))); return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y), z: a.z + t * (b.z - a.z) }; });
  routes.push({ mission, from: a.name, to: b.name, how: way ? 'on foot' : 'straight', cubes: 0 }); const its = new Set(); for (const p of points) { const k = key(p.x, p.y + .5, p.z); if (k >= 0) its.add(k); } routes.at(-1).cubes = its.size;
  for (const k of its) { const id = [k % N, Math.floor(k / (N * N)), Math.floor(k / N) % N].join(), m = onWay.get(id) ?? onWay.set(id, new Set()).get(id); m.add(mission); (legsOf.get(id) ?? legsOf.set(id, []).get(id)).push(`m${mission}: ${a.name} to ${b.name}`); }
}
function walk(a, b) { const s = nav.nearestId(a, 3), t = nav.nearestId(b, 3); if (s < 0 || t < 0) return null; const from = new Map([[s, -1]]), q = [s]; for (let i = 0; i < q.length && i < 900_000; i++) { const f = q[i]; if (f === t) { const out = []; for (let g = f; g >= 0; g = from.get(g)) out.push(nav.point(g)); return out.reverse(); } for (const g of nav.beside(f)) if (g >= 0 && !from.has(g)) { from.set(g, f); q.push(g); } } return null; }
/** how bad: what is seen and isn't real, and what is missing beside it */
const poorly = (v) => (v.standIn + v.close) / 2, bad = (c) => (c.view && c.fly ? RULE.onFoot * poorly(c.view) + (1 - RULE.onFoot) * poorly(c.fly) : c.view || c.fly ? poorly(c.view ?? c.fly) : 0) + 12 * c.lack.filter((w) => w !== 'pictures').length, onWays = [...onWay].map(([id, m]) => ({ c: at3.get(id), m: [...m] })).filter(({ c }) => c), worst = onWays.filter(({ c }) => c.view && c.floor >= RULE.floor).map(({ c, m }) => ({ ...c, missions: m, bad: Math.round(bad(c)) })).sort((a, b) => b.bad - a.bad || b.m2 - a.m2), flown = onWays.filter(({ c }) => !c.floor && c.fly).map(({ c, m }) => ({ ...c, missions: m, view: c.fly })).sort((a, b) => b.view.standIn - a.view.standIn);
for (const { c, m } of onWays) c.missions = m;
/** Where that lies which one sees of stand-ins from those ways: in how far mending their own cubes is enough, and which others one sees most of */
const beyond = { rays: 0, inThem: 0, others: 0, for80: 0, most: [] }; {
  const n = new Map(); for (const { c } of onWays) { const eye = c.stands ? [c.stands[0], c.stands[1] + 1.6, c.stands[2]] : c.mid; if (!is(...eye, SOLID)) view(eye, undefined, (k) => { const id = [k % N, Math.floor(k / (N * N)), Math.floor(k / N) % N].join(); beyond.rays++; if (onWay.has(id)) beyond.inThem++; else n.set(id, (n.get(id) ?? 0) + 1); }); }
  const all = [...n].sort((a, b) => b[1] - a[1]); let sum = 0; beyond.others = all.length; beyond.for80 = all.findIndex(([, q]) => { sum += q; return sum >= .8 * (beyond.rays - beyond.inThem); }) + 1; beyond.most = all.slice(0, 300).map(([id, q]) => ({ id: at3.get(id)?.id ?? id, rays: q }));
}

/** Which lanes' work mends the most: for each the m2, the cubes, and in what order they bring the most cubes over the line (that much of it real, if all of theirs is) */
const open = list.filter((c) => c.m2 >= RULE.least && c.real < RULE.real * 100), lanes = {}; for (const c of open) for (const [l, a] of Object.entries(c.lanes)) { const o = lanes[l] ??= { m2: 0, cubes: 0, most: 0, alone: 0 }; o.m2 += a; o.cubes++; if (a > c.m2 * .5) o.most++; if ((c.real / 100 * c.m2 + a) >= RULE.real * c.m2) o.alone++; }
const order = [], done = new Set(); while (order.length < Object.keys(lanes).length) { let best = null; for (const l of Object.keys(lanes)) { if (done.has(l)) continue; const n = open.filter((c) => c.real / 100 * c.m2 + Object.entries(c.lanes).reduce((s, [q, a]) => s + (q === l || done.has(q) ? a : 0), 0) >= RULE.real * c.m2).length; if (!best || n > best.cubes || (n === best.cubes && lanes[l].m2 > lanes[best.lane].m2)) best = { lane: l, cubes: n }; } done.add(best.lane); order.push(best); }
const byDistrict = {}; for (const c of list) { if (!c.of || !(c.state in walked)) continue; const d = byDistrict[c.of] ??= { name: each[c.of]?.name, ...three(), passed: 0, floor: 0, noPeople: 0 }; d[c.state]++; if (c.passed) d.passed++; d.floor += c.floor; if (c.lack.includes('people')) d.noPeople++; }
const spread3 = (all) => { const s = all.sort((a, b) => a - b); return { cubes: s.length, quarter: s[s.length >> 2], middle: s[s.length >> 1], threeQuarters: s[(s.length * 3) >> 2], under15: s.filter((v) => v < 15).length, over85: s.filter((v) => v > 85).length }; };
const stops = districts.filter((c) => c.spots?.stop).map((c) => { const { at: p, facing } = c.spots.stop; return { id: c.id, at: [p.x, p.y, p.z], ...view([p.x, p.y + 1.8, p.z], facing) }; });
const totals = { made: new Date().toLocaleString('sv').slice(0, 16), city, sorter: said >= 0, rule: RULE, open: open.length, lanes, order, sums, struck: { water: Object.fromEntries(Object.entries(struck.water).map(([n, a]) => [n, Math.round(a)])), shut: Math.round(struck.shut) }, glass: glassSum, marks: marksOf, looks: Object.fromEntries(Object.entries(looks).map(([n, o]) => [n, { eyes: o.eyes, rays: o.rays, standIn: spread3([...cubes.values()].map((c) => (n === 'foot' ? c.view : c.fly)?.standIn).filter((v) => v !== undefined)), lanes: Object.fromEntries(Object.entries(o.lanes).sort((a, b) => b[1] - a[1]).map(([l, v]) => [l, Math.round(1000 * v / o.rays) / 10])) }])), mostSeen: [...list].sort((a, b) => b.share[2] - a.share[2]).slice(0, 300).map((c) => ({ id: c.id, of: c.of ?? c.ground, share: c.share, lanes: c.lanes })), passes, walked, would, signed: later && { kinds: Object.fromEntries(later.kinds), fills: Object.fromEntries(later.fills), near: later.near ? [...later.near] : null, behind: later.behind }, lacks, kinds, beyond, onMissionWays: { cubes: onWays.length, states: onWays.reduce((s, { c }) => { s[c.state] = (s[c.state] ?? 0) + 1; return s; }, {}) }, routes, worst: worst.slice(0, 40), flown: flown.slice(0, 20), views: spread3(list.filter((c) => c.view && c.floor >= RULE.floor).map((c) => c.view.standIn)), stops, byDistrict, each, faults,
  trust: { measured: 'what each piece, painted box, bar and triangle covers (m2), floors, people and lamps by the game\'s own lists', guessed: 'which painted face is hidden (a grid of 1 m); who sees whom (the same grid); "real" only means drawn by real parts: nobody has looked yet; the view: 600 rays over the grid of 1 m, up to 200 m', unknown: 'what a look.ts adds in the page: things, movers; crowds that no people.ts lists (Night Market); mission people; residents' } };
mkdirSync(OUT, { recursive: true }); writeFileSync(join(OUT, 'cubes.json'), JSON.stringify({ made: totals.made, each: EACH, zero: [-HALF, 0, -HALF], cubes: list })); writeFileSync(join(OUT, 'totals.json'), JSON.stringify(totals, null, 1)); writeFileSync(join(OUT, 'index.html'), page(list, totals));
const work = worklist(onWays.map(({ c, m }) => ({ ...c, of: c.of ?? c.ground, missions: m, legs: legsOf.get(c.at.join()) ?? [], bad: Math.round(bad(c)) })), { laneOf: (n) => LANE[n] ?? 'nobody', real: (n) => !!KINDS[n]?.[0], nameOf: (id) => CARDS.find((c) => c.id === id)?.name ?? id }); writeFileSync(join(OUT, 'ways-1-6.tsv'), work.tsv); writeFileSync(join(OUT, 'ways-1-6.json'), JSON.stringify(work.rows, null, 1));
told(`written: ${list.length} cubes that are not empty`); console.log(`now:      ${JSON.stringify(sums)}; seen and passed ${passes.passed}`); if (would) { console.log(`would be: ${JSON.stringify(would.all)}; and with the near material ${JSON.stringify(would.withNear)}`); for (const [name, s] of Object.entries(would.alone)) console.log(`   ${name} alone: ${JSON.stringify(s)}`); } for (const f of faults) console.log(`FAULT ${f}`); await server.close(); process.exit(0);
