// A district changes one street among 10 MB of walls. The two light workers
// can be a few frames apart. Remember the offsets each actually received.
interface Span { start: number; end: number; at: number }
export type SentWalls = WeakMap<ArrayBufferLike, Span[]>;
interface Message { boxes: Float32Array; reuse?: Int32Array }

/** Rows are immutable views into the blocks cut by boxes.ts. A row can be
 *  read from the last message when a single old span includes all of it. */
export function sendWalls(rows: readonly Float32Array[], previous?: SentWalls): { sent: SentWalls; message: Message } {
  const sent: SentWalls = new WeakMap(), reuse = new Int32Array(rows.length * 2);
  let size = 0, fresh = 0;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!, start = row.byteOffset / Float32Array.BYTES_PER_ELEMENT, end = start + row.length;
    const had = previous?.get(row.buffer)?.find((s) => s.start <= start && s.end >= end);
    let spans = sent.get(row.buffer);
    if (!spans) sent.set(row.buffer, spans = []);
    spans.push({ start, end, at: size });
    reuse[i * 2] = had ? had.at + start - had.start : -1;
    if (!had) fresh += row.length;
    size += row.length;
    reuse[i * 2 + 1] = size;
  }
  const boxes = new Float32Array(fresh);
  for (let i = 0, at = 0; i < rows.length; i++) {
    if (reuse[i * 2] !== -1) continue;
    boxes.set(rows[i]!, at);
    at += rows[i]!.length;
  }
  return { sent, message: fresh === size ? { boxes } : { boxes, reuse } };
}

/** Pairs of [old offset or -1 for fresh data, end in the new list]. */
export function readWalls(boxes: Float32Array, reuse?: Int32Array, previous?: Float32Array): Float32Array {
  if (!reuse) return boxes;
  const size = reuse[reuse.length - 1]!;
  // Changing only the lamps leaves every old row at its own offset.
  if (!boxes.length && previous?.length === size && reuse.every((v, i) => i % 2 === 1 || v === (reuse[i - 1] ?? 0))) return previous;
  const out = new Float32Array(size);
  for (let i = 0, at = 0, fresh = 0; i < reuse.length; i += 2) {
    const from = reuse[i]!, end = reuse[i + 1]!, n = end - at;
    if (from === -1) {
      out.set(boxes.subarray(fresh, fresh + n), at);
      fresh += n;
    } else out.set(previous!.subarray(from, from + n), at);
    at = end;
  }
  return out;
}
