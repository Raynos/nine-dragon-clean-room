import { deflateSync } from 'node:zlib';
import { expect, it } from 'vitest';
// @ts-expect-error a plain script without types
import { lightOf, missesFolk } from '../../tools/light.mjs';

/** a small png: `at` gives the light of each place, and each line is written in another of the five ways */
function png(wide: number, high: number, at: (x: number, y: number) => number): Buffer {
  const n = 3, px = (x: number, y: number): number => (x < 0 || y < 0 ? 0 : at(x, y)), rows: number[] = [];
  for (let y = 0; y < high; y++) { const how = y % 5; rows.push(how); for (let x = 0; x < wide; x++) for (let k = 0; k < n; k++) { const a = px(x - 1, y), b = px(x, y - 1), c = x && y ? px(x - 1, y - 1) : 0, p = a + b - c, [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)]; const by = [0, a, b, (a + b) >> 1, pa! <= pb! && pa! <= pc! ? a : pb! <= pc! ? b : c][how]!; rows.push((px(x, y) - by) & 255); } }
  const part = (name: string, data: Buffer): Buffer => { const size = Buffer.alloc(4); size.writeUInt32BE(data.length); return Buffer.concat([size, Buffer.from(name, 'latin1'), data, Buffer.alloc(4)]); }, head = Buffer.alloc(13); head.writeUInt32BE(wide, 0); head.writeUInt32BE(high, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(Buffer.from(rows))), part('IEND', Buffer.alloc(0))]);
}
it('reads how light the middle of a picture is, whichever way its lines were written', () => {
  expect(lightOf(png(40, 30, (x, y) => (x * 5 + y) & 127))).toBeCloseTo((() => { let s = 0, k = 0; for (let y = 6; y < 24; y++) for (let x = 8; x < 28; x++) { s += (x * 5 + y) & 127; k++; } return s / k; })(), 3);
});
it('takes a black city with a light HUD round it for black', () => { expect(lightOf(png(40, 30, (x, y) => (x < 8 || x >= 28 || y < 6 || y >= 24 ? 220 : 0)))).toBeLessThan(1); });
it('takes a square without its people for empty, and says nothing where nobody has counted', () => { expect(missesFolk({ drawn: 0, there: 9 })).toContain('only 0 people'); expect(missesFolk({ drawn: 9, there: 9 })).toBeNull(); expect(missesFolk({ drawn: 18, there: 20 })).toContain('only 18 people'); expect(missesFolk(null)).toBeNull(); expect(missesFolk({ error: 'x' })).toBeNull(); });
