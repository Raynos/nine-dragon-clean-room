// What the stairs under Red Door look like: shapes.ts, and the homes beside the flights.
import { streetThings } from '../../look/street/look';
import { behind } from '../../look/towers/behind';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { bells } from './bells';
import { card } from './card';
import { PLAN } from './shapes';
import towers from './towers.bin?url';
import list from './towers.json';
import { zone } from './zone';

/** the city's hour (src/zone/city/open.ts) */ const CLOCK = 18.64;
export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints, ground, ...drawn }, homes] = await Promise.all([shapesOf(card.id, { phone }), behind(towers, list as unknown as Parameters<typeof behind<'awake' | 'asleep'>>[1], { awake: [.75, 1], asleep: [.12, .5] }, CLOCK, 1.6)]);
  const seven = bells(); return { ...drawn, things: [...streetThings(PLAN, prints), ...homes, seven.group], zone, ground, draw: seven.draw, begin: seven.begin, end: seven.end };
};
