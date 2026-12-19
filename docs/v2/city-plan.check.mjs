// Checks docs/v2/city-plan.json, the plan of the whole cube, and fills in what can be computed from it.
//   node docs/v2/city-plan.check.mjs           check only; exit 1 on any fault
//   node docs/v2/city-plan.check.mjs --write   also refill the computed fields and docs/board/cityplan/plan.js
// What it proves: boxes do not overlap; every link meets its boxes and crosses no third District; every sight
// line runs through its own two Districts and declared openings only; no hub is more than one turn from an exit;
// every District has a way up and a way down; you can walk from anywhere to anywhere without a ride; and the
// level order never forces ground more than two levels too high (the fall, a chase, is the one named exception).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const file = join(here, 'city-plan.json');
const pageData = join(here, '..', 'board', 'cityplan', 'plan.js');
const write = process.argv.includes('--write');
const plan = JSON.parse(readFileSync(file, 'utf8'));
const R = plan.rules;
const faults = [];
const fail = (what) => faults.push(what);

const D = new Map(plan.districts.map((d) => [d.id, d]));
const L = new Map(plan.links.map((l) => [l.id, l]));
const O = new Map(plan.openings.map((o) => [o.id, o]));
const G = new Map(plan.gates.map((g) => [g.id, g]));
const P = new Map(plan.pockets.map((p) => [p.id, p]));

// ---- geometry
const inBox = (p, b, pad = 0) => [0, 1, 2].every((i) => p[i] >= b.min[i] - pad && p[i] <= b.min[i] + b.size[i] + pad);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (v) => Math.hypot(v[0], v[1], v[2]);
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const round = (n, k = 1) => Math.round(n * k) / k;
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
/** degrees clockwise from north (north is -z) */
const bearing = (v) => (Math.atan2(v[0], -v[2]) * 180 / Math.PI + 360) % 360;
const compass = (deg) => COMPASS[Math.round(deg / 45) % 8];
const pitch = (v) => Math.atan2(v[1], Math.hypot(v[0], v[2])) * 180 / Math.PI;
const pathOf = (l) => [l.a.at, ...(l.via ?? []), l.b.at];
/** points every metre along a polyline */
function* walk(points, step = 1) {
  for (let i = 0; i + 1 < points.length; i++) {
    const n = Math.max(1, Math.ceil(len(sub(points[i + 1], points[i])) / step));
    for (let k = i ? 1 : 0; k <= n; k++) yield lerp(points[i], points[i + 1], k / n);
  }
}
/** is p inside the walked body of a link: within half its width of the path, from 1 m under the floor to its clear height */
function inLink(p, l, pad = 0) {
  const pts = pathOf(l);
  if (pts.length === 2 && len(sub(pts[1], pts[0])) < 0.01) return Math.hypot(p[0] - pts[0][0], p[2] - pts[0][2]) <= l.w / 2 + pad && p[1] >= pts[0][1] - 1 && p[1] <= pts[0][1] + l.h + pad;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], ab = sub(b, a), flat = ab[0] * ab[0] + ab[2] * ab[2];
    if (flat < 0.01) { if (Math.hypot(p[0] - a[0], p[2] - a[2]) <= l.w / 2 + pad && p[1] >= Math.min(a[1], b[1]) - 1 && p[1] <= Math.max(a[1], b[1]) + l.h + pad) return true; continue; }
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[2] - a[2]) * ab[2]) / flat)), q = lerp(a, b, t);
    if (Math.hypot(p[0] - q[0], p[2] - q[2]) <= l.w / 2 + pad && p[1] >= q[1] - 1 && p[1] <= q[1] + l.h + pad) return true;
  }
  return false;
}
const carved = (p, ids) => ids.some((id) => O.has(id) && O.get(id).kind !== 'sky' && inBox(p, O.get(id).box));
const anyCarved = (p) => plan.openings.some((o) => o.kind !== 'sky' && inBox(p, o.box));
const districtAt = (p, skip = []) => plan.districts.find((d) => !skip.includes(d.id) && inBox(p, d.box, -0.5));

