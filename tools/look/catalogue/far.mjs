// A prop from far off, beyond about 25 m: a small flat picture of it from each side and from above, cut out along its outline and stood
// where that side is. Nothing in it is see-through, so it wears the same material as the near forms and goes into the same draw.
import { ShapeUtils, Vector2 } from 'three';

const VIEWS = { front: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], back: [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], right: [[0, 0, -1], [0, 1, 0], [1, 0, 0]], left: [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], above: [[1, 0, 0], [0, 0, -1], [0, 1, 0]] };
const dot = (a, x, y, z) => a[0] * x + a[1] * y + a[2] * z, lin = (v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, srgb = (v) => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055;
const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + (p[0] * q[1] - q[0] * p[1]) / 2; }, 0);
const inside = (l, [x, y]) => { let is = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) is = !is; return is; };

/** the outlines of what is filled, along the edges of the picture's points: what lies inside is on the right hand */
function outlines(full, w, h) {
  const next = new Map(), at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && full[y * w + x], put = (a, b, c, d) => { const k = b * (w + 1) + a; next.set(k, [...(next.get(k) ?? []), [c, d]]); }, loops = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y)) { if (!at(x, y - 1)) put(x, y, x + 1, y); if (!at(x + 1, y)) put(x + 1, y, x + 1, y + 1); if (!at(x, y + 1)) put(x + 1, y + 1, x, y + 1); if (!at(x - 1, y)) put(x, y + 1, x, y); }
  for (const [k] of next) while (next.get(k).length) { const loop = [], from = [k % (w + 1), Math.floor(k / (w + 1))]; let p = from; do { loop.push(p); p = next.get(p[1] * (w + 1) + p[0]).pop(); } while (p[0] !== from[0] || p[1] !== from[1]); loops.push(loop); }
  return loops;
}
/** an outline with fewer points, none of them farther off than `most` */
function fewer(loop, most) {
  const line = (l) => { const a = l[0], b = l.at(-1), dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1; let far = 0, at = 0; for (let i = 1; i < l.length - 1; i++) { const d = Math.abs((l[i][0] - a[0]) * dy - (l[i][1] - a[1]) * dx) / n; if (d > far) { far = d; at = i; } } return far > most ? [...line(l.slice(0, at + 1)).slice(0, -1), ...line(l.slice(at))] : [a, b]; };
  let half = 0, far = 0; loop.forEach((p, i) => { const d = Math.hypot(p[0] - loop[0][0], p[1] - loop[0][1]); if (d > far) { far = d; half = i; } }); return [...line(loop.slice(0, half + 1)).slice(0, -1), ...line([...loop.slice(half), loop[0]]).slice(0, -1)];
}

/** The light that reaches each point of a picture from the sky over it, .3 to 1: what stands out farther up or beside it takes some away */
function shadows(all, deep, W, H, fine) {
  const out = new Float32Array(W * H).fill(1), rays = []; for (const up of [.35, .8, 1.5]) for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * Math.PI, x = Math.cos(a), y = Math.sin(a); rays.push([x, -y, up, .25 + y]); } const sky = rays.reduce((s, r) => s + r[3], 0), far = .9 / fine;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const z = deep[y * W + x]; if (z < -1e8) continue; let sum = 0; for (const [dx, dy, up, w] of rays) { let free = true; for (let s = 1.5; s < far; s *= 1.22) { const X = Math.round(x + dx * s), Y = Math.round(y + dy * s); if (X < 0 || Y < 0 || X >= W || Y >= H) break; if (all[Y * W + X] > z + .012 + s * fine * up) { free = false; break; } } if (free) sum += w; } out[y * W + x] = .3 + .7 * sum / sky; }
  return out;
}

/**
 * `prop`: P, N, T (places, normals, picture places), M (material of each corner), I (triangles), C (colours over the picture), mats
 * (tile with its paints, inside, rough, metal, glow), size, wall. Gives back one entry a side: a tile (`ways`: one picture a paint) and corners and triangles in the prop's own place.
 */
