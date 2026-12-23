// Red Door's look for the city (src/zone/city/district.ts): fetched when he is within 90 m of it. What is drawn and what is solid is in shapes.ts.
import { lines } from '../../look/light/lines';
import { byHand } from '../../look/street/by-hand';
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { HUNG, RedDoor } from './doorway';
import { fallen } from './fallen';
import { lies, MORE, planNow, setsNow } from './shapes';
import { zoneNow } from './zone';

export const load = async ({ phone, done }: Asked = { phone: false }): Promise<Looks> => {
  const down = lies(), plan = planNow(), { prints, ...drawn } = await shapesOf(card.id, { phone });
  const things = [...streetThings(plan, prints), ...(typeof document === 'undefined' ? [] : [...MORE.map((more) => more.id), ...setsNow(down)].map((id) => byHand(id)))];
  // the lanterns over the way, the lamps at the rail and those of the steps draw their lines in the damp slabs, amber and red: the white ones would lay a sheet of tin there
  const damp = lines((drawn.lamps ?? []).filter((l) => l.kind === 'lamp' && l.colour[2] < .45 && l.power >= 13 && l.power <= 22).sort((a, b) => a.colour[1] - b.colour[1] || b.power - a.power).slice(0, phone ? 8 : 16).map((l) => ({ ...l, power: l.power * .8, wide: .14 })));
  // (`end`, so that it is made anew for whoever comes back from mission 6)
  const door = down ? null : new RedDoor(!!done?.(HUNG));
  return { ...drawn, look: { ...drawn.look, damp, ...(door && { movers: door.movers }) }, things, zone: zoneNow(), ...(door ? { begin: (game) => door.begin(game), shows: (name, how) => door.shows(name, how) } : { begin: fallen().begin }), end() {} };
};
