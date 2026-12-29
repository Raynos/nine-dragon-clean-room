// A map of construction and camera leads, generated offline from the same
// measurements as coverage.json. Never mark a view good by counting metres.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { indexOf } from './space.mjs';

export function ownerList(bounds) {
  // Zero remains outside, even where the nearest named stop is close.
  return ['', ...new Set(bounds.boxes.map(b => b.key))];
}

// Each row has cell, owner, gross volume, body-connected volume, estimated
// umbrella volume and a real connected metre centre (or -1 where none
// belongs to the slice). Cut cells and cut *metres* can have several owners.
export function volumes({ width: w, half, side: s, n, plane, low }, bounds, walk, glide) {
  const rows = [], owners = ownerList(bounds);
  const inside = new Uint8Array(s ** 3);
  for (let c = 0; c < n ** 3; c++) {
    const [x0, y0, z0] = low(c);
    const end = [x0 + s, y0 + s, z0 + s], per = new Map();
    let rest = s ** 3, open = 0, down = 0, best = -1, distance = Infinity;
    inside.fill(0);
    for (const { min: l, max: h, key } of bounds.boxes) {
      const a = Math.max(l.x + half, x0), b = Math.max(l.y, y0), d = Math.max(l.z + half, z0);
      const u = Math.min(h.x + half, end[0]), v = Math.min(h.y, end[1]), t = Math.min(h.z + half, end[2]);
      if (a >= u || b >= v || d >= t) continue;
      if (!per.has(key)) per.set(key, [c, owners.indexOf(key), 0, 0, 0, -1]);
      const row = per.get(key), size = (u - a) * (v - b) * (t - d);
      row[2] += size;
      rest -= size;
      for (let y = Math.floor(b); y < v; y++) for (let z = Math.floor(d); z < t; z++) {
        const base = y * plane + z * w;
        const fyz = (Math.min(y + 1, v) - Math.max(y, b)) * (Math.min(z + 1, t) - Math.max(z, d));
        for (let x = Math.floor(a); x < u; x++) {
          const i = base + x, f = fyz * (Math.min(x + 1, u) - Math.max(x, a));
          if (walk[i]) { row[3] += f; open -= f; }
          if (glide[i]) { row[4] += f; down -= f; }
          if (x + .5 >= a && x + .5 < u && y + .5 >= b && y + .5 < v && z + .5 >= d && z + .5 < t) {
            const k = ((y - y0) * s + z - z0) * s + x - x0;
            if (inside[k]) throw new Error('Overlapping territories in cell ' + c);
            inside[k] = 1;
            if (walk[i]) {
              const r = (x + .5 - x0 - s / 2) ** 2 + (y + .5 - y0 - s / 2) ** 2 + (z + .5 - z0 - s / 2) ** 2;
              if (r < (row[6] ?? Infinity)) { row[5] = i; row[6] = r; }
            }
          }
        }
      }
    }
    if (rest < -1e-6) throw new Error('Over-assigned volume ' + c);
    for (const row of per.values()) rows.push(row.slice(0, 6));
    if (rest < 1e-6) continue;
    for (let y = 0; y < s; y++) for (let z = 0; z < s; z++) {
      const base = (y0 + y) * plane + (z0 + z) * w + x0;
      for (let x = 0; x < s; x++) {
        const i = base + x;
        if (glide[i]) down++;
        if (!walk[i]) continue;
        open++;
        if (inside[(y * s + z) * s + x]) continue;
        const r = (x + .5 - s / 2) ** 2 + (y + .5 - s / 2) ** 2 + (z + .5 - s / 2) ** 2;
        if (r < distance) { best = i; distance = r; }
      }
    }
    rows.push([c, 0, rest, open, down, best]);
  }
  return rows;
}

