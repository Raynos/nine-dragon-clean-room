import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { levelAt, MAX_LEVEL } from '../../src/zone/pay';
// @ts-expect-error Plain JavaScript from the walk harness.
import { record } from '../../tools/v3/journey-save.mjs';

// These are the strings earned in sequence from a blank profile, ordinary Continues and retries included. Do not
// normalize or merge a partial save with data from a previous run.
const order = [
  'm1', 'm2-king', 'm2', 'm3', 'm4', 'm5', 'm6-one-stair', 'm6',
  'm7', 'm8', 'm9', 'm10', 'm11', 'm12', 'm13', 'm14', 'm15', 'm16', 'm17',
  'm18-knock', 'm18', 'm19-downhill', 'm19',
];
test('the retained normal campaign can be read from boarding to ' + order.at(-1), () => {
  let before = 0, lastXp = 0;
  for (const name of order) {
    const file = new URL('./journey/kept/' + name + '.json', import.meta.url);
    const raw = JSON.parse(readFileSync(file, 'utf8'));
    const [mission, ...stop] = name.split('-');
    const n = Number(mission!.slice(1)), beat = stop.length ? stop.join('-') : undefined;
    const current = record(raw.kept, n, beat);
    expect(current, name).toEqual(raw);
    expect(current.player.played, name).toBeGreaterThan(before);
    // At the level cap all remaining experience moves to extra (Earner.total).
    const { level, xp, extra } = JSON.parse(current.kept['test-one.both-hands.hero.1']).parts.person;
    if (level === MAX_LEVEL) expect(xp, name).toBe(0);
    const total = levelAt(level) + xp + extra;
    expect(total, name).toBeGreaterThanOrEqual(lastXp);
    expect(JSON.parse(current.kept['test-one.stood']).place).toBe('city');
    for (const part of ['hero', 'mine', 'city']) {
      const item = current.kept['test-one.both-hands.' + part + '.1'];
      expect(typeof item, name).toBe('string');
      expect(JSON.parse(item).parts).toBeDefined();
    }
    before = current.player.played;
    lastXp = total;
  }
});

