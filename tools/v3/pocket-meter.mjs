// The media server caches only hashed assets. Never treat the inline HUD
// icons or a second request by the same page as proof of a warm reload.
export function warmedAssets(previous, cached) {
  return [...new Set(cached.map(x => x.url).filter(url =>
    previous.get(url) > 0 && /^\/assets\/(.+\/)?[^/]+-[\w-]{8,}\.\w+$/.test(new URL(url).pathname)))];
}

// Under HTTP caching a second fetch in the very same document can reach
// the disk cache. Require a completed, non-cache 200 response with bytes
// from this page before attributing that reuse to the page itself.
export function sameTransfer(loaded, r) {
  return r.status === 200 && !!r.fromDiskCache && !r.fromPrefetchCache &&
    !r.fromServiceWorker && loaded.get(r.url) > 0;
}

// The page's CDP session cannot see a transfer initiated in a worker.
// A cold-page reuse still needs that exact response in this page's window.
export function workerTransfer(seen, hit, start) {
  const row = seen.get(hit.key);
  return row && row.key === hit.key && row.url === hit.url && row.status === 200 &&
    hit.status === 200 && hit.disk === true && Number.isSafeInteger(row.bytes) &&
    row.bytes > 0 && hit.bytes === row.bytes && row.start >= start &&
    row.end >= row.start && row.end <= hit.at ? row : null;
}

// Read the production renderer while the M1 input route runs. The texture
// and buffer totals are from the renderer. Lists of array sizes are a CPU
// inventory for attribution, never added a second time to that total.
export function measureMinute(inventory) {
  const { one } = window, renderer = one.screen.renderer, begin = performance.now();
  const samples = [], marks = [], kettle = [];
  const screen = { samples, marks, kettle, webgpu: !!renderer.backend.isWebGPUBackend,
    phone: one.game.told?.phone, viewport: [innerWidth, innerHeight, devicePixelRatio] };
  // Read back the actual mover slot beside the stall. Its handle and the
  // sweeper's broom are separated by the stool at the end of SquareDay.movers.
  const gate = window.__city?.dress.all.get('dragon-gate');
  const key = 'mover ' + (gate?.looks?.look?.movers?.length - 3);
  const slot = gate?.own?.find(owner => owner.pieces?.has?.(key))?.pieces?.get(key);
  const matrix = one.game.camera.matrixWorld.clone();
  const record = () => {
    const t = performance.now() - begin;
    const { memory, render } = renderer.info;
    samples.push({ ms: Math.round(t), bytes: memory.total, draws: render.drawCalls, triangles: render.triangles,
      beat: one.visit.file.mine.live.get('beat')?.at.m1 ?? 'street' });
    const z = one.game.hero.pos.z;
    if (slot && z > 90 && z < 102 && t < 12000) {
      slot.set.mesh.getMatrixAt(slot.instance, matrix);
      kettle.push({ ms: Math.round(t), z, at: matrix.elements.slice(12, 15), size: matrix.getMaxScaleOnAxis() });
    }
    if (t < 61000) requestAnimationFrame(record);
  };
  window.pocketMark = label => {
    const tops = new Map(), seen = new Set(), capacity = {};
    const room = (name, g, vertices, indices) => {
      const data = Object.values(g.attributes);
      const bytes = data.reduce((n, a) => n + a.array.byteLength, g.index?.array.byteLength ?? 0);
      capacity[name] = { vertices, indices, space: [g.attributes.position?.count ?? 0, g.index?.count ?? 0], bytes };
    };
    const used = (n, free) => n - free.reduce((sum, gap) => sum + gap[1], 0);
    const nameOf = o => o.name || o.parent?.name || o.parent?.parent?.name || o.type;
    for (const item of renderer._objects?._renderObjects ?? []) {
      const object = item.object, g = object?.geometry;
      if (!g) continue;
      const name = nameOf(object);
      if (object.freeV && object.freeI && g.index)
        room(name, g, used(object.room?.vertices ?? g.attributes.position.count, object.freeV), used(object.room?.indices ?? g.index.count, object.freeI));
      let bytes = 0;
      for (const a of [g.index, ...Object.values(g.attributes), object.instanceMatrix, object.instanceColor]) {
        const raw = a?.array ?? a?.data?.array;
        if (!raw || seen.has(raw)) continue;
        seen.add(raw);
        bytes += raw.byteLength;
      }
      if (bytes) tops.set(name, bytes + (tops.get(name) ?? 0));
    }
    const fronts = window.__fronts;
    for (const [name, pool] of fronts?.pools ?? []) {
      const list = [...pool.pieces];
      room('fronts, ' + name, pool.mesh.geometry, list.reduce((n, p) => n + p.vn, 0), list.reduce((n, p) => n + p.n, 0));
    }
    for (const name of ['shared', 'bars']) {
      const shared = fronts?.[name];
      if (!shared) continue;
      shared.sets.forEach((set, i) => {
        const list = [...shared.pieces.values()].filter(piece => piece.set === set);
        room(name + i, set.mesh.geometry, list.reduce((n, p) => n + p.vertices, 0), list.reduce((n, p) => n + p.indices, 0));
      });
    }
    const { hero, camera } = one.game;
    marks.push({ label, ms: Math.round(performance.now() - begin), at: { ...hero.pos }, eye: camera.position.toArray(),
      memory: { ...renderer.info.memory }, capacity, inventory: inventory?.(renderer),
      arrays: Object.fromEntries([...tops].sort((a, b) => b[1] - a[1]).slice(0, 32)) });
  };
  window.pocketReport = screen;
  record();
}

