// A compact offline triangle list. A 2 m lattice accelerates ray queries without deleting
// tiny faces. Each hit names the exact input triangle and side. No GPU work in this pass.
import { closeSync, openSync, readSync, writeSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { add, cross, sub, unit } from './geometry.mjs';

const FSHIFT = 16, F = 1 << FSHIFT, LSHIFT = 18, L = 1 << LSHIFT, STEP = 2;
const bytes = (a, n) => Buffer.from(a.buffer, a.byteOffset, n * a.BYTES_PER_ELEMENT);
export function triangleIndex(world) {
  const { width, half } = world;
  if (width % STEP) throw new Error('Incompatible lattice');
  const n = width / STEP, index = new Uint32Array(n ** 3), lists = [], faces = [];
  const sources = [], tags = new Map();
  let serial = 0, links = 0;
  function group(source) {
    const name = JSON.stringify(source);
    if (!tags.has(name)) {
      tags.set(name, sources.length);
      sources.push({ source, triangles: 0, front: 0, back: 0, missed: 0, examples: [] });
    }
    return tags.get(name);
  }
  function insert(a, b, c, tag, x0, x1, y0, y1, z0, z1) {
    const id = serial++;
    if (!(id & (F - 1))) faces.push({ p: new Float32Array(F * 9), group: new Uint32Array(F), seen: new Uint8Array(F) });
    const f = faces[id >>> FSHIFT], i = id & (F - 1);
    const p = f.p, start = i * 9;
    p[start] = a[0]; p[start + 1] = a[1]; p[start + 2] = a[2];
    p[start + 3] = b[0]; p[start + 4] = b[1]; p[start + 5] = b[2];
    p[start + 6] = c[0]; p[start + 7] = c[1]; p[start + 8] = c[2];
    if (!sources[tag]) throw new Error('Unknown triangle source ' + tag);
    f.group[i] = tag; sources[tag].triangles++;
    for (let j = y0 >> 1; j <= y1 >> 1; j++) for (let k = z0 >> 1; k <= z1 >> 1; k++) {
      const row = (j * n + k) * n;
      for (let m = x0 >> 1; m <= x1 >> 1; m++) {
        if (!(links & (L - 1))) lists.push(new Uint32Array(L * 2));
        const slab = lists[links >>> LSHIFT], slot = (links & (L - 1)) * 2;
        slab[slot] = id; slab[slot + 1] = index[row + m]; index[row + m] = ++links;
      }
    }
  }
  function source(id) { return sources[faces[id >>> FSHIFT].group[id & (F - 1)]].source; }
  function face(id) {
    if (!(id >= 0 && id < serial && Number.isInteger(id))) throw new Error('No face ' + id);
    const block = faces[id >>> FSHIFT], k = id & (F - 1);
    return { id, source: source(id), seen: block.seen[k], points: [...block.p.subarray(k * 9, (k + 1) * 9)] };
  }

  /** Möller–Trumbore on both sides of every candidate. Walk bins in front-to-back order
   * until the nearest intersection precedes the next crossing. Keep travelled cells too. */
  function ray(origin, direction, limit = 900, through) {
    const [dx, dy, dz] = unit(direction), x = origin[0], y = origin[1], z = origin[2];
    if (!Number.isFinite(x + y + z + dx + dy + dz) || !(limit > 0)) throw new Error('Invalid probe');
    let i = Math.floor((x + half) / STEP), j = Math.floor(y / STEP), k = Math.floor((z + half) / STEP);
    const sx = Math.sign(dx), sy = Math.sign(dy), sz = Math.sign(dz);
    const px = dx ? Math.abs(STEP / dx) : Infinity, py = dy ? Math.abs(STEP / dy) : Infinity, pz = dz ? Math.abs(STEP / dz) : Infinity;
    let tx = dx ? ((i + (sx > 0 ? 1 : 0)) * STEP - (x + half)) / dx : Infinity;
    let ty = dy ? ((j + (sy > 0 ? 1 : 0)) * STEP - y) / dy : Infinity;
    let tz = dz ? ((k + (sz > 0 ? 1 : 0)) * STEP - (z + half)) / dz : Infinity;
    let best = limit, hit = -1, side = 0;
    while (i >= 0 && i < n && j >= 0 && j < n && k >= 0 && k < n) {
      if (through) through.add(world.cell((j * world.plane + k * width + i) * STEP));
      let link = index[(j * n + k) * n + i];
      while (link) {
        const cursor = link - 1, slab = lists[cursor >>> LSHIFT], pos = (cursor & (L - 1)) * 2;
        const id = slab[pos], p = faces[id >>> FSHIFT].p, t = (id & (F - 1)) * 9;
        link = slab[pos + 1];
        const ax = p[t], ay = p[t + 1], az = p[t + 2];
        const vx = p[t + 6] - ax, vy = p[t + 7] - ay, vz = p[t + 8] - az;
        const hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx;
        const ux = p[t + 3] - ax, uy = p[t + 4] - ay, uz = p[t + 5] - az;
        const det = ux * hx + uy * hy + uz * hz;
        if (Math.abs(det) < 1e-11) continue;
        const rx = x - ax, ry = y - ay, rz = z - az;
        const u = (rx * hx + ry * hy + rz * hz) / det;
        if (u < -1e-7 || u > 1.0000001) continue;
        const qx = ry * uz - rz * uy, qy = rz * ux - rx * uz, qz = rx * uy - ry * ux;
        const v = (dx * qx + dy * qy + dz * qz) / det;
        if (v < -1e-7 || u + v > 1.0000001) continue;
        const d = (vx * qx + vy * qy + vz * qz) / det;
        if (d > .0001 && d < best) { best = d; hit = id; side = det > 0 ? 1 : 2; }
      }
      if (best <= Math.min(tx, ty, tz)) break;
      if (tx <= ty && tx <= tz) { tx += px; i += sx; }
      else if (ty <= tz) { ty += py; j += sy; }
      else { tz += pz; k += sz; }
    }
    if (hit < 0) return null;
    const block = faces[hit >>> FSHIFT], m = hit & (F - 1);
    block.seen[m] |= side;
    return { face: hit, group: block.group[m], side, metres: best };
  }
  function save(file) {
    const fd = openSync(file, 'wx'), hash = createHash('sha256');
    const put = (b) => {
      if (writeSync(fd, b) !== b.length) throw new Error('Short face write');
      hash.update(b);
    };
    try {
      for (let i = 0; i < serial; i++) {
        const block = faces[i >>> FSHIFT], k = i & (F - 1), seen = block.seen[k], src = sources[block.group[k]];
        if (seen & 1) src.front++;
        if (seen & 2) src.back++;
        if (!seen) { src.missed++; if (src.examples.length < 3) src.examples.push(i); }
      }
      for (const key of ['p', 'group', 'seen']) for (let j = 0; j < faces.length; j++)
        put(bytes(faces[j][key], Math.min(serial - j * F, F) * (key === 'p' ? 9 : 1)));
    } finally {
      closeSync(fd);
    }
    return { count: serial, entries: links, bytes: serial * 41, hash: hash.digest('hex'),
      unprobed: sources.reduce((a, s) => a + s.missed, 0), sources };
  }
  return { insert, ray, group, face, source, sources, save, count: () => serial, entries: () => links };
}

/** Random access to the three contiguous arrays without loading the geometry. */
export function readFace(file, manifest, id) {
  const { count, sources } = manifest;
  if (!Number.isInteger(id) || id < 0 || id >= count) throw new Error('No face ' + id);
  const fd = openSync(file, 'r');
  const get = (buf, start) => {
    if (readSync(fd, buf, 0, buf.length, start) !== buf.length) throw new Error('Truncated face data');
    return buf;
  };
  try {
    const pts = get(Buffer.alloc(36), id * 36);
    const tag = get(Buffer.alloc(4), count * 36 + id * 4).readUInt32LE();
    const seen = get(Buffer.alloc(1), count * 40 + id)[0];
    return { id, source: sources[tag].source, seen, points: Array.from({ length: 9 }, (_, i) => pts.readFloatLE(i * 4)) };
  } finally {
    closeSync(fd);
  }
}

/** Every omitted face can be inspected from either side. An eye inside a body is a
 * counterexample requiring a different approach, never an automatic enclosure verdict. */
export function proposals({ points: p }, standOff = 1.25) {
  const a = p.slice(0, 3), b = p.slice(3, 6), c = p.slice(6, 9);
  const at = a.map((q, i) => (q + b[i] + c[i]) / 3);
  const normal = cross(sub(b, a), sub(c, a));
  if (!Math.hypot(...normal)) return { at, issue: 'degenerate after float conversion', eyes: [] };
  const n = unit(normal);
  return { at, eyes: [add(at, n, standOff), add(at, n, -standOff)] };
}
