// Red Door's look for the city (src/zone/city/district.ts): fetched when he is within 90 m of it. What is drawn and what is solid is in shapes.ts.
import { byHand } from '../../look/street/by-hand';
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { fallen } from './fallen';
import { lies, MORE, planNow } from './shapes';
import { zoneNow } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const down = lies(), plan = planNow(), { prints, ...drawn } = await shapesOf(card.id, { phone });
  const things = [...streetThings(plan, prints), ...(typeof document === 'undefined' ? [] : [...MORE.map((more) => more.id), ...(down ? [] : ['red-door-side'])].map((id) => byHand(id)))];
  // (`end`, so that it is made anew for whoever comes back from mission 6)
  return { ...drawn, things, zone: zoneNow(), ...(down && { begin: fallen().begin }), end() {} };
};