// ---- 1. boxes
const cube = { min: [-R.cube / 2, 0, -R.cube / 2], size: [R.cube, R.cube, R.cube] };
for (const d of plan.districts) {
  const b = d.box, far = [0, 1, 2].map((i) => b.min[i] + b.size[i]);
  if (!inBox(b.min, cube) || !inBox(far, cube)) fail(`${d.id}: box leaves the cube`);
  if (!inBox(d.heart, b)) fail(`${d.id}: heart is outside its box`);
  if (!inBox(d.landmark.at, b, 1)) fail(`${d.id}: landmark is outside its box`);
  if (!plan.bands.some((s) => s.id === d.band)) fail(`${d.id}: unknown band ${d.band}`);
}
for (const [i, a] of plan.districts.entries()) for (const b of plan.districts.slice(i + 1)) {
  const over = [0, 1, 2].map((k) => Math.min(a.box.min[k] + a.box.size[k], b.box.min[k] + b.box.size[k]) - Math.max(a.box.min[k], b.box.min[k]));
  if (over.every((v) => v > 0.01)) fail(`${a.id} and ${b.id} overlap by ${over.map((v) => round(v)).join(' x ')} m`);
}
const hubs = plan.districts.filter((d) => d.kind === 'hub');
if (hubs.length !== R.hubs) fail(`${hubs.length} hubs, the plan says ${R.hubs}`);
for (const p of plan.pockets) {
  const d = D.get(p.d), far = [0, 1, 2].map((i) => p.box.min[i] + p.box.size[i]);
  if (!d || !inBox(p.box.min, d.box) || !inBox(far, d.box)) fail(`pocket ${p.id}: not inside ${p.d}`);
  const by = L.get(p.by);
  if (!by || by.b.pocket !== p.id || !inBox(by.b.at, p.box, 0.5)) fail(`pocket ${p.id}: its link ${p.by} does not end inside it`);
}

// ---- 2. links meet their boxes, and cross nothing else
const endDistricts = (e) => e.d ? [e.d] : e.on ? [L.get(e.on).a.d, L.get(e.on).b.d].filter(Boolean) : [];
const speed = { run: 6.3 };
function seconds(l, back) {
  const pts = back ? pathOf(l).reverse() : pathOf(l);
  let flat = 0, up = 0, down = 0, total = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const v = sub(pts[i + 1], pts[i]);
    flat += Math.hypot(v[0], v[2]); total += len(v); if (v[1] > 0) up += v[1]; else down -= v[1];
  }
  switch (l.kind) {
    case 'door': return 0;
    case 'road': case 'bridge': return total / speed.run;
    case 'stair': case 'ramp': return Math.max(flat / 4.5, up / 1.5, down / 3);
    case 'ladder': return up / 1.5 + down / 3 + flat / 4;
    case 'well': return up / 5 + down / 12 + flat / speed.run;
    case 'lift': return (up + down) / 8 + 6;
    case 'ride': return total / 20 + 10;
    case 'cable': return total / 6 + 6;
    case 'chute': return up ? up / 1.5 + flat / 4 : total / 12;
    case 'drop': return up ? null : down / 30;
    default: fail(`${l.id}: unknown kind ${l.kind}`); return 0;
  }
}
for (const l of plan.links) {
  for (const [k, e] of [['a', l.a], ['b', l.b]]) {
    if (e.d) { if (!D.has(e.d)) fail(`${l.id}.${k}: no District ${e.d}`); else if (!inBox(e.at, D.get(e.d).box, R.socketPad)) fail(`${l.id}.${k}: socket ${e.at} is not on ${e.d}'s box`); }
    else if (e.on) { if (!L.has(e.on) || !inLink(e.at, L.get(e.on), R.onLinkPad)) fail(`${l.id}.${k}: socket ${e.at} is not on link ${e.on}`); }
    else if (e.gate) { if (!G.has(e.gate) || len(sub(e.at, G.get(e.gate).at)) > 3) fail(`${l.id}.${k}: not at gate ${e.gate}`); }
    else fail(`${l.id}.${k}: an end needs d, on or gate`);
  }
  const own = [...endDistricts(l.a), ...endDistricts(l.b)];
  for (const p of walk(pathOf(l))) {
    const hit = districtAt(p, own);
    if (hit && !anyCarved(p)) { fail(`${l.id}: runs through ${hit.id} at ${p.map((v) => round(v))}`); break; }
  }
  if (l.kind === 'road') {
    const pts = pathOf(l);
    for (let i = 0; i + 1 < pts.length; i++) if (Math.abs(pitch(sub(pts[i + 1], pts[i]))) > R.roadSlopeDeg) fail(`${l.id}: a road steeper than ${R.roadSlopeDeg} degrees`);
  }
  const pts = pathOf(l), n = pts.length, flatEnd = (a, b) => { const v = sub(b, a); return Math.hypot(v[0], v[2]) > 0.5 ? v : null; };
  // which way you face stepping out of the link: the last leg that moves across the ground, else straight up or down
  const facing = (path) => { const last = sub(path[path.length - 1], path[path.length - 2]); if (len(last) > 0.5 && Math.abs(pitch(last)) > 75 && path.length === 2) return { bearing: null, compass: last[1] > 0 ? 'up' : 'down', pitch: last[1] > 0 ? 90 : -90 }; for (let i = path.length - 1; i > 0; i--) { const v = flatEnd(path[i - 1], path[i]); if (v) return { bearing: round(bearing(v)), compass: compass(bearing(v)), pitch: round(pitch(sub(path[path.length - 1], path[path.length - 2]))) }; } const v = sub(path[n - 1], path[0]); return { bearing: null, compass: v[1] > 0 ? 'up' : v[1] < 0 ? 'down' : 'through', pitch: v[1] > 0 ? 90 : v[1] < 0 ? -90 : 0 }; };
  const want = {
    len: round([...Array(n - 1)].reduce((s, _, i) => s + len(sub(pts[i + 1], pts[i])), 0)),
    secs: l.secs ?? round(seconds(l, false)), secsBack: l.ways === 'down' ? null : l.secsBack ?? round(seconds(l, true)),
    arrive: l.face ? { ...facing(pts), ...l.face } : facing(pts), arriveBack: l.ways === 'down' ? null : l.faceBack ? { ...facing([...pts].reverse()), ...l.faceBack } : facing([...pts].reverse()),
  };
  if (want.secs * 9.6 < want.len * 0.95 && l.kind !== 'ride' && l.kind !== 'drop' && l.kind !== 'chute' && l.kind !== 'lift') fail(`${l.id}: ${want.secs} s is faster than a sprint over ${want.len} m`);
  for (const [k, v] of Object.entries(want)) {
    if (write) l[k] = v; else if (JSON.stringify(l[k]) !== JSON.stringify(v)) fail(`${l.id}.${k} is stale: run with --write`);
  }
}

