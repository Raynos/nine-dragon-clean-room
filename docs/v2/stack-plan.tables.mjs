// Fill the marked sections in the stack plan. Its progress rows are hand-written.
// --check is read-only. Missing, duplicate, unused or oversized tables fail.
import { readFileSync, writeFileSync } from 'node:fs';
import { CITY, LEAPS, LEGS, PLACES, POCKETS, ROOMS, SHOTS, VIEWS } from './stack-plan.data.mjs';
import { DISTRICTS, SLICE } from './stack-plan.model.mjs';
import {
  ALL, DEEPEST, GEOMETRY, GRATES, LANDINGS, LAPS, LINKS, PLAY, PURSE, RIDES,
  SHAFTS, SIDES, SLOTS, STAGES, UP, WALKS, byId, faults,
} from './stack-plan.check.mjs';

if (faults.length) throw new Error('Fix physical faults first\n' + faults.join('\n'));
const n = (x) => Number(x.toFixed(2)), whole = (x) => Math.round(x).toLocaleString('en');
const range = (a) => a[0] === a[1] ? a[0] : a.join('…');
const name = (id) => PLACES[id].name;
const label = (s) => s[0].toUpperCase() + s.slice(1);
const pct = (x) => n(x * 100) + '%';
const T = {};
function table(head, rows) {
  if (!rows.length) throw new Error('Empty table ' + head.join(' / '));
  const all = [head, ...rows].map((row) => row.map((v) => String(v).replaceAll('|', '&#124;')));
  const widths = head.map((_, i) => Math.max(3, ...all.map((row) => row[i].length)));
  const padded = widths.reduce((s, w) => s + w + 3, 1) <= 80;
  const put = (row) => padded ? '| ' + row.map((s, i) => s.padEnd(widths[i])).join(' | ') + ' |' : '|' + row.join('|') + '|';
  const result = [put(all[0]), '|' + widths.map((k) => '-'.repeat(padded ? k + 2 : 3)).join('|') + '|', ...all.slice(1).map(put)];
  if (all.some((r) => r.length !== head.length)) throw new Error('Wrong cells for ' + head.join(' / '));
  return result.join('\n');
}
function wrap(s, bullet = true) {
  let line = bullet ? '- ' : '';
  const out = [];
  for (const word of s.replaceAll('; ', ', ').replaceAll(': ', ' — ').split(' ')) {
    if (line.length + word.length > 80) { out.push(line.trimEnd()); line = bullet ? '  ' : ''; }
    line += word + ' ';
  }
  return out.concat(line.trimEnd()).join('\n');
}
const volume = GEOMETRY.mass.reduce((v, b) => v + b.max.reduce((k, x, i) => k * (x - b.min[i]), 1), 0);
const columns = new Uint16Array(10000);
for (const { min: a, max: b } of GEOMETRY.mass) {
  for (let x = a[0]; x < b[0]; x += 5) for (let z = a[2]; z < b[2]; z += 5)
    columns[(x + 190) * 20 + (z + 295) / 5] += b[1] - a[1];
}
T.summary = table(['Checked quantity', 'Result'], [
  ['Main legs, rooms and connecting ways', [LEGS.length, ROOMS.length, ALL.length - LEGS.length - ROOMS.length].join(' / ')],
  ['Named pieces and split floor rectangles', ALL.length + ' / ' + SLICE.floors.length],
  ['Openings and exposed edge spans', SLICE.gates.length + ' / ' + whole(GEOMETRY.edges.length)],
  ['Named anchors', SLICE.anchors.length],
  ['Drop samples and distinct landing cells', ['samples', 'cells'].map((k) => whole(LANDINGS.reduce((v, a) => v + a[k], 0))).join(' / ')],
  ['Deepest open drop', DEEPEST.d + ' m off ' + DEEPEST.from],
  ['Packed background solids', whole(GEOMETRY.mass.length)],
  ['Volume occupied by those solids', pct(volume / 500 ** 3)],
  ['Least building in a 5 × 5 m column', Math.min(...columns) + ' m'],
]);
T.stages = table(['Through', 'Pieces', 'Openings', 'Anchors'], STAGES.map((s) => [name(s.district), s.pieces, s.gates, s.anchors]));
T.sums = table(['Band', 'Places', 'Hubs', 'Set pieces', 'Ground m²', 'Camps'], SIDES.map((s) =>
  [label(s.side), s.places, s.hubs, s.places - s.hubs, whole(s.ground), s.camps]));
