// Checks docs/v2/stack-plan.data.mjs, the slice as one stack, and works out what can be worked out.
//   node docs/v2/stack-plan.check.mjs          faults, then the tables of STACK-PLAN.md
// How: the city is a solid block of 1 m cells, and every street, room and stair is cut out of it. Then it is walked cell by
// cell (no step over 1 m), looked through (from the eye to each landmark) and lit (a ray from every metre of floor to the sun).
// Faults: an open drop of more than 25 m, or one that lands where no way up is in sight; a canyon whose two ends are seen at once;
// two places in one space; a place nobody can walk to; a camp with one way in; a landmark or a view that is hidden; a
// sun's cut that goes through somebody's floor and is not named a grating; a slope over 32 degrees; a train's leg over 15 s.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { DISTRICTS, SLICE, floorY } from './stack-plan.model.mjs';
import { makeEdges, makeMass } from './stack-plan.mesh.mjs';
import { AIR, CANYON, CITY, COURTS, FRAME, HOMES, JOINS, LEAPS, LEGS, LOOK_UP, MARGIN, MISSIONS, PLACES, POCKETS, RAIL, ROOMS, SHOTS, SPOTS, START, VIEWS, WAYS } from './stack-plan.data.mjs';

const rad = Math.PI / 180, { box } = FRAME;
export const SUN = (() => { const a = (FRAME.sunBearing - FRAME.xBearing) * rad, c = Math.cos(FRAME.sunUp * rad); return [Math.cos(a) * c, Math.sin(FRAME.sunUp * rad), Math.sin(a) * c]; })();

// ---------------------------------------------------------------- the pieces of floor
export const ALL = [...LEGS, ...ROOMS, ...WAYS], byId = new Map(ALL.map((v) => [v.id, v]));
for (const v of ALL) {
  if (v.at) { const [x0, x1, z0, z1] = v.at; v.rect = { x0, x1, z0, z1 }; v.floor = () => v.y; v.long = Math.max(x1 - x0, z1 - z0); v.mid = [(x0 + x1) / 2, v.y, (z0 + z1) / 2]; continue; }
  const [ax, ay, az] = v.a, [bx, by, bz] = v.b, along = ax !== bx ? 'x' : 'z', l = Math.abs(bx - ax) + Math.abs(bz - az), w = v.w / 2, up = v.up ?? [[0, ay], [l, by]], s = Math.sign(bx - ax + bz - az);
  v.along = along; v.long = l; v.sign = s;
  v.rect = along === 'x' ? { x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: az - w, z1: az + w } : { x0: ax - w, x1: ax + w, z0: Math.min(az, bz), z1: Math.max(az, bz) };
  v.height = (t) => { let i = 1; while (i < up.length - 1 && t > up[i][0]) i++; const [p, q] = [up[i - 1], up[i]], k = Math.max(0, Math.min(1, (t - p[0]) / (q[0] - p[0] || 1))); return p[1] + (q[1] - p[1]) * k; };
  v.floor = (x, z) => v.height(Math.abs(along === 'x' ? x - ax : z - az));
  v.mid = [(ax + bx) / 2, v.height(l / 2), (az + bz) / 2];
  v.steep = Math.max(...up.slice(1).map(([t, y], i) => Math.atan2(Math.abs(y - up[i][1]), t - up[i][0]) / rad));
  v.walk = up.slice(1).reduce((n, [t, y], i) => n + Math.hypot(t - up[i][0], y - up[i][1]), 0);
  v.bearing = (((Math.atan2(bx - ax, -(bz - az)) / rad) + FRAME.xBearing - 90) % 360 + 360) % 360;
}
export const faults = [];
const fault = (s) => { if (!faults.includes(s)) faults.push(s); };

