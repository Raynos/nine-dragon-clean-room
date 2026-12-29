// World convention shared with zone/rooms/open/room.ts. The lower centre
// of the street opening is the origin. Positive Z looks out, X is its right.
import { yaw } from '../geometry.mjs';
import { vec } from '../space.mjs';
import { sides } from './walls.mjs';
import { occupied } from './claims.mjs';
import { rim, courtyard, levelPad, bypass } from './deck.mjs';

export const profiles = [
  { kind: 'hall', wide: 6.4, deep: 5.6, high: 2.92, hole: { wide: 2.4, high: 2.42 } },
  { kind: 'house', wide: 4.4, deep: 4, high: 2.72, hole: { wide: 1.86, high: 2.32 } },
  { kind: 'shop', wide: 3.2, deep: 3.1, high: 2.58, hole: { wide: 1.62, high: 2.24 } },
];
const structure = new Set(['city/back wall', 'city/wall', 'city/house', 'city/wall block', 'city/shop', 'city/bay']);
const RIGHT = Math.PI / 2;
const size = (p) => ({ w: p.wide + .24, h: p.high + .12, d: p.deep + .42 });
const ray = (a) => ({ c: Math.cos(a), s: Math.sin(a) });
export function offset([x, y, z], { c, s }, u, h, v) {
  return [x + u * c + v * s, y + h, z - u * s + v * c];
}
function prism(foot, a, half, low, high, front, back) {
  const [x, y, z] = offset(foot, ray(a), 0, (low + high) / 2, (front + back) / 2);
  return { x, y, z, hx: half, hy: (high - low) / 2, hz: (front - back) / 2, rot: yaw(a) };
}
export function footprint(foot, a, profile) {
  const { w, h, d } = size(profile);
  return { room: prism(foot, a, w / 2, .02, h, 0, -d),
    shell: prism(foot, a, w / 2, -.18, h, 0, -d),
    approach: prism(foot, a, .71, .19, 2.18, 1.45, .015) };
}

// Three supported forms. A through room can have two real exits. Side rooms
// occupy an edge of the building, with the door perpendicular to the support.
export function offers(f, floor, cut, visit) {
  const seen = new Set(), source = [f.x, 0, f.z];
  function tryAt(kind, u, y, v, angle, profile) {
    const key = [kind, Math.round(u * 1.5), Math.round(y * 3), profile.kind].join(':');
    if (seen.has(key)) return;
    seen.add(key);
    visit({ kind, foot: offset(source, f, u, y, v), a: angle, profile });
  }
  floor.each(f.x, f.z, f.along + 8, (i, x, y, z) => {
    if (!floor.clear[i] || f.low > y + .22 || f.high < y + 2.2) return;
    const u = (x - f.x) * f.c - (z - f.z) * f.s;
    const v = (x - f.x) * f.s + (z - f.z) * f.c;
    if (v < .34 || v > 7.5 || Math.abs(u) > f.along + 1.3) return;
    const available = f.along - Math.abs(u);
    if (cut && v < 1.24 && 2 * f.depth >= 3.55 && 2 * f.depth <= 7 && available >= 1.78)
      tryAt('through', u, y, 0, f.a, { ...profiles[2], kind: 'link', deep: 2 * f.depth - .42 });
    for (const p of profiles) {
      const { w, d } = size(p);
      if (available >= w / 2 + .03) {
        if (cut && v < 1.24) tryAt('cut', u, y, 0, f.a, p);
        if (v > d + .34 && v < d + 1.24) tryAt('back', u, y, d, f.a, p);
      }
      if (Math.abs(v - w / 2) < .36) for (const k of [-1, 1]) {
        const at = u - k * .85;
        if (Math.abs(at) > f.along || Math.abs(at - k * d) > f.along) continue;
        tryAt(k < 0 ? 'left' : 'right', at, y, w / 2, f.a + k * RIGHT, p);
      }
    }
  });
}

// Six checks at two distances force a landing wide enough to turn onto
// the street from either side. Never snap to a stair on a floor above.
export function mat(floor, foot, a) {
  const seen = new Set(), direction = ray(a);
  for (const v of [.69, 1.21]) for (const u of [0, -.44, .44]) {
    const i = floor.snap(...offset(foot, direction, u, 0, v));
    if (i < 0) return;
    seen.add(i);
  }
  return seen.size === 6 ? [...seen] : undefined;
}

export function displaces(floor, room, a) {
  const { x, y, z, hx, hy, hz } = room, { c, s } = ray(a);
  let index;
  floor.each(x, z, Math.hypot(hx, hz) + .42, (i, u, v, w) => {
    if (v < y - hy - 1.96 || v > y + hy + .25) return;
    if (Math.abs((u - x) * c - (w - z) * s) <= hx + .27 && Math.abs((u - x) * s + (w - z) * c) <= hz + .17) {
      index = i;
      return true;
    }
  });
  return index;
}

