import { service } from '../neighbourhood/kitchen-line/service';
import { bankside } from '../neighbourhood/kitchen-line/banks';
import { nearby } from '../neighbourhood/nearby';
import type { Part } from '../open';

export default {
  id: 'empty-stop', places: ['city'],
  begin(o) {
    if (o.inside) return;
    const cord=service(o), streets=nearby(o,bankside);
    return {
      tick(dt) { cord.tick?.(dt); streets.tick?.(dt); },
      early:streets.early, draw:streets.draw,
      end() { cord.end?.(); streets.end?.(); },
    };
  },
} satisfies Part;