// ---------------------------------------------------------------- the solid city, and what is cut out of it
const [X0, X1] = box.x, [Y0, Y1] = box.y, [Z0, Z1] = box.z, NX = X1 - X0, NY = Y1 - Y0, NZ = Z1 - Z0, solid = new Uint8Array(NX * NY * NZ).fill(1);
const at = (x, y, z) => { const i = Math.floor(x) - X0, j = Math.floor(y) - Y0, k = Math.floor(z) - Z0; return i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ ? -1 : (i * NZ + k) * NY + j; };
const set = (x, y, z, on) => { const i = at(x, y, z); if (i >= 0) solid[i] = on; };
/** over the highest roof of the walled city: the scaffold to the upper city goes on, and nothing else */
const SKY = 56;
export const isSolid = (x, y, z) => { if (y >= Y1) return 0; const i = at(x, y, z); return i < 0 ? (y >= SKY ? 0 : 1) : solid[i]; };
const each = ({ x0, x1, z0, z1 }, f) => { for (let x = Math.floor(x0) + 0.5; x < x1; x++) for (let z = Math.floor(z0) + 0.5; z < z1; z++) if (x > x0 && z > z0) f(x, z); };
for (let x = X0 + 0.5; x < X1; x++) for (let z = Z0 + 0.5; z < Z1; z++) { const n = Math.sin(Math.floor(x / 9) * 12.99 + Math.floor(z / 9) * 78.2) * 43758.5, top = FRAME.city[0] + (n - Math.floor(n)) * (FRAME.city[1] - FRAME.city[0]); for (let y = Math.ceil(top); y < Y1; y++) set(x, y, z, 0); }
const inCanyon = (x, z) => CANYON.reaches.some(([, x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
for (const [, x0, x1, z0, z1] of CANYON.reaches) each({ x0, x1, z0, z1 }, (x, z) => { for (let y = CANYON.floor; y < Y1; y++) set(x, y + 0.5, z, 0); });
for (const [, x0, x1, y0, y1, z0, z1] of HOMES) each({ x0, x1, z0, z1 }, (x, z) => { for (let y = y0; y < y1; y++) set(x, y + 0.5, z, 1); });
const cells = []; // { v, x, z, y }
for (const v of ALL) each(v.rect, (x, z) => {
  const y = v.floor(x, z); cells.push({ v, x, z, y });
  for (let k = Math.round(y); k < y + v.h; k++) set(x, k + 0.5, z, 0);
});
for (const [, x0, x1, y0, y1, z0, z1] of AIR) each({ x0, x1, z0, z1 }, (x, z) => { for (let y = y0; y < y1; y++) set(x, y + 0.5, z, 0); });
// (what crosses the canyon is a slab a metre thick)
for (const c of cells) if (inCanyon(c.x, c.z)) set(c.x, Math.round(c.y) - 0.5, c.z, 1);
const skies = ALL.filter((v) => v.sky || v.roof);
for (const v of skies) {
  const [mx, , mz] = v.mid, wide = v.roof || v.sky === 1 ? 999 : v.sky / 2;
  each(v.rect, (x, z) => { if ((v.along === 'x' ? Math.abs(z - mz) : v.along === 'z' ? Math.abs(x - mx) : 0) < wide) for (let y = Math.round(v.floor(x, z) + v.h); y < Y1; y++) if (!covered(v, x, y, z)) set(x, y + 0.5, z, 0); });
}
/** does somebody else's floor lie there? A slit to the sky goes round it and does not break it */
function covered(v, x, y, z) { for (const c of overAt(x, z)) if (c.v !== v && y >= c.y - 1.2 && y < c.y) return true; return false; }
function overAt(x, z) { if (!overAt.map) { overAt.map = new Map(); for (const c of cells) { const k = `${c.x},${c.z}`; (overAt.map.get(k) ?? overAt.map.set(k, []).get(k)).push(c); } } return overAt.map.get(`${x},${z}`) ?? []; }
for (const v of LEGS) for (const [t, up, thick] of v.over ?? []) {
  const r = { ...v.rect }, [p, q] = v.along === 'x' ? ['x0', 'x1'] : ['z0', 'z1'], m = (v.along === 'x' ? v.a[0] : v.a[2]) + v.sign * t; r[p] = m - thick / 2; r[q] = m + thick / 2;
  each(r, (x, z) => { for (let k = 0; k < 4; k++) set(x, v.height(t) + up + k + 0.5, z, 1); });
}

// ---------------------------------------------------------------- two places in one space
const linked = (p, q) => p.v.inside === q.v.id || q.v.inside === p.v.id;
overAt(0, 0);
for (const [, list] of overAt.map) for (let i = 0; i < list.length; i++) for (let k = i + 1; k < list.length; k++) {
  const [p, q] = list[i].y <= list[k].y ? [list[i], list[k]] : [list[k], list[i]];
  if (q.y - p.y <= 1.01 || linked(p, q)) continue;
  const room = q.y - 0.8 - p.y; if (room < p.v.h) { if (room < 3.6) fault(`${p.v.id} ${p.v.name} has ${room.toFixed(1)} m under ${q.v.id} ${q.v.name}`); else p.v.low = Math.min(p.v.low ?? 99, room); }
}
for (const v of ALL) if (v.steep > 32) fault(`${v.id} ${v.name} climbs at ${v.steep.toFixed(0)} degrees`);

// ---------------------------------------------------------------- walking
// Build all eight neighbours once. Searches still remove the hall under test and
// keep every cell at every height, including floors in the same column.
const key = (x, z) => `${x},${z}`;
const steps = [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 3], [1, -1, 3], [-1, 1, 3], [-1, -1, 3]];
const byFloor = Map.groupBy(cells, (c) => c.v);
const edges = new Uint32Array(cells.length + 1), next = [];
for (const [i, c] of cells.entries()) c.index = i;
for (const c of cells) {
  for (const [dx, dz, cost] of steps) for (const n of overAt(c.x + dx, c.z + dz)) {
    if (Math.abs(n.y - c.y) <= 1.01) next.push(n.index, cost);
  }
  edges[c.index + 1] = next.length;
}
// Distances and bucket indices are half-metres. No artificial limit on walk length.
function reach(from, omit) {
  const centre = (c) => Math.hypot(c.x - from.mid[0], c.z - from.mid[2]);
  const mid = byFloor.get(from).reduce((a, b) => centre(b) < centre(a) ? b : a);
  const far = new Float64Array(cells.length).fill(Infinity), buckets = [[mid.index]];
  far[mid.index] = 0;
  for (let d = 0; d < buckets.length; d++) {
    if (!buckets[d]) continue;
    for (const i of buckets[d]) {
      if (far[i] < d) continue;
      for (let e = edges[i]; e < edges[i + 1]; e += 2) {
        const j = next[e], t = d + next[e + 1];
        if (t >= far[j] || cells[j].v === omit) continue;
        far[j] = t;
        (buckets[t] ??= []).push(j);
      }
    }
  }
  return { has: (c) => Number.isFinite(far[c.index]), get: (c) => far[c.index] / 2 };
}
const home = reach(byId.get('S2')), near = (far, v) => { let m = Infinity; for (const c of byFloor.get(v) ?? []) m = Math.min(m, far.get(c)); return m; };
for (const v of ALL) if (near(home, v) === Infinity) fault(`${v.id} ${v.name} cannot be walked to`);
const CAMPS = ROOMS.filter((r) => r.kind === 'camp' || r.kind === 'hall' || r.kind === 'elite');
for (const r of CAMPS) {
  const round = reach(byId.get('S2'), r), ins = new Set();
  for (const c of byFloor.get(r)) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const n of overAt.map.get(key(c.x + dx, c.z + dz)) ?? []) if (n.v !== r && !n.v.inside && Math.abs(n.y - c.y) <= 1.01 && round.has(n)) ins.add(n.v.id);
  r.ways = [...ins, ...LEAPS.filter(([, a, b]) => a === r.id || b === r.id).map(([k, a, b]) => `${k} ${a === r.id ? 'to' : 'from'} ${a === r.id ? b : a}`)];
  if (r.kind !== 'elite' && r.ways.length < 2) fault(`${r.id} ${r.name} has one way in: ${r.ways}`);
  if (r.kind === 'camp' && (Math.min(r.rect.x1 - r.rect.x0, r.rect.z1 - r.rect.z0) < 15.9)) fault(`${r.id} ${r.name} is under 16 m`);
  if (r.kind === 'hall' && Math.max(r.rect.x1 - r.rect.x0, r.rect.z1 - r.rect.z0) < 25) fault(`${r.id} ${r.name} is under 25 m`);
}

// Check the precise rectangles and gate list the game imports as well as the
// coarse walk graph. In particular, a diagonal corner does not make a door.
const floorIds = Map.groupBy(SLICE.floors, (f) => f.id);
if (byId.size !== ALL.length) fault('duplicate floor id');
if (new Set(SLICE.anchors.map((v) => v.id)).size !== SLICE.anchors.length) fault('duplicate anchor id');
for (const a of SLICE.anchors) {
  const [x, y, z] = a.at;
  const stands = floorIds.get(a.floor)?.some((f) => {
    const [x0, x1, z0, z1] = f.floor;
    return f.district === a.district && x0 < x && x < x1 && z0 < z && z < z1 && Math.abs(floorY(f, x, z) - y) < 0.01;
  });
  if (!stands) fault(`${a.id} is off its floor at ${a.at}`);
}
export const STAGES = DISTRICTS.map((district, i) => {
  const open = new Set(DISTRICTS.slice(0, i + 1));
  const gates = SLICE.gates.filter((g) => open.has(g.district));
  const seen = new Set(['S1']);
  for (const id of seen) for (const g of gates) {
    if (g.from === id) seen.add(g.to);
    if (g.to === id) seen.add(g.from);
  }
  for (const v of SLICE.floors) if (seen.has(v.id) !== open.has(v.district)) {
    fault(`in ${district}, ${v.id} is ${seen.has(v.id) ? 'open too soon' : 'missing a walking gate'}`);
  }
  const anchors = SLICE.anchors.filter((a) => open.has(a.district));
  for (const a of anchors) if (!seen.has(a.floor)) fault(`in ${district}, ${a.id} is unreachable`);
  return { district, pieces: seen.size, gates: gates.length, anchors: anchors.length };
});

// ---------------------------------------------------------------- the canyon: its width, its bends, and how far one can fall
for (const [name, x0, x1, z0, z1] of CANYON.reaches) { const w = Math.min(x1 - x0, z1 - z0); if (w < 14 || w > 22) fault(`the ${name} is ${w} m wide`); }
/** the falls: from every floor over an edge, up to 4 m out, straight down to the next thing */
export const FALLS = new Map(); export let DEEPEST = { d: 0 };
for (const c of cells) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 1; k <= 4; k++) {
  const x = c.x + dx * k, z = c.z + dz * k, y = Math.round(c.y), here = overAt.map.get(key(x, z)) ?? [];
  if (here.some((n) => Math.abs(n.y - c.y) <= 1.01) || isSolid(x, y + 0.5, z) || isSolid(x, y + 1.5, z)) break;
  let d = 0; while (y - d - 1 >= Y0 && !isSolid(x, y - d - 0.5, z)) d++;
  if (/^[pqP]\d/.test(c.v.id)) break; // (the kite scaffold is netted on both sides)
  if (d > DEEPEST.d) DEEPEST = { d, from: c.v.id, x, z, y };
  if (d > CANYON.fall) fault(`off ${c.v.id} ${c.v.name} one falls ${d} m at ${x}, ${z}`);
  if (d > 3) { const on = here.filter((n) => Math.abs(n.y - (y - d)) < 1.6).sort((a, b) => b.y - a.y)[0]; if (on) {
      const { x0, x1, z0, z1 } = c.v.rect;
      const exact = c.v.floor(Math.max(x0, Math.min(x, x1)), Math.max(z0, Math.min(z, z1))) - on.y;
      if (exact > CANYON.fall + 1e-6) fault(`off ${c.v.id} the unrounded drop is ${exact.toFixed(3)} m at ${x}, ${z}`);
      const l = FALLS.get(on.v) ?? FALLS.set(on.v, []).get(on.v); l.push([c.v.id, d, on]); } else fault(`off ${c.v.id} ${c.v.name} one falls ${d} m at ${x}, ${z} on to nothing one can walk on`); }
}

