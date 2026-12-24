// Forty doors, and beside each a window with a lamp behind it that still has oil. The names are the doors' numbers and are in the save.
import type { Windows } from '../../life/windows';
import { FRONTS, before, opened, windows as panes } from './where';

export const windows: Windows = {
  word: 'Light the lamp', last: { show: 'other bank', name: 'Forty windows', text: 'Forty of forty. Across the river, somebody answers.' },
  all: FRONTS.flatMap((f) => f.doors.map((d) => { /* (beside an open door he stands a step further on, or its lamp takes the key that opens the room) */ const [x, y, z] = before(f, opened(d.n) ? d.x + d.side * 1.85 : /* (its window is in the corner beside 23) */ d.n === 22 ? d.x - d.side * 0.3 : panes(d)[0]!.x, 0.55, 0.05); return { id: `door-${d.n}`, at: { x, y, z }, show: `window ${d.n}` }; })),
};
