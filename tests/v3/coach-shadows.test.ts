import { expect, test } from 'vitest';
import { Day } from '../../pages/city/day';
import { districtShade } from '../../src/zone/city/dress';

const feet = { x: -8.9, y: 249.03, z: 69.2 };
const moving = { moves() {}, aboard: () => true };

test('the opening cable car carries the district light out of Dragon Gate', () => {
  const day = new Day();
  day.set('evening');
  const shadow = day['sun'].shadow;
  shadow.autoUpdate = false;
  const redraw = (z: number, boarded: boolean) => {
    const p = { ...feet, z };
    day.dressed = districtShade(p, [], boarded ? moving : null);
    shadow.needsUpdate = false;
    day['follow'](p);
    return shadow.needsUpdate;
  };
  try {
    // In open sky the old code rebuilt the entire plain city map every frame.
    expect(redraw(69.2, true)).toBe(true);
    expect(redraw(69.1, true)).toBe(false);
    expect(redraw(59.5, true)).toBe(false);
    expect(redraw(57, true)).toBe(true);
    expect(redraw(56.9, false)).toBe(true);
  } finally { day.dispose(); }
});

test('a mission boundary alone never counts as a moving deck', () => {
  expect(districtShade(feet, [], { moves: null, aboard: () => true })).toBe(false);
  expect(districtShade(feet, [], { moves() {}, aboard: () => false })).toBe(false);
  expect(districtShade(feet, [], moving)).toBe(true);
  const box = { min: { x: -10, y: 249, z: 69 }, max: { x: -8, y: 250, z: 70 } };
  const active = ['comes', 'broken', { card: { box, number: 0 } }];
  expect(districtShade(feet, active, null)).toBe(false);
  active.push({ card: { box, number: 1 } });
  expect(districtShade(feet, active, null)).toBe(true);
  expect(districtShade({ ...feet, z: 68.9 }, active, null)).toBe(false);
});
