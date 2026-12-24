// The city's file, laid out so that it packs small and opens fast. As written by tools/city-page.mjs it is 42 MB of text: 344,000 rows of numbers, and its light
// spelled out in letters. Here each long list is a set of columns, a column holds each number as the difference to the one before it (or to the same row of another
// column, whichever packs best), and the light is bytes. The same city comes out, number for number; the site's publishing step checks that (tools/films.mjs).
// No imports but types: node reads this file as it is.
import type { Packed } from './city-file';

/** put it into the name of the file: another way of writing has to have another name, for browsers keep what they have */
export const WAY = 'v1';
export const packedName = (file: string): string => file.replace(/\.city\.gz$/, `.city.${WAY}.gz`);
/** Where it lies. On the site there is a second one beside it, half as large; a development server has the one from the release */
export const cityAt = (now: { file: string }, from: string): string => { const name = now.file.split('/').pop()!; return `${from}/${import.meta.env.PROD ? packedName(name) : name}`; };

type Row = Record<string, unknown>;
interface Column { /** where it goes in a row, step by step */ to: string[]; /** `n` numbers (times `by` they are whole), `s` words out of `words`, `j` as they were */ is: 'n' | 's' | 'j'; by?: number; words?: string[]; all?: unknown[]; /** bytes of a number */ width?: number; /** the column it is told from, and how many rows further up */ from?: [column: number, up: number]; /** the rows that have it at all, as many, each told from the one before; left out: every one */ has?: { rows: number; width: number; at: number }; at?: number }
interface List { to: string[]; rows: number; array: boolean; columns: Column[] }
interface Head { rest: unknown; lists: List[]; light?: { bytes: number; up: number; at: number } }
const MARK = 0x3143444e, WIDTHS = [1, 2, 4], SCALES = [1, 10, 100, 1000, 10000, 100000], LISTS = [['city', 'pieces'], ['drawn', 'rows'], ['drawn', 'bars']], digit = (s: string): boolean => /^\d+$/.test(s);

/** `size`: how small something packs */
export function packCity(file: Packed, size: (b: Uint8Array) => number): Uint8Array<ArrayBuffer> {
  const parts: Uint8Array[] = []; let long = 0; const put = (b: Uint8Array): number => { const at = long; parts.push(b); long += b.length; return at; };
  const planes = (d: Int32Array, width: number): Uint8Array => { const out = new Uint8Array(d.length * width); for (let i = 0; i < d.length; i++) { const z = (d[i]! << 1) ^ (d[i]! >> 31); for (let w = 0; w < width; w++) out[i + w * d.length] = z >>> (8 * w); } return out; };
  const laid = (d: Int32Array): [Uint8Array, number] => { const most = d.reduce((m, v) => Math.max(m, v < 0 ? -v * 2 - 1 : v * 2), 0), width = WIDTHS.find((w) => most < 2 ** (8 * w))!; return [planes(d, width), width]; };
  const lists = LISTS.map((to): List => {
    const having = new Map<string, NonNullable<Column['has']>>();
    const rows = ((file as unknown as Record<string, Row>)[to[0]!]![to[1]!]) as Row[], found = new Map<string, unknown[]>(), columns: Column[] = [], whole: (Int32Array | null)[] = [];
    const cell = (path: string, i: number, v: unknown): void => { let c = found.get(path); if (!c) found.set(path, c = new Array(rows.length).fill(undefined) as unknown[]); c[i] = v; };
    const down = (path: string, i: number, v: unknown): void => { if (v !== null && typeof v === 'object' && Object.keys(v).length) for (const [k, x] of Object.entries(v)) down(path ? `${path} ${k}` : k, i, x); else cell(path, i, v); };
    rows.forEach((r, i) => { down('', i, r); });
    for (const [path, all] of found) {
      const col: Column = { to: path.split(' '), is: 'j' }, there = all.flatMap((v, i) => (v === undefined ? [] : [i])), own = there.map((i) => all[i]); if (there.length < rows.length) { const key = there.join(); let h = having.get(key); if (!h) { const [bytes, width] = laid(Int32Array.from(there, (v, i) => v - (there[i - 1] ?? 0))); having.set(key, h = { rows: there.length, width, at: put(bytes) }); } col.has = h; }
      let nums: Int32Array | null = null;
      if (own.every((v) => typeof v === 'number')) { const by = SCALES.find((s) => own.every((v) => Math.abs(v as number) * s < 2 ** 30 && Math.round((v as number) * s) / s === v)); if (by) { col.is = 'n'; col.by = by; nums = Int32Array.from(own as number[], (v) => Math.round(v * by)); } }
      else if (own.every((v) => typeof v === 'string')) { col.is = 's'; if ((own as string[]).every((v) => String(Number(v)) === v && /^\d{1,9}$/.test(v))) nums = Int32Array.from(own as string[], Number); else { col.words = [...new Set(own as string[])]; const at = new Map(col.words.map((w, i) => [w, i])); nums = Int32Array.from(own as string[], (v) => at.get(v)!); } }
      if (!nums) col.all = own;
      else {
        let best = Infinity, bytes: Uint8Array = new Uint8Array(0); const me = columns.length, tries: ([number, number] | undefined)[] = [undefined, [me, 1], [me, 2], [me, 4], ...whole.flatMap((o, j): [number, number][] => (o && o.length === nums.length && columns[j]!.has === col.has && columns[j]!.by === col.by ? [[j, 0], [j, 1]] : []))];
        for (const from of tries) { const o = from && (from[0] === me ? nums : whole[from[0]]!), d = nums.map((v, i) => v - (o?.[i - from![1]] ?? 0)), [b, width] = laid(d), n = size(b); if (n < best) { best = n; bytes = b; col.width = width; if (from) col.from = from; else delete col.from; } }
        col.at = put(bytes);
      }
      columns.push(col); whole.push(nums);
    }
    return { to, rows: rows.length, array: Array.isArray(rows[0]), columns };
  });
  const { light } = file, head: Head = { rest: { ...file, city: { ...file.city, pieces: 0 }, drawn: { ...file.drawn, rows: 0, bars: 0 }, ...(light ? { light: { ...light, cells: 0 } } : {}) }, lists };
  if (light) { const cells = typeof light.cells === 'string' ? Uint8Array.from(atob(light.cells), (c) => c.charCodeAt(0)) : light.cells, up = light.n[0]; head.light = { bytes: cells.length, up, at: put(cells.map((v, i) => v - (cells[i - up] ?? 0))) }; }
  const text = new TextEncoder().encode(JSON.stringify(head)), out = new Uint8Array(8 + text.length + long); new DataView(out.buffer).setUint32(0, MARK, true); new DataView(out.buffer).setUint32(4, text.length, true); out.set(text, 8); let at = 8 + text.length; for (const p of parts) { out.set(p, at); at += p.length; } return out;
}
export const isPacked = (b: Uint8Array): boolean => b.length > 8 && new DataView(b.buffer, b.byteOffset).getUint32(0, true) === MARK;

