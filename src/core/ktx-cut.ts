// A compressed picture (.ktx2, ETC1S) cut in two: `low` is the same picture without its sharpest step, a whole file of its own that any reader opens,
// and `sharp` is what was cut off. The sharpest step is about 70% of the bytes and shows only from a few metres. Nothing is packed anew:
// `whole` puts the two together again, byte for byte. tools/cut-pictures.ts does the cutting while the site is built.
const LEVELS = 80, LEVEL = 24, ABOUT = 20, HEAD = 20;
const view = (b: Uint8Array): DataView => new DataView(b.buffer, b.byteOffset, b.byteLength);
const u64 = (v: DataView, at: number): number => Number(v.getBigUint64(at, true)), put64 = (v: DataView, at: number, n: number): void => { v.setBigUint64(at, BigInt(n), true); };
const joined = (...parts: Uint8Array[]): Uint8Array<ArrayBuffer> => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };

/** null: not a picture that can be cut like this (one step only, layers, another packing, or its sharpest step does not lie last) */
export function cut(file: Uint8Array): { low: Uint8Array<ArrayBuffer>; sharp: Uint8Array<ArrayBuffer> } | null {
  const v = view(file), levels = v.getUint32(40, true), w = v.getUint32(20, true), h = v.getUint32(24, true);
  if (levels < 2 || v.getUint32(28, true) || v.getUint32(32, true) || v.getUint32(36, true) !== 1 || v.getUint32(44, true) !== 1 || w % 2 || h % 2) return null;
  const from = u64(v, LEVELS), size = u64(v, LEVELS + 8), about = u64(v, 64) + HEAD; if (from + size !== file.length) return null;
  const low = joined(file.subarray(0, LEVELS), file.subarray(LEVELS + LEVEL, about), file.subarray(about + ABOUT, from)), to = view(low);
  to.setUint32(20, w / 2, true); to.setUint32(24, h / 2, true); to.setUint32(40, levels - 1, true);
  for (const at of [48, 56]) if (v.getUint32(at, true)) to.setUint32(at, v.getUint32(at, true) - LEVEL, true);
  put64(to, 64, u64(v, 64) - LEVEL); put64(to, 72, u64(v, 72) - ABOUT);
  for (let i = 0; i < levels - 1; i++) put64(to, LEVELS + i * LEVEL, u64(to, LEVELS + i * LEVEL) - LEVEL - ABOUT);
  return { low, sharp: joined(file.subarray(LEVELS, LEVELS + LEVEL), file.subarray(about, about + ABOUT), file.subarray(from)) };
}

export function whole(low: Uint8Array, sharp: Uint8Array): Uint8Array<ArrayBuffer> {
  const v = view(low), levels = v.getUint32(40, true), about = u64(v, 64) + HEAD;
  const file = joined(low.subarray(0, LEVELS), sharp.subarray(0, LEVEL), low.subarray(LEVELS, about), sharp.subarray(LEVEL, LEVEL + ABOUT), low.subarray(about), sharp.subarray(LEVEL + ABOUT)), to = view(file);
  to.setUint32(20, v.getUint32(20, true) * 2, true); to.setUint32(24, v.getUint32(24, true) * 2, true); to.setUint32(40, levels + 1, true);
  for (const at of [48, 56]) if (v.getUint32(at, true)) to.setUint32(at, v.getUint32(at, true) + LEVEL, true);
  put64(to, 64, u64(v, 64) + LEVEL); put64(to, 72, u64(v, 72) + ABOUT);
  for (let i = 1; i <= levels; i++) put64(to, LEVELS + i * LEVEL, u64(to, LEVELS + i * LEVEL) + LEVEL + ABOUT);
  return file;
}
