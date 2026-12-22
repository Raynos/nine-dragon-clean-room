// The falling, for the film only. What falls and when was decided by the load trace; this only moves it. Rapier, 60 steps a second.
// node fall.mjs <rapier folder> <scene.json> <scene.bin> <out.bin>
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [, , lib, js, bin, out] = process.argv;
const R = (await import(pathToFileURL(lib + '/dist/rapier.mjs').href)); const RAPIER = R.default?.init ? R.default : R; await RAPIER.init();
const S = JSON.parse(readFileSync(js, 'utf8')); const b = readFileSync(bin), f = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
const { n, frames, fps, steps, kids } = S; // per block: x y z  hx hy hz  qx qy qz qw  release(s, -1 never)  clump  lean x z  density
const W = 15, at = (i, k) => f[i * W + k]; const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); world.timestep = 1 / (fps * steps); world.numSolverIterations = 2;
const shape = (i, k = 0.97) => RAPIER.ColliderDesc.cuboid(Math.max(.04, at(i, 3) * k), Math.max(.04, at(i, 4) * k), Math.max(.04, at(i, 5) * k)).setFriction(0.7).setRestitution(0.03).setDensity(Math.max(.05, at(i, 14)));
const q4 = (i) => ({ x: at(i, 6), y: at(i, 7), z: at(i, 8), w: at(i, 9) }), p3 = (i) => ({ x: at(i, 0), y: at(i, 1), z: at(i, 2) });
const still = new Array(n), body = new Array(n).fill(null), clumps = new Map(), seen = [];
for (let i = 0; i < n; i++) { still[i] = world.createCollider(shape(i, 1).setTranslation(at(i, 0), at(i, 1), at(i, 2)).setRotation(q4(i))); if (at(i, 10) >= 0) { const k = at(i, 11); if (!clumps.has(k)) clumps.set(k, []); clumps.get(k).push(i); } }
const mul = (a, b) => ({ x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z });
const spin = (q, v) => { const t = { x: 2 * (q.y * v.z - q.z * v.y), y: 2 * (q.z * v.x - q.x * v.z), z: 2 * (q.x * v.y - q.y * v.x) }; return { x: v.x + q.w * t.x + q.y * t.z - q.z * t.y, y: v.y + q.w * t.y + q.z * t.x - q.x * t.z, z: v.z + q.w * t.z + q.x * t.y - q.y * t.x }; };
const live = new Set(), kidOf = new Map(), kidBody = new Array(kids.length).fill(null); kids.forEach(([p], k) => { if (!kidOf.has(p)) kidOf.set(p, []); kidOf.get(p).push(k); }); const quick = new Set(S.quick); // [parent, offset x y z, half x y z]; quick ones go to pieces at once
function make(ids, pose, lin, ang) { // pose(i) -> {p, q}
  const c = { x: 0, y: 0, z: 0 }; let m = 0; for (const i of ids) { const w = at(i, 3) * at(i, 4) * at(i, 5), p = pose(i).p; m += w; c.x += w * p.x; c.y += w * p.y; c.z += w * p.z; } c.x /= m; c.y /= m; c.z /= m;
  const rb = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(c.x, c.y, c.z).setLinvel(lin.x, lin.y, lin.z).setAngvel(ang).setLinearDamping(.02).setAngularDamping(.15));
  const o = { rb, ids, loc: new Map(), v: lin, born: world.t ?? 0, age: 0 };
  for (const i of ids) { const { p, q } = pose(i), l = { x: p.x - c.x, y: p.y - c.y, z: p.z - c.z }; o.loc.set(i, { l, q }); world.createCollider(shape(i).setTranslation(l.x, l.y, l.z).setRotation(q), rb); body[i] = o; }
  live.add(o); return o; }
