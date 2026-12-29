import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
// @ts-expect-error Plain JavaScript from the walk harness.
import { record } from '../../tools/v3/journey-save.mjs';

// These are the strings earned in sequence in one blank-profile run, retries included. Do not
// normalize or merge a partial save with data from a previous run.
const order = ['m1', 'm2-king', 'm2', 'm3', 'm4', 'm5', 'm6-one-stair', 'm6'];
test('the retained normal campaign can be read from boarding to the end of M6', () => {
  let before = 0, lastXp = 0;
  for (const name of order) {
    const file = new URL('./journey/kept/' + name + '.json', import.meta.url);
    const raw = JSON.parse(readFileSync(file, 'utf8'));
    const n = Number(name[1]), beat = name.includes('-') ? name.slice(3) : undefined;
    const current = record(raw.kept, n, beat);
    expect(current, name).toEqual(raw);
    expect(current.player.played, name).toBeGreaterThan(before);
    expect(current.player.xp, name).toBeGreaterThanOrEqual(lastXp);
    expect(JSON.parse(current.kept['test-one.stood']).place).toBe('city');
    for (const part of ['hero', 'mine', 'city']) {
      const item = current.kept['test-one.both-hands.' + part + '.1'];
      expect(typeof item, name).toBe('string');
      expect(JSON.parse(item).parts).toBeDefined();
    }
    before = current.player.played;
    lastXp = current.player.xp;
  }
});

