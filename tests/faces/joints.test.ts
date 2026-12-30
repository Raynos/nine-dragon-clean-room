import { expect, test } from 'vitest';
import { joints } from '../../src/draw/joints';
import { geometry, type Head } from '../../src/faces/file';

test('an aligned byte palette goes to the skin without a second copy', () => {
  const bytes = Uint8Array.of(21,255,0,0,1,0,0,0);
  const attr = joints(bytes);
  expect(attr.array).toBe(bytes);
  expect(attr.count).toBe(2);
  expect(attr.getY(0)).toBe(255);
  expect(joints([1,256,0,0]).getY(0)).toBe(256);
});

test('only the last possible root overflows when the body gets joint zero', () => {
  const data = new Uint8Array(28);
  const hair = {
    file: 'hair', points: 2, place: [0,6,1000], index: [12,0], normal: [12,6],
    bone: [18,4], share: [22,2], shade: [24,2], low: [26,2], moves: {},
  };
  const face = {
    file: { parts: { hair }, moves: [], lips: {chin:[0,0,0]} },
    data: { hair: data.buffer },
  } as unknown as Head;
  for (const last of [254,255]) {
    data.set([0,17,19,last,23,255,89,255,0,172],18);
    const g = geometry(face,'hair',false), index = g.getAttribute('skinIndex');
    expect(index.array).toBeInstanceOf(last === 254 ? Uint8Array : Uint16Array);
    expect(index.getX(0)).toBe(1);
    expect(index.getY(1)).toBe(last+1);
    expect(g.getAttribute('skinWeight').getY(1)).toBe(1);
    expect(g.getAttribute('shade').getX(0)).toBe(Math.fround(89/255));
    expect(g.getAttribute('low').getX(1)).toBe(Math.fround(172/255));
    g.dispose();
  }
});