// ---- 3. sight lines
for (const s of plan.sights) {
  const name = `sight ${s.from} to ${s.to}${s.spot ? ` (${s.spot})` : ''}`;
  const from = D.get(s.from);
  if (!from) { fail(`${name}: no District ${s.from}`); continue; }
  if (!inBox(s.eye, from.box, 0.5)) fail(`${name}: the eye is outside ${s.from}`);
  if (!s.spot && len(sub(s.eye, [from.heart[0], from.heart[1] + R.eye, from.heart[2]])) > 0.2) fail(`${name}: no spot named, so the eye must be the heart, ${R.eye} m up`);
  const toLink = s.to.startsWith('link:') ? L.get(s.to.slice(5)) : null, toGate = s.to.startsWith('gate:') ? G.get(s.to.slice(5)) : null, to = D.get(s.to);
  if (!to && !toLink && !toGate) { fail(`${name}: nothing called ${s.to}`); continue; }
  const atTarget = (p) => to ? inBox(p, to.box, 0.5) : toLink ? inLink(p, toLink, 1) : len(sub(p, toGate.at)) < 12;
  if (!atTarget(s.target)) fail(`${name}: the target is not in ${s.to}`);
  for (const id of s.through) if (!O.has(id) && !L.has(id)) fail(`${name}: nothing called ${id} to look through`);
  const throughLinks = s.through.filter((id) => L.has(id)).map((id) => L.get(id));
  for (const p of walk([s.eye, s.target])) {
    const open = inBox(p, from.box, 0.5) || atTarget(p);
    const cut = carved(p, s.through), sky = s.through.some((id) => O.get(id)?.kind === 'sky' && inBox(p, O.get(id).box));
    const along = throughLinks.some((l) => inLink(p, l, 0.5));
    if (!(open || cut || sky || along)) { fail(`${name}: blocked by solid Mass at ${p.map((v) => round(v))}`); break; }
    const body = districtAt(p, [s.from, to?.id]);
    if (body && !open && !cut && !along) { fail(`${name}: passes through the body of ${body.id} at ${p.map((v) => round(v))}`); break; }
  }
  const v = sub(s.target, s.eye);
  const flat = Math.hypot(v[0], v[2]);
  const want = { bearing: flat < 1 ? null : round(bearing(v)), compass: flat < 1 ? (v[1] > 0 ? 'straight up' : 'straight down') : compass(bearing(v)), elev: round(pitch(v)), dist: round(len(v)) };
  for (const [k, val] of Object.entries(want)) {
    if (write) s[k] = val; else if (JSON.stringify(s[k]) !== JSON.stringify(val)) fail(`${name}.${k} is stale: run with --write`);
  }
}
for (const h of hubs) {
  const n = plan.sights.filter((s) => s.from === h.id && D.has(s.to)).length;
  if (n < R.minSightsPerHub) fail(`${h.id}: a hub sees only ${n} other District(s)`);
}

