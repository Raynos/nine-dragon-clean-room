import { introduce } from '../neighbourhood/new-tower/counter';
import type { Part } from '../open';

// The book follows him round the whole ring. Only the loaded bench,
// gallery and sorting room borrow these offers, one visit at a time.
export default {
  id: 'hinge', places: ['city'],
  begin(o) {
    if (o.inside || !o.visit) return;
    return { end: introduce(o) };
  },
} satisfies Part;
