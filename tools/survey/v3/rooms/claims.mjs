// Keep the original critical path, named places, active play spaces and views.
// The paired survey also supplies timed tracks, water and closures.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { blocks } from './walls.mjs';
import { xyz } from '../space.mjs';
import { bit } from '../volume.mjs';
import { yaw } from '../geometry.mjs';

// Active work that postdates the reference game. Reserve the whole space on
// older measurements too. Any larger areas in a newer card take effect below.
export const pilots = {
  'engine-watch': { min: { x: -216.1, y: 471.6, z: -132 }, max: { x: -182.9, y: 496, z: -123.27 } },
  'meal-rail': { min: { x: 52.2, y: 204.8, z: -12.9 }, max: { x: 111.9, y: 217.6, z: 8.65 } },
  'bowl-web': { min: { x: 58.4, y: 199.4, z: 2.8 }, max: { x: 93.2, y: 214.5, z: 15.2 } },
  'runaway-stair': { min: { x: 118, y: 329, z: -139 }, max: { x: 138, y: 427, z: -108 } },
  'runaway-roof': { min: { x: 130, y: 411, z: -142 }, max: { x: 169, y: 435, z: -104 } },
};

const N = '(-?\\d+(?:\\.\\d+)?)';
const forms = [
  'x: ' + N + ', y: ' + N + ', z: ' + N,
  '\\bV\\(' + N + ', ' + N + ', ' + N + '\\)',
  '\\[' + N + ', ' + N + ', ' + N + '\\]',
].map((s) => new RegExp(s, 'g'));

export function reserve(city, { read, desktop }, existing, inventory) {
  const claims = blocks(), count = {};
  const place = (box, reason) => {
    claims.put(box, reason);
    const k = reason.split('/')[0];
    count[k] = (count[k] ?? 0) + 1;
  };
  function keep([x, y, z], reason, r = .82, h = 2.05) {
    if (!Number.isFinite(x + y + z)) throw new Error('Missing claim position ' + reason);
    place({ x, y: y + (h - .3) / 2, z, hx: r, hy: (h + .3) / 2, hz: r }, reason);
  }
  function protect({ min: a, max: b }, reason) {
    place({ x: (b.x + a.x) / 2, y: (b.y + a.y) / 2, z: (b.z + a.z) / 2,
      hx: (b.x - a.x) / 2, hy: (b.y - a.y) / 2, hz: (b.z - a.z) / 2 }, reason);
  }
  for (const [id, box] of Object.entries(pilots)) protect(box, 'pilot/' + id);
  for (let i = 0; i < 50; i++) {
    const ends = [-19, -12].flatMap((q) => [i, i + 1].map((k) => existing.spot(-14.5 + k * 24.9 / 50, q)));
    const low = (k) => Math.min(...ends.map((p) => p[k])) - .1, high = (k) => Math.max(...ends.map((p) => p[k])) + .1;
    protect({ min: { x: low(0), y: 249.8, z: low(2) }, max: { x: high(0), y: 255, z: high(2) } }, 'pilot/market-yard');
  }
  for (const t of existing.towers) if (['north tower', 'south tower'].includes(t.id)) {
    place({ x: t.x, y: (t.top + 249.8) / 2, z: t.z, hx: t.hx, hy: (t.top - 249.8) / 2, hz: t.hz,
      rot: yaw(t.yaw * Math.PI / 180) }, 'pilot/' + t.id);
  }
  for (const c of city.cards) {
    if (Object.hasOwn(pilots, c.id)) protect(c.box, 'pilot/' + c.id);
    if (c.story || c.waits) protect(c.box, 'independent/' + c.id);
    for (const box of c.leaps ?? []) protect(box, 'leap/' + c.id);
    for (const gate of c.ways ?? []) keep(xyz(gate.at), 'gate/' + c.id, gate.wide / 2 + .8, 3);
  }
  for (const r of inventory.known) {
    place(r.volume, 'card/' + r.id);
    keep(r.outside, 'exit/' + r.id, 1.2);
  }
  for (const mark of existing.uses) keep(xyz(mark), 'named/' + mark.who);
  for (const { p, key } of read(desktop, 'approaches')) keep(xyz(p), 'discovery/' + key, 1.15);
  for (const { p, key } of read(desktop, 'marks')) keep(xyz(p), 'mark/' + key, 1.15);
  const scene = read(desktop, 'scene');
  for (const { id, box } of scene.cuts) place(box, 'opening/' + id);
  for (const { id, ring, land } of scene.hooks) {
    keep(ring, 'iron/' + id, 1.6); keep(land, 'landing/' + id, 1.5);
  }
  for (const { id, path } of scene.rides) for (const p of path) keep(p, 'ride/' + id, 1.7, 3.3);
  for (const { mission, stops, legs } of read(desktop, 'campaign')) {
    for (const { at } of stops) keep(at, 'quest/' + mission, 3.5, 4);
    for (const leg of legs) for (const way of [leg.path, leg.back?.path]) for (const at of way ?? [])
      keep(at, 'route/' + mission, 1.45, 2.8);
  }
  // The script literals used in tools/zone/cuts also cover camera cues and
  // places that are only active for a story beat. Coalesce coincident points.
  const seen = new Set();
  for (const dir of ['src/one', 'src/zone', 'src/districts', 'src/dungeons']) {
    for (const file of readdirSync(join(city.root, dir), { recursive: true }).sort()) if (file.endsWith('.ts')) {
      const text = readFileSync(join(city.root, dir, file), 'utf8');
      for (const form of forms) for (const [, x, y, z] of text.matchAll(form)) {
        const at = [+x, +y, +z], key = at.join();
        if (+y <= 8 || seen.has(key)) continue;
        seen.add(key);
        keep(at, 'script/' + dir + '/' + file);
      }
    }
  }
  return { count, conflict(box) {
    let name;
    claims.any(box, (b, reason) => {
      if (!existing.overlap(box, b)) return false;
      name = reason;
      return true;
    });
    return name;
  } };
}

const protect = bit.water | bit.shore | bit.travel | bit.portal | bit.room | bit.person | bit.light | bit.changes;
// Test the actual horizontal projection of a yawed box against the metre squares.
// A bin touching the test hull counts, even when its centre is outside.
export function occupied({ width, half, plane, bins }, box, a, checkVoid = false) {
  const s = Math.sin(a), c = Math.cos(a), { x, y, z, hx, hy, hz } = box;
  const rx = Math.abs(c) * hx + Math.abs(s) * hz, rz = Math.abs(s) * hx + Math.abs(c) * hz;
  const edge = (Math.abs(c) + Math.abs(s)) / 2;
  if (x - rx <= -half || x + rx >= half || z - rz <= -half || z + rz >= half || y - hy < 0 || y + hy >= width) return 'outside';
  for (let k = Math.floor(z - rz); k < z + rz; k++) for (let i = Math.floor(x - rx); i < x + rx; i++) {
    const u = Math.abs((i + .5 - x) * c - (k + .5 - z) * s), v = Math.abs((i + .5 - x) * s + (k + .5 - z) * c);
    if (u >= hx + edge || v >= hz + edge) continue;
    for (let j = Math.floor(y - hy); j < y + hy; j++) {
      const flags = bins[(i + half) + (k + half) * width + j * plane];
      if (flags & protect) return Object.keys(bit).find((key) => flags & protect & bit[key]);
      if (checkVoid && u < hx - edge && v < hz - edge && Math.abs(j + .5 - y) < hy - .5 &&
        (flags & (bit.skin | bit.hull | bit.solid))) return 'interior skin';
    }
  }
}