export function farOff({ P, N, T, M, I, C, mats, size, wall }, { points = 64, most = 60, shade = false, layer = 0, cross = false, fore = false } = {}) {
  const lo = [-size[0] / 2, 0, wall ? 0 : -size[2] / 2], hi = [size[0] / 2, size[1], wall ? size[2] : size[2] / 2], paints = Math.max(...mats.map((m) => m.tile.ways.length)), SUB = 3, step = Math.max(...size) / (points - 2);
  const flat = size[2] < .12, sides = cross ? ['front', 'right', 'above'] : wall ? flat ? ['front'] : ['front', 'left', 'right'] : flat ? ['front', 'back'] : Object.keys(VIEWS);
  // `layer`: what stands farther out than that (metres) gets a front picture of its own, standing there: a cage before its window
  return (layer ? ['front', 'cage', ...sides.slice(1)] : sides).map((name) => { const side = name === 'cage' ? 'front' : name, out = name === 'cage', mine = (v) => !layer || side !== 'front' || v > layer === out;
    const [r, u, d] = VIEWS[side], span = (a) => [0, 1, 2].reduce((s, e) => s + Math.abs(a[e]) * (hi[e] - lo[e]), 0), least = (a) => [0, 1, 2].reduce((s, e) => s + Math.min(a[e] * lo[e], a[e] * hi[e]), 0), r0 = least(r) - step, u1 = least(u) + span(u) + step;
    const w = Math.max(4, Math.ceil(span(r) / step) + 2), h = Math.max(4, Math.ceil(span(u) / step) + 2), W = w * SUB, H = h * SUB, fine = step / SUB, deep = new Float32Array(W * H).fill(-1e9), before = layer && side === 'front' ? new Float32Array(W * H).fill(-1e9) : deep, who = new Int32Array(W * H).fill(-1), bary = new Float32Array(W * H * 2);
    for (let t = 0; t < I.length; t += 3) {
      const [a, b, e] = [0, 1, 2].map((i) => { const q = I[t + i] * 3; return [(dot(r, P[q], P[q + 1], P[q + 2]) - r0) / fine, (u1 - dot(u, P[q], P[q + 1], P[q + 2])) / fine, dot(d, P[q], P[q + 1], P[q + 2])]; }), det = (b[0] - a[0]) * (e[1] - a[1]) - (e[0] - a[0]) * (b[1] - a[1]); if (Math.abs(det) < 1e-9) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], e[0]) - .5)), x1 = Math.min(W - 1, Math.floor(Math.max(a[0], b[0], e[0]) - .5)), y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], e[1]) - .5)), y1 = Math.min(H - 1, Math.floor(Math.max(a[1], b[1], e[1]) - .5));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const X = x + .5 - a[0], Y = y + .5 - a[1], f = (X * (e[1] - a[1]) - (e[0] - a[0]) * Y) / det, g = ((b[0] - a[0]) * Y - X * (b[1] - a[1])) / det; if (f < 0 || g < 0 || f + g > 1) continue; const z = a[2] + f * (b[2] - a[2]) + g * (e[2] - a[2]), k = y * W + x; if (mine(z) && z > deep[k]) { deep[k] = z; who[k] = t; bary[k * 2] = f; bary[k * 2 + 1] = g; } if (z > before[k]) before[k] = z; }
    }
    // from the fine picture down to the small one: colours of every paint, which way it looks, how it shines
    const colour = Array.from({ length: paints }, () => new Float32Array(w * h * 3)), normal = new Float32Array(w * h * 3), hits = new Float32Array(w * h), depths = []; let rough = 0, metal = 0, glow = 0, painted = 0; const lit = shade ? shadows(before, deep, W, H, fine) : null;
    for (let k = 0; k < W * H; k++) {
      const t = who[k]; if (t < 0) continue; const a = I[t], b = I[t + 1], c = I[t + 2], f = bary[k * 2], g = bary[k * 2 + 1], e = 1 - f - g, m = mats[M[a]], tile = m.tile, s = Math.floor(Math.floor(k / W) / SUB) * w + Math.floor(k % W / SUB);
      const at = [0, 1].map((i) => { const v = T[a * 2 + i] * e + T[b * 2 + i] * f + T[c * 2 + i] * g; return m.inside ? Math.min(1, Math.max(0, v)) : v - Math.floor(v); }), n = (Math.min(tile.h - 1, Math.floor(at[1] * tile.h)) * tile.w + Math.min(tile.w - 1, Math.floor(at[0] * tile.w))) * 3;
      hits[s]++; depths.push(deep[k]); rough += m.rough; metal += m.metal; if (m.glow) glow++; painted += m.painted ?? 0;
      for (let i = 0; i < 3; i++) { normal[s * 3 + i] += N[a * 3 + i] * e + N[b * 3 + i] * f + N[c * 3 + i] * g; const own = C[a * 3 + i] * e + C[b * 3 + i] * f + C[c * 3 + i] * g; for (let q = 0; q < paints; q++) colour[q][s * 3 + i] += own * lin((tile.ways[q] ?? tile.ways[0])[n + i] / 255) * (lit ? lit[k] : 1); }
    }
    const all = depths.length || 1, plane = cross && side !== 'above' ? dot(d, 0, 0, (lo[2] + hi[2]) / 2) : depths.sort((a, b) => a - b)[Math.floor(all * (fore && side === 'front' ? .99 : .6))] ?? 0, full = Uint8Array.from(hits, (v) => v >= SUB * SUB * .34 ? 1 : 0);
    // colour runs on past the outline, so that its edge never shows the empty page
    const known = Uint8Array.from(hits, (v) => v ? 1 : 0), ways = colour.map((c) => c.map((v, i) => hits[Math.floor(i / 3)] ? v / hits[Math.floor(i / 3)] : 0));
    for (let more = true; more;) {
      more = false; const was = known.slice(); if (!was.includes(1)) break;
      for (let k = 0; k < w * h; k++) { if (was[k]) continue; const x = k % w, near = [x ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w].filter((q) => q >= 0 && q < w * h && was[q]); if (!near.length) { more = true; continue; } known[k] = 1; for (const c of ways) for (let i = 0; i < 3; i++) c[k * 3 + i] = near.reduce((s, q) => s + c[q * 3 + i], 0) / near.length; }
    }
    // the cut-out, with as few triangles as its outline allows
    const loops = outlines(full, w, h); let cut = [];
    for (let off = .7; off < 4; off *= 1.35) {
      const l = loops.map((q) => fewer(q, off)).filter((q) => q.length > 2 && Math.abs(area(q)) > 3), outer = l.filter((q) => area(q) > 0), holes = l.filter((q) => area(q) < -6), flatten = (q) => q.map(([x, y]) => new Vector2(x, y));
      cut = outer.map((o) => { const inner = holes.filter((q) => inside(o, q[0]) && outer.every((z) => z === o || !inside(z, q[0]) || area(z) > area(o))); return { points: [o, ...inner].flat(), faces: ShapeUtils.triangulateShape(flatten(o), inner.map(flatten)) }; });
      if (cut.reduce((s, c) => s + c.faces.length, 0) <= most) break;
    }
    const corners = [], triangles = [];
    for (const c of cut) {
      const start = corners.length;
      for (const [x, y] of c.points) {
        const n = [0, 0, 0]; for (let Y = Math.max(0, y - 3); Y < Math.min(h, y + 3); Y++) for (let X = Math.max(0, x - 3); X < Math.min(w, x + 3); X++) for (let i = 0; i < 3; i++) n[i] += normal[(Y * w + X) * 3 + i];
        const l = Math.hypot(...n) || 1, m = n.map((v, i) => v / l + d[i] * .8), q = Math.hypot(...m) || 1, R = r0 + x * step, U = u1 - y * step;
        corners.push({ p: [0, 1, 2].map((i) => r[i] * R + u[i] * U + d[i] * plane), n: m.map((v) => v / q), uv: [(x - .5) / (w - 1), (y - .5) / (h - 1)] });
      }
      for (const [a, b, e] of c.faces) { const A = c.points[a], B = c.points[b], C = c.points[e], turn = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (turn) triangles.push(start + a, start + (turn > 0 ? e : b), start + (turn > 0 ? b : e)); }
    }
    return { side: name, w, h, ways: ways.map((c) => Uint8Array.from(c, (v) => Math.round(Math.min(1, srgb(v)) * 255))), rough: rough / all, metal: metal / all, glow: glow / all, painted: painted / all, corners, triangles };
  });
}