function onRock(land, foot, a, { w, d }) {
  const ax = ray(a), m = Math.ceil(w / .45), n = Math.ceil(d / .45);
  for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) {
    const [x, y, z] = offset(foot, ax, i * w / m - w / 2, 0, -j * d / n);
    if (land.height(x, z) > y + .035) return true;
  }
  return false;
}

export function examine(site, ctx, reject) {
  const { foot, a, kind, profile } = site;
  const { floor, world, groundOf, claims, existing } = ctx;
  const { land, solids, cutRooms, overlap, whose } = existing;
  const cut = kind === 'cut' || kind === 'through', axis = ray(a), { d } = size(profile);
  const landing = mat(floor, foot, a);
  if (!landing) return reject('landing');
  const { room, shell, approach } = footprint(foot, a, profile);
  const at = vec(offset(foot, axis, 0, .05, .7)), owner = groundOf(at);
  if (!owner || groundOf(room) !== owner) return reject('district');
  const voice = whose(at, null), part = voice?.id;
  if (voice && (voice.story || voice.waits || (voice.partOf ?? voice.id) !== owner)) return reject('ownership', part);
  let exit, back;
  if (kind === 'through') {
    const other = offset(foot, axis, 0, 0, -d), remote = mat(floor, other, a + Math.PI);
    if (!remote || groundOf(vec(other)) !== owner) return reject('second exit');
    exit = { foot: other, landing: remote };
    back = footprint(other, a + Math.PI, profile).approach;
  }
  const conflict = claims.conflict(shell) || claims.conflict(approach) || (back && claims.conflict(back));
  if (conflict) return reject('reserved/' + conflict.split('/')[0], conflict);
  const busy = occupied(world, shell, a, !cut);
  if (busy) return reject('metre/' + busy);
  const lost = displaces(floor, room, a);
  let pad;
  if (lost !== undefined) {
    if (ctx.graph && !cut && kind !== 'rim') pad = levelPad(floor, room, a);
    if (!pad) return reject('covered floor', lost);
    if (landing.some((i) => pad.includes(i))) return reject('covered approach', lost);
    if (!bypass(ctx.graph, pad, new Set(), room)) return reject('pinched path', lost);
  } else if (kind === 'court') return reject('missing foundation');
  if (onRock(land, foot, a, size(profile))) return reject('rock');
  for (const b of [approach, back]) if (b && solids.any(b, (q) => overlap(q, b))) return reject('blocked entrance');
  if (!exit && (kind === 'court' || cut)) {
    const other = offset(foot, axis, 0, 0, -d), remote = mat(floor, other, a + Math.PI);
    if (remote && remote.every((i) => !pad?.includes(i)) && groundOf(vec(other)) === owner) {
      const rear = footprint(other, a + Math.PI, profile).approach;
      if (!claims.conflict(rear) && !occupied(world, rear, a) && !solids.any(rear, (q) => overlap(q, rear))) {
        exit = { foot: other, landing: remote };
        back = rear;
      }
    }
  }
  const affected = [];
  let locked;
  solids.any(room, (q, data) => {
    if (!overlap(q, room)) return false;
    if (!cut || !data.cut) { locked = data.source; return true; }
    affected.push(q);
  });
  if (locked) return reject('occupied', locked);
  if (cut) {
    if (!affected.length) return reject('missing wall');
    const fit = cutRooms(affected.map((q) => ({ ...q })), [{ id: 'trial', group: owner, box: room }]);
    if (fit.left.length) return reject('cut/' + fit.left[0].why);
    if (!fit.cut) return reject('no opening');
  }
  return { ...site, owner, part, room, landing, exit, approach, back, affected, pad };
}

export function search(ctx) {
  const { floor, existing } = ctx;
  const sites = [], examples = {}, rejections = {}, byDistrict = {};
  let attempts = 0;
  function trial(source, support) {
    return (offer) => {
      attempts++;
      const site = examine(offer, ctx, (reason, blocker) => {
        rejections[reason] = (rejections[reason] ?? 0) + 1;
        const k = ctx.groundOf(vec(offer.foot)) ?? 'outside';
        const rows = (byDistrict[k] ??= {});
        rows[reason] = (rows[reason] ?? 0) + 1;
        examples[reason] ??= { ...offer, source, blocker };
      });
      if (site) sites.push({ ...site, source, support });
    };
  }
  for (let i = 0; i < existing.walls.length; i++) {
    const { b, source, cut } = existing.walls[i];
    if (cut && !structure.has(source)) continue;
    for (const f of sides(b)) offers(f, floor, cut, trial(source, i));
  }
  for (let i = 0; i < (existing.decks?.length ?? 0); i++) {
    const { b, source } = existing.decks[i];
    if (source.startsWith('city/') && !structure.has(source) && source !== 'city/floor') continue;
    const check = trial(source, existing.walls.length + i);
    rim(b, floor, profiles, check);
    if (ctx.graph) courtyard(b, floor, profiles, check);
  }
  return { sites, attempts, rejections, examples, byDistrict };
}
