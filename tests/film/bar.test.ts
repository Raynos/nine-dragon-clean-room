// Every scene there is, held to the bar a machine can hold (src/scene/bar.ts): its length, its words, its shots, and how soon
// something happens. And each rule must catch a scene that breaks it.
import { describe, expect, it } from 'vitest';
import { SCENES } from '../../src/film/scenes';
import { LET_OFF, overBar, type Size } from '../../src/scene/bar';
import type { SceneData } from '../../src/scene/data';
import { Score } from '../../src/scene/score';

const over = (d: SceneData, size?: Size): string[] => overBar(new Score(d, { take: () => 1, length: () => 0 }), size);

it.each(Object.keys(SCENES))('%s is within it', (id) => expect(over(SCENES[id])).toEqual([]));

it('what a scene is let off is what it needs, and no more', () => {
  for (const [id, off] of Object.entries(LET_OFF)) {
    const score = new Score(SCENES[id], { take: () => 1, length: () => 0 });
    expect(off.most - score.lasts()).toBeLessThan(0.5); expect(score.shots.length).toBe(off.shots);
    expect(over({ ...SCENES[id], length: (SCENES[id].length as number) + 1 }).join()).toMatch(/it lasts/);
  }
});

describe('it catches', () => {
  const { hook, answer } = SCENES, say = (text: string, at = 1) => ({ id: `x${at}`, at, who: 'hero', say: text });
  it('a scene that goes on too long, and allows the two that the bible lets run', () => {
    const long = { ...hook, length: 36 };
    expect(over(long).join()).toMatch(/it lasts 36.0 s, and 30 is the most/);
    expect(over({ ...long, id: 'c12' }).join()).not.toMatch(/it lasts/);
    expect(over({ ...long, id: 'c08' }).join()).toMatch(/35 is the most/);
  });
  it('time that is slowed, and a press that is waited for: both as they are seen', () => {
    expect(over({ ...hook, length: 28, slow: [{ t: 6, for: 4, to: 0.5 }] }).join()).toMatch(/it lasts 32.0 s/);
    expect(over(answer, 'finish').join()).toMatch(/it lasts 8.4 s, and 8 is the most/);
  });
  it('nine words in a line, a third line, and a line with nothing to read', () => {
    expect(over({ ...hook, lines: [say('You hold that sword like a borrowed broom')] })).toEqual([]);
    expect(over({ ...hook, lines: [say('You hold that old sword like a borrowed broom')] }).join()).toMatch(/has 9 words, and 8 is the most/);
    expect(over({ ...hook, lines: [say('One.', 1), say('Two.', 2.5), say('Three.', 4)] }).join()).toMatch(/3 spoken lines, and 2 is the most/);
    expect(over({ ...hook, lines: [say('...')] }).join()).toMatch(/nothing to read/);
  });
  it('a shot too short with no hit in it, three such in a row, one that stands for ever, and too many of them', () => {
    const shot = hook.shots![0], cut = (...t: number[]) => t.map((x, i) => ({ ...shot, t: x, name: `n${i}` }));
    expect(over({ ...hook, shakes: [], shots: cut(0, 2, 2.6) }).join()).toMatch(/"n1" stands 0.60 s, and nothing hits in it/);
    expect(over({ ...hook, shakes: [{ t: 2.2, power: 0.5, for: 0.2 }], shots: cut(0, 2, 2.6) })).toEqual([]);
    const hits = [2.2, 2.7, 3.2].map((t) => ({ t, power: 0.5, for: 0.2 }));
    expect(over({ ...hook, shakes: hits, shots: cut(0, 2, 2.5, 3, 3.5) }).join()).toMatch(/more than 2 shots under 1 s together, by "n3"/);
    expect(over({ ...hook, length: 14, shots: cut(0, 2) }).join()).toMatch(/"n1" stands 12.0 s, and 10 is the most/);
    expect(over({ ...hook, length: 12, shots: cut(0, 1.2, 2.4, 3.6, 4.8, 6, 7.2, 8.4, 9.6) }).join()).toMatch(/9 shots, and 8 is the most/);
  });
  it('a slow start', () => {
    const still: SceneData = { id: 'still', kind: 'framed', length: 6, origin: hook.origin, cast: { hero: { role: 'courier', at: [0, 0] }, one: { at: [2, 0] } }, shots: [{ ...hook.shots![0], follow: undefined }] };
    expect(over(still).join()).toMatch(/nothing happens in the first 2 s/);
    expect(over({ ...still, moves: { one: [{ t: 3, to: [4, 0] }] } }).join()).toMatch(/nothing happens/);
    expect(over({ ...still, moves: { one: [{ t: 1, to: [4, 0] }] } })).toEqual([]);
  });
});
