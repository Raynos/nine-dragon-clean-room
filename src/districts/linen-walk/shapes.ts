import type { Shapes } from '../../zone/city/shapes';
import { buildWalk, StreetFrame } from '../../zone/rooms/street/build';
import { gallery, STOREY } from '../../zone/rooms/street/gallery';
import { clad } from '../../zone/rooms/street/walls';
import { hood, laundry, roof } from './eaves';
import { bridges, entry } from './landings';
import { orders } from './orders';
import { houses } from './rooms';
import { area, FIRST, kitchens, wings } from './site';
import { supper, whites } from './silk';
import { footings, frame } from './yard';

export const shapes: Shapes = ({ phone }) => {
  const street = new StreetFrame(phone);
  const sites = new Map(houses().map(q => [q.site.id, q]));
  street.local([0, 0, 0], 0, f => {
    footings(f);
    entry(f);
    bridges(f);
  });
  for (const plan of wings) {
    const g = gallery(plan), style = plan === kitchens ? supper : whites;
    street.local(plan.at, plan.turn, f => {
      buildWalk(f, g, style);
      frame(f, g);
      roof(f, g);
      if (plan === kitchens) hood(f, g);
      else laundry(f, g);
    });
    for (const q of g.sites) {
      const house = sites.get(q.id)!;
      street.house(house);
      street.local(q.foot, q.turn, f => {
        clad(f, house, q, style);
        orders(f, q, house.made.line.seed);
      });
    }
  }
  return street.finish(area, kitchens.rows.map((_r, level) => FIRST + level * STOREY));
};
