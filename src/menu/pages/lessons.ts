// What the bosses have taught him (story/lessons.json). What he has not learned is counted, and never named.
import list from '../../../story/lessons.json';
import type { Page, Row } from '../data';
import type { Known } from '../../zone/when';

export const lessons = (known: Known): Page => ({
  id: 'lessons', title: 'Lessons', han: '所學',
  rows: () => {
    const has = list.filter((l) => known.done(l.after)), left = list.length - has.length;
    return [
      ...has.map((l): Row => ({ go: l.name, note: l.from, open: () => ({ id: 'lesson', title: l.name, rows: () => [{ head: 'How' }, { text: l.how }, { head: 'Why' }, { text: l.why }, { text: `${l.from} taught you.`, quiet: true }] }) })),
      { text: left === 0 ? 'You know all twelve.' : has.length ? `${left} more to learn.` : 'You have learned nothing yet. The great fighters of the city each teach one thing.', quiet: true },
    ];
  },
});