T.city = table(['Place', 'Kind', 'Band', 'Levels', 'Height m', 'Ground m²'], [...CITY].sort((a, b) => b.middle - a.middle)
  .map((c) => [c.name, c.kind, c.side, range(c.levels), range(c.box.slice(2, 4)), whole(c.ground)]));
const cities = new Map(CITY.map((c) => [c.id, c.name]));
T.links = table(['From', 'To', 'Route', 'm'], LINKS.filter((l) => l.from)
  .map((l) => [cities.get(l.a), cities.get(l.b), l.how, n(l.long)]));
T.pockets = POCKETS.map(([id, level, owner, , trip]) =>
  wrap('**' + id + '** at level ' + level + ' in ' + cities.get(owner) + '. Travel ' + trip + '.')).join('\n');
T.grates = table(['Floor', 'x', 'y', 'z', 'Size m'], GRATES.map((g) => [g.floor, ...g.at, g.size.join(' × ')]));
T.up = table(['Leg', 'Open', 'Upper share', 'Reservations in view'], UP.map((u) => [u.id, pct(u.sky), pct(u.city), u.names.slice(0, 2).join(', ') || '—']));
T.shafts = table(['Patch', 'Size m', 'Upper crossing', 'x', 'z'], SHAFTS.flatMap(({ c, through }) =>
  (through.length ? through : [null]).map((h) => [c.v.id, [c.lx, c.lz].join(' × '), h?.o.name ?? 'Open', h ? n(h.x) : '—', h ? n(h.z) : '—'])));
T.slots = wrap('The ' + SLOTS.length + ' cuts reserve ' + whole(SLOTS.reduce((v, s) => v + s.m2, 0)) +
  ' m² in aggregate across upper sites. The largest share within any single reservation is ' + pct(Math.max(...CITY.map((c) => c.slots ?? 0))) + '.', false);

T.walk = table(['Mission', 'Route m', 'Run s', 'Fight s', 'Talk s', 'Total min'], WALKS.map((w) =>
  [w.name, whole(w.d), whole(w.walk), w.fight, w.talk, n(w.total / 60)])) + '\n\n' +
  WALKS.map((w) => wrap('**' + w.name + '** passes through ' + w.path.join(' → ') + '.')).join('\n');
T.train = table(['From', 'To', 'Plan m', 'Bound s'], RIDES.map((r) => [name(r.from), name(r.to), n(r.d), n(r.t)]));
T.play = table(['District', 'Story', 'Side', 'Board', 'Repeat session'], PLAY.map((t) =>
  [name(t.place), ...[t.story, t.once, t.board, t.evening].map((x) => n(x / 60))]));
T.laps = table(['District', 'Camp loop m', 'Loop s', 'Camp to elite m'], LAPS.map((l) =>
  [name(l.place), n(l.d), n(l.lap), n(l.elite)]));
T.purse = table(['Leg', 'People', 'Street', 'Next', 'Far', 'Mirror', 'All'], PURSE.map((t) =>
  [t.id, ...[t.people, t.street, t.next, t.far, t.mirror, t.all].map(whole)]));