export function unpackCity(b: Uint8Array): Packed {
  const text = new DataView(b.buffer, b.byteOffset).getUint32(4, true), start = 8 + text, head = JSON.parse(new TextDecoder().decode(b.subarray(8, start))) as Head, out = head.rest as Record<string, Row>;
  /** the numbers of a list, each told from another one */ const nums = (p: number, n: number, w: number, from?: Int32Array | 'own', up = 1): Int32Array => { const to = new Int32Array(n), of = from === 'own' ? to : from; for (let i = 0; i < n; i++) { let z = b[p + i]!; if (w > 1) z |= b[p + n + i]! << 8; if (w > 2) z |= b[p + 2 * n + i]! << 16 | b[p + 3 * n + i]! << 24; to[i] = ((z >>> 1) ^ -(z & 1)) + (of && i >= up ? of[i - up]! : 0); } return to; };
  for (const { to, rows: many, array, columns } of head.lists) {
    const rows: Row[] = Array.from({ length: many }, () => (array ? [] as unknown as Row : {})), whole: Int32Array[] = [];
    columns.forEach((c, me) => {
      const at = c.has && nums(start + c.has.at, c.has.rows, c.has.width, 'own'), n = at?.length ?? many;
      let put: (i: number) => unknown;
      if (c.is === 'j') put = (i) => c.all![i]; else { const v = whole[me] = nums(start + c.at!, n, c.width!, c.from && (c.from[0] === me ? 'own' : whole[c.from[0]]!), c.from?.[1]), { by, words } = c; put = c.is === 'n' ? (i) => v[i]! / by! : words ? (i) => words[v[i]!] : (i) => String(v[i]); }
      const last = c.to.at(-1)!, way = c.to.slice(0, -1), next = c.to.slice(1).map(digit);
      for (let i = 0; i < n; i++) { let r = rows[at ? at[i]! : i]!; for (let k = 0; k < way.length; k++) r = (r[way[k]!] ??= next[k] ? [] : {}) as Row; r[last] = put(i); }
    });
    out[to[0]!]![to[1]!] = rows;
  }
  if (head.light) { const { bytes, up, at } = head.light, cells = b.slice(start + at, start + at + bytes); for (let i = up; i < bytes; i++) cells[i]! += cells[i - up]!; out.light!.cells = cells; }
  return out as unknown as Packed;
}
