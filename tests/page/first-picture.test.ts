// The title's first picture was taken of the city that comes in behind it. A test without a browser cannot see that city; it knows what the picture was last found to fit to, and goes red once that is no longer so.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
// @ts-expect-error a tool in plain JavaScript
import { APART, LIMIT, NOTE, ROOT, apart, averaged, changed, factsOf, judged, titleFolder } from '../../tools/first-picture.mjs';

const W = 128, H = 72, plain = (c = 60): number[] => Array.from({ length: W * H * 3 }, () => c), block = (p: number[], x: number, y: number, w: number, h: number, c: number): number[] => { const q = [...p]; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) q.fill(c, 3 * (j * W + i), 3 * (j * W + i) + 3); return q; };
it('fits the city, the light, the lens and the place it was last compared with', async () => {
  const is = await factsOf((path: string) => import(/* @vite-ignore */ `../../${path}`)), was = JSON.parse(readFileSync(`${ROOT}/${NOTE}`, 'utf8')) as object;
  expect(changed(was, is), 'the title shows something else now. Build the site, then: node tools/first-picture.mjs <built site> --out <folder> --keep. If it is red, the first picture has to be taken anew, in the same push').toEqual([]);
});
it('opens the released title at the site root and still understands a standalone build', () => {
  const available = (...paths: string[]) => (name: string) => paths.includes(name);
  expect(titleFolder('/dist', available('/dist/index.html'))).toBe('.');
  expect(titleFolder('/dist', available('/dist/one/index.html'))).toBe('one');
  expect(titleFolder('/dist', available('/dist/next/one/index.html', '/dist/index.html'))).toBe('next/one');
  expect(titleFolder('/dist', available())).toBeUndefined();
});

it('lets go by what flies past, and sees what stays', () => {
  const first = block(plain(), 10, 10, 20, 20, 200) /* (a craft in it) */, later = block(plain(), 70, 10, 20, 20, 200);
  expect(judged(apart(first, [first, later]), W)).toMatchObject({ share: 0, fits: true }); expect(judged(apart(first, [later, later]), W)).toMatchObject({ fits: false, spots: [{ cells: 400 }, { cells: 400 }] });
});
it('is red for another haze over a twentieth of it, and names the spot of a small thing without being red', () => {
  const hazy = judged(apart(plain(), [block(plain(), 0, 0, W, Math.ceil(H / 20), 60 + APART + 1)]), W); expect(hazy.share).toBeGreaterThan(LIMIT); expect(hazy.fits).toBe(false);
  const sign = judged(apart(plain(), [block(plain(), 100, 24, 2, 4, 200)]), W); expect(sign.fits).toBe(true); expect(sign.spots).toHaveLength(1); expect(sign.spots[0]).toMatchObject({ cells: 8 }); expect(sign.spots[0].x).toBeCloseTo(101 / W); expect(sign.spots[0].y).toBeCloseTo(26 / H);
});
it('says which of its facts is another one', () => { expect(changed({ city: 'a', light: 'b' }, { city: 'c', light: 'b' })).toEqual(['city']); });
it('makes one picture the same small picture from any size of it, and cuts what stands over', () => {
  const made = (w: number, h: number, of: (x: number, y: number) => number): number[] => Array.from({ length: w * h }, (_, i) => { const v = of((i % w + .5) / w, (Math.floor(i / w) + .5) / h); return [v, v, v, 255]; }).flat(), stripes = (x: number): number => (Math.floor(x * 80) % 2 ? 200 : 40);
  const small = averaged(made(320, 180, stripes), 320, 180, 16, 9), large = averaged(made(800, 450, stripes), 800, 450, 16, 9); expect(small).toHaveLength(16 * 9 * 3); expect(Math.max(...small.map((v: number, i: number) => Math.abs(v - large[i])))).toBeLessThan(1);
  expect(averaged(made(40, 10, (x) => (x > .25 && x < .75 ? 100 : 0)), 40, 10, 2, 1)).toEqual([100, 100, 100, 100, 100, 100]);
});
