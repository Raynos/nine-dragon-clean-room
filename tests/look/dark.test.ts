import { describe, expect, it } from 'vitest';
import { EYE, KEY, stops } from '../../src/look/dark';
// @ts-expect-error plain JavaScript
import { places } from '../../tools/look/judge/stand.mjs';
// @ts-expect-error plain JavaScript
import { read, view } from '../../tools/look/judge/doors.mjs';
// @ts-expect-error plain JavaScript
import { cost, shaky } from '../../tools/bench/look-cost.mjs';

describe('the eye', () => {
  it('does nothing in the light it likes', () => expect(stops(KEY)).toBeCloseTo(0));
  it('opens in the dark and closes in the bright, never by more than 1.5 stops', () => { expect(stops(1e-6)).toBe(EYE); expect(stops(50)).toBe(-EYE); expect(EYE).toBe(1.5); });
  it('does not lift the deep to the brightness of the street: two stops darker stays darker', () => expect(stops(KEY / 4)).toBeLessThan(2));
});
describe('random places', () => {
  it('are the same for the same seed, and stand in the lane at eye height', () => {
    expect(places(3, 8)).toEqual(places(3, 8)); expect(places(3, 8)).not.toEqual(places(4, 8));
    for (const p of places(9, 200)) { expect(Math.abs(p.eye[0])).toBeLessThan(2.6); expect(p.eye[1]).toBe(1.62); }
  });
});
describe('newcomers at doors', () => {
  it('lose a point for a shut door they would walk into, and for a picture they leave out', () => {
    expect(read([{ picture: 1, canGoIn: true }, { picture: 2, canGoIn: true }], { 1: true, 2: false, 3: true })).toEqual({ right: 1, wrong: ['2', '3'] });
  });
  it('look straight at the door from where they stand', () => { const v = view(['l', 1, true, 5, 0]); expect(v.yaw).toBeCloseTo(90); expect(v.eye[0]).toBeCloseTo(.9); });
});
describe('costs', () => {
  it('are what the picture loses beside its nearest readings', () => expect(cost(5, 4.2, 5.2)).toBeCloseTo(.9));
  it('are called shaky when the whole picture does not repeat', () => { expect(shaky([5, 5.1, 5.2])).toBeLessThan(.15); expect(shaky([5, 9])).toBeGreaterThan(.15); });
});
