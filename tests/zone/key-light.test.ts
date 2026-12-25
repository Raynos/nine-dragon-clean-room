// The small lamp beside the lens in a talk (src/zone/city/key-light.ts).
import { expect, it } from 'vitest';
import { films, talkShown } from '../../src/game/talk-view';
import { KEY, KeyLight, keyAt } from '../../src/zone/city/key-light';

const eye = { x: 0, y: 251.7, z: 2.4 }, face = { x: 0, y: 251.55, z: 0 };
const told = () => { const at: number[][] = [], tint: number[][] = [], light = { fill: { value: 0 }, carry: (...q: number[]) => { at.push(q); }, near: { shade() { /* nothing in its way */ }, tint: (...q: number[]) => { tint.push(q); } } }; return { at, tint, light: light as unknown as Parameters<KeyLight['draw']>[1], fill: light.fill }; };

it('hangs between the face and the lens, over the eyes and to one side', () => {
  const [x, y, z] = keyAt(eye, [face]); expect(z).toBeGreaterThan(.8); expect(z).toBeLessThan(eye.z); expect(y).toBeGreaterThan(face.y); expect(Math.abs(x)).toBeGreaterThan(.3);
  // two in the picture: before the middle of them
  expect(keyAt(eye, [{ ...face, x: -1 }, { ...face, x: 1 }])).toEqual(keyAt(eye, [face]));
});
it('comes up softly with a talk, is weaker by day, and is put away dark after it', () => {
  const k = new KeyLight(), t = told(); k.draw(.1, t.light, 7, null); expect(t.at, 'no talk: nothing is touched').toHaveLength(0);
  k.draw(.1, t.light, 7, { eye, faces: [face] }); k.draw(1, t.light, 7, { eye, faces: [face] }); expect(t.tint[0]![1]).toBeLessThan(t.tint[1]![1]! / 2); expect(t.at[1]!.slice(1)).toEqual(keyAt(eye, [face]));
  t.fill.value = 1; k.draw(.1, t.light, 7, { eye, faces: [face] }); expect(t.tint[2]![1]).toBeLessThan(t.tint[1]![1]!);
  k.draw(1, t.light, 7, null); expect(t.at.at(-1)!.slice(1)).toEqual([...KEY.at]); expect(t.tint.at(-1)!.slice(1)).toEqual([0, 0, 0]); const n = t.at.length; k.draw(1, t.light, 7, null); expect(t.at).toHaveLength(n);
});
it('hangs weaker where a scene asks for less, and goes when the scene is over', () => {
  const k = new KeyLight(), t = told(), full = told(); new KeyLight().draw(1, full.light, 7, { eye, faces: [face] }); expect(talkShown()).toBeNull();
  films({ eye, faces: [face], much: .4 }); k.draw(1, t.light, 7, talkShown()); expect(t.tint[0]![1]! / full.tint[0]![1]!).toBeCloseTo(.4);
  films(null); expect(talkShown()).toBeNull(); k.draw(1, t.light, 7, talkShown()); expect(t.tint.at(-1)!.slice(1)).toEqual([0, 0, 0]);
});
