import { existsSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import { another, FLOORS } from '../../src/sound/play';

test('no take is heard twice in a row, and every one is heard', () => {
  for (const n of [2, 3, 5]) for (let last = -1; last < n; last++) {
    const heard = new Set(Array.from({ length: 50 }, (_, i) => another(n, last, i / 50)));
    expect(heard.has(last)).toBe(false);
    expect(heard.size).toBe(last < 0 ? n : n - 1);
  }
  expect(another(1, 0, 0.7)).toBe(0);
});

test('every floor has at least three steps', () => {
  const files = existsSync('src/sound/files/effects') ? readdirSync('src/sound/files/effects') : [];
  for (const floor of FLOORS) expect(files.filter((f) => f.startsWith(`step-${floor}.`)).length, floor).toBeGreaterThanOrEqual(3);
});
