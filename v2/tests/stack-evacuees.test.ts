import { expect, it } from 'vitest';
import { evacuees } from '../src/chapter/evacuees';
import { ESCAPE } from '../src/places/stack/escape';
import { walk } from './chapter/walk';

it('keeps the departing families and Ma on real navigable ground all the way to shelter', async () => {
  const { nav } = await walk('Evacuation paths');
  const failures: string[] = [];
  for (const pursue of [true, false]) {
    const previous = new Map<string, { x: number; y: number; z: number }>();
    for (let frame = 0; frame < 42 * 10; frame++) {
      const group = evacuees(pursue, frame / 10, 1, ESCAPE.passengers);
      for (const [i, actor] of group.entries()) {
        const { pos: p, person: { id } } = actor;
        const last = previous.get(id);
        if (!nav.nearest(p, 0.411) || last && !nav.lineClear(last, p)) {
          failures.push(id + ' at ' + [p.x, p.y, p.z].map(n => n.toFixed(2)).join(','));
        }
        for (let j = 0; j < i; j++) {
          const q = group[j].pos;
          if (Math.hypot(p.x - q.x, p.z - q.z) < 0.63) failures.push(id + ' overlaps ' + group[j].person.id + ' at ' + frame);
        }
        previous.set(id, p);
      }
    }
    expect(previous.size).toBe(pursue ? 1 : 12);
  }
  expect(failures.length, failures.slice(0, 20).join('\n')).toBe(0);
  for (const p of evacuees(false, 80, 5, ESCAPE.stops[4].at)) expect(nav.nearest(p.pos, 0.39)).toBeTruthy();
}, 20000);
