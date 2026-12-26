// What lies under water, and so is seen by nobody: every sheet of it in the game is one that no light goes through (src/page/water.ts, the districts' own).
// Of the city's columns of 1 m by 1 m each knows its waters: how high one stands there, and how far down it goes, to the first solid thing.
const RAD = Math.PI / 180;

/** Water that a district draws itself, in place of the city's under what it covers, or wider than that. Small basins of districts (under 101 m2) aren't here: what lies under those still counts */
const OWN = [
  { of: 'drowned-market', from: 'src/districts/drowned-market/where.ts', as: ({ AT }) => ({ top: AT.y + .02, depth: .5, in: (x, z) => Math.hypot(x - AT.x, z - AT.z) < 46.5 }) }, // (pool.ts; its size stands in look.ts)
];

/** `list`: the city's, as src/page/city-file.ts gives them (waterOf); `load`: a file of the game; `solid(i, j, k)`: is that metre solid; `size`, `half`: of the city */
export async function waters(list, load, solid, size, half) {
  const all = list.filter((w) => w.area > 0 && w.half[0] > 0 && w.half[2] > 0).map((w) => { const a = w.yaw * RAD, c = Math.cos(a), s = Math.sin(a); return { of: 'the city', top: w.top, depth: w.depth, in: (x, z) => { const dx = x - w.c[0], dz = z - w.c[2]; return Math.abs(dx * c - dz * s) <= w.half[0] && Math.abs(dx * s + dz * c) <= w.half[2]; } }; });
  for (const o of OWN) all.push({ of: o.of, ...o.as(await load(o.from)) });
  const columns = new Map(), sheets = [];
  for (const w of all) for (let k = 0; k < size; k++) for (let i = 0; i < size; i++) {
    const x = i + .5 - half, z = k + .5 - half; if (!w.in(x, z)) continue; const first = Math.floor(w.top - .001), least = w.top - w.depth * 1.6 - 2; let j = first; if (j < 0 || j >= size) continue;
    while (j >= 0 && j > least && !solid(i, j, k)) j--; const q = { top: w.top, low: j + 1, i, k, of: w.of }, c = k * size + i; (columns.get(c) ?? columns.set(c, []).get(c)).push(q); if (!solid(i, first, k)) sheets.push(q);
  }
  /** (a little further down than the lowest free metre: the bed itself lies in the solid one below it) */
  const under = (x, y, z) => { const i = Math.floor(x + half), k = Math.floor(z + half); if (i < 0 || k < 0 || i >= size || k >= size) return false; for (const q of columns.get(k * size + i) ?? []) if (y < q.top - .005 && y >= q.low - 1.2) return true; return false; };
  return { many: all.length, sheets, under };
}
