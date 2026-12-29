// The output is an offline ledger, indexed X then Z then Y inside each atlas cell. Occupancy at
// a metre's centre and contact anywhere in that metre are deliberately separate observations.
import { closeSync, openSync, readSync, writeSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { WIDTH, SIDE } from './space.mjs';

export const bit = Object.freeze({
  solid: 1, skin: 2, air: 4, pocket: 8, floor: 16, detached: 32, room: 64, water: 128,
  shore: 256, travel: 512, portal: 1024, person: 2048, light: 4096, changes: 8192, hull: 16384, walk: 32768,
});
const names = Object.keys(bit);
const BASE = bit.solid | bit.air | bit.pocket;
export function field(width = WIDTH, side = SIDE) {
  if (!Number.isInteger(width) || !Number.isInteger(side) || side < 1 || side ** 3 > 65535 || width % side || width < side)
    throw new Error('Invalid cell dimensions');
  const half = width / 2, plane = width * width, n = width / side;
  const bins = new Uint16Array(width ** 3);
  const at = (x, y, z) => x >= -half && x < half && y >= 0 && y < width && z >= -half && z < half
    ? Math.floor(x + half) + Math.floor(z + half) * width + Math.floor(y) * plane : -1;
  const middle = (m) => [m % width - half + .5, Math.floor(m / plane) + .5, Math.floor(m / width) % width - half + .5];
  const mark = (p, mask) => { const m = at(...p); if (m >= 0) bins[m] |= mask; return m; };
  const low = (i) => [i % n * side, Math.floor(i / (n * n)) * side, Math.floor(i / n) % n * side];
  const cell = (m) => m < 0 || m >= bins.length ? -1 :
    (Math.floor(m / (plane * side)) * n + Math.floor(m / width / side) % n) * n + Math.floor(m % width / side);
  return { bins, width, side, half, plane, n, at, middle, mark, low, cell };
}

/** Six-neighbour flood from every open boundary. Neither a corner contact nor a diagonal slit
 * joins channels. Pockets still need a view and a reason. A one-metre flood cannot seal a door. */
export function classify({ width: w, plane: p, bins }) {
  let ring = new Uint32Array(2 ** Math.ceil(Math.log2(Math.max(16, 8 * p))));
  let head = 0, tail = 0;
  const add = (i) => {
    if (bins[i] & (bit.solid | bit.air)) return;
    bins[i] |= bit.air;
    if (tail - head === ring.length) {
      const more = new Uint32Array(2 * ring.length);
      for (let j = 0; j < ring.length; j++) more[j] = ring[(head + j) & (ring.length - 1)];
      head = 0; tail = ring.length; ring = more;
    }
    ring[tail++ & (ring.length - 1)] = i;
  };
  for (let i = 0; i < bins.length; i++) bins[i] &= ~(bit.air | bit.pocket);
  for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) {
    const x = p * a + w * b, y = w * a + b, z = p * a + b;
    add(x); add(x + w - 1); add(y); add(y + p * (w - 1)); add(z); add(z + w * (w - 1));
  }
  while (tail > head) {
    const i = ring[head++ & (ring.length - 1)], x = i % w, z = Math.floor(i / w) % w;
    if (x) add(i - 1);
    if (x < w - 1) add(i + 1);
    if (z) add(i - w);
    if (z < w - 1) add(i + w);
    if (i >= p) add(i - p);
    if (i + p < bins.length) add(i + p);
  }
  for (let i = 0; i < bins.length; i++) if (!(bins[i] & BASE)) bins[i] |= bit.pocket;
}

/** A second flood, this time inside a single cell. Return a real sample from each separate
 * channel. Prefer a bin without any hull or surface. Keep six extremes, even for a shaft. */
export function partition(side) {
  const plane = side * side, length = plane * side;
  const seen = new Uint8Array(length), queue = new Uint16Array(length);
  const x = new Uint8Array(length), y = new Uint8Array(length), z = new Uint8Array(length), score = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    x[i] = i % side; y[i] = Math.floor(i / plane); z[i] = Math.floor(i / side) % side;
    score[i] = (x[i] + .5 - side / 2) ** 2 + (y[i] + .5 - side / 2) ** 2 + (z[i] + .5 - side / 2) ** 2;
  }
  return (flags, [a, b, c]) => {
    const point = (i) => [a + x[i] + .5, b + y[i] + .5, c + z[i] + .5];
    const channels = [];
    seen.fill(0);
    let tail, state;
    const add = (i) => {
      if (seen[i] || !(flags[i] & state)) return;
      queue[tail++] = i; seen[i] = 1;
    };
    for (let i = 0; i < length; i++) if (!seen[i] && !(flags[i] & bit.solid)) {
      state = flags[i] & (bit.air | bit.pocket);
      if (!state) throw new Error('Classify space before finding channels');
      tail = 0; add(i);
      let best = i, low = Infinity, mask = 0;
      let west = i, east = i, down = i, up = i, north = i, south = i;
      for (let h = 0; h < tail; h++) {
        const j = queue[h], f = flags[j], s = score[j] + ((f & (bit.hull | bit.skin)) ? length : 0);
        if (s < low) { best = j; low = s; }
        mask |= f;
        if (x[j] < x[west]) west = j;
        if (x[j] > x[east]) east = j;
        if (y[j] < y[down]) down = j;
        if (y[j] > y[up]) up = j;
        if (z[j] < z[north]) north = j;
        if (z[j] > z[south]) south = j;
        if (x[j]) add(j - 1);
        if (x[j] < side - 1) add(j + 1);
        if (z[j]) add(j - side);
        if (z[j] < side - 1) add(j + side);
        if (j >= plane) add(j - plane);
        if (j + plane < length) add(j + plane);
      }
      channels.push({ kind: state === bit.air ? 'exterior' : 'possible enclosure', at: point(best),
        size: tail, touches: mask, obstructed: low >= length, extremes: [west, east, down, up, north, south].map(point) });
    }
    return channels;
  };
}

