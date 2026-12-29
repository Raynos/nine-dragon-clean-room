import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
// @ts-expect-error The camera driver is plain JavaScript.
import { earnedNight, nightChecks } from '../../tools/v3/camera/earned.mjs';

const shot = (beat: string, clear: boolean, visible: boolean, id = 123) => ({
  beat, veiled: false, deck: { clear, near: { id, visible } },
});
const before = shot('knock', false, true), film = shot('that-night', true, false);
const exit = shot('next', false, true);

test('the recorded fortieth floor opens the night on an ordinary local Continue', () => {
  const real = JSON.parse(readFileSync(new URL('./journey/kept/m18-knock.json', import.meta.url), 'utf8'));
  const base = 'http://127.0.0.1:54102/one/';
  expect(earnedNight(real, 'night', base)).toBe(real);
  expect(() => earnedNight(real, 'walk', base)).toThrow();
  expect(() => earnedNight(real, 'night', base + '?stories=all')).toThrow();
  expect(() => earnedNight({ ...real, player: { ...real.player, coins: 0 } }, 'night', base)).toThrow();
});

test('night evidence spans the approach, every roof cut and a return', () => {
  expect(nightChecks(before, [film, film], exit)).toEqual([]);
  expect(nightChecks(before, [film, shot('that-night', true, true), film], exit)).toContain('Planters on stage');
  expect(nightChecks(before, [shot('that-night', false, false)], exit)).toContain('City dressing present in the film');
  expect(nightChecks(before, [film], shot('next', false, false))).toContain('Near roofs did not return to their prior state');
  expect(nightChecks(before, [film], undefined)).toContain('No clear exit from the film');
  expect(nightChecks(film, [film], exit)).toContain('Missing the ordinary pre-roof approach');
});

test('a different story, a staged location, or a missing near layer cannot pass', () => {
  const first = JSON.parse(readFileSync(new URL('./journey/kept/m11.json', import.meta.url), 'utf8'));
  const base = 'http://localhost:54102/one/';
  expect(() => earnedNight(first, 'night', base)).toThrow();
  expect(() => earnedNight({ ...first, beat: 'knock' }, 'night', base)).toThrow();
  expect(() => earnedNight(first, 'night', base + '?from=m18.forty.knock')).toThrow();
  expect(nightChecks(before, [{ deck: { clear: true } }], exit)).toContain('No near-roof layer to check');
});