// ---------------------------------------------------------------- the train
const railFoot = new Set();
const length = RAIL.line.slice(1).map((p, i) => Math.hypot(p[0] - RAIL.line[i][0], p[1] - RAIL.line[i][1], p[2] - RAIL.line[i][2]));
const alongRail = (x, z) => { let s = 0; for (let i = 0; i < length.length; i++) { const [a, b] = [RAIL.line[i], RAIL.line[i + 1]], l = Math.hypot(b[0] - a[0], b[2] - a[2]), t = ((x - a[0]) * (b[0] - a[0]) + (z - a[2]) * (b[2] - a[2])) / l; if (t >= -0.1 && t <= l + 0.1 && Math.hypot(a[0] + ((b[0] - a[0]) * t) / l - x, a[2] + ((b[2] - a[2]) * t) / l - z) < 0.2) return s + (t / l) * length[i]; s += length[i]; } throw new Error(`no such stop ${x}, ${z}`); };
export const RIDES = RAIL.stops.slice(1).map(([name, x, z], i) => { const [was, px, pz] = RAIL.stops[i], d = alongRail(x, z) - alongRail(px, pz), t = d / RAIL.speed + RAIL.speed / RAIL.accel; if (t > 15) fault(`the train takes ${t.toFixed(0)} s from ${was} to ${name}`); return { from: was, to: name, d, t }; });
RAIL.line.slice(1).forEach((p, i) => { const g = Math.abs(p[1] - RAIL.line[i][1]) / length[i]; if (g > 0.125) fault(`the rail climbs ${(g * 100).toFixed(0)}% on piece ${i}`); });
/** nothing of the places in the train's way: its 3.2 m wide, from the beam's foot to its roof */
for (let i = 0; i < length.length; i++) for (let t = 0; t < length[i]; t += 1) {
  const [a, b] = [RAIL.line[i], RAIL.line[i + 1]], k = t / length[i], x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k;
  for (const ox of [-1.4, 0, 1.4]) for (const oz of [-1.4, 0, 1.4]) { const cx = Math.floor(x + ox) + 0.5, cz = Math.floor(z + oz) + 0.5; for (const o of overAt(cx, cz)) { if (o.v.stop) continue; if (o.y < y + 3.2 && o.y > y - 2.4) fault(`the train runs through ${o.v.id} ${o.v.name}`); else if (o.y <= y - 2.4 && y - 2.4 - o.y < 3.4) fault(`${o.v.id} ${o.v.name} has ${(y - 2.4 - o.y).toFixed(1)} m under the rail`); } }
  for (let h = -1; h < 4; h++) for (const ox of [-1.4, 0, 1.4]) for (const oz of [-1.4, 0, 1.4]) {
    set(x + ox, y + h, z + oz, h < 0 ? 1 : 0);
    if (h < 0) railFoot.add(at(x + ox, y + h, z + oz));
  }
}

// ---------------------------------------------------------------- the sun's cuts: a shaft from its patch up along the sun's line to the sky
const beam = (x, y, z, f) => { for (let t = 0; y + t * SUN[1] < SKY; t += 0.5) if (f(x + t * SUN[0], y + t * SUN[1], z + t * SUN[2]) === false) return false; return true; };
// Intersect the actual floor samples, independent of whether an earlier
// shaft has already opened the corresponding solid voxel.
const meshes = new Map();
function sunBlockers(v, cx, cz, lx, lz, grating) {
  const through = new Set(), y = v.floor(cx, cz);
  for (let x = cx - lx / 2 + 0.25; x < cx + lx / 2; x += 0.5) {
    for (let z = cz - lz / 2 + 0.25; z < cz + lz / 2; z += 0.5) {
      beam(x, y + 0.3, z, (bx, by, bz) => {
        if (railFoot.has(at(bx, by, bz))) through.add('rail');
        for (const o of overAt(Math.floor(bx) + 0.5, Math.floor(bz) + 0.5)) {
          if (o.v === v || by >= o.y || by <= o.y - 1.5) continue;
          through.add(o.v.id);
          if (o.v.id === grating) {
            if (!meshes.has(grating)) meshes.set(grating, new Set());
            meshes.get(grating).add(o);
          }
        }
      });
    }
  }
  return through;
}
export const CUTS = [];
for (const v of [...LEGS, ...ROOMS]) for (const c of v.cuts ?? []) {
  let cx, cz, lx, lz;
  if (v.along) { const [t, right, long, wide] = c, sx = v.along === 'x' ? v.sign : 0, sz = v.along === 'z' ? v.sign : 0; cx = v.a[0] + sx * t - sz * right; cz = v.a[2] + sz * t + sx * right; [lx, lz] = v.along === 'x' ? [long, wide] : [wide, long]; } else [cx, cz, lx, lz] = c;
  const y = v.floor(cx, cz), through = sunBlockers(v, cx, cz, lx, lz, c[4]); let dug = 0;
  for (let x = cx - lx / 2 + 0.25; x < cx + lx / 2; x += 0.5) for (let z = cz - lz / 2 + 0.25; z < cz + lz / 2; z += 0.5) beam(x, y + 0.3, z, (bx, by, bz) => {
    const i = at(bx, by, bz); if (i >= 0 && solid[i]) { solid[i] = 0; dug++; }
  });
  const names = [...through], grate = c[4] ?? null;
  if (grate && !through.has(grate)) fault(`unnecessary grating for ${v.id} through ${grate}`);
  if (cx - lx / 2 < v.rect.x0 || cx + lx / 2 > v.rect.x1 || cz - lz / 2 < v.rect.z0 || cz + lz / 2 > v.rect.z1)
    fault(`sun patch outside ${v.id} at ${cx}, ${cz}`);
  for (const k of names) if (k === 'rail') fault(`the sun for ${v.id} cuts the railway`); else if (k !== grate && !byId.get(k).roof) fault(`the sun for ${v.id} ${v.name} at ${cx.toFixed(0)}, ${cz.toFixed(0)} goes through the floor of ${k} ${byId.get(k).name}`); else if (k !== grate) fault(`the sun for ${v.id} goes through the roof walk ${k}`);
  CUTS.push({ grate, v, cx, y, cz, lx, lz, dug, through: names, from: [cx + (45 - y) / SUN[1] * SUN[0], cz + (45 - y) / SUN[1] * SUN[2]] });
}
// Count real grilles in the slab. The adjoining Laundry and Noodle Court
// patches share a single continuous grating across the Car Shed floor.
export const GRATES = [];
for (const [floor, remaining] of meshes) {
  while (remaining.size) {
    const connected = new Set([remaining.values().next().value]);
    for (const p of connected) {
      remaining.delete(p);
      for (const [dx, dz] of steps.slice(0, 4)) for (const n of overAt(p.x + dx, p.z + dz))
        if (remaining.has(n)) connected.add(n);
    }
    const xx = [...connected].map((p) => p.x), zz = [...connected].map((p) => p.z);
    const x0 = Math.min(...xx), x1 = Math.max(...xx), z0 = Math.min(...zz), z1 = Math.max(...zz);
    GRATES.push({ floor, at: [(x0 + x1) / 2, byId.get(floor).y ?? byId.get(floor).a[1], (z0 + z1) / 2], size: [x1 - x0 + 1, z1 - z0 + 1] });
  }
}
if (GRATES.length > 3) fault(`${GRATES.length} grates exceed the allowance of three`);
export const LIT = (x, y, z) => beam(x, y, z, (a, b, c) => !isSolid(a, b, c));
for (const v of [...LEGS, ...ROOMS]) { let n = 0, lit = 0; each(v.rect, (x, z) => { n++; if (LIT(x, v.floor(x, z) + 1.1, z)) lit++; }); v.lit = lit / n; }

