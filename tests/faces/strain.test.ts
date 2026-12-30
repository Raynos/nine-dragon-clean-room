import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { Head, HeadFile } from '../../src/faces/file';
import { Person } from '../../src/faces/person';

// Use the actual packed head, its rest expression and the same work that
// copies the actor's speech into the skinned mesh and eye rig.
const at = (name: string, file: string) => readFileSync(new URL('../../src/faces/heads/' + name + '/' + file, import.meta.url));
function sitter(name: string): Person {
  const file = JSON.parse(at(name, 'head.json').toString()) as HeadFile;
  const data = { play: new Uint8Array(at(name, 'play.bin')).buffer };
  return Person.of(name, { file, data, diction: name === 'ho' } as unknown as Head, ['play'], { bare: true })[0]!;
}

it('carries the six-shape speakers’ shared squeeze into the skin and each smile separately', () => {
  const ho = sitter('ho');
  ho.set({});
  const tension = ho.face.strain!;
  const neutral = tension.clone();
  ho.set({ eyeSquintLeft: .75 });
  expect(tension.x).toBeGreaterThan(neutral.x);
  expect(tension.x).toBeCloseTo(tension.y);
  ho.set({ mouthSmileRight: .7 });
  expect(tension.w).toBeGreaterThan(.45);
  expect(tension.z).toBe(0);
  expect(tension.y).toBeGreaterThan(tension.x);
  ho.set({});
  expect(ho.face.strain).toBe(tension);
  expect(tension).toEqual(neutral);
});

it('keeps each authored cheek independent and stretches the folds when rounding the lips', () => {
  const zhen = sitter('zhen');
  zhen.set({ eyeSquintLeft: .7, cheekSquintLeft: 1, mouthSmileLeft: 1, jawOpen: .22 });
  const tension = zhen.face.strain!;
  expect(tension.x).toBe(1);
  expect(tension.y).toBeLessThan(.25);
  expect(tension.z).toBeGreaterThan(.6);
  expect(tension.w).toBeLessThan(0);
  zhen.set({ jawOpen: 1, mouthPucker: 1, mouthFunnel: 1 });
  expect(tension.z).toBe(-1);
  expect(tension.w).toBe(-1);
});
