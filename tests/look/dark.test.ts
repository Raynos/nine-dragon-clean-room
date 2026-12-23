import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { vec3 } from 'three/tsl';
import { EYE, KEY, darkPicture, eyeRates, stops } from '../../src/look/dark';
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
describe('the eye has a picture to read', () => {
  const renderer = { reversedDepthBuffer: false, getMRT: () => null } as unknown as THREE.WebGPURenderer;
  /** (it calls sample() on it while three writes the shader. An expression has none: on a phone without haze the whole city was drawn without an eye) */
  const reads = (o: Parameters<typeof darkPicture>[3]): unknown => darkPicture(renderer, new THREE.Scene(), new THREE.PerspectiveCamera(), o).reads;
  const either = [false, true];
  for (const phone of either) for (const haze of either) for (const glow of either) for (const steady of either)
    it([phone ? 'phone' : 'computer', haze && 'haze', glow && 'glow', steady && 'steady'].filter(Boolean).join(', '), () => expect(typeof (reads({ phone, glow, steady, ...(haze ? { haze: () => vec3(1) as never } : {}) }) as { sample?: unknown }).sample).toBe('function'));
  it('and none where there is no eye', () => expect(reads({ phone: true, grade: false })).toBeNull());
});
describe('the eye, held while a light goes out', () => {
  /** its opening after so many seconds before a picture that wants `want`, as the shader steps it: one share when it opens, one when it closes */
  const after = (from: number, want: number, seconds: number, held: number, first = false): number => { let v = from; for (let i = 0; i < seconds * 60; i++) { const [open, close] = eyeRates(1 / 60, first && i === 0, held); v += (want - v) * (want > v ? open : close); } return v; };
  it('keeps its opening, where a free one gives the light back within seconds', () => { expect(after(0, 1, 10, 1)).toBe(0); expect(after(0, 1, 10, 0)).toBeGreaterThan(.95); expect(after(0, -1, 10, 1)).toBe(0); });
  it('takes its first reading whole even when it is held from the start, and then holds that', () => { expect(after(0, .8, 1 / 60, 1, true)).toBe(.8); expect(after(0, .8, 10, 1, true)).toBe(.8); });
  it('goes on from where it was when it is let go, without a jump, and slower while it is half held', () => {
    expect(after(0, 1, 1 / 60, 0)).toBeLessThan(.06); expect(after(0, 1, 1, .9)).toBeLessThan(after(0, 1, 1, 0) / 3);
  });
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
