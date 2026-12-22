import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JavaScript
import { faults, shares } from '../../tools/look/judge/bands.mjs';
// @ts-expect-error plain JavaScript
import { middle, open } from '../../tools/look/judge/ask.mjs';
// @ts-expect-error plain JavaScript
import { randomFrames } from '../../tools/look/judge/shoot.mjs';

/** a frame of plain greys: `dark` of it black, the rest one grey */
const frame = (dark: number, grey: number, n = 1000) => Uint8Array.from({ length: n * 3 }, (_, i) => Math.floor(i / 3) < dark * n ? 4 : grey);

describe('brightness bands', () => {
  it('passes a frame as dark as the approved pictures', () => expect(faults(shares(frame(.35, 100)), 'night')).toEqual([]));
  it("refuses today's grey daylight, 37% grey and 10% nearly black", () => {
    const wrong = faults(shares(frame(.1, 105)), 'night');
    expect(wrong).toHaveLength(2);
    expect(wrong[0]).toContain('average grey');
  });
  it('refuses a frame that is only black', () => expect(faults(shares(frame(.9, 100)), 'deep').length).toBe(2));
  it('refuses a frame drowned in neon', () => {
    const rgb = frame(.4, 90);
    for (let i = 0; i < 200; i++) rgb.set([250, 20, 140], (999 - i) * 3);
    expect(faults(shares(rgb), 'night').join()).toContain('strong colour');
  });
  it('knows no hour by another name', () => expect(() => faults(shares(frame(.3, 90)), 'midnight')).toThrow('no band'));
});

describe('judges', () => {
  const key = { '01': { K: 'today', M: 'bad' }, '02': { K: 'bad', M: 'today' } };
  const marks = (bad: number, today: number) => ['01', '02'].flatMap((picture) => ['K', 'M'].map((frame) => ({ picture, frame,
    marks: Array(5).fill((key as any)[picture][frame] === 'bad' ? bad : today) })));
  it('reads each frame by its key', () => expect((open(marks(0, 2), key) as any).by.today['02']).toEqual([2, 2, 2, 2, 2]));
  it('throws out a judge who likes the rejected city', () => expect((open(marks(2, 3), key) as any).refused).toContain('rejected city'));
  it('throws out a judge who skipped a frame', () => expect((open(marks(0, 2).slice(1), key) as any).refused).toContain('no marks'));
  it('takes the middle judge, not the kindest', () => {
    const three = [1, 1, 4].map((m) => open(marks(0, m), key));
    expect(middle(three, 'today', '01')).toBe(5);
  });
});

it('takes the same random frames for the same seed', () => {
  const places = [[0, 0, 0], [5, 0, 0], [9, 0, 9]];
  expect(randomFrames(places, 5, 7)).toEqual(randomFrames(places, 5, 7));
  expect(randomFrames(places, 5, 7)).not.toEqual(randomFrames(places, 5, 8));
});