// Leave the underlying buffers alone. A mesh can occur in the main picture,
// a reflection and several shadows. The first user gets attribution. The
// tracked total remains authoritative where a weak reference has expired.
export function inventoryBytes(renderer) {
  const sizes = renderer.info.memoryMap;
  const attributes = new Map(), textures = new Map(), seen = new Set();
  const usedBy = new Map(), sources = [], walls = [], batches = new Set(), owners = new Map();
  for (const [id, district] of globalThis.__city?.dress?.all ?? []) if (district?.group) owners.set(district.group, id);
  const totals = { attributes: 0, textures: 0 };
  const take = (name, a) => {
    if (!a) return;
    const key = sizes.has(a) ? a : a.data;
    if (!key || seen.has(key)) return;
    const n = sizes.get(key)?.size;
    if (!(n > 0)) return;
    seen.add(key);
    totals.attributes += n;
    attributes.set(name, (attributes.get(name) ?? 0) + n);
  };
  for (const { object, _bindings } of renderer._objects._renderObjects) {
    const g = object?.geometry;
    if (!g) continue;
    const owner = object.name || object.parent?.name || object.parent?.parent?.name || object.type;
    // A second set may still be resident while an ordered tile replaces
    // the first. Count its real allocation once, including any spare room.
    if (object.isBatchedMesh && g.attributes.aRun && g.index && !batches.has(g)) {
      batches.add(g);
      const size = a => sizes.get(a)?.size ?? 0;
      const bytes = size(g.index) + Object.values(g.attributes).reduce((n, a) => n + size(a), 0);
      if (bytes) walls.push({
        id: object.id, owner, district: owners.get(object.parent?.parent),
        vertices: g.attributes.position.count, spare: object.unusedVertexCount,
        indices: g.index.count, free: object.unusedIndexCount,
        rain: size(g.attributes.aRun), bytes,
      });
    }
    // Access existing groups only. Asking the renderer for a new binding
    // while measuring it would create an allocation in the sample.
    for (const group of _bindings ?? []) for (const b of group.bindings) {
      if (!b.isSampledTexture) continue;
      const t = b.texture;
      if (!(sizes.get(t) >= 262144)) continue;
      const list = usedBy.get(t) ?? new Set();
      if (list.size < 6) list.add(owner);
      usedBy.set(t, list);
    }
    for (const [key, a] of Object.entries(g.attributes)) take(owner + ' / ' + key, a);
    take(owner + ' / index', g.index);
    take(owner + ' / instanceMatrix', object.instanceMatrix);
    take(owner + ' / instanceColor', object.instanceColor);
  }
  for (const ref of renderer._attributes._tracked) take('unassigned', ref.deref());
  for (const ref of renderer._textures._tracked) {
    const t = ref.deref(), n = sizes.get(t);
    if (!t?.isTexture || seen.has(t) || !(n > 0)) continue;
    seen.add(t);
    const kind = t.isDataArrayTexture ? 'array' : t.isDataTexture ? 'data'
      : t.isRenderTargetTexture ? 'target' : t.isCompressedTexture ? 'compressed' : 'image';
    const { width, height, depth } = t.image ?? {};
    const name = [t.name, kind, [width, height, depth].filter(Boolean).join('×')].filter(Boolean).join(' ');
    totals.textures += n;
    textures.set(name, (textures.get(name) ?? 0) + n);
    if (usedBy.has(t)) sources.push({ name, bytes: n, owners: [...usedBy.get(t)] });
  }
  const top = values => Object.fromEntries([...values].sort((a, b) => b[1] - a[1]).slice(0, 100));
  sources.sort((a, b) => b.bytes - a.bytes);
  return { totals, attributes: top(attributes), textures: top(textures), sources: sources.slice(0, 50), walls };
}

// Compare backing arrays once, after input and timing stop. A byte-for-byte
// match is a lead to inspect, never proof two live buffers may be joined.
export function repeatedArrays(items) {
  const groups = new Map(), seen = new Set(), by = {};
  let copied = 0, distinct = 0;
  const equal = (a, b) => {
    const bytes = raw => new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
    const x = bytes(a), y = bytes(b);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
    return true;
  };
  for (const { object } of items) {
    const g = object?.geometry;
    if (!g) continue;
    const name = object.name || object.parent?.name || object.type;
    for (const [key, a] of Object.entries({ ...g.attributes, index: g.index })) {
      const raw = a?.array ?? a?.data?.array;
      if (!raw || seen.has(raw)) continue;
      seen.add(raw);
      distinct += raw.byteLength;
      if (raw.byteLength < 4096) continue;
      // Sparse values only shorten candidate lists. Always compare every byte.
      const sample = [raw.constructor.name, raw.length, a.itemSize, key];
      for (let i = 0; i < 8; i++) sample.push(raw[Math.floor(i * (raw.length - 1) / 7)]);
      const tag = sample.join('/');
      const list = groups.get(tag) ?? [];
      if (!list.some(other => equal(raw, other))) {
        list.push(raw);
        groups.set(tag, list);
        continue;
      }
      copied += raw.byteLength;
      const label = name + ' / ' + key;
      by[label] = (by[label] ?? 0) + raw.byteLength;
    }
  }
  return { distinct, copied, by: Object.fromEntries(Object.entries(by).sort((a, b) => b[1] - a[1])) };
}
