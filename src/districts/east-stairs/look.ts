// What the public stair from the bird market up to the ring road looks like: shapes.ts, the homes beside its flights, and on every landing what people have there.
import type { Solid } from '../../core/place';
import { LANDING, openLanding } from '../../look/catalogue/landing';
import { Green } from '../../look/green/green';
import { streetThings } from '../../look/street/look';
import { behind } from '../../look/towers/behind';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { block, PLAN, THINGS } from './plan';
import towers from './towers.bin?url';
import list from './towers.json';
import { LEVELS, on } from './where';
import { zone } from './zone';

/** the city's hour (src/zone/city/open.ts) */ const CLOCK = 18.64;
export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints, ground, ...drawn }, landing, homes] = await Promise.all([shapesOf(card.id, { phone }), openLanding(), behind(towers, list as unknown as Parameters<typeof behind<'awake' | 'asleep'>>[1], { awake: [.75, 1], asleep: [.12, .5] }, CLOCK, 1.6)]), g = new Green(), stood: Solid[] = [];
  for (const [name, level, a, b, turn, up] of THINGS) { const [x, z] = on(level, a, b); g.at([x, LEVELS[level] + (up ?? .01), z], turn, () => landing.put(g, name)); if (up === undefined) stood.push(block(LANDING[name].size, level, a, b, turn)); }
  return { ...drawn, things: [...streetThings(PLAN, prints), landing.mesh(g), ...homes], zone, ground: { solids: [...ground.solids, ...stood] } };
};
