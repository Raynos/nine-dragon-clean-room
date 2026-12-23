// The camps, the rare and the contracts of the place (src/zone/grounds.ts), as one part of the open zone.
import type { Mark, Mmo, Task } from '../../mmo/state';
import type { Page } from '../../menu/data';
import { Grounds } from '../grounds';
import type { Part } from '../open';

export default {
  id: 'camps',
  begin(o) {
    const own = { get area() { return o.mmo.area; }, zone: null as string | null, marks: [] as readonly Mark[], tasks: [] as readonly Task[], note: (n: Parameters<Mmo['note']>[0]) => o.mmo.note(n) };
    const grounds = new Grounds(o.ground, o.fight, o.visit, o.haul, own, () => o.soon()); let marks = own.marks, tasks = own.tasks, idle = false; const { board } = o.ground;
    const page = (shut: () => void): Page => ({ id: 'work', title: 'Work', back: shut, rows: () => [...grounds.choices().map(({ job, says }) => ({ act: job.name, note: `${job.text}. ${says}`, do: () => { grounds.take(job.id); shut(); } })), ...(grounds.none ? [{ text: grounds.none, quiet: true }] : []), { act: 'Not now', do: shut }] });
    return { tick(dt) { grounds.tick(dt); if (board && grounds.idle !== idle) { idle = grounds.idle; o.offers(idle ? [{ id: 'work', at: board, reach: 2.4, word: 'Look for work', press: () => o.menu(page) }] : []); } o.mmo.zone = own.zone; if (own.marks !== marks) o.marks((marks = own.marks)); if (own.tasks !== tasks) o.tasks((tasks = own.tasks)); }, end() { grounds.end(); } };
  },
} satisfies Part;
