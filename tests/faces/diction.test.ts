import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { diction, speak } from '../../src/faces/diction';
import { geometry, type Head, type HeadFile } from '../../src/faces/file';

it('separates touching lips by attachment to the jaw and leaves the skull still', () => {
  const file = { lips: { seam: [0, -70, 23], 'under nose': [0, -48, 23] }, eyes: [[30, 0, -4], [-30, 0, -4]] } as HeadFile;
  const points = Float32Array.of(.008, -.07, .023, .008, -.07, .023, 0, 0, -.1);
  const jaw = Float32Array.of(0, 0, 0, 0, -.032, 0, 0, 0, 0);
  const fields = diction(file, points, jaw);
  const [round, funnel, press, lift] = fields;
  expect(round![0]).toBeLessThan(0);
  expect(round![2]).toBeCloseTo(.0077, 5);
  expect(funnel![1]).toBeGreaterThan(0);
  expect(funnel![4]).toBeLessThan(0);
  expect(press![4]).toBeGreaterThan(press![1]!);
  expect(lift![1]).toBeGreaterThan(0);
  expect(lift![4]).toBe(0);
  for (const field of fields) expect([...field.slice(6)]).toEqual([0, 0, 0]);
  const weights = new Float32Array(12);
  speak(weights, 6, { mouthPucker: .5, browDownLeft: .2, browDownRight: .8, eyeSquintRight: .5 });
  expect([...weights.slice(6)]).toEqual([.5, 0, 0, 0, .5, .25]);
  speak(weights, 6, {});
  expect(weights.every(k => k === 0)).toBe(true);
});

it.each(['ho', 'officer'])('moves the brows with their skin on %s without moving the teeth off their jaw', (who) => {
  const read = (name: string) => readFileSync(new URL('../../src/faces/heads/' + who + '/' + name, import.meta.url));
  const file = JSON.parse(read('head.json').toString()) as HeadFile;
  const data = new Uint8Array(read('play.bin')).buffer;
  const head = { file, data: { play: data }, diction: true } as unknown as Head;
  const face = geometry(head, 'play', true), hair = geometry(head, 'hair play', false), teeth = geometry(head, 'teeth play', false);
  // At the phone's dialogue size every incisor is still visible in profile.
  // No holes or changes to the bite on switching to the play cut.
  const full = geometry({ ...head, data: { close: new Uint8Array(read('close.bin')).buffer } }, 'teeth', false);
  expect(teeth.index!.array).toEqual(full.index!.array);
  expect(teeth.attributes.position!.array).toEqual(full.attributes.position!.array);
  const jaw = file.moves.indexOf('jawOpen');
  expect(teeth.morphAttributes.position![jaw]!.array).toEqual(full.morphAttributes.position![jaw]!.array);
  const from = file.moves.length, root = new Uint16Array(data, ...file.parts['hair play']!.root!);
  expect(teeth.morphAttributes.position).toHaveLength(from);
  expect(face.morphAttributes.position).toHaveLength(from + 6);
  expect(face.morphAttributes.normal).toHaveLength(from + 6);
  const brow = face.morphAttributes.position![from + 4]!, hairs = hair.morphAttributes.position![from + 4]!;
  let moved = 0;
  for (let i = 0; i < root.length; ++i) {
    const y = hairs.getY(i);
    if (y < -.0001) moved++;
    if (y !== brow.getY(root[i]!)) throw new Error('Detached brow at ' + i);
  }
  expect(moved).toBeGreaterThan(0);
});
