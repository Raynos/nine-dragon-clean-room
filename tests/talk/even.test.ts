// Every take comes out as loud as the others, to the ear: measured as broadcasters do, and the pauses in it don't count.
import { expect, it } from 'vitest';
import { evens, loudness, MARK, MOST } from '../../src/talk/even';

const RATE = 48000, tone = (loud: number, secs: number, still = 0): Float32Array => Float32Array.from({ length: Math.round(RATE * (secs + still)) }, (_, i) => (i < RATE * secs ? loud * Math.sin(2 * Math.PI * 997 * i / RATE) : 0)), dB = (g: number): number => 20 * Math.log10(g);

it('measures as the standard does: a full tone of 997 Hz in one channel is -3.01 LUFS, and a pause after it changes nothing', () => {
  expect(loudness(tone(1, 3), RATE)).toBeCloseTo(-3.01, 1); expect(loudness(tone(.1, 3), RATE)).toBeCloseTo(-23.01, 1);
  expect(Math.abs(loudness(tone(.1, 3, 4), RATE)! + 23.01)).toBeLessThan(.5); expect(loudness(new Float32Array(RATE), RATE)).toBe(null); expect(loudness(tone(.1, .2), RATE)).not.toBe(null);
});
it('brings a soft take up and a loud one down to the mark, never far and never over full', () => {
  for (const loud of [.08, .1, .14, .2]) { const x = tone(loud, 2); expect(loudness(x, RATE)! + dB(evens(x, RATE))).toBeCloseTo(MARK, 1); }
  expect(dB(evens(tone(.01, 2), RATE))).toBeCloseTo(MOST, 5); expect(evens(new Float32Array(RATE), RATE)).toBe(1);
  const x = tone(.05, 2); x[500] = .8; expect(.8 * evens(x, RATE)).toBeLessThanOrEqual(.9001);
});
