// Reuse the paired static scans. A busy floor in either view is busy in the site search.
// The walk graph supplies a half-metre lattice, including stacked points and detached floors.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { flags, columns } from '../foot.mjs';
import { bit, field, readCell } from '../volume.mjs';
import { reference } from '../ledger.mjs';
import { cellId } from '../space.mjs';

const denied = flags.outside | flags.stair | flags.oneWay | flags.noReturn | flags.centre | flags.tight |
  flags.lens | flags.head | flags.noDeck | flags.resident | flags.landing;
const json = (dir, key) => JSON.parse(readFileSync(join(dir, key + '.json'), 'utf8'));
const words = columns.length;

export function pair(a, b) {
  if (a.tier !== 'desktop geometry' || b.tier !== 'touch geometry' || a.revision !== b.revision || a.game !== b.game ||
    a.metres.width !== b.metres.width || a.metres.side !== b.metres.side || a.floors.count !== b.floors.count)
    throw new Error('Use desktop and touch measurements of the same revision and survey');
  for (const row of [a, b]) {
    if (JSON.stringify(row.floors.columns) !== JSON.stringify(columns) ||
      JSON.stringify(row.floors.flags) !== JSON.stringify(flags) || JSON.stringify(row.metres.bits) !== JSON.stringify(bit))
      throw new Error('Unknown floor or bin format');
  }
}

export function floors(desktop, touch, width = 500) {
  if (desktop.byteLength !== touch.byteLength || desktop.byteLength % (words * 4))
    throw new Error('Mismatched floor scans');
  const view = (data, type) => new type(data.buffer, data.byteOffset, data.byteLength / 4);
  const p = view(desktop, Float32Array), a = view(desktop, Uint32Array), b = view(touch, Uint32Array);
  const n = 2 * width + 1, count = p.length / words, line = new Int32Array(n * n), next = new Int32Array(count);
  const clear = new Uint8Array(count);
  let available = 0;
  for (let i = 0; i < count; i++) {
    const j = i * words;
    if (a[j] !== b[j] || a[j + 1] !== b[j + 1] || a[j + 2] !== b[j + 2])
      throw new Error('Different floor coordinates at ' + i);
    const x = Math.round(2 * p[j]) + width, z = Math.round(2 * p[j + 2]) + width;
    if (x < 0 || z < 0 || x >= n || z >= n) continue;
    const k = x + z * n;
    next[i] = line[k]; line[k] = i + 1;
    if ((a[j + 3] & b[j + 3] & flags.marked) && !((a[j + 3] | b[j + 3]) & denied)) {
      available++; clear[i] = 1;
    }
  }
  const point = (i) => [p[words * i], p[words * i + 1], p[words * i + 2]];
  // Include *every* floor in overlap queries. A new shell must not make an unmarked
  // roof below or a ledge above it unusable, even when the street is on a different level.
  function each(x, z, r, test) {
    const right = Math.min(n - 1, Math.floor((x + r) * 2 + width));
    const end = Math.min(n - 1, Math.floor((z + r) * 2 + width));
    for (let k = Math.max(0, Math.ceil((z - r) * 2 + width)); k <= end; k++)
      for (let j = Math.max(0, Math.ceil((x - r) * 2 + width)); j <= right; j++)
        for (let h = line[k * n + j]; h; h = next[h - 1]) {
          const i = h - 1, m = i * words;
          if (test(i, p[m], p[m + 1], p[m + 2])) return true;
        }
    return false;
  }
  function snap(x, y, z, radius = .39, step = .12) {
    let best = -1, squared = radius ** 2;
    each(x, z, radius, (i, u, v, w) => {
      if (Math.abs(v - y) > step) return;
      const d = (x - u) ** 2 + (z - w) ** 2;
      if (d < squared || (d === squared && (best < 0 || clear[i]))) { squared = d; best = i; }
    });
    return best >= 0 && clear[best] ? best : -1;
  }
  const mask = (i) => a[words * i + 3] | b[words * i + 3];
  const native = (i) => a[words * i + 8];
  return { count, available, clear, point, each, snap, mask, native };
}

export function pairedGround(desktop, touch) {
  const a = reference(desktop, true).audit, b = reference(touch, true).audit;
  pair(a, b);
  const load = (dir) => readFileSync(join(dir, 'floors.bin'));
  const world = field(a.metres.width, a.metres.side), floor = floors(load(desktop), load(touch), world.width);
  if (floor.count !== a.floors.count) throw new Error('Floor count changed');
  const { side, width, plane, bins } = world;
  for (const dir of [desktop, touch]) {
    const rows = json(dir, 'bins'), file = join(dir, 'bins.rle');
    if (rows.length !== (width / side) ** 3) throw new Error('Incomplete metre directory');
    rows.forEach((row, i) => {
      if (row.id !== cellId(i)) throw new Error('Metre cells out of order');
      const [x, y, z] = world.low(i), data = readCell(file, row, side);
      let j = 0;
      for (let h = 0; h < side; h++) for (let k = 0; k < side; k++) {
        const offset = (y + h) * plane + (z + k) * width + x;
        for (let m = 0; m < side; m++) bins[offset + m] |= data[j++];
      }
    });
  }
  return { world, floor, revision: a.revision, signature: a.game, desktop, touch, read: json };
}
