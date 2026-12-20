// Derive exposed perimeters from the checked streets. A seam between portions
// of a multi-grade walk is neither a door nor a wall. Door spans are cut at
// their precise ends, even where they are not on the metre grid.
import { AIR, CANYON, COURTS, FRAME, HOMES, LEGS, RAIL, SHOTS, START, VIEWS } from './stack-plan.data.mjs';
import { floorY, SLICE } from './stack-plan.model.mjs';

const round = (n) => Math.round(n * 1000) / 1000;
const same = (a, b) => Math.abs(a - b) < 1e-5;

export function makeEdges({ FALLS, isSolid }) {
  const arrivals = new Map();
  for (const list of FALLS.values()) for (const [id, , p] of list) {
    arrivals.set(`${id}/${p.x}/${p.z}`, p);
  }
  const result = [];
  for (const f of SLICE.floors) {
    const pieces = SLICE.floors.filter((v) => v.id === f.id && v !== f);
    const gates = SLICE.gates.filter((g) => g.from === f.id || g.to === f.id);
    for (const [side, k, sign] of [['west', 0, -1], ['east', 0, 1], ['north', 2, -1], ['south', 2, 1]]) {
      const j = 2 - k, edge = f.floor[k + (sign > 0 ? 1 : 0)], lo = f.floor[j], hi = f.floor[j + 1];
      if (pieces.some((v) => same(v.floor[k + (sign > 0 ? 0 : 1)], edge))) continue;
      const apertures = gates.filter((g) => g.axis === (k ? 'z' : 'x') && same(g.at[k], edge))
        .map((g) => [g.at[j] - g.width / 2, g.at[j] + g.width / 2]);
      const cuts = new Set([lo, hi]);
      for (const t of apertures.flat()) if (t > lo && t < hi) cuts.add(t);
      for (let t = Math.floor(lo) + 1; t < hi; t++) cuts.add(t);
      const limits = [...cuts].sort((a, b) => a - b);
      const at = (t, offset = 0) => {
        const x = k ? t : edge + offset * sign, z = k ? edge + offset * sign : t;
        return [x, round(floorY(f, k ? x : edge, k ? edge : z)), z];
      };
      let last;
      for (let i = 1; i < limits.length; i++) {
        const a = limits[i - 1], b = limits[i], t = (a + b) / 2;
        if (apertures.some(([p, q]) => p <= t && t <= q)) { last = null; continue; }
        const [x, y, z] = at(t, 0.45);
        let target;
        for (let d = 0.5; d < 4; d++) {
          const [px, , pz] = at(t, d), cx = Math.floor(px) + 0.5, cz = Math.floor(pz) + 0.5;
          if (isSolid(cx, y + 0.5, cz) || isSolid(cx, y + 1.5, cz)) break;
          const p = arrivals.get(`${f.id}/${cx}/${cz}`);
          if (p) { target = p; break; }
        }
        const open = !!target || !!f.inside || f.roof || (!isSolid(x, y + 1.5, z) && !isSolid(x, y + 2.5, z));
        const landing = target?.v.id, up = target?.ascent;
        if (last && last.open === open && last.landing === landing && last.up === up) {
          last.to = at(b);
          if (target) last.samples.push(target);
        } else {
          last = { floor: f.id, side, from: at(a), to: at(b), open, landing, up, samples: target ? [target] : [] };
          result.push(last);
        }
      }
    }
  }
  return result.map(({ samples, ...edge }) => {
    const p = samples[Math.floor(samples.length / 2)];
    return p ? { ...edge, at: [p.x, round(p.y), p.z] } : edge;
  });
}