for (const p of DISTRICTS) {
  const legs = LEGS.filter((v) => v.place === p), rooms = ROOMS.filter((v) => v.place === p);
  T['legs-' + p] = table(['Leg', 'Name', 'L × W × H m', 'Floor', 'Facing', 'Lit'], legs.map((v) =>
    [v.id, v.name, [n(v.long), v.w, v.h].join(' × '), range([v.height(0), v.height(v.long)]), n(v.bearing) + '°', pct(v.lit)]));
  T['rooms-' + p] = table(['ID', 'Room', 'Kind', 'Size m', 'Floor', 'Ways'], rooms.map((v) =>
    [v.id, v.name, v.kind, [n(v.rect.x1 - v.rect.x0), n(v.rect.z1 - v.rect.z0)].join(' × '), v.y, v.ways?.length ?? 0]));
  T['anchors-' + p] = table(['ID', 'Use', 'Floor', 'x, y, z'], SLICE.anchors.filter((a) => a.district === p)
    .map((a) => [a.id, a.kind, a.floor, a.at.map(n).join(', ')]));
  const detail = [];
  for (const v of legs) {
    const over = v.over?.map(([at, , , what]) => what + ' at ' + at + ' m');
    detail.push(wrap('**' + v.id + '** frames ' + v.mark[0] + '.' + (over?.length ? ' Overhead structures include ' + over.join(', ') + '.' : '')));
  }
  for (const [kind, a, b, s] of LEAPS) if (byId.get(a).place === p) detail.push(wrap('**' + label(kind) + ' · ' + a + ' → ' + b + '** — ' + s + '.'));
  for (const [a, say, eye] of VIEWS) if (byId.get(a).place === p) detail.push(wrap('At ' + a + ' (' + eye.join(', ') + '), look for ' + say + '.'));
  T['notes-' + p] = detail.join('\n');
  if (p === 'square' || p === 'station') T['boxes-' + p] = table(['ID', 'x', 'z', 'Slope', 'y', 'H'], SLICE.floors.filter((f) => f.district === p)
    .map((f) => [f.id, range(f.floor.slice(0, 2)), range(f.floor.slice(2, 4)), f.y[0] === f.y[1] ? '—' : f.axis, range(f.y), f.h]));
}

T.shots = Object.entries(Object.groupBy(SHOTS, ([s]) => s.split('/')[0])).map(([dir, list]) =>
  '**' + dir + '**\n\n' + table(['Painting', 'Stand', 'x, y, z', 'Facing', 'Redraw'], list.map(([key, at, p, q, note]) => [
    key.split('/')[1], at, p.map(n).join(', '), n((Math.atan2(q[0] - p[0], p[2] - q[2]) * 180 / Math.PI + 335) % 360) + '°', note ? 'yes' : '—',
  ]))).join('\n\n');
T.shotsum = wrap(SHOTS.filter((s) => s[4]).length + ' of the ' + SHOTS.length +
  ' art references carry a redraw note in the source. The flag records a change of composition. Visual approval requires a game capture.', false);

const file = new URL('../plans/NINE-DRAGON-CITY-SAGA/2026-12-19-opus-stack-PLAN.md', import.meta.url);
const before = readFileSync(file, 'utf8'), used = new Set();
const output = before.replace(/<!-- table:([\w-]+) -->[\s\S]*?<!-- \/table -->/g, (_, key) => {
  if (!T[key]) throw new Error('Unknown table ' + key);
  if (used.has(key)) throw new Error('Duplicate table ' + key);
  used.add(key);
  return '<!-- table:' + key + ' -->\n\n' + T[key] + '\n\n<!-- /table -->';
});
for (const key of Object.keys(T)) if (!used.has(key)) throw new Error('Missing table ' + key);
for (const [i, line] of output.split('\n').entries()) if (line.length > 80 && !line.startsWith('!['))
  throw new Error('Wide line ' + (i + 1) + ' at ' + line);
if (process.argv.includes('--check')) {
  if (output !== before) throw new Error(`${file.pathname} is stale`);
} else writeFileSync(file, output);
console.log(used.size + ' stack plan sections ' + (process.argv.includes('--check') ? 'current' : 'generated'));
