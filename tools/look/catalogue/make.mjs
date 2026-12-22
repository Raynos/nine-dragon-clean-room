// Turns props of the art catalogue (branch origin/art) into our own small form: every prop of a list on one picture page, its shape in
// at hand and once drawn flat for far off (far.mjs), its shine, wear and shade in the corners. A whole list is then one material, and one draw where it stands still.
//
//   node tools/look/catalogue/make.mjs tools/look/catalogue/market.json <folder with one unpacked folder a pack>
//
// (a third folder, if you give one, takes what is written, to try something out)
// writes src/look/catalogue/<list>.json (what there is), .bin (shapes) and .webp (the page). The models themselves stay outside.
// A corner is 20 bytes before packing: place 3 x 2, material, roughness, normal 3, openness, picture 2 x 2, metal, edge, 2 spare.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { farOff, lost } from './far.mjs';

const [listFile, from, elsewhere] = process.argv.slice(2).filter((q) => q !== '-v'), list = JSON.parse(fs.readFileSync(listFile, 'utf8')), name = path.basename(listFile, '.json'), here = import.meta.dirname, to = elsewhere ?? path.resolve(here, '../../../src/look/catalogue');
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogue-')), PAGE = list.page ?? 2048, PAD = 4;
const lin = (v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, srgb = (v) => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

function open(file) {
  const b = fs.readFileSync(file), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), data = b.subarray(28 + n), SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, KIND = { 5120: ['readInt8', 1, 127], 5121: ['readUInt8', 1, 255], 5122: ['readInt16LE', 2, 32767], 5123: ['readUInt16LE', 2, 65535], 5125: ['readUInt32LE', 4, 1], 5126: ['readFloatLE', 4, 1] };
  const read = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], w = SIZE[a.type], [how, bytes, most] = KIND[a.componentType], step = v.byteStride ?? w * bytes, at = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), out = new Float64Array(a.count * w); for (let k = 0; k < a.count; k++) for (let c = 0; c < w; c++) out[k * w + c] = data[how](at + k * step + c * bytes) / (a.normalized ? most : 1); return out; };
  return { j, read };
}
const times = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const ownOf = (n) => { if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], [a, b, c] = n.scale ?? [1, 1, 1], [p, q, r] = n.translation ?? [0, 0, 0]; return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0, 2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, p, q, r, 1]; };

