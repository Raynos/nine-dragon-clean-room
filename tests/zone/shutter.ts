// A side story that belongs to the tests and to no writer: one lamp, one choice, a second stage that waits.
import type { Quest } from '../../src/zone/quest';

export const SHUTTER: Quest = {
  id: 'test-shutter', kind: 'side', name: 'The Loose Shutter', level: 2, place: 'yard',
  opens: { level: 2 }, until: { flag: 'dark' },
  steps: [
    { id: 'hear', text: 'Ask about the noise', goal: { do: 'talk', to: 'widow', talk: 'shutter/hear' }, gives: 'lamp' },
    { id: 'climb', text: 'Climb to it', goal: { do: 'go', at: 'ledge' } },
    { id: 'say', text: 'Nail it, or leave it', goal: { do: 'choose', at: 'ledge', options: [{ id: 'nail', text: 'Nail it shut' }, { id: 'leave', text: 'Leave it' }] }, takes: 'lamp' },
    { id: 'hammer', text: 'Nail it', only: { chose: ['test-shutter', 'say', 'nail'] }, goal: { do: 'use', at: 'ledge', verb: 'Hammer' } },
    { id: 'listen', text: 'Listen to it with her', only: { chose: ['test-shutter', 'say', 'leave'] }, goal: { do: 'stay', at: 'yard', secs: 3 } },
    { id: 'later', text: 'Go back and see her', waits: { flag: 'a-week-on' }, goal: { do: 'talk', to: 'widow', talk: 'shutter/later' } },
  ],
  street: [{ at: 'yard', looks: [
    { when: { late: 'test-shutter' }, shows: ['shutter-gone'] },
    { when: { chose: ['test-shutter', 'say', 'nail'] }, shows: ['shutter-nailed', 'quiet'] },
    { when: { chose: ['test-shutter', 'say', 'leave'] }, shows: ['shutter-loose', 'widow-at-window'] },
    { when: { not: { flag: 'never' } }, shows: ['shutter-loose'] },
  ] }],
};
