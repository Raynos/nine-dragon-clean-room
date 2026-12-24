import { expect, test } from 'vitest';
import { Entering, QUIET, STAYED } from '../../src/mmo/hud/entering';

const DT = 1 / 10;
/** the names told, one after the other, while he is in each of these for so long (s) */
const told = (e: Entering, way: readonly (readonly [string | null, number])[], x = 0): string[] => way.flatMap(([id, secs]) => { const all: string[] = []; for (let t = 0; t < secs; t += DT) if (e.tells(id, { x, y: 0, z: 0 }, DT)) all.push(id!); return all; });

test('eight times over the border and back: each name once', () => {
  expect(told(new Entering(), [['square', 80], ...Array.from({ length: 8 }, () => [['road', 2], ['square', 3]] as const).flat()])).toEqual(['square', 'road']);
});
test('between two districts, where there is no name, nothing is forgotten', () => {
  expect(told(new Entering(), [['square', 20], [null, 30], ['square', 20], [null, 1], ['square', 20]])).toEqual(['square']);
});
test('who has really been elsewhere reads it again', () => {
  expect(told(new Entering(), [['square', 20], ['road', STAYED + 5], ['square', STAYED + 1]])).toEqual(['square', 'road', 'square']);
});
test('after a journey the name comes at once', () => {
  const e = new Entering(); told(e, [['square', 20], ['road', 20]]); expect(e.tells('square', { x: 200, y: 0, z: 0 }, DT)).toBe(true);
});
test('after a film no name bursts in, and it comes when it has been quiet for a while', () => {
  const e = new Entering(); told(e, [['square', 20]]); e.film(); expect(told(e, [['road', QUIET - 1]], 200)).toEqual([]); expect(told(e, [['road', 3]], 200)).toEqual(['road']);
});
