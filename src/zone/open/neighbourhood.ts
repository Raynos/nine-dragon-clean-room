import type { Part } from '../open';
import { lanes, type Lane } from '../neighbourhood/lanes';

const streets = Object.values(import.meta.glob<{ default: Lane }>('../neighbourhood/*/orders.ts', { eager: true })).map((m) => m.default);

export default {
  id: 'neighbourhood', places: ['city'],
  begin(o) {
    if (!o.inside && streets.length) return lanes(o, streets);
  },
} satisfies Part;
