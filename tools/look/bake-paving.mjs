// node tools/look/bake-paving.mjs after moving solid furniture on Dragon Gate's deck.
// Trace the incoming light backwards. Every direction paints the silhouette of
// the low scenery on one sheet. A hundred overlapping pieces count just once.
import { renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../..', import.meta.url));
const server = await createServer({ root, configFile: false, logLevel: 'error', appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const ppm = 32, x0 = -21, z0 = 82, w = 44 * ppm, h = 64 * ppm;
const size = w * h, hit = new Uint8Array(size), covered = new Uint16Array(size);
const ambient = 192, direct = new Float32Array(size), total = new Float32Array(size);
const faces = [];
let floor;

// All positions in the mask refer to pixel centres. The bottom and left
// edges belong to this triangle, the top and right to its neighbours.
function half(y0, y1, ax, bx, da, db) {
  const lo = Math.max(0, Math.ceil(y0)), hi = Math.min(h, Math.ceil(y1));
  ax += (lo - y0) * da;
  bx += (lo - y0) * db;
  for (let y = lo; y < hi; ++y) {
    const l = Math.max(0, Math.ceil(Math.min(ax, bx)));
    const r = Math.min(w, Math.ceil(Math.max(ax, bx)));
    for (let i = y * w + l, end = y * w + r; i < end; ++i) hit[i] = 1;
    ax += da;
    bx += db;
  }
}

function fill(ax, ay, bx, by, cx, cy) {
  if (ay > by) { const x = ax, y = ay; ax = bx; ay = by; bx = x; by = y; }
  if (by > cy) { const x = bx, y = by; bx = cx; by = cy; cx = x; cy = y; }
  if (ay > by) { const x = ax, y = ay; ax = bx; ay = by; bx = x; by = y; }
  if (Math.ceil(ay) >= cy || ay >= h || cy <= 0) return;
  const slope = (cx - ax) / (cy - ay);
  if (by > ay) half(ay, by, ax, ax, slope, (bx - ax) / (by - ay));
  if (cy > by) half(by, cy, ax + slope * (by - ay), bx, slope, (cx - bx) / (cy - by));
}

function collect(g) {
  const v = g.getAttribute('position').array, t = g.index.array;
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3;
    const low = Math.min(v[a + 1], v[b + 1], v[c + 1]) - floor;
    const high = Math.max(v[a + 1], v[b + 1], v[c + 1]) - floor;
    if (low > 2.6 || high < .026 || low < -.2 || high - low > 8) continue;
    const ax = v[a], bx = v[b], cx = v[c], az = v[a + 2], bz = v[b + 2], cz = v[c + 2];
    if (Math.min(ax,bx,cx) > x0 + 47 || Math.max(ax,bx,cx) < x0 - 3 ||
        Math.min(az,bz,cz) > z0 + 67 || Math.max(az,bz,cz) < z0 - 3) continue;
    for (const j of [a,b,c]) faces.push((v[j] - x0) * ppm - .5, Math.max(0,v[j + 1] - floor), (v[j + 2] - z0) * ppm - .5);
  }
}

// Cosine weighted hemisphere (uniform disk). Limit the reach to the first
// few metres. More distant roofs and walls already enter the light grid.
function sky(v) {
  for (let n = 0; n < ambient; n++) {
    const r = (n + .5) / ambient, angle = n * 2.399963229728653;
    const slope = Math.sqrt(r / (1 - r)), horizon = 3.1 / Math.sqrt(1 + slope * slope);
    const dx = Math.cos(angle) * ppm * slope, dz = Math.sin(angle) * ppm * slope;
    hit.fill(0);
    for (let j = 0; j < v.length; j += 9) {
      const a = v[j + 1], b = v[j + 4], c = v[j + 7];
      if (Math.min(a,b,c) > horizon) continue;
      const x = Math.min(a,horizon), y = Math.min(b,horizon), z = Math.min(c,horizon);
      fill(v[j] - dx*x,v[j+2] - dz*x, v[j+3] - dx*y,v[j+5] - dz*y, v[j+6] - dx*z,v[j+8] - dz*z);
    }
    for (let i = 0; i < size; ++i) covered[i] += hit[i];
  }
}

// How much of the incident light from the fixed, low lamps is cut off
// by a table, a railing, a pile of goods. Tall lights use the city's grid.
// The last few cm beside each bulb belong to its own fitting.
function lamp(v, {at: [x,y,z], power, reach, kind}) {
  const high = y - floor;
  if (kind !== 'lamp' || power <= 14 || high < .7 || high > 4) return;
  const px = (x - x0) * ppm - .5, pz = (z - z0) * ppm - .5, far = reach * ppm;
  if (px < -far || px > w + far || pz < -far || pz > h + far) return;
  hit.fill(0);
  const top = high - .14;
  for (let j = 0; j < v.length; j += 9) {
    const ax = v[j]-px, az = v[j+2]-pz, bx = v[j+3]-px, bz = v[j+5]-pz, cx = v[j+6]-px, cz = v[j+8]-pz;
    if (Math.min(ax,bx,cx) > far || Math.max(ax,bx,cx) < -far ||
        Math.min(az,bz,cz) > far || Math.max(az,bz,cz) < -far) continue;
    const a = v[j+1], b = v[j+4], c = v[j+7];
    if (Math.min(a,b,c) >= top) continue;
    const ka = high / (high - Math.min(a,top)), kb = high / (high - Math.min(b,top)), kc = high / (high - Math.min(c,top));
    fill(px+ax*ka,pz+az*ka, px+bx*kb,pz+bz*kb, px+cx*kc,pz+cz*kc);
  }
  const left = Math.max(0,Math.ceil(px-far)), right = Math.min(w,Math.ceil(px+far));
  for (let v = Math.max(0,Math.ceil(pz-far)); v < h && v <= pz+far; ++v) {
    for (let u = left; u < right; ++u) {
      const i = v*w+u, dd = ((u-px)**2+(v-pz)**2)/(ppm*ppm)+high*high;
      if (dd >= reach*reach) continue;
      const fall = 1 - (dd/(reach*reach))**2;
      const incident = power * fall * fall * high / (dd * Math.sqrt(dd));
      total[i] += incident;
      direct[i] += incident * hit[i];
    }
  }
}

// Low pass the sampled directions. Broader for direct lamps, which each
// have a single shadow here. Blending the rim away keeps all other wet
// paving beyond the edge of the map as it was.
function smooth(values, radius) {
  const swap = new Float32Array(size);
  for (let i = radius; i < size-radius; ++i) {
    let sum = 0;
    for (let j = -radius; j <= radius; ++j) sum += values[i+j] * (radius+1-Math.abs(j));
    swap[i] = sum / (radius+1)**2;
  }
  for (let i = radius*w; i < size-radius*w; ++i) {
    let sum = 0;
    for (let j = -radius; j <= radius; ++j) sum += swap[i+j*w] * (radius+1-Math.abs(j));
    values[i] = sum / (radius+1)**2;
  }
}

try {
  const { shapes } = await server.ssrLoadModule('/src/districts/dragon-gate/shapes.ts');
  const { FLOOR } = await server.ssrLoadModule('/src/districts/dragon-gate/plan.ts');
  floor = FLOOR + .017;
  const { look, lamps } = shapes({ phone: false });
  for (const wall of Object.values(look.shapes)) collect(wall.build());
  const triangles = Float32Array.from(faces);
  console.log(triangles.length / 9, 'triangles', w, 'by', h, 'texels');
  sky(triangles);
  for (const l of lamps) lamp(triangles, l);
  const ao = Float32Array.from(covered, n => n / ambient);
  // Allow for the light from lanterns and signs left in the live grid.
  for (let i = 0; i < size; ++i) direct[i] /= total[i] + .65;
  smooth(ao, 1);
  smooth(direct, 4);
  const data = new Uint8Array(size * 2);
  for (let i = 0; i < size; ++i) {
    const x = i % w, z = Math.floor(i / w);
    const rim = Math.min(1, Math.min(x,z,w-1-x,h-1-z) / ppm);
    data[2*i] = Math.min(255, 8 * Math.round(ao[i] * rim * 32));
    data[2*i+1] = Math.min(255, 8 * Math.round(direct[i] * rim * 32));
  }
  const path = root + '/src/districts/dragon-gate/shade.bin';
  const bytes = gzipSync(data, { level: 9 });
  writeFileSync(path + '.new', bytes);
  renameSync(path + '.new', path);
  console.log(bytes.length, 'bytes');
} finally {
  await server.close();
}
