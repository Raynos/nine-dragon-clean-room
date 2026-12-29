// A painted awning or sign can fill the opening without any collision body.
// Intersect both captured triangle streams against the proposed rooms in place.
import { openSync, closeSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { sub, cross, dot, vertices, basis } from '../geometry.mjs';

export function inspectBox(b) {
  const axes = basis(b.rot), centre = [b.x, b.y, b.z];
  const local = (p) => {
    const d = sub(p, centre);
    return [dot(d, axes[0]), dot(d, axes[1]), dot(d, axes[2])];
  };
  const sizes = [b.hx, b.hy, b.hz];
  const inside = (p) => local(p).every((v, i) => Math.abs(v) <= sizes[i] + .002);
  function intersects(a, b, c) {
    const p = local(a), q = local(b), r = local(c);
    for (let i = 0; i < 3; i++)
      if (Math.max(p[i], q[i], r[i]) < -sizes[i] || Math.min(p[i], q[i], r[i]) > sizes[i]) return false;
    function apart(n) {
      const span = Math.abs(n[0]) * sizes[0] + Math.abs(n[1]) * sizes[1] + Math.abs(n[2]) * sizes[2];
      const x = dot(p, n), y = dot(q, n), z = dot(r, n);
      return Math.max(x, y, z) < -span || Math.min(x, y, z) > span;
    }
    const edges = [sub(q, p), sub(r, q), sub(p, r)];
    if (apart(cross(edges[0], edges[1]))) return false;
    for (const [i, j, k] of edges) if (apart([0, k, -j]) || apart([-k, 0, i]) || apart([j, -i, 0])) return false;
    return true;
  }
  return { inside, intersects };
}

const batch = 1 << 15, pitch = 4;
const tile = (x) => Math.floor(x / pitch);
const flat = (x, y, z) => ((y + 1) * 128 + z + 64) * 128 + x + 64;
const low = (x, a, b) => tile(Math.max(-250, Math.min(x, a, b)));
const high = (x, a, b) => tile(Math.min(250, Math.max(x, a, b)));

export function indexSites(sites) {
  const bins = new Map(), probes = [];
  for (const q of sites) {
    // Keep the threshold itself. Ignore only the first six centimetres of floor finish.
    const room = { ...q.room, y: q.room.y + .03, hy: q.room.hy - .03 };
    const boxes = [room, q.approach, q.back, ...(q.additional ?? [])].filter(Boolean);
    const pts = boxes.flatMap(vertices), bound = (i, f) => tile(f(...pts.map((p) => p[i])));
    const l = [0, 1, 2].map((i) => bound(i, Math.min));
    const r = [0, 1, 2].map((i) => bound(i, Math.max));
    const row = { q, boxes: boxes.map(inspectBox), cutting: q.affected.map(inspectBox), seen: -1 };
    probes.push(row);
    for (let x = l[0]; x <= r[0]; x++) for (let y = l[1]; y <= r[1]; y++) for (let z = l[2]; z <= r[2]; z++) {
      const key = flat(x, y, z);
      const a = bins.get(key);
      if (a) a.push(row); else bins.set(key, [row]);
    }
  }
  let serial = 0;
  function test(p, j, source, face, tier) {
    const n = ++serial;
    const x0 = low(p[j], p[j + 3], p[j + 6]), x1 = high(p[j], p[j + 3], p[j + 6]);
    const y0 = tile(Math.min(p[j + 1], p[j + 4], p[j + 7])), y1 = tile(Math.max(p[j + 1], p[j + 4], p[j + 7]));
    const z0 = low(p[j + 2], p[j + 5], p[j + 8]), z1 = high(p[j + 2], p[j + 5], p[j + 8]);
    let a, b, c;
    for (let x = x0; x <= x1; x++) for (let y = Math.max(y0, 0); y <= Math.min(y1, 125); y++)
      for (let z = z0; z <= z1; z++) {
        const list = bins.get(flat(x, y, z));
        if (!list) continue;
        for (const probe of list) {
          if (probe.fault || probe.seen === n) continue;
          probe.seen = n;
          if (!a) {
            a = [p[j], p[j + 1], p[j + 2]]; b = [p[j + 3], p[j + 4], p[j + 5]];
            c = [p[j + 6], p[j + 7], p[j + 8]];
          }
          for (let i = 0; i < probe.boxes.length; i++) if (probe.boxes[i].intersects(a, b, c)) {
            if (!i && source.id === 'city' && source.layer !== 'terrain' &&
              probe.cutting.some((cut) => cut.inside(a) && cut.inside(b) && cut.inside(c))) continue;
            probe.fault = { part: ['room', 'approach', 'exit'][i] ?? 'support', face, source, tier };
            break;
          }
        }
      }
  }
  return { probes, test };
}

export function surfaces(paired, sites) {
  const { probes, test } = indexSites(sites);
  for (const dir of [paired.desktop, paired.touch]) {
    const { tier, faces } = paired.read(dir, 'audit'), sources = paired.read(dir, 'sources');
    const fd = openSync(join(dir, 'faces.bin'), 'r');
    const p = new Float32Array(9 * batch), tag = new Uint32Array(batch);
    try {
      for (let start = 0; start < faces.count; start += batch) {
        const n = Math.min(faces.count - start, batch);
        if (readSync(fd, p, 0, n * 36, start * 36) !== n * 36 ||
          readSync(fd, tag, 0, n * 4, faces.count * 36 + start * 4) !== n * 4) throw new Error('Short geometry read');
        for (let i = 0; i < n; i++) test(p, i * 9, sources[tag[i]].source, start + i, tier);
      }
    } finally { closeSync(fd); }
  }
  const clear = [], faults = {}, first = {};
  for (const { q, fault } of probes) {
    if (!fault) { clear.push(q); continue; }
    const issue = [fault.tier, fault.part, fault.source.id, fault.source.layer].join('/');
    faults[issue] = (faults[issue] ?? 0) + 1;
    first[issue] ??= { ...fault, foot: q.foot, turn: q.a * 180 / Math.PI };
  }
  return { clear, faults, first };
}
