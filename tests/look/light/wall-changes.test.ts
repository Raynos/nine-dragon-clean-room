import { expect, it } from 'vitest';
import { atOnce } from '../../../src/core/breath';
import { upright, wallRows } from '../../../src/look/light/boxes';
import { readWalls, sendWalls, type SentWalls } from '../../../src/look/light/wall-changes';

const street = (n: number, x = 0) => Array.from({ length: n }, (_, i) => ({
  x: x + i, y: 1, z: 0, hx: .4, hy: 1, hz: .4, yaw: (i % 17) * .07,
}));

it('each worker reads the same walls in the same order even if it skipped a list', () => {
  const a = street(3_000), b = street(500, 5000), c = street(300, 9000);
  const workers: { sent?: SentWalls; at?: Float32Array }[] = [{}, {}];
  for (const [i, solids] of [a, [...b, ...a], [...a.slice(22), ...c], [...c, ...b], [], b].entries()) {
    const rows = atOnce(wallRows(solids)), expected = upright(solids.map((s) => ({ ...s })));
    for (const [j, w] of workers.entries()) {
      if (i === 1 && j === 1) continue;
      const { sent, message } = sendWalls(rows, w.sent);
      if (i === 1) expect(message.boxes.length).toBe(upright(b).length);
      if (i === 2) expect(message.boxes.length).toBe(upright(c).length);
      const got = structuredClone(message, { transfer: [message.boxes.buffer] });
      w.at = readWalls(got.boxes, got.reuse, w.at);
      w.sent = sent;
      expect(w.at).toEqual(expected);
    }
  }
});

it('never uses a neighbouring gap or a different buffer as an old wall', () => {
  const a = Float32Array.of(0, 1, 2, 3, 4, 5, 6, 7, 8, 9);
  const first = sendWalls([a.subarray(5), a.subarray(0, 3)]);
  const r = sendWalls([a.subarray(6, 8), a.subarray(1, 2), a.subarray(2, 7), a.slice(3, 6)], first.sent);
  expect(r.message.boxes).toEqual(Float32Array.of(2, 3, 4, 5, 6, 3, 4, 5));
  expect(readWalls(r.message.boxes, r.message.reuse, first.message.boxes)).toEqual(Float32Array.of(6, 7, 1, 2, 3, 4, 5, 6, 3, 4, 5));
});

it('keeps the worker index through lamp changes and rebuilds it for a permutation', () => {
  const a = Float32Array.of(0, 1, 2), b = Float32Array.of(3, 4, 5);
  const first = sendWalls([a, b]), old = first.message.boxes;
  const same = sendWalls([a.subarray(0, 1), a.subarray(1), b], first.sent).message;
  expect(readWalls(same.boxes, same.reuse, old)).toBe(old);
  const moved = sendWalls([b, a], first.sent).message;
  expect(moved.boxes).toHaveLength(0);
  expect(readWalls(moved.boxes, moved.reuse, old)).toEqual(Float32Array.of(3, 4, 5, 0, 1, 2));
  const gone = sendWalls([a], first.sent).message;
  expect(readWalls(gone.boxes, gone.reuse, old)).toEqual(a);
});
