// A hero who has been about: so that every page of the menus has something on it.
import gearPart from '../../src/zone/parts/gear';
import personPart from '../../src/zone/parts/person';
import seenPart from '../../src/zone/parts/seen';
import { City, Visit } from '../../src/zone/visit';
import { story } from '../../src/zone/book';
import type { Shelf } from '../../src/zone/saves';

export function sample(shelf: Shelf): void {
  const v = new Visit(new City(shelf), shelf, '1'), gear = v.file.hero.get(gearPart);
  Object.assign(v.file.hero.get(personPart), { level: 4, xp: 120, coins: 310, played: 3 * 3600 + 1240 });
  gear.worn = { blade: { id: 1, base: 'rail-jian', grade: 1, level: 3 }, coat: { id: 2, base: 'post-coat', grade: 0, level: 2 } };
  gear.bag = [{ id: 3, base: 'carp-jian', grade: 2, level: 4 }, { id: 4, base: 'rail-jian', grade: 0, level: 1 }, { id: 5, base: 'step-boots', grade: 1, level: 3 }, { id: 6, base: 'braided-grip', grade: 2, level: 2 }];
  gear.parts = 7;
  gear.next = 7;
  v.file.mine.get(seenPart).scenes = ['c01', 'c02', 'c03'];
  // (whatever quests this build has: the first is on, and two missions are over, so he knows two lessons)
  v.quests.save.over.push({ id: 'm2', how: 'done' }, { id: 'm3', how: 'done' });
  for (const q of story().quests) if (v.quests.save.over.some((o) => o.id === q.id)) v.quests.save.past[q.id] = q.steps.map((s) => s.id);
  for (const q of story().quests.slice(0, 2)) v.quests.save.on[q.id] = q.steps[Math.min(1, q.steps.length - 1)].id, v.quests.save.past[q.id] = q.steps.slice(0, 1).map((s) => s.id);
  v.keep();
}