// A cheap shell around the six playable districts. Work in five-metre blocks
// in the cube's frame, keeping the slice's coordinate system for the renderer.
// Carve the clearance *before* packing the blocks into draw boxes, so no
// bounding box spans a street, sun shaft, rail or camera.
export function makeMass({ ALL, CUTS, SUN }) {
  const pitch = 5, n = 500 / pitch;
  const origin = [-250 - FRAME.offset[0], -START, -250 - FRAME.offset[1]];
  const start = (d, k) => Math.max(0, Math.floor((d - origin[k]) / pitch));
  const end = (d, k) => Math.min(n, Math.ceil((d - origin[k]) / pitch));
  const pos = (x, y, z) => (y * n + z) * n + x;
  const cells = new Uint8Array(n ** 3);
  function fill(x0, x1, y0, y1, z0, z1, value = 0) {
    const a = start(x0, 0), b = end(x1, 0);
    if (a >= b) return;
    for (let y = start(y0, 1), top = end(y1, 1); y < top; y++)
      for (let z = start(z0, 2), last = end(z1, 2); z < last; z++)
        cells.fill(value, pos(a, y, z), pos(b, y, z));
  }
  const noise = (a, b) => {
    const h = Math.imul(a + 179, 104729) ^ Math.imul(b + 83, 2750159);
    return (Math.imul(h ^ (h >>> 13), 2654435761) >>> 0) / 4294967296;
  };
  // Attached tenements and taller cores. A lit spire is the only point at
  // 500 m. Short slots in alternating rows keep the outer walls articulated.
  for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) {
    const x = origin[0] + i * 25, z = origin[2] + j * 25, top = 85 + 90 * noise(i, j);
    fill(x, x + 25, -250, top, z, z + 25, 1);
    fill(x + 5, x + 20, top, Math.min(230, top + 12 + 58 * noise(j, i)), z, z + 20, 1);
    if (noise(i, j + 30) < 0.33) {
      const y = Math.floor(noise(i + 23, j) * 40) * 5 - 170;
      fill(x, x + 5, y, y + 20, z, z + 25);
    }
  }
  fill(50, 65, 100, 225, 0, 25, 1);
  fill(55, 65, 225, 245, 5, 20, 1);
  fill(55, 60, 245, 250, 10, 15, 1);
  // Local courts bend within their own reservations. Each 20 m interval has
  // an occupied deck, offset from the one below it. No cuts run pole to pole.
  for (const [, , x0, x1, y0, y1, z0, z1] of COURTS) {
    for (let y = y0; y < y1; y += 25) {
      const half = (x1 - x0) * 0.25, left = Math.floor((y - y0) / 25) % 2;
      fill(x0 - FRAME.offset[0] + left * half, x1 - FRAME.offset[0] - (1 - left) * half,
        y - START, Math.min(y1, y + 15) - START, z0 - FRAME.offset[1], z1 - FRAME.offset[1]);
    }
  }
  // Four road sockets at the middle of the city faces.
  const ox = -FRAME.offset[0], oz = -FRAME.offset[1];
  for (const d of [-1, 1]) {
    fill(ox + d * 225 - 25, ox + d * 225 + 25, 0, 10, oz - 6, oz + 6);
    fill(ox - 6, ox + 6, 0, 10, oz + d * 225 - 25, oz + d * 225 + 25);
  }
  for (const [, a, b, c, d] of CANYON.reaches) fill(a, b, CANYON.floor, FRAME.city[1], c, d);
  for (const [, ...box] of HOMES) fill(...box, 1);
  for (const [, ...box] of AIR) fill(...box);
  for (const f of ALL) {
    const { x0, x1, z0, z1 } = f.rect;
    const bottom = f.at ? f.y : Math.min(f.a[1], f.b[1]), top = f.at ? f.y : Math.max(f.a[1], f.b[1]);
    fill(x0 - 2, x1 + 2, bottom - 2, top + Math.max(f.h + 1, 7), z0 - 2, z1 + 2);
  }
  // Room for shop interiors, working stairs and the overhead train on S1.
  fill(-115, -50, -2, 17, -40, -18);
  // The two tower pairs over the Covered Road flank short slits of sky.
  // Keep the housing between them above the freight tunnel and Pigeon Roofs.
  for (const [a, b, h] of [[-112, -92.8, 76.5], [-71.2, -52, 94]]) {
    fill(a, b, 0, h, -37, -19.5);
    fill(a, b, h, 250, -32.5, -24.5);
  }
  for (const v of LEGS) {
    const { x0, x1, z0, z1 } = v.rect;
    if (v.sky) {
      const a = v.along === 'x' ? (z1 - z0 - v.sky) / 2 : 0;
      const b = v.along === 'z' ? (x1 - x0 - v.sky) / 2 : 0;
      fill(x0 + b, x1 - b, v.mid[1], 250, z0 + a, z1 - a);
    }
  }
  function clearLine(p, q, w, under, above) {
    const steps = Math.max(1, Math.ceil(Math.hypot(...p.map((v, i) => q[i] - v))));
    for (let i = 0; i <= steps; i++) {
      const [x, y, z] = p.map((v, k) => v + (q[k] - v) * i / steps);
      fill(x - w, x + w, y - under, y + above, z - w, z + w);
    }
  }
  // Above the kite ledge an oblique gap frames the copper spire. Recess
  // the north side of its tower beneath the last five metres of the crown.
  clearLine([34, 14, -58], [57.5, 243, 9], 7, 2, 2);
  fill(55, 65, 215, 245, 10, 20, 1);
  for (let i = 1; i < RAIL.line.length; i++) clearLine(RAIL.line[i - 1], RAIL.line[i], 5, 3, 9);
  for (const [, , [x, y, z], q] of VIEWS) clearLine([x, y + 1.6, z], q, 2, 1, 2);
  for (const [, , [x, y, z], q] of SHOTS) {
    const d = Math.hypot(q[0] - x, q[2] - z);
    clearLine([x + (x - q[0]) * 5 / d, y + 2.4, z + (z - q[2]) * 5 / d], q, 2, 1, 2);
  }
  // All the way to the sky, including the whole footprint of each beam.
  for (const c of CUTS) for (let y = c.y; y < 250; y += pitch) {
    const x = c.cx + (y - c.y) * SUN[0] / SUN[1], z = c.cz + (y - c.y) * SUN[2] / SUN[1];
    fill(x - c.lx / 2 - 3, x + c.lx / 2, y, y + pitch, z - c.lz / 2, z + c.lz / 2 + 1);
  }
  const mass = [];
  // Greedily merge solid columns. Keep individual facades a buildable size.
  for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
    if (!cells[pos(x, y, z)]) continue;
    let a = x + 1, b = y + 1, c = z + 1;
    while (a < n && a - x < 10 && cells[pos(a, y, z)]) a++;
    row: while (c < n && c - z < 10) {
      for (let i = x; i < a; i++) if (!cells[pos(i, y, c)]) break row;
      c++;
    }
    layer: while (b < n && b - y < 18) {
      for (let j = z; j < c; j++) for (let i = x; i < a; i++)
        if (!cells[pos(i, b, j)]) break layer;
      b++;
    }
    for (let j = y; j < b; j++) for (let k = z; k < c; k++) cells.fill(0, pos(x, j, k), pos(a, j, k));
    const world = (x, y, z) => [x, y, z].map((d, i) => origin[i] + pitch * d);
    mass.push({ min: world(x, y, z), max: world(a, b, c) });
  }
  return mass;
}