/** the slots as numbers for the look kit and the light check */
export const SUNS = CUTS.map((c) => { const r1 = (n) => Math.round(n * 10) / 10, at = (y) => [r1(c.cx + ((y - c.y) / SUN[1]) * SUN[0]), r1(y), r1(c.cz + ((y - c.y) / SUN[1]) * SUN[2])]; if (Math.min(c.lx, c.lz) < 4) fault(`the sun's slot for ${c.v.id} is ${Math.min(c.lx, c.lz)} m wide`); return { for: c.v.id, name: c.v.name, width: Math.min(c.lx, c.lz), size: [c.lx, c.lz], patch: [r1(c.cx), r1(c.y), r1(c.cz)], mouth: at(Math.min(45, c.y + c.v.h)), sky: at(45), grating: c.grate }; });

// ---------------------------------------------------------------- looking
const sees = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), n = Math.ceil(d / 0.3); for (let i = 1; i < n; i++) { const k = i / n, x = p[0] + (q[0] - p[0]) * k, y = p[1] + (q[1] - p[1]) * k, z = p[2] + (q[2] - p[2]) * k; if (d * (1 - k) > 2.5 && isSolid(x, y, z)) return `${x.toFixed(0)}, ${y.toFixed(0)}, ${z.toFixed(0)}`; } return null; };
for (const v of LEGS) {
  const [, ...m] = v.mark, sx = v.along === 'x' ? v.sign : 0, sz = v.along === 'z' ? v.sign : 0, from = [v.a[0] + sx * 1.5, v.height(1.5) + 1.7, v.a[2] + sz * 1.5], hid = sees(from, m);
  v.sight = Math.hypot(m[0] - from[0], m[2] - from[2]);
  if (hid) fault(`${v.id} ${v.name}: ${v.mark[0]} is hidden at ${hid}`);
}
for (const [id, what, p, q] of VIEWS) { const hid = sees([p[0], p[1] + 1.6, p[2]], q); if (hid) fault(`from ${id} one does not see ${what}: hidden at ${hid}`); }

// ---- one never sees both ends of the canyon, and wherever one lands a way up is in sight
{ const l = CANYON.line, end = [l[0], l[l.length - 1]]; for (let y = CANYON.floor + 3; y < 20; y += 4) for (let i = 1; i < l.length; i++) for (let k = 0; k <= 1; k += 0.05) { const p = [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k, y, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k]; if (end.every(([x, z]) => !sees(p, [x, y, z]))) fault(`from ${p.map((n) => n.toFixed(0))} one sees both ends of the canyon`); } }
const climbs = ALL.filter((v) => v.steep > 5).map((v) => { const up = v.b[1] > v.a[1], [lo, hi] = up ? [v.a, v.b] : [v.b, v.a]; return { v, lo, hi }; });
// Check each distinct landing cell. A return visible at the deepest sample
// can easily be hidden from a shallower fall on the other end of the bridge.
function ascent(v, p) {
  const eye = [p.x, p.y + 1.7, p.z];
  const candidates = climbs.filter((c) => c.hi[1] > p.y + 2 && c.lo[1] < p.y + 6)
    .map((c) => ({ c, d: Math.hypot(c.lo[0] - p.x, c.lo[2] - p.z) }))
    .filter((g) => g.d < 60).sort((a, b) => a.d - b.d);
  for (const { c, d } of candidates) {
    if (c.v === v || [0, 0.3, 0.6, 0.9].some((k) =>
      !sees(eye, c.lo.map((n, i) => n + (c.hi[i] - n) * k + (i === 1 ? 1.5 : 0))))) return { up: c.v, d };
  }
  fault(`one can fall on ${v.id} ${v.name} at ${p.x}, ${p.z} and sees no way up`);
  return {};
}
export const LANDINGS = [...FALLS].map(([v, l]) => {
  l.sort((a, b) => b[1] - a[1]);
  const returns = Array.from(new Set(l.map((q) => q[2])), (p) => {
    const r = ascent(v, p);
    p.ascent = r.up?.id;
    return r;
  });
  return { v, deep: l[0][1], from: [...new Set(l.map((q) => q[0]))], samples: l.length, cells: returns.length, ...returns[0] };
});

// ---- the paintings: the hero stands on that floor, sees what it shows, and there is room for the camera behind him
for (const [paint, id, p, q] of SHOTS) {
  const v = byId.get(id), dx = p[0] - q[0], dz = p[2] - q[2], n = Math.hypot(dx, dz);
  if (v && !(p[0] > v.rect.x0 && p[0] < v.rect.x1 && p[2] > v.rect.z0 && p[2] < v.rect.z1 && Math.abs(v.floor(p[0], p[2]) - p[1]) < 0.8)) fault(`${paint}: the hero does not stand on ${id} (${v.floor(p[0], p[2]).toFixed(1)})`);
  const hid = sees([p[0], p[1] + 1.7, p[2]], q), back = sees([p[0], p[1] + 1.7, p[2]], [p[0] + (dx / n) * 5, p[1] + 2.4, p[2] + (dz / n) * 5]) || (isSolid(p[0] + (dx / n) * 5, p[1] + 2.4, p[2] + (dz / n) * 5) ? 'its end' : null);
  if (hid) fault(`${paint}: what it looks at is hidden at ${hid}`); if (back) fault(`${paint}: no room for the camera, ${back}`);
}
for (const v of LEGS) if (!SHOTS.some(([paint]) => v.paint.split(/[ ,]/)[0] === paint)) fault(`${v.id} names no painting`);
// Search using the same 4 m minimum and floor tests as the check.
const wanted = process.argv.find((a) => a.startsWith('--sun='))?.slice(6).split(',') ?? [];
for (const id of wanted) {
  const v = byId.get(id), options = new Map();
  for (let x = v.rect.x0 + 2; x <= v.rect.x1 - 2; x++) for (let z = v.rect.z0 + 2; z <= v.rect.z1 - 2; z++) {
    const key = [...sunBlockers(v, x, z, 4, 4)].sort().join('+') || 'clear';
    if (!options.has(key)) options.set(key, []);
    options.get(key).push([x, z]);
  }
  console.log(id);
  for (const [key, pts] of [...options].sort((a, b) => a[0].split('+').length - b[0].split('+').length)) {
    if (key.includes('+')) continue;
    console.log(`  ${key} (${pts.length}): ${pts.filter((_, i) => i % Math.ceil(pts.length / 18) === 0).join(' | ')}`);
  }
}