/** colours of one hue turned to another: `from` and `to` in degrees, `sat` and `val` multiply; `min` is the least colour that is turned */
const turned = (rgb, rules) => { let [r, g, b] = rgb; for (const q of rules ?? []) { const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, s = M ? d / M : 0; if (!d || s < (q.min ?? .15)) continue; const h = (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; if (h < q.from[0] || h > q.from[1]) continue; const S = clamp(s * (q.sat ?? 1)), V = clamp(M * (q.val ?? 1) + (q.lift ?? 0)), f = (k) => { const t = (k + q.to / 60) % 6; return V - V * S * Math.max(0, Math.min(t, 4 - t, 1)); }; [r, g, b] = [f(5), f(3), f(1)]; } return [r, g, b]; };

/** materials whose picture says something: they keep it large. All other pictures are only the grain of a surface */
const SHARP = /label|print|sign|menu|wordmark|paper|legib|dial|metric|tally|stamp|atlas|chassis|mackerel|pomfret|painted enamel/i;
const tiles = [], props = {}, chunks = []; let atByte = 0; const pack = (u8) => { const at = atByte, pad = (4 - u8.length % 4) % 4; chunks.push(Buffer.from(u8), Buffer.alloc(pad)); atByte += u8.length + pad; return [at, u8.length]; };
for (const o of list.props) {
  const file = path.join(from, o.pack, o.file), fine = o.labels ? path.join(from, o.pack, o.labels) : file, dir = fs.mkdtempSync(path.join(temp, 'p-')), model = open(file), best = open(fine), paints = [{ rules: o.turn }, ...(o.paints ?? []).map((q) => ({ rules: [...(o.turn ?? []), ...q.turn] }))];
  execFileSync('python3', ['-I', path.join(here, 'pictures.py'), 'out', dir, file, fine]);
  const picture = (n, i) => { const b = fs.readFileSync(path.join(dir, `${n}-${i}.rgba`)); return { w: b.readUInt32LE(0), h: b.readUInt32LE(4), at: b.subarray(8) }; };
  const texel = (p, u, v) => { const x = Math.min(p.w - 1, Math.floor((u - Math.floor(u)) * p.w)), y = Math.min(p.h - 1, Math.floor((v - Math.floor(v)) * p.h)), k = (y * p.w + x) * 4; return [p.at[k] / 255, p.at[k + 1] / 255, p.at[k + 2] / 255]; };
  // everything in one list of corners, in the prop's own place
  const P = [], N = [], T = [], M = [], I = [], used = new Map(), { j } = model;
  const walk = (i, up) => { const n = j.nodes[i], m = times(up, ownOf(n)); if (n.mesh !== undefined && !(o.drop ?? []).some((d) => new RegExp(d, 'i').test(n.name ?? ''))) for (const q of j.meshes[n.mesh].primitives) { const mt = j.materials[q.material] ?? {}; if ((o.drop ?? []).some((d) => new RegExp(d, 'i').test(mt.name ?? ''))) continue;
    if (!used.has(q.material)) used.set(q.material, { id: used.size, mt, lo: [9, 9], hi: [-9, -9] }); const u = used.get(q.material), p = model.read(q.attributes.POSITION), nn = model.read(q.attributes.NORMAL), t = q.attributes.TEXCOORD_0 === undefined ? null : model.read(q.attributes.TEXCOORD_0), start = P.length / 3, det = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]);
    for (let k = 0; k < p.length / 3; k++) { const [x, y, z] = p.subarray(k * 3), [a, b, c] = nn.subarray(k * 3); P.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]); const d = [m[0] * a + m[4] * b + m[8] * c, m[1] * a + m[5] * b + m[9] * c, m[2] * a + m[6] * b + m[10] * c], l = Math.hypot(...d) || 1; N.push(d[0] / l, d[1] / l, d[2] / l); const uv = t ? [t[k * 2], t[k * 2 + 1]] : [.5, .5]; T.push(...uv); M.push(u.id); for (const e of [0, 1]) { u.lo[e] = Math.min(u.lo[e], uv[e]); u.hi[e] = Math.max(u.hi[e], uv[e]); } }
    const ix = q.indices === undefined ? Array.from({ length: p.length / 3 }, (_, k) => k) : model.read(q.indices); for (let k = 0; k < ix.length; k += 3) I.push(start + ix[k], start + ix[k + (det < 0 ? 2 : 1)], start + ix[k + (det < 0 ? 1 : 2)]); }
    for (const c of n.children ?? []) walk(c, m); };
  for (const i of j.scenes[j.scene ?? 0].nodes) walk(i, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let k = 0; k < P.length; k++) { lo[k % 3] = Math.min(lo[k % 3], P[k]); hi[k % 3] = Math.max(hi[k % 3], P[k]); }
  // its origin: the middle of its foot, or for the wall the middle of its back at its lowest point
  const off = [(lo[0] + hi[0]) / 2, lo[1], o.wall ? lo[2] : (lo[2] + hi[2]) / 2]; for (let k = 0; k < P.length; k++) P[k] -= off[k % 3]; const size = hi.map((v, k) => v - lo[k]), reach = Math.max(...size, .01);
  // the materials: one tile of the page each, or as many as there are paints
  const mats = [...used.values()].map((u) => { const b = u.mt.pbrMetallicRoughness ?? {}, f = (b.baseColorFactor ?? [1, 1, 1]).slice(0, 3), inside = u.lo[0] > -.1 && u.lo[1] > -.1 && u.hi[0] < 1.1 && u.hi[1] < 1.1; let p = null;
    if (b.baseColorTexture) { p = picture(0, j.textures[b.baseColorTexture.index].source); const twin = inside && best.j.materials.find((q) => q.name === u.mt.name)?.pbrMetallicRoughness?.baseColorTexture; if (twin) { const q = picture(1, best.j.textures[twin.index].source); if (q.w > p.w) p = q; } }
    const big = inside && p && Math.max(p.w, p.h) >= 256 && (used.size === 1 || SHARP.test(u.mt.name)), most = !p ? 8 : big ? Object.entries(o.mosts ?? {}).find(([k]) => new RegExp(k, 'i').test(u.mt.name))?.[1] ?? o.most ?? 512 : 64, k = p ? Math.min(1, most / Math.max(p.w, p.h)) : 1, w = p ? Math.max(8, Math.round(p.w * k)) : 8, h = p ? Math.max(8, Math.round(p.h * k)) : 8, px = new Float32Array(w * h * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = [0, 0, 0]; let n = 0; if (p) { const x0 = Math.floor(x / w * p.w), x1 = Math.max(x0 + 1, Math.floor((x + 1) / w * p.w)), y0 = Math.floor(y / h * p.h), y1 = Math.max(y0 + 1, Math.floor((y + 1) / h * p.h)); for (let Y = y0; Y < y1; Y++) for (let X = x0; X < x1; X++) { const e = (Y * p.w + X) * 4; for (let i = 0; i < 3; i++) c[i] += lin(p.at[e + i] / 255); n++; } } for (let i = 0; i < 3; i++) px[(y * w + x) * 3 + i] = srgb(clamp((n ? c[i] / n : 1) * f[i])); }
    // (another paint leaves the signs alone: cream letters on a sign turned cream are gone)
    const ways = (used.size > 1 && SHARP.test(u.mt.name) ? paints.slice(0, 1) : paints).map(({ rules }) => { const q = new Uint8Array(w * h * 3); for (let i = 0; i < w * h; i++) { const c = turned([px[i * 3], px[i * 3 + 1], px[i * 3 + 2]], rules); for (let e = 0; e < 3; e++) q[i * 3 + e] = Math.round(c[e] * 255); } return q; }), same = ways.every((q) => Buffer.compare(Buffer.from(q), Buffer.from(ways[0])) === 0), keep = same ? [ways[0]] : ways;
    const key = `${w}x${h}:${keep.map((q) => Buffer.from(q).toString('base64')).join('|')}`; let tile = tiles.find((q) => q.key === key); if (!tile) tiles.push(tile = { key, who: `${o.name}: ${u.mt.name}`, w, h, ways: keep, W: (w + PAD * 2) * keep.length, H: h + PAD * 2 });
    const mr = b.metallicRoughnessTexture ? picture(0, j.textures[b.metallicRoughnessTexture.index].source) : null; return { tile, inside, mr, rough: b.roughnessFactor ?? 1, metal: b.metallicFactor ?? 1, name: u.mt.name }; });
  const pos = Float32Array.from(P), att = new Float32Array(M.length * 5); for (let k = 0; k < M.length; k++) att.set([N[k * 3], N[k * 3 + 1], N[k * 3 + 2], T[k * 2], T[k * 2 + 1]], k * 5);
  // where two materials meet, neither may be pulled into the other
  const same = MeshoptSimplifier.generatePositionRemap(pos, 3), first = new Map(), mixed = new Set(); M.forEach((m, k) => { const r = same[k]; if (!first.has(r)) first.set(r, m); else if (first.get(r) !== m) mixed.add(r); });
  const guard = Uint8Array.from(M, (_, k) => mixed.has(same[k]) ? 2 : 0);
  const gone = [], levels = (o.triangles ?? [4000]).map((want, level) => {
    const all = Uint32Array.from(I); let ix = all, off = 0;
    // The simplifier does not notice that a leg is gone or a wall has a hole. So each form is looked at from four sides beside the
    // original (`lost`), and gets more triangles until it holds. A form in between, for big things only, is a second number in `triangles`
    if (I.length / 3 > want) {
      const w = [.25, .25, .25, .15, .15].map((v) => v * (level ? .4 : 1)), most = [.02, .03][level]; let best = null;
      for (const more of [1, 1.35, 1.8]) { for (const flags of [[], ['Permissive']]) for (const err of [.03, .1]) {
        const [q, e] = MeshoptSimplifier.simplifyWithAttributes(all, pos, 3, att, 5, w, guard, Math.round(want * more) * 3, err, flags); if (q.length > want * more * 3.3) continue;
        const bad = lost(P, all, q, [size[0], size[1], size[2]], [.018, .025][level]); if (!best || bad < best.bad) best = { q, e, bad }; } if (best && best.bad < most) break; }
      if (best) { ix = best.q; off = best.e * MeshoptSimplifier.getScale(pos, 3); gone.push(best.bad); }
    }
    // corners again, each with its place on the page: a surface that repeats is cut where its picture begins anew
    const seen = new Map(), V = [], out = [];
    for (let k = 0; k < ix.length; k += 3) { const c = [ix[k], ix[k + 1], ix[k + 2]], m = mats[M[c[0]]]; let uv = c.map((q) => [T[q * 2], T[q * 2 + 1]]); if (!m.inside) for (const e of [0, 1]) { const a = Math.min(...uv.map((q) => q[e])), b = Math.max(...uv.map((q) => q[e])), s = Math.floor(a + 1e-4), wide = b - s; uv = uv.map((q) => { const r = [...q]; r[e] = wide > 1 ? b - a > 1 ? (q[e] - a) / (b - a) : (q[e] - a) : q[e] - s; return r; }); }
      c.forEach((q, i) => { const id = `${q}:${uv[i][0].toFixed(3)}:${uv[i][1].toFixed(3)}`; let n = seen.get(id); if (n === undefined) { n = V.length; seen.set(id, n); V.push({ q, uv: uv[i] }); } out.push(n); }); }
    // how open each corner is, and whether it stands out: where paint is rubbed off
    const F = []; for (let k = 0; k < out.length; k += 3) { const [a, b, c] = [0, 1, 2].map((i) => V[out[k + i]].q * 3), A = [P[a], P[a + 1], P[a + 2]], e = [P[b] - A[0], P[b + 1] - A[1], P[b + 2] - A[2]], f = [P[c] - A[0], P[c + 1] - A[1], P[c + 2] - A[2]]; F.push(A[0], A[1], A[2], ...e, ...f); } const tri = Float64Array.from(F), far = Math.min(.5, reach * .5);
    const blocked = (x, y, z, dx, dy, dz) => { if (!o.wall && dy < 0 && -y / dy < far) return true; if (o.wall && dz < 0 && -z / dz < far) return true; for (let t = 0; t < tri.length; t += 9) { const ex = tri[t + 3], ey = tri[t + 4], ez = tri[t + 5], fx = tri[t + 6], fy = tri[t + 7], fz = tri[t + 8], px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz; if (det > -1e-12 && det < 1e-12) continue; const n = 1 / det, sx = x - tri[t], sy = y - tri[t + 1], sz = z - tri[t + 2], u = (sx * px + sy * py + sz * pz) * n; if (u < 0 || u > 1) continue; const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (dx * qx + dy * qy + dz * qz) * n; if (v < 0 || u + v > 1) continue; const s = (fx * qx + fy * qy + fz * qz) * n; if (s > .003 && s < far) return true; } return false; };
    const RAYS = Array.from({ length: 24 }, (_, i) => { const y = 1 - (i + .5) / 24 * .97, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; }), openness = new Map(), at = (q) => `${Math.round(P[q * 3] * 5e3)},${Math.round(P[q * 3 + 1] * 5e3)},${Math.round(P[q * 3 + 2] * 5e3)}`, near = new Map();
    for (let k = 0; k < out.length; k += 3) { const c = [0, 1, 2].map((i) => V[out[k + i]].q), mid = [0, 1, 2].map((e) => (P[c[0] * 3 + e] + P[c[1] * 3 + e] + P[c[2] * 3 + e]) / 3); for (const q of c) { const id = at(q), s = near.get(id) ?? { n: [0, 0, 0], d: [0, 0, 0], c: 0 }; for (let e = 0; e < 3; e++) s.n[e] += N[q * 3 + e]; const d = mid.map((v, e) => v - P[q * 3 + e]), l = Math.hypot(...d) || 1; for (let e = 0; e < 3; e++) s.d[e] += d[e] / l; s.c++; near.set(id, s); } }
    const bytes = Buffer.alloc(V.length * 20), scale = 32767 / reach;
    V.forEach(({ q, uv }, i) => { const n = [N[q * 3], N[q * 3 + 1], N[q * 3 + 2]], p = [P[q * 3], P[q * 3 + 1], P[q * 3 + 2]], m = mats[M[q]], b = i * 20; let free = openness.get(q); if (free === undefined) { const s = Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0], x = [n[1] * s[2] - n[2] * s[1], n[2] * s[0] - n[0] * s[2], n[0] * s[1] - n[1] * s[0]], l = Math.hypot(...x), X = x.map((v) => v / l), Y = [n[1] * X[2] - n[2] * X[1], n[2] * X[0] - n[0] * X[2], n[0] * X[1] - n[1] * X[0]]; let sum = 0, w = 0; for (const [a, h, c] of RAYS) { w += h; if (!blocked(p[0] + n[0] * .004, p[1] + n[1] * .004, p[2] + n[2] * .004, X[0] * a + n[0] * h + Y[0] * c, X[1] * a + n[1] * h + Y[1] * c, X[2] * a + n[2] * h + Y[2] * c)) sum += h; } free = sum / w; openness.set(q, free); }
      const s = near.get(at(q)), nl = Math.hypot(...s.n) || 1, stands = -(s.n[0] * s.d[0] + s.n[1] * s.d[1] + s.n[2] * s.d[2]) / nl / s.c, mr = m.mr ? texel(m.mr, T[q * 2], T[q * 2 + 1]) : [1, 1, 1];
      for (let e = 0; e < 3; e++) bytes.writeInt16LE(Math.round(clamp(p[e] * scale, -32767, 32767)), b + e * 2); bytes[b + 6] = M[q]; bytes[b + 7] = Math.round(clamp(m.rough * mr[1]) * 255); for (let e = 0; e < 3; e++) bytes.writeInt8(Math.round(n[e] * 127), b + 8 + e); bytes[b + 11] = Math.round(free * 255); V[i].at = [clamp(uv[0]), clamp(uv[1]), m.tile, b]; bytes[b + 16] = Math.round(clamp(m.metal * mr[2]) * 255); bytes[b + 17] = Math.round(clamp((stands - .25) / .3) * 255); });
    return { bytes, V, out: Uint32Array.from(out), off };
  });
  // from far off: flat pictures of its sides, each with a tile of its own. The foot is darker than the top, as in the near forms
  const sides = farOff({ P, N, T, M, I, mats, size, wall: o.wall }), views = [], flat = [], V = []; for (const s of sides) { const tile = { key: `${o.name} ${s.side}`, who: `${o.name} from ${s.side}`, w: s.w, h: s.h, ways: s.ways, W: (s.w + PAD * 2) * s.ways.length, H: s.h + PAD * 2 }, start = V.length, mat = mats.length + views.length; tiles.push(tile); s.corners.forEach((c) => V.push({ ...c, s, tile, mat })); views.push({ tile }); flat.push(...s.triangles.map((k) => k + start)); }
  const bytes = Buffer.alloc(V.length * 20); V.forEach((c, i) => { const b = i * 20; for (let e = 0; e < 3; e++) { bytes.writeInt16LE(Math.round(clamp(c.p[e] / reach, -1, 1) * 32767), b + e * 2); bytes.writeInt8(Math.round(c.n[e] * 127), b + 8 + e); } bytes[b + 6] = c.mat; bytes[b + 7] = Math.round(c.s.rough * 255); bytes[b + 11] = Math.round((.55 + .4 * clamp(c.p[1] / size[1])) * 255); bytes[b + 16] = Math.round(c.s.metal * 255); c.at = [clamp(c.uv[0]), clamp(c.uv[1]), c.tile, b]; });
  levels.push({ bytes, V, out: Uint32Array.from(flat), off: 0 }); mats.push(...views);
  props[o.name] = { size: size.map((v) => +v.toFixed(3)), wall: !!o.wall, paints: ['own', ...(o.paints ?? []).map((q) => q.name)], reach: +reach.toFixed(5), mats, levels };
  console.log(o.name.padEnd(18), size.map((v) => v.toFixed(2)).join(' x ').padEnd(20), 'was', String(I.length / 3).padStart(6), 'now', levels.map((l) => `${l.out.length / 3} (${(l.off * 100).toFixed(1)} cm off)`).join(', '), `${mats.length - views.length} materials, lost ${gone.map((v) => (v * 100).toFixed(1)).join(', ')} %`);
}
// the page: tiles from high to low, in rows
tiles.sort((a, b) => b.H - a.H || b.W - a.W); if (process.argv.includes('-v')) for (const t of tiles) if (t.H > 80) console.log(`${t.w} x ${t.h}`, t.ways.length, t.who);
const rows = []; let used = 0; for (const t of tiles) { let r = rows.find((q) => q.h >= t.H && q.x + t.W <= PAGE); if (!r) { rows.push(r = { x: 0, y: used, h: t.H }); used += t.H; } t.x = r.x; t.y = r.y; r.x += t.W; } const high = [256, 512, 1024, 2048, 4096].find((h) => h >= used); if (!high) throw new Error(`the page is full: ${used}`);
const page = Buffer.alloc(PAGE * high * 4, 90); for (const t of tiles) t.ways.forEach((q, n) => { const X = t.x + n * (t.w + PAD * 2); for (let v = 0; v < t.H; v++) for (let u = 0; u < t.w + PAD * 2; u++) { const a = Math.min(t.w - 1, Math.max(0, u - PAD)), b = Math.min(t.h - 1, Math.max(0, v - PAD)), e = ((t.y + v) * PAGE + X + u) * 4; for (let i = 0; i < 3; i++) page[e + i] = q[(b * t.w + a) * 3 + i]; page[e + 3] = 255; } });
const raw = path.join(temp, 'page.rgba'); fs.writeFileSync(raw, page); execFileSync('python3', ['-I', path.join(here, 'pictures.py'), 'in', raw, String(PAGE), String(high), path.join(to, `${name}.webp`), String(list.quality ?? 86)]);
const table = {}; for (const [key, p] of Object.entries(props)) table[key] = { size: p.size, wall: p.wall, paints: p.paints, reach: p.reach, /** how far each material's other paints lie to the right */ steps: p.mats.map((m) => m.tile.ways.length > 1 ? +((m.tile.w + PAD * 2) / PAGE).toFixed(6) : 0),
  near: p.levels.map(({ bytes, V, out }) => { for (const { at: [u, v, t, b] } of V) { bytes.writeUInt16LE(Math.round((t.x + PAD + .5 + u * (t.w - 1)) / PAGE * 65535), b + 12); bytes.writeUInt16LE(Math.round((t.y + PAD + .5 + v * (t.h - 1)) / high * 65535), b + 14); }
    const ix = Uint32Array.from(out), [order, count] = MeshoptEncoder.reorderMesh(ix, true, true), put = Buffer.alloc(count * 20); for (let i = 0; i < V.length; i++) if (order[i] !== 0xffffffff) bytes.copy(put, order[i] * 20, i * 20, i * 20 + 20); return { corners: count, triangles: ix.length / 3, v: pack(MeshoptEncoder.encodeVertexBuffer(put, count, 20)), i: pack(MeshoptEncoder.encodeIndexBuffer(new Uint8Array(ix.buffer), ix.length, 4)) }; }).reverse() };
fs.writeFileSync(path.join(to, `${name}.json`), JSON.stringify({ high: high / PAGE, props: table })); fs.writeFileSync(path.join(to, `${name}.bin`), Buffer.concat(chunks)); fs.rmSync(temp, { recursive: true });
for (const e of ['json', 'bin', 'webp']) console.log(`${name}.${e}`, (fs.statSync(path.join(to, `${name}.${e}`)).size / 1024).toFixed(0), 'KB'); console.log(`page ${PAGE} x ${high}, ${tiles.length} tiles, used down to ${used}`);