// ---- 4. no hub more than one turn from its exits
for (const l of plan.links) for (const e of [l.a, l.b]) {
  const d = D.get(e.d);
  if (!d || d.kind !== 'hub') continue;
  if (e.turns === undefined) { fail(`${l.id}: the end at hub ${d.id} must say its turns from the heart`); continue; }
  if (e.turns > R.maxTurns) fail(`${l.id}: ${e.turns} turns from the heart of ${d.id}`);
  if (e.turns > 0 && !(e.via && inBox(e.via, d.box, 0.5))) fail(`${l.id}: a turn in ${d.id} needs a via point inside it`);
  const way = e.via ? len(sub(e.via, d.heart)) + len(sub(e.at, e.via)) : len(sub(e.at, d.heart));
  if (way > R.maxHeartToExit) fail(`${l.id}: ${round(way)} m from the heart of ${d.id}`);
}

// ---- 5. the graph: neighbours, a way up and a way down, and a walk from anywhere to anywhere
const edges = []; // [from, to, link, onFoot]
for (const l of plan.links) {
  const as = endDistricts(l.a), bs = endDistricts(l.b), onFoot = !['lift', 'cable'].includes(l.kind);
  for (const a of as) for (const b of bs) if (a !== b) { edges.push([a, b, l, onFoot]); if (l.ways !== 'down') edges.push([b, a, l, onFoot]); }
}
for (const r of plan.rides) for (const s of r.stops) if (!D.has(s.d) || !inBox(s.at, D.get(s.d).box, 1)) fail(`${r.id}: stop ${s.at} is not in ${s.d}`);
const reach = (start) => { const seen = new Set([start]), todo = [start]; while (todo.length) { const at = todo.pop(); for (const [a, b, , foot] of edges) if (a === at && foot && !seen.has(b)) { seen.add(b); todo.push(b); } } return seen; };
for (const d of plan.districts) { const seen = reach(d.id); for (const o of plan.districts) if (!seen.has(o.id)) fail(`no walk from ${d.id} to ${o.id} without a ride`); }
const lowest = Math.min(...plan.districts.map((d) => d.heart[1])), highest = Math.max(...plan.districts.map((d) => d.heart[1]));
for (const d of plan.districts) {
  const out = edges.filter(([a]) => a === d.id).map(([, b]) => D.get(b));
  const above = [...new Set(out.filter((o) => o.heart[1] >= d.heart[1] + R.upDownStep).map((o) => o.id))];
  const below = [...new Set(out.filter((o) => o.heart[1] <= d.heart[1] - R.upDownStep).map((o) => o.id))];
  const beside = [...new Set(out.filter((o) => Math.abs(o.heart[1] - d.heart[1]) < R.upDownStep).map((o) => o.id))];
  if (!above.length && d.heart[1] !== highest) fail(`${d.id}: no way up`);
  if (!below.length && d.heart[1] !== lowest) fail(`${d.id}: no way down`);
  for (const [k, v] of Object.entries({ above, below, beside })) { if (write) d[k] = v; else if (JSON.stringify(d[k]) !== JSON.stringify(v)) fail(`${d.id}.${k} is stale: run with --write`); }
}