// ---------------------------------------------------------------- missions, laps and minutes
export const RUN = 5.2; // m/s: a run of 6.3 with its corners and looks
export const WALKS = MISSIONS.map(([name, place, path, o]) => {
  const measure = (p) => p.slice(1).reduce((n, id, i) => { const l = LEAPS.some(([, a, b]) => a === p[i] && b === id); return n + (l && o.leap ? 12 : walkTo(p[i], id)); }, 0);
  const d = measure(path), walk = d / RUN, fight = o.fights.reduce((a, b) => a + b, 0);
  return { name, place, path, d, walk, fight, talk: o.talk, total: walk + fight + o.talk };
});
export function walkTo(a, b) { const m = (walkTo.map ??= new Map()), A = byId.get(a), B = byId.get(b); if (!A || !B) throw new Error(`no such place: ${a} or ${b}`); if (!m.has(a)) m.set(a, reach(A)); let best = Infinity, q = null; for (const c of byFloor.get(B)) { const d = Math.hypot(c.x - B.mid[0], c.z - B.mid[2]); if (d < best && m.get(a).has(c)) { best = d; q = c; } } if (!q) { fault(`no way on foot from ${a} to ${b}`); return 0; } return m.get(a).get(q); }
export const LAPS = Object.keys(PLACES).filter((p) => p !== 'roofs' && p !== 'bridges').map((place) => {
  const c = ROOMS.filter((r) => r.place === place && r.kind === 'camp').map((r) => r.id), e = ROOMS.find((r) => r.place === place && r.kind === 'elite').id, d = walkTo(c[0], c[1]) + walkTo(c[1], c[2]) + walkTo(c[2], c[0]);
  return { place, d, lap: d / RUN + 3 * 40, elite: walkTo(c[0], e) };
});

// ---- the purse of triangles, in thousands: the most that may be drawn on a phone from any spot of a leg
// People are measured (a fight with the Courier, two story people, ten passers-by near and thirty far: 200), and so is the street, on the canyon stand
// in the game at a phone's size: 15 for each 10 m of one wall with its first 30 m, the wet floor's mirror counted in, and 1 for each 10 m over that. The
// lowest 8 m alone are 7 of it. A bridge with homes is 3. `canyon`: 80 m of both walls seen from a rail, without the shops' rooms.
const RATE = { people: 200, low: 7, high: 8, over: 1, bridge: 3, mark: 12, canyon: 120, train: 60, rooms: 25, mirror: 0.25 }, ALONG = { S1: 'S2', S2: 'S4', S3: 'S2', S4: 'T1', S5: 'S3', T1: 'T2', T2: 'T3', T3: 'T4', T4: 'S4', K1: 'K2', K2: 'K3', K3: 'K4', K4: 'K3', K5: 'E1', E1: 'E2', E2: 'E3', E3: 'E4', E4: 'E5', E5: 'W1', W1: 'W2', W2: 'W3', W3: 'V1', V1: 'V2', V2: 'V3', V3: 'V5', V4: 'V5', V5: 'V4' };
const TRAIN = new Set(['S2', 'S3', 'S4', 'T1', 'T4', 'K1', 'E1']), BESIDE = new Set(['S2', 'S4', 'T1', 'T2', 'K2', 'K3', 'E3', 'E5', 'W1', 'W3', 'V1', 'V3', 'V4', 'V5']);
const street = (v) => { const h = v.sky || v.roof ? 45 : v.h; return ((v.long * 2) / 10) * (RATE.low + RATE.high * Math.min(1, Math.max(0, h - 8) / 22) + RATE.over * Math.max(0, (h - 30) / 10)) + RATE.bridge * (v.over?.length ?? 0) + RATE.mark; };
export const PURSE = LEGS.map((v) => { const own = street(v), next = street(byId.get(ALONG[v.id])), far = (BESIDE.has(v.id) ? RATE.canyon : v.sky || v.roof ? 60 : 0) + (TRAIN.has(v.id) ? RATE.train : 0) + RATE.rooms, mirror = RATE.mirror * RATE.people; return { id: v.id, name: v.name, people: RATE.people, street: own, next, far, mirror, all: own + next + far + mirror + RATE.people }; });
for (const t of PURSE) if (t.all > 1000) fault(`${t.id} may draw ${t.all.toFixed(0)} thousand triangles`);

// ---- minutes of play in each place: the story once, what lies beside it once, and an evening of it
export const PLAY = LAPS.map((l) => {
  const own = LEGS.filter((v) => v.place === l.place), long = own.reduce((n, v) => n + v.long, 0), story = WALKS.filter((w) => w.place === l.place).reduce((n, w) => n + w.total, 0), rares = SPOTS.filter((q) => q[0] === l.place && q[1] === 'rare').length;
  const elite = 120 + l.elite / RUN, once = l.lap + elite + 75 + long / 2.5 + 90, board = l.lap + elite + (l.d / RUN + 100) + (long / 2 + 90); // clear, hunt, collect, escort
  return { place: l.place, story, once, board, rares, lap: l.lap, evening: story + once + board + 6 * l.lap + 3 * elite + 3 * 120 + 5 * 60 }; // and: six laps more, the elite three times, three events in the street, the shop and the bag
});