/** how far off a shape lies, point by point, seen from the front, a side, above and behind */
function depths(P, I, size) {
  const reach = Math.max(...size), n = 150, step = reach / n;
  return ['front', 'right', 'above', 'back'].map((side) => {
    const [r, u, d] = VIEWS[side], W = n + 12, z = new Float32Array(W * W).fill(-1e9), mid = [0, size[1] / 2, 0];
    for (let t = 0; t < I.length; t += 3) {
      const [a, b, e] = [0, 1, 2].map((i) => { const q = I[t + i] * 3, x = P[q] - mid[0], y = P[q + 1] - mid[1], w = P[q + 2]; return [dot(r, x, y, w) / step + W / 2, dot(u, x, y, w) / step + W / 2, dot(d, x, y, w)]; }), det = (b[0] - a[0]) * (e[1] - a[1]) - (e[0] - a[0]) * (b[1] - a[1]); if (Math.abs(det) < 1e-9) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], e[0]) - .5)), x1 = Math.min(W - 1, Math.floor(Math.max(a[0], b[0], e[0]) - .5)), y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], e[1]) - .5)), y1 = Math.min(W - 1, Math.floor(Math.max(a[1], b[1], e[1]) - .5));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const X = x + .5 - a[0], Y = y + .5 - a[1], f = (X * (e[1] - a[1]) - (e[0] - a[0]) * Y) / det, g = ((b[0] - a[0]) * Y - X * (b[1] - a[1])) / det; if (f < 0 || g < 0 || f + g > 1) continue; const v = a[2] + f * (b[2] - a[2]) + g * (e[2] - a[2]), k = y * W + x; if (v > z[k]) z[k] = v; }
    }
    return { W, z };
  });
}
/** what part of a prop is lost or stands elsewhere in a simpler form of it, 0 to 1: a leg that is gone, a hole in a wall. `slack` in metres */
export function lost(P, was, now, size, slack) {
  const a = depths(P, was, size), b = depths(P, now, size); let worst = 0;
  a.forEach(({ W, z }, i) => { let all = 0, bad = 0; const q = b[i].z; for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) { const k = y * W + x; if (z[k] < -1e8) continue; all++; let ok = false; for (let Y = -1; Y < 2 && !ok; Y++) for (let X = -1; X < 2; X++) if (Math.abs(q[k + Y * W + X] - z[k]) < slack) { ok = true; break; } if (!ok) bad++; } worst = Math.max(worst, bad / Math.max(1, all)); });
  return worst;
}
