import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { vec, xyz } from '../space.mjs';
import { sub } from '../geometry.mjs';

const elevated = new Set(['four-towers', 'new-tower', 'white-wards', 'hanging-village']);
export function demand(banks) {
  return Object.fromEntries(Object.keys(banks).map((id) => {
    const n = elevated.has(id) ? 2 : 1;
    return [id, { rooms: 40 * n, route: 10 * n, fight: 7 * n, trade: 8 * n, home: 9 * n, secret: 6 * n }];
  }));
}

const distance = (p, q) => Math.hypot(...sub(p, q));
const along = (p, a, d) => [p[0] + Math.sin(a) * d, p[1] + .05, p[2] + Math.cos(a) * d];
const length = (a, path) => path.reduce((sum, b, i) => sum + distance(xyz(path[i - 1] ?? a), xyz(b)), 0);

// Reconstruct the two-way walk to service range. Require the path to cross this
// opening and stay local. A route round the block to a different door is no proof.
export function through(path, foot, turn, halfWidth, height) {
  const a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  let d, side, up;
  for (const { x, y, z } of path) {
    const X = x - foot[0], Z = z - foot[2], D = X * s + Z * c, S = X * c - Z * s, H = y - foot[1];
    if (d !== undefined && D !== d && d * D <= 0) {
      const t = d / (d - D), h = up + t * (H - up);
      if (Math.abs(side + t * (S - side)) <= halfWidth && h >= -.2 && h <= height - 1.7) return true;
    }
    d = D; side = S; up = H;
  }
  return false;
}
export function trace(nav, foot, turn, hole, at) {
  const street = nav.nearest(vec(along(foot, turn * Math.PI / 180, 1.5)), .7);
  if (!street) return { issue: 'no street' };
  const options = new Map();
  for (let i = -6; i <= 6; i++) for (let k = -6; k <= 6; k++) {
    const f = nav.nearest({ x: at.x + .2 * i, y: at.y, z: at.z + .2 * k }, .3);
    if (f && Math.abs(f.y - at.y) < .3 && Math.hypot(f.x - at.x, f.z - at.z) <= 1.2)
      options.set(xyz(f).join(), f);
  }
  const targets = [...options.values()].sort((a, b) => distance(xyz(a), xyz(at)) - distance(xyz(b), xyz(at)));
  for (const goal of targets) {
    const cap = distance(xyz(goal), xyz(street)) + 4;
    const walk = (a, b) => {
      const path = nav.path(a, b, 20000, true);
      if (!path || length(a, path) > cap || !through([a, ...path], foot, turn, hole.wide / 2, hole.high)) return;
      return { metres: length(a, path), path: [a, ...path].map(xyz) };
    };
    const enter = walk(street, goal), exit = enter && walk(goal, street);
    if (enter && exit) return { enter, exit };
  }
  return { issue: targets.length ? 'no direct return through this opening' : 'no service floor' };
}

export async function inventory({ root, load, cards, banks, groundOf, nav }) {
  const [room, { ROOMS }, well, square, { turnOf, thresholdOf }, { WAY_IN }] = await Promise.all([
    'src/zone/rooms/card.ts', 'src/zone/city/cuts-now.ts', 'src/districts/the-well/rooms-open.ts',
    'src/districts/dragon-gate/rooms-open.ts', 'src/zone/rooms/open/card-room.ts', 'src/districts/dragon-gate/plan.ts',
  ].map(load));
  const known = [], street = [], cuts = new Set();
  for (const c of cards) {
    const path = 'src/districts/' + c.id + '/indoors.ts';
    if (!existsSync(join(root, path))) continue;
    const { indoors = [] } = await load(path);
    for (const q of indoors) {
      const outside = room.goesOut(q).at;
      known.push({ id: c.id + '/' + q.id, owner: c.partOf ?? c.id, ground: groundOf(outside), street: !!q.street,
        volume: room.hull(q), foot: thresholdOf(q), turn: turnOf(q), outside: xyz(outside), inner: xyz(room.comesIn(q).at) });
    }
  }
  const add = (owner, foot, turn, hole, inside, kind) => {
    const claim = known.find((r) => r.street && distance(r.foot, foot) < .05);
    const cut = ROOMS.find((r) => {
      const b = r.box, a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0;
      return distance(along([b.x, b.y - b.hy, b.z], a, b.hz), foot) < .16;
    });
    if (cut && cuts.has(cut.id)) throw new Error('Shared cut ' + cut.id);
    if (cut) cuts.add(cut.id);
    street.push({ id: inside.id, owner, ground: groundOf(vec(foot)), foot, turn, hole, kind, card: claim?.id, cut: cut?.id,
      paintedOnPhone: !!inside.painted, route: trace(nav, foot, turn, hole, inside.at) });
  };
  const served = well.insides();
  well.streetRooms().forEach(({ foot, turn, made }, i) => add('the-well', foot, turn, made.line.hole, served[i], made.line.kind));
  for (const q of square.insides()) if (q.card) add('dragon-gate', thresholdOf(q.card), turnOf(q.card), WAY_IN, q, 'card');
  const unmatched = ROOMS.filter((r) => !cuts.has(r.id));
  const goals = demand(banks);
  const byOwner = Object.fromEntries(Object.keys(goals).map((id) => {
    const open = street.filter((r) => r.owner === id), local = known.filter((r) => r.owner === id);
    return [id, { ...goals[id], physical: open.length, cuts: open.filter((r) => r.cut).length,
      walks: open.filter((r) => r.route.enter).length, painted: open.filter((r) => r.paintedOnPhone).length,
      older: local.length, conversion: local.filter((r) => !r.street).length }];
  }));
  return { byOwner, street, known, unmatched, independent: known.filter((r) => !goals[r.owner]).map((r) => r.id) };
}
