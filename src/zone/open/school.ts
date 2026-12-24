// What the heads of the districts taught him, he can do in the streets too: the finishers of story/forms.json, from the moment the head is beaten.
import { sets } from '../../moves/lent';
import { Moves } from '../../moves/moves';
import { schoolOf } from '../../moves/school';
import type { Part } from '../open';

export default {
  id: 'school',
  begin(o) { const all: (() => void)[] = []; sets(o.fight, () => { const s = schoolOf(o.visit, () => o.calm); all.push(s.ends); return new Moves(o.fight, s); }); return all.length ? { end: all[0]! } : undefined; },
} satisfies Part;