// ---- 6. the route by level
let at = null, level = 0;
const visited = new Set();
for (const [i, stop] of plan.route.entries()) {
  const name = `route stop ${i + 1} (${stop.d})`, d = D.get(stop.d);
  if (!d) { fail(`${name}: no such District`); continue; }
  if (stop.level < level) fail(`${name}: the level goes down`);
  level = stop.level;
  let here = at;
  for (const id of stop.by) {
    const l = L.get(id);
    if (!l) { fail(`${name}: no link ${id}`); continue; }
    const as = endDistricts(l.a), bs = endDistricts(l.b);
    const next = here === null ? bs : as.includes(here) ? bs : bs.includes(here) && l.ways !== 'down' ? as : null;
    if (!next) { fail(`${name}: link ${id} does not leave ${here}`); break; }
    // a link that ends on another link lets you off in either of that link's Districts
    const later = stop.by.slice(stop.by.indexOf(id) + 1).map((x) => L.get(x)).filter(Boolean);
    here = next.find((n) => later.length ? [...endDistricts(later[0].a), ...endDistricts(later[0].b)].includes(n) : n === stop.d) ?? next[0];
    const ground = D.get(here), pocket = l.b.pocket && here === l.b.d && stop.pocket === l.b.pocket ? P.get(l.b.pocket) : null;
    const least = pocket ? pocket.level : stop.zone && ground.zoneLevels?.[stop.zone] ? ground.zoneLevels[stop.zone][0] : ground.levels[0];
    if (least > stop.level + R.levelsAhead && !stop.chase) fail(`${name}: ${here} is level ${least} ground for a level ${stop.level} hero`);
    if (l.opens && /Level (\d+)/.test(l.opens) && +l.opens.match(/Level (\d+)/)[1] > stop.level) fail(`${name}: ${id} is still shut at level ${stop.level}`);
    if (l.locked === 'upper' && stop.level < 16) fail(`${name}: ${id} is in the locked upper city`);
  }
  if (here !== stop.d) fail(`${name}: the links end in ${here}`);
  if (stop.chase && !/run|chase/i.test(stop.say)) fail(`${name}: a chase must say so`);
  at = stop.d; visited.add(stop.d);
}
for (const d of plan.districts) if (!visited.has(d.id)) fail(`${d.id} is not on the route`);
if (plan.route.filter((s) => s.chase).length > 1) fail('only the fall may break the two-levels rule');

// ---- write, report
// written as a person would: anything that fits on one line stays on one line
const show = (v, pad = '') => {
  const flat = JSON.stringify(v, null, 1).replace(/\n\s*/g, ' ').replace(/\[ /g, '[').replace(/ \]/g, ']');
  if (typeof v !== 'object' || v === null || flat.length + pad.length <= 180) return flat;
  const inner = pad + '  ';
  if (Array.isArray(v)) return `[\n${v.map((x) => inner + show(x, inner)).join(',\n')}\n${pad}]`;
  return `{\n${Object.entries(v).map(([k, x]) => `${inner}${JSON.stringify(k)}: ${show(x, inner)}`).join(',\n')}\n${pad}}`;
};
const text = show(plan) + '\n';
const page = `// Made by docs/v2/city-plan.check.mjs --write from docs/v2/city-plan.json. Do not edit.\nwindow.CITY_PLAN = ${JSON.stringify(plan)};\n`;
if (write) { writeFileSync(file, text); if (existsSync(dirname(pageData))) writeFileSync(pageData, page); }
else if (existsSync(pageData) && readFileSync(pageData, 'utf8') !== page) fail('docs/board/cityplan/plan.js is stale: run with --write');

const sets = plan.districts.length - hubs.length;
console.log(`${plan.districts.length} Districts (${hubs.length} hubs, ${sets} set pieces), ${plan.links.length} links, ${plan.openings.length} openings, ${plan.sights.length} sight lines, ${plan.route.length} route stops.`);
if (faults.length) { console.log(`\n${faults.length} fault(s):`); for (const f of faults) console.log(' -', f); process.exit(1); }
console.log(write ? 'All checks pass. Computed fields written.' : 'All checks pass.');
