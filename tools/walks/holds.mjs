// What the page holds on the way into mission 15's square, and who made it: 1.9 GB before it and 4.9 after, in the chain of 24 December 2026.
// He is put from place to place, so it says nothing about the way. A collection comes before each count, and of every large array the page still holds the log says who made it.
const Y = 250.1;
/** the save the chain's mission 14 left at GitHub (run 51529100742). Opened at the mission's own beat, `from=m15`, the page holds 1.2 GB there and no more */
export const save = 'after-mission-14';

/** runs in the page: from now on it is known who makes each array over 0.3 MB */
export const WATCH = () => {
  if (window.madeBy) return; const all = (window.madeBy = []), real = new WeakMap(), { get } = Map.prototype; Error.stackTraceLimit = 16;
  // (three looks up what an array is by its constructor, in a list it wrote before this)
  Map.prototype.get = function (k) { const v = get.call(this, k); return v === undefined && typeof k === 'function' && real.has(k) ? get.call(this, real.get(k)) : v; };
  const from = () => (new Error().stack ?? '').split('\n').slice(3, 11).map((l) => l.trim().replace(/^at /, '').replace(/https?:.*\/([\w-]{0,8})[^/]*:(\d+):(\d+)/, '$1:$2:$3')).join(' < ');
  for (const n of ['Float32Array', 'Float16Array', 'Uint8Array', 'Uint16Array', 'Uint32Array', 'Int8Array', 'Int16Array', 'Float64Array', 'ArrayBuffer']) {
    const was = window[n]; if (!was) continue;
    const now = (window[n] = new Proxy(was, { construct(t, a, to) { const v = Reflect.construct(t, a, to === now ? t : to), b = v.buffer ?? v; if (!(a[0] instanceof ArrayBuffer) && b.byteLength > 300_000) all.push({ ref: new WeakRef(b), who: `${n} ${from()}` }); return v; } })); was.prototype.constructor = now; real.set(now, was);
  }
  // (and who makes each body: every skeleton begins with init)
  const S = window.one?.THREE?.Skeleton?.prototype, bones = (window.bonesBy = []); if (S) { const { init } = S; S.init = function (...a) { bones.push({ ref: new WeakRef(this), who: `${this.bones.length} bones ${from()}` }); return init.apply(this, a); }; }
};
/** Whose bodies there are: in the scene, by what they wear and where they stand (in squares of 40 m); of those made since WATCH, by whom, and how many are still held; and what three's list holds of things that have gone out of the scene */
export const BODIES = () => {
  const at = {}, within = new Set(), by = {}, gone = {}, seen = new Set(), top = (o, n) => Object.entries(o).sort((a, b) => (b[1].n ?? b[1]) - (a[1].n ?? a[1])).slice(0, n);
  window.one.game.scene.traverse((o) => { if (!o.isSkinnedMesh || within.has(o.skeleton)) return; within.add(o.skeleton); let there = true; for (let a = o; a; a = a.parent) if (!a.visible) there = false; const m = o.skeleton.bones[0]?.matrixWorld.elements ?? [], k = `${o.material.name || o.name || '?'} of ${o.skeleton.bones.length}${there ? '' : ', hidden,'} at ${[12, 13, 14].map((i) => Math.round((m[i] ?? 0) / 40) * 40).join(' ')}`; at[k] = (at[k] ?? 0) + 1; });
  for (const { ref, who } of window.bonesBy ?? []) { const q = (by[who] ??= { n: 0, scene: 0, out: 0 }), s = ref.deref(); q.n++; if (s) q[within.has(s) ? 'scene' : 'out']++; }
  for (const { object: o, geometry: g } of window.one.screen.renderer._objects?._renderObjects ?? []) {
    let t = o; while (t.parent) t = t.parent; if (t.isScene) continue; const k = `${o.isSkinnedMesh ? 'body' : 'thing'} ${o.material?.name || o.name || '?'}`, q = (gone[k] ??= { n: 0, of: 0 }); q.of++;
    for (const a of [...Object.values(g?.attributes ?? {}), g?.index, ...Object.values(g?.morphAttributes ?? {}).flat()]) { const b = (a?.array ?? a?.data?.array)?.buffer; if (b && !seen.has(b)) { seen.add(b); q.n += b.byteLength / 1e6; } }
  }
  return { stand: top(at, 14).map(([k, n]) => `${n} ${k}`), made: top(by, 8).map(([k, q]) => `${q.n} made, ${q.scene} in the scene, ${q.out} held out of it: ${k}`.slice(0, 520)), gone: top(gone, 8).map(([k, q]) => `${q.n.toFixed(0)} MB in ${q.of}: ${k}`) };
};
/** and what of it is still there, the largest first; and the arrays that hang in the scene, by kind */
export const COUNT = () => {
  const by = {}, seen = new Set(), kinds = {}, add = (k, a) => { const b = a?.buffer; if (b && !seen.has(b)) { seen.add(b); kinds[k] = (kinds[k] ?? 0) + b.byteLength / 1e6; } }; let sum = 0;
  for (const { ref, who } of window.madeBy) { const b = ref.deref(); if (!b?.byteLength) continue; const q = (by[who] ??= [0, 0]); q[0] += b.byteLength / 1e6; q[1]++; sum += b.byteLength / 1e6; }
  const g = window.one.game, R = window.one.screen.renderer, bodies = new Set(); let hidden = 0;
  g.scene.traverse((o) => {
    if (o.isSkinnedMesh) { let seen2 = true; for (let a = o; a; a = a.parent) if (!a.visible) seen2 = false; if (!bodies.has(o.skeleton) && !seen2) hidden++; bodies.add(o.skeleton); } const k = o.isSkinnedMesh ? 'bodies' : o.isBatchedMesh ? 'shared' : 'things', q = o.geometry;
    if (q) { for (const a of Object.values(q.attributes)) add(`${k}' corners`, a.array ?? a.data?.array); add(`${k}' corners`, q.index?.array); for (const l of Object.values(q.morphAttributes)) for (const a of l) add(`${k}' moves`, a.array); }
    for (const m of [o.material].flat()) for (const v of Object.values(m ?? {})) if (v?.isTexture) { add(`${k}' pictures`, v.image?.data); for (const x of v.mipmaps ?? []) add(`${k}' pictures`, x.data); }
  });
  const top = (o, n) => Object.entries(o).sort((a, b) => (b[1][0] ?? b[1]) - (a[1][0] ?? a[1])).slice(0, n);
  return { sum: Math.round(sum), top: top(by, 7).map(([k, [mb, n]]) => `${mb.toFixed(0)} MB in ${n}: ${k}`.slice(0, 420)), kinds: top(kinds, 8).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', '), bodies: bodies.size, hidden, extras: [...g.extras].length, list: [...(R._objects?._renderObjects ?? [])].length, pictures: R.info.memory.textures };
};
const weighs = async (w, what) => {
  const cd = await w.p.context().newCDPSession(w.p.mainFrame().page()).catch(() => null); if (!cd) { w.check('its memory is to be had', false); return; }
  const before = await w.holds(); await cd.send('HeapProfiler.collectGarbage'); const h = await cd.send('Runtime.getHeapUsage'), v = await w.p.evaluate(COUNT), mb = (n) => Math.round((n ?? 0) / 1e6);
  w.say(`${what}: ${before} MB, collected ${mb(h.usedSize)} in objects and ${mb(h.backingStorageSize)} in arrays; ${v.bodies} bodies (${v.hidden} hidden), ${v.extras} extras, ${v.list} on three's list, ${v.pictures} pictures`); w.say('   in the scene, MB:', v.kinds); w.say(`   of ${v.sum} MB it is known who made them:`); for (const l of v.top) w.say(`      ${l}`); await cd.detach();
};
const at = (x, z) => async (w, what, secs = 20) => { await w.put([x, Y, z], w.SOUTH, secs * 1000); await weighs(w, `${what} (${w.text(await w.is())})`); };

export default [
  ['begins', 300, async (w) => { if (!(await w.open('?city=city&stories=all'))) return; await w.p.evaluate(WATCH); await w.wait(4000); await weighs(w, 'where the mission begins'); }],
  ['square', 900, async (w) => { await at(-193.6, 139.9)(w, 'West Market'); await at(-49.6, 143.3)(w, 'the edge of the square, 76 m from its people'); await at(-6.2, 97)(w, 'among them'); await w.wait(20_000); await weighs(w, 'and 20 s later'); await at(-193.6, 139.9)(w, 'back in West Market', 30); }],
];