// ---------------------------------------------------------------- the whole city
// (worked in the slice's own axes: the city's boxes are moved by FRAME.offset, and moved back where they are written down)
export const OFF = FRAME.offset, inSlice = ([a, b, c, d, e, f]) => [a - OFF[0], b - OFF[0], c, d, e - OFF[1], f - OFF[1]], inCity = ([a, b, c, d, e, f]) => [a + OFF[0], b + OFF[0], c, d, e + OFF[1], f + OFF[1]];
for (const c of CITY) if (c.box) c.box = inSlice(c.box);
for (const p of POCKETS) p[3] = inSlice(p[3]);
for (const c of CITY) if (!c.box) { const v = ALL.filter((k) => k.place === c.id), lo = (f) => Math.min(...v.map(f)), hi = (f) => Math.max(...v.map(f)), ys = cells.filter((k) => k.v.place === c.id).map((k) => k.y).sort((a, b) => a - b); c.box = [lo((k) => k.rect.x0), hi((k) => k.rect.x1), START + ys[0], START + ys[ys.length - 1] + 8, lo((k) => k.rect.z0), hi((k) => k.rect.z1)]; c.middle = START + ys[ys.length >> 1]; c.walk = ys.length; c.slice = true; } else c.middle = (c.box[2] * 2 + c.box[3]) / 3;
for (const c of CITY) { const [x0, x1, , , z0, z1] = c.box; c.ground = (x1 - x0) * (z1 - z0); c.camps = c.slice ? ROOMS.filter((r) => r.place === c.id && r.kind === 'camp').length : 3; }
const city = new Map(CITY.map((c) => [c.id, c])), others = CITY.filter((c) => !c.slice), hull = [box.x[0], box.x[1], START + box.y[0], START + 52, box.z[0], box.z[1]];
const across = (a, b) => a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3] && a[4] < b[5] && b[4] < a[5];
others.forEach((a, i) => { const w = inCity(a.box); if (w[0] < -250 || w[1] > 250 || w[2] < 0 || w[3] > 500 || w[4] < -250 || w[5] > 250) fault(`${a.name} leaves the city`); if (across(a.box, hull)) { if (!ALL.every((v) => !across(a.box, [v.rect.x0 - 1, v.rect.x1 + 1, START + v.mid[1] - 12, START + v.mid[1] + v.h, v.rect.z0 - 1, v.rect.z1 + 1]) || v.id === 'P1' || /^[pq]/.test(v.id))) fault(`${a.name} stands in the slice`); } for (const b of others.slice(i + 1)) if (across(a.box, b.box)) fault(`${a.name} and ${b.name} overlap`); });
for (const c of CITY) { const is = c.side === 'start' ? Math.abs(c.middle - START) <= 8 : c.side === 'above' ? c.middle > START : c.middle < START; if (!is) fault(`${c.name} is said to be ${c.side} and has its middle at ${c.middle.toFixed(0)} m`); }
export const SIDES = ['above', 'start', 'below'].map((side) => { const l = CITY.filter((c) => c.side === side), sum = (f) => l.reduce((n, c) => n + f(c), 0); return { side, places: l.length, hubs: l.filter((c) => c.kind === 'hub').length, ground: sum((c) => c.ground), camps: sum((c) => c.camps), high: sum((c) => c.box[3] - c.box[2]) }; });
for (const k of ['places', 'ground', 'camps']) if (Math.min(SIDES[0][k], SIDES[2][k]) < MARGIN * Math.max(SIDES[0][k], SIDES[2][k])) fault(`above has ${SIDES[0][k]} ${k} and below ${SIDES[2][k]}: under ${MARGIN * 100}%`);
for (const [i, side] of SIDES.entries()) {
  if (side.places !== [14, 3, 14][i] || side.hubs !== [7, 2, 7][i] || side.camps !== 3 * side.places)
    fault(`reservation count changed for ${side.side}`);
}
export const LINKS = JOINS.map(([a, b, how]) => {
  const A = city.get(a), B = city.get(b); if (!A || !B) throw new Error(`no such place: ${a}, ${b}`);
  const near1 = (p, q, r, s) => (q < r ? [q, r] : s < p ? [p, s] : [(Math.max(p, r) + Math.min(q, s)) / 2, (Math.max(p, r) + Math.min(q, s)) / 2]), [ax, bx] = near1(A.box[0], A.box[1], B.box[0], B.box[1]), [ay, by] = near1(A.box[2], A.box[3], B.box[2], B.box[3]), [az, bz] = near1(A.box[4], A.box[5], B.box[4], B.box[5]), long = Math.hypot(bx - ax, by - ay, bz - az);
  for (let t = 0.02; t < 1; t += 0.02) { const p = [ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t]; for (const c of others) if (c !== A && c !== B && p[0] > c.box[0] && p[0] < c.box[1] && p[1] > c.box[2] && p[1] < c.box[3] && p[2] > c.box[4] && p[2] < c.box[5]) fault(`the ${how} from ${A.name} to ${B.name} runs through ${c.name}`); }
  if (long > 150 && how !== 'fall') fault(`the ${how} from ${A.name} to ${B.name} is ${long.toFixed(0)} m long`);
  return { a, b, how, long, from: [ax, ay, az], to: [bx, by, bz] };
});
LINKS.push({ a: 'square', b: 'station', how: 'street', long: 0 }, { a: 'square', b: 'market', how: 'stair', long: 0 }, { a: 'market', b: 'steps', how: 'street', long: 0 }, { a: 'steps', b: 'ward', how: 'street', long: 0 }, { a: 'ward', b: 'vein', how: 'street', long: 0 });
{ const seen = new Set(['square']), todo = ['square'], foot = LINKS.filter((l) => !/fall|cable car|lift|hoist/.test(l.how)); while (todo.length) { const at = todo.pop(); for (const l of foot) for (const [p, q] of [[l.a, l.b], [l.b, l.a]]) if (p === at && !seen.has(q)) { seen.add(q); todo.push(q); } } for (const c of CITY) if (!seen.has(c.id)) fault(`${c.name} cannot be walked to from the Square`); }
for (const c of CITY) { const to = LINKS.filter((l) => l.a === c.id || l.b === c.id).map((l) => city.get(l.a === c.id ? l.b : l.a)); const step = c.side === 'start' ? 1 : 5; if (c.id !== 'spire-foot' && c.id !== 'station' && !to.some((o) => o.middle > c.middle + step)) fault(`${c.name} has no way up`); if (!['throats-foot', 'pile-forest', 'fort-ward', 'station'].includes(c.id) && !to.some((o) => o.middle < c.middle - step)) fault(`${c.name} has no way down`); }

// ---- nothing is open from top to bottom: every part has its own canyons and courts, and no two stand over each other
{ const own = [...COURTS, ...CANYON.reaches.map(([name, x0, x1, z0, z1]) => [`the canyon’s ${name}`, null, x0 + OFF[0], x1 + OFF[0], START + CANYON.floor, START + FRAME.city[1], z0 + OFF[1], z1 + OFF[1]])];
  own.forEach((a, i) => { if (a[1]) { const b = inCity(city.get(a[1]).box), low = a[1] === 'pear-garden' ? 45 : b[2]; if (a[2] < b[0] || a[3] > b[1] || a[6] < b[4] || a[7] > b[5] || a[4] < low || a[5] > b[3]) fault(`${a[0]} is not inside ${a[1]}`); } for (const b of own.slice(i + 1)) if ((a[1] || b[1]) && a[2] < b[3] + 4 && b[2] < a[3] + 4 && a[6] < b[7] + 4 && b[6] < a[7] + 4) fault(`${a[0]} and ${b[0]} line up`); });
  for (const c of CITY) if (!c.slice && c.id !== 'pear-garden' && c.id !== 'throats-foot') { const w = inCity(c.box), f = COURTS[0]; if (f[2] < w[1] && w[0] < f[3] && f[6] < w[5] && w[4] < f[7] && f[4] < w[3] && w[2] < f[5]) fault(`the fall goes through ${c.name}`); } }
for (const [name, , of, b] of POCKETS) { const o = city.get(of)?.box; if (!o || b[0] < o[0] || b[1] > o[1] || b[2] < o[2] || b[3] > o[3] || b[4] < o[4] || b[5] > o[5]) fault(`${name} is not inside ${of}`); }

