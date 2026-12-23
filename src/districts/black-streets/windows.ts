// Forty doors, and beside each a window with a lamp behind it that still has oil. The names are the doors' numbers and are in the save.
import type { Windows } from '../../life/windows';
import { FRONTS, before, windows as panes } from './where';

export const windows: Windows = {
  word: 'Light the lamp', last: { show: 'other bank', name: 'Forty windows', text: 'Forty of forty. Across the river, somebody answers.' },
  all: FRONTS.flatMap((f) => f.doors.map((d) => { const [x, y, z] = before(f, panes(d)[0]!.x, 0.55, 0.05); return { id: `door-${d.n}`, at: { x, y, z }, show: `window ${d.n}` }; })),
};
