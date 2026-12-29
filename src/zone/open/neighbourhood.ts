import type { Part } from '../open';
import { lanes, type Lane } from '../neighbourhood/lanes';
import { nearby } from '../neighbourhood/nearby';

const streets = Object.values(import.meta.glob<{ default: Lane }>('../neighbourhood/*/orders.ts', { eager: true })).map((m) => m.default);

export default {
  id: 'neighbourhood', places: ['city'],
  begin(o) {
    if (o.inside || !streets.length) return;
    const book = lanes(o, streets), display = nearby(o, streets);
    return {
      tick(dt) { book.tick?.(dt); display.tick?.(dt); },
      early: display.early, draw: display.draw,
      end() { book.end?.(); display.end?.(); },
    };
  },
} satisfies Part;
