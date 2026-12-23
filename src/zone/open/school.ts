// What the heads of the districts taught him, he can do in the streets too: the finishers of story/forms.json, from the moment the head is beaten.
import { Moves } from '../../moves/moves';
import { schoolOf } from '../../moves/school';
import type { Part } from '../open';

export default {
  id: 'school',
  begin(o) { if (o.fight.moves) return; const s = schoolOf(o.visit, () => o.calm); o.fight.moves = new Moves(o.fight, s); return { end: s.ends }; },
} satisfies Part;
