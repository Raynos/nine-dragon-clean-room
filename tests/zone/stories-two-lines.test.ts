// A mission's task may take two lines in the tracker: what to do, and why. (A new player was told to get into a cable car, and not whom he goes for)
import { expect, it } from 'vitest';
import { Run } from '../../src/zone/stories/run';

const log = (says: string | null, step: string | null = null): unknown => (Object.getOwnPropertyDescriptor(Run.prototype, 'log')!.get!.call({ story: {}, quest: { id: 'm1', name: 'One Hand', kind: 'main', level: 1, steps: [{ text: 'Get up to the roof' }] }, step, open: true, later: false, act: { says: () => says }, o: { ground: { name: 'The city' } }, to: null, lines: 'its own' }) as { lines: unknown }).lines;
it('makes a line of its own of each part', () => {
  expect(log('Get into the cable car\nZhen will come')).toEqual([{ text: 'Get into the cable car' }, { text: 'Zhen will come', why: true }]);
  expect(log('Get into the cable car')).toEqual([{ text: 'Get into the cable car' }]); expect(log(null)).toEqual([{ text: 'Get up to the roof' }]);
});
it('does so too while it runs: mission 1 is on from the opening, long before he gets in', () => {
  expect(log('Get into the cable car\nZhen will come', 'roof')).toEqual([{ text: 'Get into the cable car' }, { text: 'Zhen will come', why: true }]); expect(log('Get into the cable car', 'roof')).toBe('its own');
});
