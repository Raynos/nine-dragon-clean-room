// Which painted openings have physical space behind them? Include old
// counters and rooms even when a district may later hide the whole face.
// A graph path alone is insufficient if a box still fills the doorway.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { walls } from './rooms/walls.mjs';

const count = (row, field) => { row[field] = (row[field] ?? 0) + 1; };
const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const snap = (p, q) => q && dist(p, q) < .58 && Math.abs(q.y - p.y) < .25;
export function probeDoor(nav, step, depth, blockers) {
  const at = step(1), inside = step(-Math.min(1.22, depth - .5));
  const a = nav.nearest(at, .57), b = nav.nearest(inside, .57);
  const front = snap(at, a), inner = snap(inside, b);
  const short = (a, b) => {
    const way = nav.path(a, b, 16000, true);
    return way && way.reduce((n, p, i) => n + dist(p, way[i - 1] ?? a), 0) < dist(a, b) + 1.7;
  };
  const twoWay = !!(front && inner && short(a, b) && short(b, a));
  const status = blockers.length ? 'solid' : !front ? 'no landing' : !inner ? 'no interior floor' :
    !twoWay ? 'no short walk' : 'needs player check';
  return { inside: inner ? b : null, twoWay, status };
}

export async function doors(out, game, list, openings) {
  const { nav, load, groundOf } = game;
  const [{ inCity, jointOf }, { roomName }, { roomOf }, { whose }, { makeRoom, faults }] = await Promise.all([
    'src/fronts/form.ts', 'src/fronts/plain.ts', 'src/zone/rooms/open/bays.ts', 'src/zone/city/district.ts',
    'src/zone/rooms/open/room.ts',
  ].map(load));
  const known = new Set(openings.map(q => q.id)), rooms = [], wanted = [], counts = {};
  const { solids, overlap } = await walls(game);
  for (const { cell, f, b, kind } of list) {
    const id = roomName(f, b), line = roomOf(id, b, b.deep ?? f.deep);
    const [u, v] = jointOf(b), [x, y, z] = inCity(f, [u, v, f.before ?? 0]), a = f.turn * Math.PI / 180;
    const step = d => ({ x: x + Math.sin(a) * d, y: y + .055, z: z + Math.cos(a) * d });
    const at = step(1), outside = nav.nearest(at, .57);
    const card = whose(at, null), group = card?.partOf ?? card?.id ?? null;
    const q = { id, cell, kind, address: known.has(id), at: [x, y, z], turn: f.turn, name: line?.kind ?? null,
      card: card?.id ?? null, district: group, ground: groundOf(at), approach: snap(at, outside) ? outside : null };
    const total = counts[kind] ??= { generated: 0 };
    total.generated++;
    if (q.address) count(total, 'registeredCut');
    if (q.approach) count(total, 'landing');
    const made = line && makeRoom(line);
    if (made) {
      q.front = made.front;
      q.layout = faults(made);
      count(total, 'front-' + made.front);
      if (q.layout.length) count(total, 'layoutFault');
    }
    if (kind === 'counter' || !made) {
      q.status = made ? 'counter' : 'no fitted room';
      if (!made) count(total, 'unfitted');
      rooms.push(q);
      continue;
    }
    const { at: [aside, up, back], half: [hx, hy, hz] } = made.cut;
    if (![aside, up, back, hx, hy, hz].every(Number.isFinite)) throw new Error('Invalid cut dimensions ' + id);
    const rot = { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) };
    const body = { ...step(-.445), y: y + .96, hx: .292, hy: .814, hz: .735, rot };
    const hits = new Set();
    solids.any(body, (box, data) => {
      if (box.edge || data.source.endsWith('/lens') || !overlap(box, body)) return false;
      hits.add(data.source);
      return false;
    });
    q.blockers = [...hits];
    if (hits.size) count(total, 'solid');
    Object.assign(q, probeDoor(nav, step, hz * 2, q.blockers));
    if (q.twoWay) count(total, 'shortPath');
    if (q.status === 'needs player check') count(total, 'candidate');
    const centre = step(back);
    wanted.push({ id, cell, door: [x, y, z], turn: f.turn, hole: { ...line.hole, x: -aside },
      box: { x: centre.x + aside * Math.cos(a), y: y + up, z: centre.z - aside * Math.sin(a), hx, hy, hz, rot } });
    rooms.push(q);
  }
  writeFileSync(join(out, 'painted-doors.json'), JSON.stringify(rooms) + '\n', { flag: 'wx' });
  writeFileSync(join(out, 'painted-wanted.json'), JSON.stringify(wanted) + '\n', { flag: 'wx' });
  return counts;
}
