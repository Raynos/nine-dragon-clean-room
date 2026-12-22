// The camps, the rare and the contracts of the place (src/zone/grounds.ts), as one part of the open zone.
import type { Mark, Mmo, Task } from '../../mmo/state';
import { Grounds } from '../grounds';
import type { Part } from '../open';

export default {
  id: 'camps',
  begin(o) {
    const own = { zone: null as string | null, marks: [] as readonly Mark[], tasks: [] as readonly Task[], note: (n: Parameters<Mmo['note']>[0]) => o.mmo.note(n) };
    const grounds = new Grounds(o.ground, o.fight, o.visit, o.haul, own, () => o.soon()); let marks = own.marks, tasks = own.tasks;
    return { tick(dt) { grounds.tick(dt); o.mmo.zone = own.zone; if (own.marks !== marks) o.marks((marks = own.marks)); if (own.tasks !== tasks) o.tasks((tasks = own.tasks)); }, end() { grounds.end(); } };
  },
} satisfies Part;