const counts = (a) => Object.fromEntries(names.flatMap((s, i) => a[i] ? [[s, a[i]]] : []));
const digest = (b) => createHash('sha256').update(b).digest('hex');

/** A run is [uint16 length, uint16 uses], little endian. Each record carries its byte range
 * and hash, so another tool can inspect one level without unpacking the rest of the city. */
export function writeBins(file, world, grid) {
  const { width, side, plane, half, bins, n, low } = world;
  if (grid.length !== n ** 3) throw new Error('Incomplete cell list');
  const split = partition(side), fd = openSync(file, 'wx'), length = side ** 3;
  const local = new Uint16Array(length), tmp = Buffer.alloc(length * 4);
  const total = new Float64Array(16), tally = new Uint16Array(16);
  const rows = [], unclassified = [];
  let offset = 0, classified = 0, airways = 0, pockets = 0;
  try {
    for (let i = 0; i < grid.length; i++) {
      const [x, y, z] = low(i), row = grid[i];
      if (!row.districts?.[0] || !row.trades?.length) throw new Error('Unassigned ' + row.id);
      tally.fill(0);
      let j = 0, bytes = 0, count = 0, run;
      const flush = () => {
        tmp.writeUInt16LE(count, bytes); tmp.writeUInt16LE(run, bytes + 2);
        bytes += 4;
      };
      for (let b = y; b < y + side; b++) for (let c = z; c < z + side; c++) {
        const start = b * plane + c * width + x;
        for (let m = start; m < start + side; m++) {
          const f = bins[m];
          if ((f & BASE) === bit.solid || (f & BASE) === bit.air || (f & BASE) === bit.pocket) classified++;
          else unclassified.push(m);
          for (let q = f; q; q &= q - 1) tally[31 - Math.clz32(q & -q)]++;
          local[j++] = f;
          if (count && run !== f) { flush(); count = 0; }
          count++; run = f;
        }
      }
      flush();
      if (unclassified.length) throw new Error('Missing or contradictory base use at bin ' + unclassified[0]);
      const data = tmp.subarray(0, bytes);
      if (writeSync(fd, data) !== bytes) throw new Error('Short write at ' + row.id);
      for (let s = 0; s < 16; s++) total[s] += tally[s];
      const channels = split(local, [x - half, y, z - half]);
      for (const g of channels) if (g.kind === 'exterior') airways++; else pockets++;
      if (channels.reduce((sum, v) => sum + v.size, 0) + tally[0] !== length) throw new Error('Missing channel at ' + row.id);
      rows.push({ id: row.id, owner: row.districts[0], trades: row.trades, offset, bytes, hash: digest(data), uses: counts(tally), channels });
      offset += bytes;
    }
  } finally {
    closeSync(fd);
  }
  return { width, side, bits: bit, classified, unclassified, totals: counts(total), airways, pockets, bytes: offset, rows };
}

export function readCell(file, row, side = SIDE) {
  const fd = openSync(file, 'r');
  try {
    if (row.bytes > side ** 3 * 4 || row.bytes % 4 || row.bytes <= 0) throw new Error('Invalid cell length');
    const data = Buffer.alloc(row.bytes);
    if (readSync(fd, data, 0, row.bytes, row.offset) !== row.bytes || digest(data) !== row.hash) throw new Error('Cell hash mismatch ' + row.id);
    const flags = new Uint16Array(side ** 3);
    let j = 0;
    for (let i = 0; i < data.length; i += 4) {
      const run = data.readUInt16LE(i);
      if (!run || j + run > flags.length) throw new Error('Broken cell run ' + row.id);
      flags.fill(data.readUInt16LE(i + 2), j, j + run);
      j += run;
    }
    if (j !== flags.length) throw new Error('Truncated cell ' + row.id);
    return flags;
  } finally {
    closeSync(fd);
  }
}
