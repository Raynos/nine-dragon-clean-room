import { expect, test } from 'vitest';
import { StreetHour } from '../../src/zone/city/street-hour';
import { DAY } from '../../src/zone/clock';
import { SaveShelf } from './saves/shelf';

test('the first dusk, loaded light and paused clock agree with this hero', () => {
  const v = new SaveShelf().visit(), read = () => v.hour;
  const sky = new StreetHour(read, null);
  expect(sky.now).toBe(18.5);
  expect(new StreetHour(undefined, null).now).toBe(18.5);
  const red = new SaveShelf('red-door').visit();
  expect(new StreetHour(() => red.hour, null).now).toBe(red.hour);
  expect(new StreetHour(read, 'broken').now).toBe(v.hour);
  expect(new StreetHour(read, '').now).toBe(v.hour);
  for (let i = 0; i < 120; ++i) expect(sky.tick(1 / 60)).toBe(false);
  v.holdHour(21); expect(sky.tick(0)).toBe(false);
  expect(sky.tick(0.1)).toBe(true); expect(sky.now).toBeGreaterThan(18.5); expect(sky.now).toBeLessThan(21);
  for (let i = 0; i < 120; ++i) sky.tick(1 / 60);
  expect(sky.now).toBe(21);
  v.city.tick(DAY / 6); expect(sky.tick(1)).toBe(false);
  v.holdHour(null);
  for (let i = 0; i < 120; ++i) sky.tick(1 / 60);
  expect(sky.now).toBeCloseTo(v.hour);
});

test('fixed capture time wins even through a held hour and a full city day', () => {
  const v = new SaveShelf().visit(), fixed = new StreetHour(() => v.hour, '0');
  v.holdHour(17); v.city.tick(DAY);
  expect(fixed.tick(5)).toBe(false); expect(fixed.now).toBe(0);
});

test('ordinary play updates the sun at most twice a second and crosses midnight without swinging through noon', () => {
  const v = new SaveShelf().visit(); v.city.tick(v.city.clock.until(23.95));
  const sky = new StreetHour(() => v.hour, null);
  let changes = 0;
  for (let i = 0; i < 7200; ++i) {
    v.city.tick(1 / 60);
    if (sky.tick(1 / 60)) ++changes;
    expect(sky.now < 1 || sky.now > 23.9).toBe(true);
  }
  expect(changes).toBeGreaterThan(150); expect(changes).toBeLessThanOrEqual(240);
  expect(sky.now).toBeCloseTo(0.95, 1);
  v.holdHour(23.5); sky.tick(0.1);
  expect(sky.now < 0.95 || sky.now > 23.5).toBe(true);
});
