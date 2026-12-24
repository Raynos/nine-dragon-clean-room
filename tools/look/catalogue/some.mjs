// A short list out of a long one: only the props that are named, for a street that needs a dozen of eighty. The shapes are copied byte for byte, the page of pictures stays the
// long list's own file, so nothing of it is loaded twice.   node tools/look/catalogue/some.mjs temple-street mourning coffin wreath …
import { readFileSync, writeFileSync } from 'node:fs';
const [from, to, ...names] = process.argv.slice(2), at = new URL('../../../src/look/catalogue/', import.meta.url), list = JSON.parse(readFileSync(new URL(`${from}.json`, at), 'utf8')), bin = readFileSync(new URL(`${from}.bin`, at));
const parts = [], props = {}; let end = 0;
const takes = ([offset, bytes]) => { const b = bin.subarray(offset, offset + bytes), here = end; parts.push(b, Buffer.alloc((4 - bytes % 4) % 4)); end += bytes + (4 - bytes % 4) % 4; return [here, bytes]; };
for (const n of names) { const p = list.props[n]; if (!p) throw new Error(`${from} has no ${n}`); props[n] = { ...p, near: p.near.map((l) => ({ ...l, v: takes(l.v), i: takes(l.i) })) }; }
writeFileSync(new URL(`${to}.json`, at), JSON.stringify({ ...list, props })); writeFileSync(new URL(`${to}.bin`, at), Buffer.concat(parts)); console.log(`${names.length} props, ${end} bytes`);
