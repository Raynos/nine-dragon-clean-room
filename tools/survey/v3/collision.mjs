// A vertical capsule against the half-spaces of each measured collider. The centre line
// through a solid is a definite intersection with the input hull. The radius test expands
// its planes and is conservative at corners. Keep those warnings separate for a live check.
import { planesOf, vertices } from './geometry.mjs';

const STEP = 4, BLOCK = 8192, STRIDE = 24;
export function collisionIndex({ width, half }, radius = .32, body = .55, skin = .03) {
  const n = Math.ceil(width / STEP), buckets = new Map(), blocks = [], titles = [], names = new Map();
  let count = 0;
  const skipped = [];
  const skip = (b, name, why) => skipped.push({ name, why, at: [b.x, b.y, b.z], half: [b.hx, b.hy, b.hz] });
  const grid = (x) => Math.floor(x / STEP);
  const address = (x, y, z) => (y * n + z) * n + x;
  function put(b, name, lens = false) {
    const points = vertices(b);
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    for (const p of points) for (let k = 0; k < 3; k++) {
      const a = p[k] + (k === 1 ? 0 : half);
      low[k] = Math.min(low[k], a); high[k] = Math.max(high[k], a);
    }
    // Index by the position of the foot. Include horizontal padding and the highest possible
    // head contact. A floor on which the foot already stands is outside the capsule.
    const a = Math.max(0, grid(low[0] - radius)), d = Math.min(n - 1, grid(high[0] + radius));
    const c = Math.max(0, grid(low[2] - radius)), f = Math.min(n - 1, grid(high[2] + radius));
    const y = Math.max(0, grid(low[1] - 2 * (body + radius) - skin)), z = Math.min(n - 1, grid(high[1]));
    if (d < a || f < c || z < y) { skip(b, name, 'outside'); return; }
    const planes = planesOf(points);
    if (planes.some((p) => Math.hypot(p[0], p[1], p[2]) < 1e-10)) { skip(b, name, 'degenerate hull'); return; }
    const id = count++, local = id % BLOCK;
    if (!local) blocks.push({ p: new Float64Array(STRIDE * BLOCK), name: new Uint32Array(BLOCK), lens: new Uint8Array(BLOCK) });
    const block = blocks[Math.floor(id / BLOCK)];
    if (!names.has(name)) { names.set(name, titles.length); titles.push(name); }
    block.name[local] = names.get(name);
    if (lens) block.lens[local] = 1;
    let start = STRIDE * local;
    for (const p of planes) {
      const s = Math.hypot(p[0], p[1], p[2]);
      for (let m = 0; m < 4; m++) block.p[start++] = p[m] / s;
    }
    for (let j = y; j <= z; j++) for (let k = c; k <= f; k++) for (let i = a; i <= d; i++) {
      const key = address(i, j, k), list = buckets.get(key);
      if (list) list.push(id); else buckets.set(key, [id]);
    }
  }
  function probe([x, y, z]) {
    const i = grid(x + half), j = grid(y), k = grid(z + half);
    if (i < 0 || j < 0 || k < 0 || i >= n || j >= n || k >= n) return null;
    const list = buckets.get(address(i, j, k));
    if (!list) return null;
    let found = -1, centre = false, lens = -1;
    for (let r = 0; r < list.length; r++) {
      const id = list[r], block = blocks[Math.floor(id / BLOCK)], m = id % BLOCK, data = block.p;
      let lo = y + radius + skin, hi = lo + 2 * body, first = lo, last = hi;
      for (let u = m * STRIDE; u < (m + 1) * STRIDE; u += 4) {
        const rest = data[u + 3] - x * data[u] - z * data[u + 2], dy = data[u + 1];
        if (dy > 1e-8) {
          hi = Math.min(hi, (rest + radius) / dy);
          last = Math.min(last, rest / dy);
        } else if (dy < -1e-8) {
          lo = Math.max(lo, (rest + radius) / dy);
          first = Math.max(first, rest / dy);
        } else {
          if (rest <= -radius) { lo = Infinity; break; }
          if (rest < 0) first = Infinity;
        }
        if (hi <= lo + 1e-5) break;
      }
      if (hi <= lo + 1e-5) continue;
      if (block.lens[m]) lens = block.name[m];
      else if (!centre) { centre = last > first + 1e-5; found = block.name[m]; }
    }
    return found < 0 && lens < 0 ? null : { centre, body: titles[found] ?? null, lens: titles[lens] ?? null };
  }
  return { put, probe, totals: () => ({ count, skipped, buckets: buckets.size }) };
}
