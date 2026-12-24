// Runs in the page before its own scripts, in our tools alone: stands in for `Worker`, and asks the store (store.mjs) before a worker has to work. What is not there is worked out as ever, and
// kept. A worker is only begun when something is missing. What it doesn't know (another worker, a message of another form) goes straight through. (The light is not kept: it goes by every wall of the city, so it was hardly ever found again,
// and its answers of 20 MB each cost more to put away than they saved.)
export const PAGE = () => {
  const Real = globalThis.Worker; if (!Real || !globalThis.crypto?.subtle || Real.kept || /[?&]made=0\b/.test(location.search)) return;
  const said = globalThis.__made = { had: 0, worked: 0, read: 0, wrote: 0, not: [], by: {}, kinds: {} }, hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''), sum = async (b) => hex(await crypto.subtle.digest('SHA-256', b)), text = new TextEncoder();
  const views = ['Int8Array', 'Uint8Array', 'Uint8ClampedArray', 'Int16Array', 'Uint16Array', 'Int32Array', 'Uint32Array', 'Float32Array', 'Float64Array'];
  /** a message as words and buffers. It throws at what it can't write down */
  const packs = async (v) => {
    const buffers = [], at = new Map(), wait = [], of = (b) => { if (!at.has(b)) { at.set(b, buffers.length); buffers.push(b); } return at.get(b); };
    const walk = (x) => {
      if (x === undefined) return { $: 'u' }; if (x === null || typeof x === 'string' || typeof x === 'boolean') return x; if (typeof x === 'number') return Number.isFinite(x) && !Object.is(x, -0) ? x : { $: 'n', v: Object.is(x, -0) ? '-0' : String(x) };
      if (x instanceof ArrayBuffer) return { $: 'b', b: of(x) }; const view = views.find((n) => x instanceof globalThis[n]); if (view) { if (!(x.buffer instanceof ArrayBuffer)) throw new Error('shared memory'); return { $: 'v', t: view, b: of(x.buffer), o: x.byteOffset, l: x.length }; }
      if (typeof ImageBitmap !== 'undefined' && x instanceof ImageBitmap) { const i = buffers.push(null) - 1; wait.push((async () => { const c = new OffscreenCanvas(x.width, x.height), g = c.getContext('2d'); g.drawImage(x, 0, 0); const px = g.getImageData(0, 0, x.width, x.height).data; for (let q = 3; q < px.length; q += 4) if (px[q] !== 255) throw new Error('a picture one sees through'); buffers[i] = await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer(); })()); return { $: 'i', b: i }; }
      if (Array.isArray(x)) return x.map(walk); const kind = Object.getPrototypeOf(x); if ((kind !== Object.prototype && kind !== null) || '$' in x) throw new Error(`a ${kind?.constructor?.name ?? 'thing'} in it`); return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, walk(y)]));
    };
    const tree = walk(v); await Promise.all(wait); return { tree, buffers };
  };
  const writes = async (v) => { const { tree, buffers } = await packs(v), head = text.encode(JSON.stringify({ tree, sizes: buffers.map((b) => b.byteLength) })), round = (n) => (n + 7) & ~7; let n = round(8 + head.length); const all = new Uint8Array(buffers.reduce((s, b) => s + round(b.byteLength), n)); new DataView(all.buffer).setUint32(0, head.length); all.set(head, 8); for (const b of buffers) { all.set(new Uint8Array(b), n); n += round(b.byteLength); } return all; };
  const reads = async (all) => {
    const long = new DataView(all).getUint32(0), { tree, sizes } = JSON.parse(new TextDecoder().decode(new Uint8Array(all, 8, long))), round = (n) => (n + 7) & ~7; let n = round(8 + long); const buffers = sizes.map((s) => { const b = all.slice(n, n + s); if (b.byteLength !== s) throw new Error('cut off'); n += round(s); return b; });
    const walk = async (x) => { if (x === null || typeof x !== 'object') return x; if (Array.isArray(x)) { const out = []; for (const y of x) out.push(y !== null && typeof y === 'object' ? await walk(y) : y); return out; }
      if (x.$ === 'u') return undefined; if (x.$ === 'n') return Number(x.v); if (x.$ === 'b') return buffers[x.b]; if (x.$ === 'v') return new globalThis[x.t](buffers[x.b], x.o, x.l); if (x.$ === 'i') return createImageBitmap(new Blob([buffers[x.b]], { type: 'image/png' })); const out = {}; for (const k in x) out[k] = await walk(x[k]); return out; };
    return walk(tree);
  };
  /** the content of a message, whatever it is called this time */
  const sumOf = async (v) => { const { tree, buffers } = await packs(v); return sum(text.encode(JSON.stringify(tree) + (await Promise.all(buffers.map(sum))).join())); };
  /** a file that a message names is a part of it */
  const filesIn = (v, out = new Set()) => { if (typeof v === 'string') { if (/\.(bin|glb|gltf|json|ktx2|png|webp|jpe?g|gz)(\?|$)/.test(v)) out.add(v); } else if (v && typeof v === 'object' && !ArrayBuffer.isView(v) && !(v instanceof ArrayBuffer)) for (const k in v) filesIn(v[k], out); return [...out].sort(); };
  const asks = async (of, id) => { const r = await fetch(`/__made/name?of=${encodeURIComponent(new URL(of, location.href).pathname)}${id ? `&for=${id}` : ''}`), t = await r.text(); if (!r.ok || !/^[0-9a-f]{64}$/.test(t)) throw new Error(t.slice(0, 160)); return t; };
  const names = new Map(), name = (of, id = '') => { const k = `${of} ${id}`; if (!names.has(k)) names.set(k, asks(of, id)); return names.get(k); };
  const get = async (key) => { const r = await fetch(`/__made/${key}`); if (r.status !== 200) return null; const b = await r.arrayBuffer(); said.read += b.byteLength; return reads(b); };
  /** Kept a little later, and only if its sources are still what they were before the worker read them: somebody saves a file in between, and the new answer would lie under the old name */
  let out = []; const sends = async () => { const all = out; out = []; const same = new Map(); for (const { from } of all) for (const f of from) if (!same.has(f.join(' '))) same.set(f.join(' '), await asks(...f) === await name(...f)); for (const { key, body, from, kind } of all) if (from.every((f) => same.get(f.join(' ')))) { said.wrote += body.byteLength; said.kinds[kind] = (said.kinds[kind] ?? 0) + body.byteLength; await fetch(`/__made/${key}`, { method: 'PUT', body }); } };
  const put = async (key, v, from, kind) => { const body = await writes(v); if (out.push({ key, body, from, kind }) === 1) setTimeout(() => { sends().catch(tells); }, 1500); };
  const tells = (e) => { const t = String(e?.message ?? e).slice(0, 160); if (!said.not.includes(t)) said.not.push(t); }, counts = (kind, had) => { said[had ? 'had' : 'worked']++; const b = said.by[kind] ??= [0, 0]; b[had ? 0 : 1]++; };

  /** One answer to each question, and nothing remembered between two: `mark` is what the answer is told apart by, `own` whether it is a number of this time only */
  const ONE = { cells: { is: (m) => 'index' in m && 'attrs' in m, mark: 'id', own: true }, shapes: { is: (m) => 'n' in m && ('fence' in m || 'roofs' in m), mark: 'n', own: true, for: (m) => m.id }, tailor: { is: (m) => 'heads' in m && !('key' in m), first: true }, people: { is: (m) => typeof m.key === 'string', mark: 'key' } };

  class Kept {
    static kept = true; onmessage = null; onerror = null; onmessageerror = null; #url; #how; #real = null; #q = Promise.resolve(); #over = false; #plain = false; #hears = new Map(); /** told before it began */ #first = []; /** who waits for the real one, by mark */ #waits = new Map();
    constructor(url, how) { this.#url = String(url); this.#how = how; }
    addEventListener(what, f) { (this.#hears.get(what) ?? this.#hears.set(what, new Set()).get(what)).add(f); } removeEventListener(what, f) { this.#hears.get(what)?.delete(f); }
    #says(what, e) { if (this.#over) return; this[`on${what}`]?.(e); for (const f of this.#hears.get(what) ?? []) f(e); } #gives(data) { this.#says('message', new MessageEvent('message', { data })); }
    #begins() { if (this.#real) return this.#real; const w = this.#real = new Real(this.#url, this.#how); w.onmessage = ({ data }) => { this.#heard(data); }; w.onerror = (e) => { this.#plain = true; this.#says('error', e); }; w.onmessageerror = (e) => { this.#says('messageerror', e); }; for (const m of this.#first) w.postMessage(m); return w; }
    #heard(data) { const mark = data?.id ?? data?.n ?? data?.key, all = this.#waits.get(mark), f = all?.shift(); if (all && !all.length) this.#waits.delete(mark); if (f) f(data); else this.#gives(data); }
    terminate() { this.#over = true; this.#real?.terminate(); }
    postMessage(m, give) { const own = structuredClone(m, give ? { transfer: Array.isArray(give) ? give : give.transfer ?? [] } : undefined); this.#q = this.#q.then(() => (this.#over ? undefined : this.#takes(own))).catch((e) => { tells(e); this.#through(own); }); }
    #through(m) { if (!this.#over) this.#begins().postMessage(m); }
    async #takes(m) {
      if (this.#plain || !m || typeof m !== 'object') { this.#through(m); return; }
      const [kind, k] = Object.entries(ONE).find(([, x]) => x.is(m)) ?? []; if (!k) { this.#plain = true; this.#through(m); return; } if (k.first) { if (this.#real) this.#real.postMessage(m); else this.#first.push(m); return; }
      const mark = m[k.mark], { [k.mark]: _, ...rest } = m; const from = [[this.#url, k.for?.(m) ?? ''], ...filesIn(rest).map((f) => [f, ''])]; let key = null, had = null;
      try { key = await sum(text.encode(`1 ${(await Promise.all(from.map((f) => name(...f)))).join()} ${await sumOf(k.own ? rest : m)}`)); had = await get(key); } catch (e) { tells(e); }
      if (this.#over) return; counts(kind, had); if (had) { this.#gives({ ...had, [k.mark]: mark }); return; }
      // (the next question does not wait for this answer: it is only its turn at the worker that counts)
      const all = this.#waits.get(mark) ?? this.#waits.set(mark, []).get(mark); all.push((data) => { const { [k.mark]: _m, ...is } = data, good = key && data.wrong === undefined; const kept = good ? put(key, is, from, kind) : null; if (kept) kept.catch(tells).finally(() => { this.#gives(data); }); else this.#gives(data); }); this.#begins().postMessage(m);
    }
  }
  globalThis.Worker = Kept;
};
