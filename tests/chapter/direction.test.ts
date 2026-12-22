import { describe, expect, it } from 'vitest';
import { lengthOf, wordsOf } from '../../src/audio/voices/files';
import { BROADCASTS } from '../../src/chapter/ending-scenes';
import { FILMS } from '../../src/chapter/direction';
import { Score } from '../../src/scene/score';

describe('The recorded cut', () => {
  for (const [id, film] of Object.entries({ ...FILMS, gatesWitness: BROADCASTS[1], sealTape: BROADCASTS[2], sealWitness: BROADCASTS[3] })) for (const take of [1, 2]) {
    it(id + ' take ' + take + ' uses real voice durations and keeps the cuts playable', () => {
      const score = new Score(film, { take: () => take, length: lengthOf, words: wordsOf });
      for (const l of film.lines ?? []) expect(lengthOf(l.id as Parameters<typeof lengthOf>[0], take), l.id).toBeGreaterThan(.16);
      for (let i = 1; i < score.lines.length; i++) expect(score.lines[i].t).toBeGreaterThanOrEqual(score.lines[i - 1].end);
      for (const shot of score.shots) {
        expect(shot.t, shot.name).toBeGreaterThanOrEqual(0);
        expect(shot.end - shot.t, shot.name).toBeGreaterThan(.3);
        expect(shot.end).toBeLessThanOrEqual(score.length);
      }
      expect(score.shots[0].t).toEqual(0);
      if (id === 'the-table') {
        const tell = score.lines.find((l) => l.id === 'shan.down')!;
        expect(score.sounds.filter((s) => s.sound.startsWith('thunder')).map((s) => s.t)).toEqual([tell.t - .19, tell.t + .42]);
        expect(score.length).toBeGreaterThan(72);
        expect(score.length).toBeLessThan(102);
      }
    });
  }
});
