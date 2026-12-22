// One share with everything in it, for the tests alone, and the quests it names.
import { SHUTTER } from './shutter';
import type { Quest } from '../../src/zone/quest';
import { CARD, type Known, type Share } from '../../src/zone/share';
import foes from '../../story/foes.json';
import camps from '../../story/camp-kinds.json';

const names = (what: string, n: number): string[] => Array.from({ length: n }, (_, i) => `${what}-${i + 1}`);
const job = (id: string, fights: boolean): Quest => ({ id, kind: 'job', name: id, level: 2, place: 'yard', steps: [{ id: 'one', text: 'Do it', goal: fights ? { do: 'beat', foes: id } : { do: 'go', at: 'yard' } }] });
export const known: Known = { quests: [SHUTTER, job('test-carry', false), job('test-chase', true)], foes: foes as unknown as Known['foes'], camps, rooms: names('yard-room', 40) };

export const WHOLE: Share = {
  id: 'test-yard', name: 'The Yard', levels: [1, 3], done: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  card: Object.fromEntries(Object.keys(CARD).map((k) => [k, { word: `yard ${k}`, more: 'A sentence about it.' }])),
  camps: [
    { id: 'yard-crew', kind: 'emptying-crew', at: 'yard-1', level: 2, foes: { cleaver: 3, runner: 1 }, after: 'the lamp is on', takes: 'nobody shoves him back' },
    { id: 'yard-toll', kind: 'toll-stair', at: 'yard-2', level: 3, foes: { cleaver: 2, tollgun: 1, docker: 1 }, after: 'a stall', takes: 'nobody throws sacks' },
    { id: 'yard-gate', kind: 'company-gate', at: 'yard-3', level: 2, foes: { baton: 4 }, after: 'a chair in the gate', takes: 'no guards come' },
  ],
  wanderers: [{ id: 'yard-walk', at: 'yard-4', level: 1, foes: { cleaver: 2 } }],
  head: { id: 'yard-head', name: 'A Head', level: 3, at: 'yard-5', entrance: 'He puts his cup down.', parts: ['one', 'two', 'three'], teaches: 'wait' },
  sides: ['test-shutter'], jobs: ['test-carry', 'test-chase'], trouble: { id: 'yard-theft', at: 'yard-1' },
  rooms: names('yard-room', 40),
  people: names('yard-person', 3).map((id) => ({ id, home: 'h', work: 'w', evening: 'e' })),
  climb: { id: 'yard-climb', at: 'yard-6', view: 'the river', prize: 'a hat', drop: 20 },
  ways: { up: [{ id: 'stair' }, { id: 'lift' }], down: [{ id: 'steps' }, { id: 'jump', saves: ['awning'] }] },
  finds: names('yard-find', 5),
  dressed: { streets: ['yard-lane'], of: ['yard-lane'] },
};