// ---- the sun goes on through the upper city: the slots it needs, at each place's underside, in 2 m squares
export const SLOTS = []; const open = new Map(others.map((c) => [c.id, new Set()]));
for (const v of [...LEGS, ...ROOMS]) if (v.id !== 'P1') each(v.rect, (x, z) => { const y = v.floor(x, z) + 1.1; if (!LIT(x, y, z)) return; for (const c of others) if (c.side === 'above') for (const at of [c.box[2], (c.box[2] + c.box[3]) / 2, c.box[3]]) { const t = (at - START - y) / SUN[1], px = x + t * SUN[0], pz = z + t * SUN[2]; if (px > c.box[0] && px < c.box[1] && pz > c.box[4] && pz < c.box[5]) open.get(c.id).add(`${Math.floor(px / 2)},${Math.floor(pz / 2)}`); } });
for (const c of others) { const left = new Set(open.get(c.id)), all = left.size; while (left.size) { const first = left.values().next().value, todo = [first], got = []; left.delete(first); while (todo.length) { const [i, k] = todo.pop().split(',').map(Number); got.push([i, k]); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const n = `${i + a},${k + b}`; if (left.delete(n)) todo.push(n); } } if (got.length < 5) continue; const xs = got.map((g) => g[0] * 2), zs = got.map((g) => g[1] * 2); SLOTS.push({ place: c.id, x: [Math.min(...xs), Math.max(...xs) + 2], z: [Math.min(...zs), Math.max(...zs) + 2], y: c.box[2], m2: got.length * 4 }); } c.slots = (all * 4) / c.ground; if (c.slots > 0.4) fault(`the sun's slots take ${(c.slots * 100).toFixed(0)}% of ${c.name}`); }
/** each patch of sun in the slice, and the undersides its shaft comes through on its way: [cut, [[place, x, z at its underside]]] */
export const SHAFTS = CUTS.map((c) => ({ c, through: others.filter((o) => o.side === 'above').map((o) => { const t = (o.box[2] - START - c.y) / SUN[1], x = c.cx + t * SUN[0], z = c.cz + t * SUN[2]; return { o, x, z }; }).filter((h) => h.x > h.o.box[0] - 2 && h.x < h.o.box[1] + 2 && h.z > h.o.box[4] - 2 && h.z < h.o.box[5] + 2).sort((a, b) => a.o.box[2] - b.o.box[2]) }));
// ---- and what one sees overhead: of the sky that the street leaves open, how much is upper city
export const UP = LOOK_UP.map(([id, x, y, z]) => { let sky = 0; const hit = {}; const n = 4000; for (let i = 0; i < n; i++) { const up = (i + 0.5) / n, flat = Math.sqrt(1 - up * up), a = i * 2.399963229728653, d = [Math.cos(a) * flat, up, Math.sin(a) * flat]; if (up < 0.35) continue; let free = true; for (let t = 1; y + 1.6 + d[1] * t < Y1; t += 0.6) if (isSolid(x + d[0] * t, y + 1.6 + d[1] * t, z + d[2] * t)) { free = false; break; } if (!free) continue; sky++; let best = null, bt = Infinity; for (const c of others) if (c.side === 'above') { const t = (c.box[2] - START - y - 1.6) / d[1], px = x + d[0] * t, pz = z + d[2] * t; if (t > 0 && t < bt && px > c.box[0] && px < c.box[1] && pz > c.box[4] && pz < c.box[5] && !open.get(c.id).has(`${Math.floor(px / 2)},${Math.floor(pz / 2)}`)) { best = c; bt = t; } } if (best) hit[best.name] = (hit[best.name] ?? 0) + 1; } const all = Object.values(hit).reduce((a, b) => a + b, 0); if (!sky || !all) fault(`from ${id} one sees nothing of the upper city`); return { id, sky: sky / (n * 0.65), city: all / (sky || 1), names: Object.entries(hit).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k) }; });

// ---------------------------------------------------------------- said
export const GEOMETRY = { edges: makeEdges({ FALLS, isSolid }), mass: makeMass({ ALL, CUTS, SUN }), grates: GRATES };
const occupied = new Uint16Array(10000);
for (const { min, max } of GEOMETRY.mass) {
  const [x, y, z] = min, [X, Y, Z] = max;
  if (x + OFF[0] < -250 || X + OFF[0] > 250 || y < -START || Y > 500 - START || z + OFF[1] < -250 || Z + OFF[1] > 250)
    fault(`mass outside the cube at ${min}`);
  for (const v of ALL) {
    if (x >= v.rect.x1 || X <= v.rect.x0 || z >= v.rect.z1 || Z <= v.rect.z0) continue;
    const bottom = v.at ? v.y : Math.min(v.a[1], v.b[1]), top = v.at ? v.y : Math.max(v.a[1], v.b[1]);
    if (y < top + v.h && Y > bottom) fault(`mass at ${min} intersects ${v.id}`);
  }
  for (let i = x; i < X; i += 5) for (let j = z; j < Z; j += 5)
    occupied[((i + OFF[0] + 250) / 5) * 100 + (j + OFF[1] + 250) / 5] += Y - y;
}
if (occupied.includes(0)) fault('a full-height open column crosses the city');
for (const e of GEOMETRY.edges) {
  if (!e.landing) continue;
  if (!e.open || !e.at || !e.up || !byId.has(e.up)) fault(`unusable landing at ${e.floor} ${e.side}`);
  if (Math.max(e.from[1], e.to[1]) - e.at[1] > CANYON.fall + 0.001) fault(`overlong drop at ${e.floor} ${e.side}`);
}

