// Tsang goes from the slates to the school copybooks through the air
// balcony in daylight. Chiu brings the lamp glasses back after the bell.
import type { Goes, People, Stands } from '../../zone/people';
import { PORTER } from '../../zone/neighbourhood/the-well/workers';
import { work, local, plan } from './site';

const heading = plan.turn * Math.PI / 180;
const teacher: Partial<Stands> = { name: 'Madam Tsang', voice: 'granny', is: 'bell-teacher', dry: true,
  dye: { coat: [.059, .16, .19], trim: [.58, .34, .096], legs: [.043, .053, .063] } };
const keeper: Partial<Stands> = { name: 'Chiu', voice: 'bun', is: 'bell-keeper', dry: true,
  dye: { coat: [.44, .235, .054], trim: [.23, .18, .13], legs: [.052, .079, .064] } };
const through = (a: number, b: number) => {
  const p = work[a]!, q = work[b]!;
  return [p.door, p.at, p.back!, q.back!, q.at, q.door];
};
const trip = (id: string, who: Partial<Stands>, hours: [number, number], a: number, b: number, carries: Goes['carries']): Goes => ({
  ...who, id, hours, pace: .91, carries, along: through(a, b),
  stops: [{ at: 1, secs: 11, does: 'tells', facing: heading + Math.PI / 2 },
    { at: 2, secs: 6, does: 'watch', facing: heading + Math.PI },
    { at: 4, secs: 14, does: 'wave', facing: heading }],
});
export const people: People = {
  stands: [
    { ...teacher, id: 'bell-break', hours: [12, 15], at: local(5.42, 3.45, .7), does: 'cup', facing: heading },
    { ...keeper, id: 'bell-opens', hours: [5, 7], at: local(-5.36, .05, .69), does: 'wash', facing: heading + Math.PI },
  ],
  rounds: [
    { ...PORTER, id: 'collect-satchels', hours: [6, 11], pace: .86, carries: 'parcel',
      along: [-6.21, -4.39, -2.9, -2.21].map(x => local(x, 3.45, .82)),
      stops: [{ at: 0, secs: 8, does: 'strap', facing: heading }, { at: 3, secs: 17, does: 'hears', facing: heading + Math.PI }] },
    trip('bell-copies', teacher, [7, 12], 9, 7, 'parcel'),
    trip('bell-practice', teacher, [15, 18], 2, 0, 'carry'),
    trip('bell-oil', keeper, [7, 10], 3, 1, 'crate'),
    trip('bell-closes', keeper, [17, 22], 8, 5, 'parcel'),
  ],
};
