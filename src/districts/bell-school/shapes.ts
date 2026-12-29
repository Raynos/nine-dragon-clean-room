import type { Shapes } from '../../zone/city/shapes';
import { buildWalk, StreetFrame } from '../../zone/rooms/street/build';
import { gallery, STOREY } from '../../zone/rooms/street/gallery';
import { crossway } from '../../zone/rooms/street/span';
import { clad } from '../../zone/rooms/street/walls';
import { style } from './ink';
import { desks } from './desks';
import { fronts } from './hoods';
import { truss } from './truss';
import { houses } from './rooms';
import { area, floor, gates, plan, rooms } from './site';

export const shapes: Shapes = ({ phone }) => {
  const street = new StreetFrame(phone), g = gallery(plan);
  street.local(plan.at, plan.turn, f => {
    buildWalk(f, g, style);
    truss(f);
    for (const { ends, level } of gates) crossway(f, { start: plan.walk, ends, bottom: 0,
      rise: STOREY * level, run: level * 6.2, steps: level * 20 }, style);
  });
  for (const [i, house] of houses().entries()) {
    const q = rooms[i]!;
    street.house(house);
    street.local(q.foot, q.turn, f => {
      clad(f, house, q, style);
      desks(f, i);
      fronts(f, i);
    });
  }
  return street.finish(area, [floor, floor + STOREY]);
};
