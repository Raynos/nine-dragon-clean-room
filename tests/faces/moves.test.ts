import { readFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import { geometry, type Head, type HeadFile } from '../../src/faces/file';

test('Ho’s hair follows the moving skin exactly without a temporary view per vertex', () => {
  const read = (name: string) => readFileSync(new URL('../../src/faces/heads/ho/' + name, import.meta.url));
  const file = JSON.parse(read('head.json').toString()) as HeadFile;
  const data = new Uint8Array(read('play.bin')).buffer;
  const head = { file, data: { play: data } } as unknown as Head;
  const slices = vi.spyOn(Float32Array.prototype, 'subarray');
  const skin = geometry(head, 'play', true), hair = geometry(head, 'hair play', false);
  const views = slices.mock.calls.filter(([a, b]) => b! - a! === 3).length;
  slices.mockRestore();
  const root = new Uint16Array(data, ...file.parts['hair play']!.root!);
  for (const [i, name] of file.moves.entries()) {
    const move = file.parts.play!.moves[name]!;
    const points = new Uint16Array(data, ...move.at);
    const [offset, count, reach] = move.by, values = new Int16Array(data, offset, count);
    const expected = new Float32Array(file.parts.play!.points * 3);
    for (const [k, index] of points.entries())
      for (let axis = 0; axis < 3; axis++) expected[index * 3 + axis] = values[k * 3 + axis]! * (reach / 32767 / 1000);
    for (const g of [skin, hair]) {
      const table = g.morphAttributes.position![i]!;
      expect(table.count).toBe(g === skin ? expected.length / 3 : root.length);
      for (let k = 0; k < table.count; k++) {
        const at = (g === skin ? k : root[k]!) * 3;
        if (table.getX(k) !== expected[at] || table.getY(k) !== expected[at + 1] || table.getZ(k) !== expected[at + 2])
          throw new Error(name + ' differs at vertex ' + k);
      }
    }
  }
  expect(views).toBe(0);
});
