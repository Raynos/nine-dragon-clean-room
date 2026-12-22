// What a district covers and how far off it is (src/zone/city/district.ts), and that the cards which exist name themselves rightly.
import { expect, test } from 'vitest';
import { CARDS, FAR, NEAR, away, inside, type Box } from '../../src/zone/city/district';

const box: Box = { min: { x: 0, y: 0, z: 0 }, max: { x: 10, y: 5, z: 10 } };
const piece = (x: number, hx: number) => ({ x, y: 2, z: 5, hx, hy: 1, hz: 1 });

test('a piece is covered only when all of it lies in the box', () => {
  expect(inside(piece(5, 4), box)).toBe(true); expect(inside(piece(9.5, 1), box)).toBe(false); expect(inside(piece(20, 1), box)).toBe(false);
});
test('how far a place is from a box: nothing inside, straight to its nearest corner outside', () => {
  expect(away({ x: 3, y: 3, z: 3 }, box)).toBe(0); expect(away({ x: 13, y: 9, z: 5 }, box)).toBeCloseTo(5); expect(FAR).toBeGreaterThan(NEAR);
});
test('every card has a name and a number of its own, and its spots lie in or beside its box', () => {
  expect(new Set(CARDS.map((c) => c.id)).size).toBe(CARDS.length); const wholes = CARDS.filter((c) => !c.partOf); expect(new Set(wholes.map((c) => c.number)).size).toBe(wholes.length);
  for (const c of CARDS) { expect(Number.isInteger(c.number) && c.number >= 1 && c.number <= 24, `${c.id} has a number of the plan`).toBe(true); if (c.partOf) expect(wholes.find((w) => w.id === c.partOf), `${c.id} is a part`).toMatchObject({ number: c.number, name: c.name }); }
  for (const c of CARDS) for (const [k, m] of Object.entries(c.spots)) expect(away(m.at, c.box), `${c.id}/${k}`).toBeLessThan(20);
});
