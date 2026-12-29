import type { Act, Turn, Work } from '../work';
import { EMPTY } from './supper';

export const LIDS = 'job/kitchen-line/lids', WINDOWS = 'job/kitchen-line/window';
export const sizes = ['broad', 'narrow', 'deep'] as const;
export const dents = ['a long crease', 'two little teeth', 'a thumbprint'] as const;
export const seats = [
  { at: 'yard', stop: 'the first steamers by the gate', line: 'A wide mouth. A straight line of white across it.', fit: 0 },
  { at: 'pot', stop: 'the stove under the pier', line: 'A deep pot. One round puff by the handle.', fit: 2 },
  { at: 'strip', stop: 'the west face of the pier', line: 'A narrow pot. Two thin jets, side by side.', fit: 1 },
] as const;

function match(i: number): Turn {
  const { at, stop, line, fit } = seats[i]!;
  return {
    at, word: 'Fit a lid over the steam', hint: 'At ' + stop + '. ' + line +
      (i===1 ? ' Slip behind the yard counter to stay clear of the patrol.' : ''),
    acts: dents.map((dent, k): Act => ({
      label: 'Try ' + dent,
      ...(k === fit ? { next: 'steam-' + i, load: sizes[k], reply: 'The skirt fits. Hold it until the steam draws in.' }
        : { tryAgain: k === 1 ? 'The rim slips right in. Find a bigger lid.' : k === 0 ? 'It rests on both handles. Too wide.' : 'It catches the ladle. This one needs a deeper pot.' }),
    })),
  };
}

function catchSteam(i: number): Turn {
  const { at, stop, fit } = seats[i]!, next = seats[i + 1];
  return { at, word: 'Lower the ' + sizes[fit] + ' lid', direct: true,
    hint: 'At ' + stop + '. Hold over the escaping steam. Set it down as the plume draws back.',
    tool: { kind: 'bell', stops: ['steam rising', 'hiss', 'steam draws in', 'hiss'], aim: 2, pace: .66 + .17 * i, do: 'Seat it' },
    acts: [next ? { label: 'Fit', next: 'match-' + (i + 1), load: 'rack',
      reply: 'Quiet. Next, ' + next.stop + '.' + (i===0 ? ' Go behind the counter. The patrol watches the stools.' : '') } :
      { label: 'Fit', choice: 'three', reply: 'Shun turns the water down. “Now I can hear the train again.” Find the next meal slip in the yard.' }],
  };
}

export const lids: Work = {
  id: LIDS, name: 'Where the Steam Gets Out', kind: 'job', first: 'borrow', requires: EMPTY,
  turns: {
    borrow: { at: 'lids', word: 'Three dented lids',
      hint: 'Three lids hang beside a damp rag. Shun’s note reads “The porter sat on them. So did I. They’ll only fit their own pots now.”',
      acts: [{ label: 'Take the three lids', next: 'match-0', load: 'rack', who: 'shun',
        reply: 'One long crease, two teeth, one thumbprint. Follow the shape of the steam at the last counter before the gate.' }] },
    ...Object.fromEntries(seats.flatMap((_, i) => [['match-' + i, match(i)], ['steam-' + i, catchSteam(i)]])),
  },
};

// Each slip keeps its original kitchen, order and actual window through a reload.
// The window waits for a signal on the roof. No chapter can spend the stop for him.
export const meals = [
  { at: 'yard', name: 'congee', mark: 'one long bar', wants: 'No teeth yet. Something the little one can drink.', window: 4 },
  { at: 'pot', name: 'ginger broth', mark: 'two rings', wants: 'The driver has lost her voice. Something hot for her throat.', window: 7 },
  { at: 'strip', name: 'steamed rice', mark: 'three dots', wants: 'Two porters are sharing the last fish. Something to soak up the sauce.', window: 9 },
] as const;
export const mealFor = (occurrence: number) => meals[(occurrence - 1) % meals.length]!;
const names = ['Congee', 'Ginger broth', 'Steamed rice'];

function repeat(make: (meal: typeof meals[number], i: number) => Turn): Turn {
  return { ...make(meals[0], 0), later: meals.slice(1).map((meal, index) => make(meal, index + 1)) };
}

export const windows: Work = {
  id: WINDOWS, name: 'Hot to the Last Window', kind: 'job', requires: LIDS, again: 480, first: 'ticket',
  turns: {
    ticket: repeat((m, i) => ({ at: 'lids', word: 'Next train · ' + m.mark,
      hint: 'A slip for the window with ' + m.mark + '. “' + m.wants + '”',
      acts: [{ label: 'Take the slip', next: 'pack', load: 'order-' + i,
        reply: 'Go to ' + seats[i]!.stop + '. ' + m.wants }] })),
    pack: repeat((m, i) => ({ at: m.at, word: 'Choose a hot bowl',
      hint: 'At ' + seats[i]!.stop + '. “' + m.wants + '”',
      acts: names.map((label, k): Act => k === i
        ? { label, next: 'seal', load: m.name }
        : { label, tryAgain: 'The cook slides it back. “Read the order again. ' + m.wants + '”' }) })),
    seal: repeat((m, i) => ({ at: m.at, word: 'Wrap the ' + m.name, direct: true, hold: .68,
      hint: 'Cover the bowl at ' + seats[i]!.stop + '.',
      acts: [{ label: 'Wrap', next: 'call', reply: 'Follow the steam up the two irons by the gate. Take the short brass cord east of the lift.' }] })),
    call: repeat(m => ({ at: 'cord', word: 'Call the window with ' + m.mark,
      hint: 'On the roof, face the tracks. Find the short cord left of the round lift. Your window carries ' + m.mark + '.',
      acts: [{ label: 'Flag down the train', next: 'pass', reply: 'Hold the cord when your window opens. Late bowls go under the station clock.' },
        { label: 'Arrange a platform delivery', next: 'late' }] })),
    pass: repeat(m => ({ at: 'cord', manual: true, word: 'Pass the ' + m.name,
      hint: 'At the brass cord by the roof lift. Hold when the window with ' + m.mark + ' opens. The platform takes late bowls.',
      acts: [{ label: 'Pass', choice: 'window', reply: 'An empty bowl comes down still warm. They leave the lid for the next train.' },
        { label: 'Take it to the platform', next: 'late', reply: 'The window is shut. The porter waits under the station clock.' }] })),
    late: repeat(m => ({ at: 'clock', word: 'Hand over the ' + m.name, direct: true, hold: .6,
      hint: 'Take the covered bowl to the porter west of the tables, under the station clock at street level.',
      acts: [{ label: 'Hand over', choice: 'platform', reply: 'He slips it inside his coat. “Still hot. I’ll take it the rest of the way.”' }] })),
  },
};
