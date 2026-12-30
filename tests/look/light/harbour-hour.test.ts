import { expect, it } from 'vitest';
import { HarbourLight } from '../../../pages/city/harbour-light';
import { HOURS, SUNS } from '../../../pages/city/hours';
import { hourAt, toSun } from '../../../src/look/light/hours';
import { WEATHER } from '../../../src/look/light/storm';

function at(clock: number, rain = 0, light = new HarbourLight()): HarbourLight {
  light.follow({ clock, hour: hourAt(clock) }, { now: { ...WEATHER.dry, rain }, flash: 0 }, 1 / 60);
  return light;
}

it('casts light on city walls from the same side as the channel, even at a fixed hour', () => {
  const h = at(20, 1), now = { ...WEATHER.rain };
  const bolt = { x: -1300, z: 420, pattern: 4 };
  for (const flash of [.36, .62, .24, 0]) {
    h.follow({ clock: 20, hour: hourAt(20) }, { now, flash, bolt }, 0);
    const { city, source } = h.lightning;
    expect(source.value.toArray()).toEqual([bolt.x, 1060, bolt.z, flash]);
    const { x, y, z, w } = city.value;
    expect(w).toBe(flash);
    expect(Math.hypot(x, y, z)).toBeCloseTo(1);
    expect(x / z).toBeCloseTo(bolt.x / bolt.z);
    expect(y).toBeGreaterThan(0);
  }
  h.follow({ clock: 20, hour: hourAt(20) }, { now, flash: .52, bolt }, 0);
  h.fixed('evening');
  expect(h.lightning.city.value.w).toBe(0);
});

it('keeps the two anchor palettes and tracks the street sun between them', () => {
  const light = new HarbourLight();
  for (const [t, name] of [[12.5, 'noon'], [18.5, 'evening']] as const) {
    light.fixed(name);
    expect(light.way.value.toArray()).toEqual(SUNS[name].dir);
    at(t, 0, light);
    expect(light.under.value.toArray()).toEqual(HOURS[name].under);
    expect(light.lamps.value).toBe(HOURS[name].far);
    expect(light.way.value.toArray()).toEqual(toSun(hourAt(t)));
  }
});

it('avoids jumps over the bay when the baked streets switch light or the night sun changes sides', () => {
  for (const t of [0, 4.6, 6.3, 8, 12.5, 16, 18.5, 20]) {
    const a = at((t + 23.9999) % 24), b = at(t + .0001);
    expect(a.way.value.distanceTo(b.way.value), String(t)).toBeLessThan(.001);
    expect(a.lamps.value).toBeCloseTo(b.lamps.value, 4);
    // A continuously brightening sky can change by about .9 per hour
    // around 08:00. Check the slope on either side of the crossing.
    expect(Math.abs(a.skyline.value.r - b.skyline.value.r) / .0002).toBeLessThan(1.3);
  }
  expect(at(22).way.value.length()).toBe(0);
  expect(at(4).way.value.length()).toBe(0);
  expect(at(6.3).way.value.x).toBeGreaterThan(.9);
  expect(at(18.5).way.value.x).toBeLessThan(-.9);
});

it('lets low cloud catch city light at night and mutes evening glare while the clock is held', () => {
  const still = at(22), dry = still.skyline.value.b;
  at(22, 1.5, still);
  expect(still.skyline.value.b).toBeGreaterThan(dry);
  const dusk = at(18.5), glare = dusk.glow.value.r;
  at(18.5, 1, dusk);
  expect(dusk.glow.value.r).toBeLessThan(glare * .6);
  at(18.5, 0, dusk);
  expect(dusk.glow.value.r).toBeCloseTo(glare);
});

it('lights the moon from the other side of the harbour and advances its phase with the saved date', () => {
  const light = new HarbourLight(), sky = light.sky;
  sky.follow(20, 0, 0, 0);
  expect(sky.moon.value.length()).toBeCloseTo(1);
  expect(sky.moon.value.x).toBeGreaterThan(.5);
  expect(sky.visible.value).toBe(1);
  const first = sky.moon.value.dot(sky.source.value);
  expect(first).toBeLessThan(-.8);
  expect(sky.glint.value.toArray().slice(0, 3)).toEqual(sky.moon.value.toArray());
  expect(sky.glint.value.w).toBeCloseTo((1 - first) / 2);
  sky.follow(20, 29.53059 / 2, 0, 0);
  expect(sky.moon.value.dot(sky.source.value)).toBeGreaterThan(.8);
  sky.follow(20, 0, 1.2, 0);
  expect(sky.visible.value).toBe(0);
  expect(sky.glint.value.w).toBe(0);
});

it('keeps the moon moving past midnight and reads the same date after loading a city', () => {
  const a = new HarbourLight().sky, b = new HarbourLight().sky;
  a.follow(23.999, .99996, 0, 1 / 30);
  b.follow(.001, 1.00004, 0, 1 / 30);
  expect(a.moon.value.distanceTo(b.moon.value)).toBeLessThan(.001);
  const old = a.moon.value.clone();
  a.follow(.001, 1.00004, 0, 1 / 30);
  expect(a.moon.value.distanceTo(old)).toBeGreaterThan(0);
  expect(a.moon.value.distanceTo(b.moon.value)).toBeLessThan(old.distanceTo(b.moon.value));
});
