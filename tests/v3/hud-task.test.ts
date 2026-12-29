import { expect, it } from 'vitest';
import { nextTask, routeLabel } from '../../src/mmo/hud/compass';
import { Mmo, type Quest, type Task } from '../../src/mmo/state';

const here = { x: 0, y: 250, z: 0 }, gate = { x: 0, y: 250, z: -50 };
const main: Quest = {
  id: 'm1', name: 'One Hand', at: gate, kind: 'main', state: 'running',
  lines: [{ text: 'Find the gate', done: true }, { text: 'Get into the cable car' }, { text: 'Make her use both hands', why: true }],
};
const board: Task = { id: 'board', name: 'Look for work', at: here, kind: 'contract', lines: [{ text: 'Find a job' }] };
const job: Task = { id: 'runners', name: 'Runners', at: gate, kind: 'contract', lines: [{ text: 'Stop them', have: 1, of: 3 }, { text: 'Level 9', above: true }] };

it('keeps one unfinished action, never a board or an untracked contract', () => {
  const m = new Mmo();
  m.tasks = [board, job];
  expect(nextTask(m)).toBeNull();
  m.log('story', [main]);
  expect(nextTask(m)).toMatchObject({ id: 'm1', lines: [{ text: 'Get into the cable car' }] });
  m.job = job.id;
  expect(nextTask(m)).toMatchObject({ id: job.id, lines: job.lines });
  m.leads = true;
  expect(nextTask(m)?.id).toBe('m1');
  expect(m.job).toBe(job.id);
  m.leads = false;
  expect(nextTask(m)?.id).toBe(job.id);
  expect(main.lines).toHaveLength(3);
});

it('shows the chosen story and directs a finished job back to its owner', () => {
  const m = new Mmo();
  m.log('story', [main, { id: 'tea', kind: 'side', state: 'ready', name: 'The cups', from: 'Auntie Seven', lines: [{ text: 'Bring the cups', done: true }] }]);
  m.tasks = [board, job];
  m.followed = 'tea';
  expect(nextTask(m)).toMatchObject({ id: 'tea', lines: [{ text: 'Go back to Auntie Seven' }] });
});

it('keeps the count for an event in progress without changing tracking', () => {
  const m = new Mmo();
  m.log('story', [main]);
  const cart: Task = { id: 'cart', name: 'Everything on the Cart', kind: 'event', lines: [{ text: 'Pull him off' }, { text: 'Still on the cart', have: 4, of: 6 }] };
  m.tasks = [cart];
  expect(nextTask(m)).toMatchObject({ id: 'cart', lines: cart.lines });
  m.tasks = [];
  expect(nextTask(m)?.id).toBe('m1');
  expect(m.followed).toBeNull();
});

it('uses the measured road and tells above from below independently of colour', () => {
  const m = new Mmo();
  expect(routeLabel(m, here, gate, false)).toEqual({ metres: '50 m', via: '' });
  const goal = { x: 3, y: 232, z: 1 };
  m.roads = [{ goal, at: gate, long: 84, says: 'Go out first' }];
  expect(routeLabel(m, here, goal, false)).toEqual({ metres: '80 m on foot · ↓ Below', via: 'Go out first' });
  expect(routeLabel(m, here, goal, true)).toEqual({ metres: '', via: '' });
  expect(routeLabel(m, goal, here, false).metres).toBe('18 m · ↑ Above');
  expect(routeLabel(m, here, null, false)).toEqual({ metres: '', via: '' });
});

it('keeps the last travel distance together when the note wraps on a phone', () => {
  const m = new Mmo(), goal = { x: 3, y: 232, z: 1 };
  m.roads = [{ goal, at:gate, long:840, says:'Quicker: travel stop, 20 m' }];
  expect(routeLabel(m,here,goal,false).via).toBe('Quicker: travel stop, 20\u00a0m');
  m.roads = [{ goal, at:gate, long:840, says:'Meet 2 makers at the gate' }];
  expect(routeLabel(m,here,goal,false).via).toBe('Meet 2 makers at the gate');
});
