// The first lessons (play/first-hints.ts) hung on a list that no mission had any more, and for days nobody was told how to get up through the hatch: One Hand says in each of its beats which part he is in.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
it('the page asks the mission that is played in the city for its part, and One Hand names one for each beat that has something to learn', () => {
  const hand = read('src/one/stories/city/one-hand.ts'), parts = /const PARTS[^{]*\{([^}]*)\}/.exec(hand)?.[1] ?? ''; for (const [beat, part] of [['hatch', 'car'], ['three', 'roof'], ['five', 'plank'], ['gap', 'gap'], ['over', 'gap'], ['fight', 'duel'], ['wreck', 'wreck']]) expect(parts, beat).toContain(`${beat}: '${part}'`);
  expect(hand).toContain('lesson.part = it.beats ? PARTS[it.beats.beat]'); expect(read('pages/one/page.ts')).toContain('?? lesson.part');
  for (const beat of ['hatch', 'three', 'five', 'gap', 'over', 'fight']) expect(hand, `${beat} is a beat`).toContain(`on('${beat}'`);
});