// Separate floors by two-way steps, cell, district and 4 m height band.
// Never let a long stair, one-way drop or thin ceiling certify another room.
// Each row has cell, owner, total samples, outside-street samples, samples
// reached from ordinary marks, samples with a path to a mark, minimum and
// maximum Y, a floor witness (prefer a gap), and a second witness in a
// named street when the layer contains both. No inferred stand positions.
export function layers(graph, bounds, linked, byFoot, back) {
  const { points, from, outgoing } = graph, count = points.length;
  const district = ownerList(bounds), key = new Int32Array(count).fill(-1);
  const seen = new Uint8Array(count), street = new Uint8Array(count), queue = new Uint32Array(count);
  const rows = [], unused = new Uint32Array(25 ** 3);
  for (let i = 0; i < count; i++) {
    const p = points[i], c = indexOf(...p);
    if (c < 0) continue;
    if (!linked[i]) { unused[c]++; continue; }
    const bank = district.indexOf(bounds.territory(p));
    if (bank < 0) throw new Error('Unknown territory');
    key[i] = (c * district.length + bank) * 5 + Math.floor((p[1] % 20) / 4);
    street[i] = +!!bounds.street(p);
  }
  for (let i = 0; i < count; i++) {
    if (seen[i] || key[i] < 0) continue;
    const group = Math.floor(key[i] / 5), c = Math.floor(group / district.length), bank = group % district.length;
    let n = 1, gaps = 0, foot = 0, out = 0, min = Infinity, max = -Infinity;
    const sum = [[0, 0, 0], [0, 0, 0]];
    queue[0] = i;
    seen[i] = 1;
    for (let j = 0; j < n; j++) {
      const q = queue[j], p = points[q], goal = sum[street[q]];
      if (!street[q]) gaps++;
      foot += byFoot[q];
      out += back[q];
      for (let a = 0; a < 3; a++) goal[a] += p[a];
      min = Math.min(min, p[1]);
      max = Math.max(max, p[1]);
      for (let a = from[q]; a < from[q + 1]; a++) {
        const v = outgoing[a];
        if (seen[v] || key[v] !== key[i]) continue;
        let reverse = false;
        for (let b = from[v]; b < from[v + 1]; b++) if (outgoing[b] === q) { reverse = true; break; }
        if (reverse) { seen[v] = 1; queue[n++] = v; }
      }
    }
    const best = [Infinity, Infinity], sample = [null, null];
    for (let j = 0; j < n; j++) {
      const q = queue[j], v = street[q], p = points[q], size = v ? n - gaps : gaps;
      let cost = 0;
      for (let a = 0; a < 3; a++) cost += (p[a] - sum[v][a] / size) ** 2;
      if (cost < best[v]) { best[v] = cost; sample[v] = p; }
    }
    rows.push([c, bank, n, gaps, foot, out, min, max, ...(sample[0] ?? sample[1]), ...(gaps && sample[1] || [])]);
  }
  rows.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[6] - b[6] || b[2] - a[2] || a[8] - b[8] || a[10] - b[10]);
  return { rows, unused: Array.from(unused) };
}

export function inventory(out, info, bodies, bounds, floors) {
  const add = (rows, k, inside = false) => rows.reduce((total, r) => total + (inside && !r[1] ? 0 : r[k]), 0);
  for (const [group, inner] of [['all', false], ['district', true]]) {
    for (const [k, column] of [['m3', 2], ['connected', 3], ['downhill', 4]]) {
      if (Math.abs(add(bodies, column, inner) - info.volume.totals[group][k]) > .001) throw new Error(group + ' lost ' + k);
    }
  }
  const union = info.floors.totals.union;
  if (add(floors.rows, 2) !== union.inside || add(floors.rows, 2, true) !== union.territory ||
      add(floors.rows, 3, true) !== union.territory - union.both || add(floors.rows, 3) !== union.inside - union.card ||
      add(floors.rows, 2) + floors.unused.reduce((a, b) => a + b, 0) !== info.floors.totals.nav.inside) throw new Error('Missing floor');
  const data = { city: info.city, ground: info.ground, ways: info.ways, cards: info.cards, owners: ownerList(bounds),
    blocks: bodies, levels: floors.rows, unused: floors.unused };
  writeFileSync(join(out, 'layers.json'), JSON.stringify(data) + '\n');
}
