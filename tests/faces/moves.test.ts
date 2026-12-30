import { readFileSync } from 'node:fs';
import { Matrix4 } from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import { geometry, geometryAhead, type Head, type HeadFile } from '../../src/faces/file';
import { movesOf } from '../../src/faces/own';

test('the prepared head already has its expression sheet when the first wearer takes it', async () => {
  const read = (name: string) => readFileSync(new URL('../../src/faces/heads/ho/' + name, import.meta.url));
  const file = JSON.parse(read('head.json').toString()) as HeadFile;
  const head = { file, data: { play: new Uint8Array(read('play.bin')).buffer }, diction: true } as unknown as Head;
  for (const part of ['play', 'hair play']) {
    const skin = part === 'play', skull = new Matrix4();
    await geometryAhead(head, part, skin, skin, true);
    const ready = geometry(head, part, skin, skin), second = geometry(head, part, skin, skin);
    const data = ready.userData.listed?.data;
    expect(data).toBeInstanceOf(Uint16Array);
    const one = movesOf(ready, skull), two = movesOf(second, skull);
    expect(one.picture.image.data).toBe(data);
    expect(one.picture).not.toBe(two.picture);
    expect(Buffer.compare(Buffer.from(data.buffer), Buffer.from(two.picture.image.data!.buffer))).toBe(0);
    expect(one.count).toBe(two.count);
    ready.dispose(); second.dispose();
  }
});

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

test('a moving cheek turns both copies of its UV seam and leaves the far corner still', () => {
  // Two triangles share the line from 0 to 1. Vertex 3 repeats 0 for the second triangle.
  const data = new ArrayBuffer(82);
  new Int16Array(data, 0, 15).set([0, 0, 0, 32767, 0, 0, 0, 32767, 0, 0, 0, 0, 0, -32767, 0]);
  new Uint16Array(data, 30, 6).set([0, 1, 2, 3, 4, 1]);
  new Uint16Array(data, 42, 5).set([0, 1, 2, 0, 4]);
  new Uint16Array(data, 68, 1)[0] = 2;
  new Int16Array(data, 70, 6).set([0, 0, 32767, 0, 0, -32767]);
  const play = {
    file: 'play', points: 5, place: [0, 15, 1000], index: [30, 6], same: [42, 5], normal: [52, 15],
    moves: { up: { at: [68, 1], by: [70, 3, 1000] }, down: { at: [68, 1], by: [76, 3, 1000] } },
  };
  const head = { file: { parts: { play }, moves: ['up', 'down'], lips: { chin: [0, 0, 0] } }, data: { play: data } } as unknown as Head;
  const maps = vi.spyOn(Float32Array.prototype, 'map');
  const turns = geometry(head, 'play', true).morphAttributes.normal!;
  const copies = maps.mock.calls.length;
  maps.mockRestore();
  for (const [k, m] of turns.entries()) {
    const sign = k ? 1 : -1;
    for (const i of [0, 1, 3]) {
      expect(m.getY(i)).toBeCloseTo(sign / Math.sqrt(5), 6);
      expect(m.getZ(i)).toBeCloseTo(2 / Math.sqrt(5) - 1, 6);
    }
    expect(m.getY(2)).toBeCloseTo(sign / Math.sqrt(2), 6);
    expect(m.getZ(2)).toBeCloseTo(1 / Math.sqrt(2) - 1, 6);
    expect([m.getX(4), m.getY(4), m.getZ(4)]).toEqual([0, 0, 0]);
  }
  expect(copies).toBe(0);
});