const posed = (o, i) => { const t = o.rb.translation(), r = o.rb.rotation(), { l, q } = o.loc.get(i), s = spin(r, l); return { p: { x: t.x + s.x, y: t.y + s.y, z: t.z + s.z }, q: mul(r, q) }; };
function split(o) { // break along its longer sides
  const P = new Map(o.ids.map((i) => [i, posed(o, i)])); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const i of o.ids) { const l = o.loc.get(i).l, a = [l.x, l.y, l.z]; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], a[k]); hi[k] = Math.max(hi[k], a[k]); } }
  const g = new Map(); for (const i of o.ids) { const l = o.loc.get(i).l, a = [l.x, l.y, l.z]; const k = o.ids.length <= 6 ? String(i) : a.map((v, m) => hi[m] - lo[m] > 5 ? Math.floor((v - lo[m]) / Math.max(5, (hi[m] - lo[m]) / 2.001)) : 0).join(); if (!g.has(k)) g.set(k, []); g.get(k).push(i); }
  const v = o.rb.linvel(), w = o.rb.angvel(), t = o.rb.translation(); world.removeRigidBody(o.rb); live.delete(o);
  for (const ids of g.values()) { let c = { x: 0, y: 0, z: 0 }; for (const i of ids) { const p = P.get(i).p; c.x += p.x / ids.length; c.y += p.y / ids.length; c.z += p.z / ids.length; } const d = { x: c.x - t.x, y: c.y - t.y, z: c.z - t.z }; make(ids, (i) => P.get(i), { x: v.x + w.y * d.z - w.z * d.y, y: v.y + w.z * d.x - w.x * d.z, z: v.z + w.x * d.y - w.y * d.x }, w); } }
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
function crumble(o) {
  const i = o.ids[0], { p, q } = posed(o, i), v = o.rb.linvel(), w = o.rb.angvel(), soft = S.soft.includes(i); world.removeRigidBody(o.rb); live.delete(o); body[i] = 'gone';
  for (const k of kidOf.get(i)) { const [, x, y, z, hx, hy, hz] = kids[k], d = spin(q, { x, y, z }), out = soft ? 0 : .5; if (soft) { d.x += rnd() * hx * .5; d.z += rnd() * hz * .5; } const rb = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x + d.x, p.y + d.y, p.z + d.z).setRotation(q).setLinvel(v.x + w.y * d.z - w.z * d.y + d.x * out, v.y * .5 + w.z * d.x - w.x * d.z, v.z + w.x * d.y - w.y * d.x + d.z * out).setAngvel(w).setLinearDamping(.05).setAngularDamping(.3)); if (soft) rb.setAngularDamping(.6); world.createCollider((soft ? RAPIER.ColliderDesc.ball(Math.min(hx, hy, hz)) : RAPIER.ColliderDesc.cuboid(Math.max(.04, hx * .95), Math.max(.04, hy * .95), Math.max(.04, hz * .95))).setFriction(soft ? .35 : .8).setRestitution(.02).setDensity(Math.max(.05, at(i, 14))), rb); kidBody[k] = rb; } }
const N = n + kids.length, res = new Float32Array(frames * N * 7); const order = [...clumps.values()].sort((a, b) => at(a[0], 10) - at(b[0], 10)); let next = 0, t = 0; const t0 = Date.now();
for (let fr = 0; fr < frames; fr++) {
  for (let i = 0; i < kids.length; i++) { const k = (fr * N + n + i) * 7, b = kidBody[i]; if (b) { const p = b.translation(), q = b.rotation(); res.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], k); } else res.set([0, -1e6, 0, 0, 0, 0, 1], k); }
  for (let i = 0; i < n; i++) { const o = body[i], k = (fr * N + i) * 7; if (o === 'gone') res.set([0, -1e6, 0, 0, 0, 0, 1], k); else if (o) { const { p, q } = posed(o, i); res.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], k); } else { const p = p3(i), q = q4(i); res.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], k); } }
  for (let s = 0; s < steps; s++) { t += world.timestep;
    while (next < order.length && at(order[next][0], 10) <= t) { const ids = order[next++]; for (const i of ids) { world.removeCollider(still[i], false); } const lx = at(ids[0], 12), lz = at(ids[0], 13); let h0 = 1e9, h1 = -1e9; for (const i of ids) { h0 = Math.min(h0, at(i, 1) - at(i, 4)); h1 = Math.max(h1, at(i, 1) + at(i, 4)); } let l0 = 1e9, l1 = -1e9; for (const i of ids) { const a = at(i, 0) * lx + at(i, 2) * lz, r = at(i, 3) * Math.abs(lx) + at(i, 5) * Math.abs(lz); l0 = Math.min(l0, a - r); l1 = Math.max(l1, a + r); }
    const H = h1 - h0, B = (l1 - l0) / 2, up = Math.hypot(H / 2, B), w = lx || lz ? Math.min(.4, 1.15 * Math.sqrt(1.5 * 9.81 * (up - H / 2)) / up) : 0; /* just enough to carry it past its own edge */ make(ids, (i) => ({ p: p3(i), q: q4(i) }), { x: lx * w * H / 2, y: 0, z: lz * w * H / 2 }, { x: lz * w, y: 0, z: -lx * w }); if (ids.length === 1 && quick.has(ids[0])) crumble(body[ids[0]]); }
    world.step(); for (const o of [...live]) { const v = o.rb.linvel(); o.age++; if (o.age > 4 && (o.ids.length > 1 || kidOf.has(o.ids[0]))) { const dy = v.y - o.v.y + 9.81 * world.timestep, dx = v.x - o.v.x, dz = v.z - o.v.z; const hit = Math.hypot(dx, dy, dz); if (o.ids.length > 1 ? hit > 1.6 : hit > 3) { if (o.ids.length > 1) split(o); else crumble(o); continue; } } o.v = v; } } }
writeFileSync(out, Buffer.from(res.buffer)); console.log(`moved ${order.reduce((a, b) => a + b.length, 0)} blocks in ${order.length} lumps, ${frames} frames, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