if (process.argv[1]?.endsWith('stack-plan.check.mjs')) {
  const f0 = (n) => n.toFixed(0), pad = (s, n) => String(s).padEnd(n).slice(0, n);
  console.log(`${LEGS.length} legs, ${ROOMS.length} rooms, ${WAYS.length} ways; ${faults.length} faults`);
  for (const s of faults) console.log('  ' + s);
  console.log(`Checked ${LANDINGS.reduce((n, v) => n + v.samples, 0)} drops on ${LANDINGS.reduce((n, v) => n + v.cells, 0)} distinct landing cells`);
  for (const s of STAGES) console.log(`Through ${s.district}: ${s.pieces} pieces, ${s.gates} gates, ${s.anchors} anchors`);
  console.log('\nlegs: long x wide x high, floor, bearing, sight, steepest, sunlit share');
  for (const v of LEGS) console.log(pad(v.id, 4) + pad(v.name, 22) + pad(`${f0(v.long)} x ${v.w} x ${v.h}`, 16) + pad(`${v.a[1]} to ${v.b[1]}`, 14) + pad(f0(v.bearing), 5) + pad(f0(v.sight) + ' m', 7) + pad(f0(v.steep) + '°', 5) + f0(v.lit * 100) + '%');
  console.log('\nrooms: ways in, walk from the Square, sunlit');
  for (const r of ROOMS) console.log(pad(r.id, 8) + pad(r.kind, 7) + pad(r.name, 20) + pad(`${f0(r.rect.x1 - r.rect.x0)} x ${f0(r.rect.z1 - r.rect.z0)}, ${r.y}`, 14) + pad(f0(r.lit * 100) + '%', 6) + (r.ways ?? []).join('; '));
  console.log('\ncuts: patch, where it opens at 45 m, and whose floor it goes through');
  for (const c of CUTS) console.log(pad(c.v.id, 7) + pad(`${c.lx} x ${c.lz} at ${f0(c.cx)}, ${f0(c.y)}, ${f0(c.cz)}`, 30) + pad(`${f0(c.from[0])}, ${f0(c.from[1])}`, 12) + pad(c.dug + ' m3', 10) + c.through.join(', '));
  console.log(`\nthe deepest open drop: ${DEEPEST.d} m, off ${DEEPEST.from} at ${DEEPEST.x}, ${DEEPEST.z}. Where one lands, how deep, and the way up in sight`); for (const l of LANDINGS) console.log('  ' + pad(`${l.v.id} ${l.v.name}`, 28) + pad(f0(l.deep) + ' m', 6) + pad(l.up ? `${l.up.id} ${l.up.name}, ${f0(l.d)} m` : 'NONE', 34) + 'from ' + l.from.join(' '));
  console.log('\ntrain'); for (const r of RIDES) console.log(`  ${r.from} to ${r.to}: ${f0(r.d)} m, ${f0(r.t)} s`);
  console.log('\nmissions: metres, seconds walked, fought, talked, all'); for (const w of WALKS) console.log('  ' + pad(w.name, 22) + pad(f0(w.d) + ' m', 8) + pad(f0(w.walk), 5) + pad(f0(w.fight), 5) + pad(f0(w.talk), 5) + (w.total / 60).toFixed(1) + ' min');
  console.log('\na lap of three camps'); for (const l of LAPS) console.log('  ' + pad(l.place, 10) + pad(f0(l.d) + ' m', 8) + f0(l.lap) + ' s; to the elite ' + f0(l.elite) + ' m');
  console.log('\nthe whole city, counted from 250 m'); for (const s of SIDES) console.log('  ' + pad(s.side, 7) + pad(`${s.places} places (${s.hubs} hubs)`, 22) + pad(`${s.ground.toLocaleString('en')} m2`, 13) + pad(`${s.camps} camps`, 10) + `${f0(s.high)} m of height`);
  for (const c of CITY) console.log('  ' + pad(c.name, 23) + pad(c.kind, 4) + pad(c.side, 6) + pad(c.levels.join('-'), 6) + pad(`${f0(c.box[2])} to ${f0(c.box[3])} m`, 14) + pad(`${f0(c.box[1] - c.box[0])} x ${f0(c.box[5] - c.box[4])}`, 11) + pad(f0(c.ground), 7) + (c.walk ? `walked on: ${c.walk} m2` : ''));
  console.log('  links'); for (const l of LINKS) if (l.from) console.log(`    ${l.a} to ${l.b}: ${l.how}, ${f0(l.long)} m`);
  console.log('\nthe sun\'s slots through the upper city'); for (const s of SLOTS) console.log('  ' + pad(city.get(s.place).name, 22) + pad(`${s.x[1] - s.x[0]} x ${s.z[1] - s.z[0]} m`, 12) + pad(`x ${s.x[0]} to ${s.x[1]}, z ${s.z[0]} to ${s.z[1]}`, 34) + `at ${s.y} m, ${s.m2} m2`);
  for (const c of others) if (c.slots) console.log(`  ${c.name} gives up ${f0(c.slots * 100)}%`);
  console.log('\nlooking up: share of the sky (over 20 degrees) that is open, and how much of that is upper city'); for (const u of UP) console.log('  ' + pad(byId.get(u.id).name, 22) + pad(f0(u.sky * 100) + '%', 6) + pad(f0(u.city * 100) + '%', 6) + u.names.join(', '));
  console.log('\npurse of triangles, thousands: people, street, the next leg, far, mirror, all'); for (const t of PURSE) console.log('  ' + pad(`${t.id} ${t.name}`, 28) + [t.people, t.street, t.next, t.far, t.mirror, t.all].map((n) => pad(f0(n), 6)).join(''));
  console.log('\nminutes: the story, the rest once, a board of four contracts, an evening'); for (const t of PLAY) console.log('  ' + pad(t.place, 10) + [t.story, t.once, t.board, t.evening].map((n) => pad((n / 60).toFixed(0), 6)).join(''));
  const file = new URL('./city-plan.json', import.meta.url), data = readFileSync(file, 'utf8');
  const mesh = new URL('./stack/geometry.json', import.meta.url);
  const round = (n) => Math.round(n * 10) / 10;
  const cityBox = ([a, b, c, d, e, f]) => ({ min: [a, c, e].map(round), size: [b - a, d - c, f - e].map(round) });
  const stack = {
    readme: '31 reservations from stack-plan.data.mjs. Rebuild with node docs/v2/stack-plan.check.mjs --write. City boxes use bearings 65 and 155 with the Square at 250 m. The separate districts field retains the earlier layout.',
    start: START, margin: MARGIN, frame: { xBearing: FRAME.xBearing, zBearing: FRAME.zBearing }, offset: OFF, sum: SIDES,
    slice: {
      source: './stack-plan.slice.mjs', geometry: './stack/geometry.json', stages: STAGES,
      canyon: CANYON, rail: SLICE.rail, deepest: DEEPEST,
      floors: SLICE.floors.length, edges: GEOMETRY.edges.length, blocks: GEOMETRY.mass.length,
      samples: LANDINGS.reduce((n, v) => n + v.samples, 0), cells: LANDINGS.reduce((n, v) => n + v.cells, 0),
    },
    places: CITY.map((c) => ({
      id: c.id, name: c.name, zh: c.zh, kind: c.kind, part: c.side, levels: c.levels,
      box: cityBox(inCity(c.box)), middle: round(c.middle), camps: c.camps, landmark: c.landmark,
    })),
    pockets: POCKETS.map(([name, level, place, b, way]) => ({ name, level, place, box: cityBox(inCity(b)), way })),
    links: LINKS.map((l) => ({ a: l.a, b: l.b, how: l.how, len: Math.round(l.long) })),
    courts: COURTS.map(([name, place, ...box]) => ({ name, place, box: cityBox(box) })),
    sun: {
      readme: 'Patch, mouth and sky use local metres relative to the Square. Continue each shaft past y 45 through the reserved upper city. The three gratings preserve walkable floors.',
      toSun: SUN.map((n) => Math.round(n * 1000) / 1000), bearing: FRAME.sunBearing, up: FRAME.sunUp, slots: SUNS, grates: GRATES,
    },
    slots: SLOTS.map((q) => ({ place: q.place, x: q.x.map((n) => n + OFF[0]), y: q.y, z: q.z.map((n) => n + OFF[1]) })),
  };
  const compact = (v, pad = '') => {
    const flat = JSON.stringify(v, null, 1).replace(/\n\s*/g, ' ').replace(/\[ /g, '[').replace(/ \]/g, ']');
    if (typeof v !== 'object' || v === null || flat.length + pad.length <= 180) return flat;
    const inner = pad + '  ';
    const values = Array.isArray(v)
      ? v.map((x) => inner + compact(x, inner))
      : Object.entries(v).map(([k, x]) => `${inner}${JSON.stringify(k)}: ${compact(x, inner)}`);
    const [l, r] = Array.isArray(v) ? '[]' : '{}';
    return `${l}\n${values.join(',\n')}\n${pad}${r}`;
  };
  const baked = JSON.stringify(GEOMETRY) + '\n';
  if (process.argv.includes('--write') && !faults.length) {
    // Preserve every byte of the earlier plan. The stack is its final field.
    const marker = '\n  "stack": ', i = data.lastIndexOf(marker);
    if (i < 0 || Object.keys(JSON.parse(data)).at(-1) !== 'stack') throw new Error('expected stack as the last field');
    writeFileSync(file, data.slice(0, i + marker.length) + compact(stack, '  ') + '\n}\n');
    writeFileSync(mesh, baked);
    console.log('Updated city-plan.json#stack and stack/geometry.json');
  } else {
    if (JSON.stringify(JSON.parse(data).stack) !== JSON.stringify(stack)) {
      console.log('city-plan.json stack is stale. Run with --write');
      fault('stale stack');
    }
    if (!existsSync(mesh) || readFileSync(mesh, 'utf8') !== baked) {
      console.log('stack/geometry.json is stale. Run with --write');
      fault('stale geometry');
    }
  }
  process.exitCode = faults.length ? 1 : 0;
}
