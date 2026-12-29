// One before the bread cart, one after it. The return trip follows the
// service walk and crosses the drying court through the open rear doors.
import type { Vec } from '../../core/hook';
import type { Goes, People, Stands } from '../../zone/people';
import { houses } from './rooms';
import { FIRST, STREET, starts, work } from './site';

const dyer: Partial<Stands> = {
  name: 'Ming, the presser', is: 'linen-press', voice: 'tiles', dry: true,
  dye: { coat: [.055, .21, .185], trim: [.71, .72, .57], legs: [.063, .061, .055] },
};
const runner: Partial<Stands> = {
  name: 'Ho, tray boy', is: 'linen-dishes', voice: 'bun', dry: true,
  dye: { coat: [.46, .33, .18], trim: [.11, .14, .077], legs: [.081, .062, .031] },
};
const porter: Partial<Stands> = {
  name: 'Sister Pui', is: 'linen-pui', voice: 'granny', dry: true,
  dye: { coat: [.099, .13, .121], trim: [.39, .29, .097], legs: [.04, .048, .041] },
};
const yau: Partial<Stands> = {
  name: 'Yau, tray runner', is: 'tray-yau', voice: 'porter', dry: true,
  dye: { coat: [.56, .074, .038], trim: [.87, .694, .24], legs: [.075, .067, .05] },
};
const same = (q: Vec, z: number): Vec => ({ ...q, z });
const crossing = (a: number, b: number, z: number): Vec[] => {
  const start = work[a]!, end = work[b]!;
  if (!start.back || !end.back || Math.abs(start.at.y - end.at.y) > .1) throw new Error('Closed service route at ' + z);
  return [start.door, start.at, start.back, same(start.back, z), same(end.back, z), end.back, end.at, end.door];
};
const load = crossing(0, 41, -193.4), tea = crossing(4, 45, -207.6);
const high = crossing(17, 60, -198.7), late = crossing(33, 73, -210.6);
function run(id: string, who: Partial<Stands>, hours: [number, number], along: Vec[], carries: Goes['carries']): Goes {
  return { ...who, id, hours, along, carries, pace: .94,
    stops: [
      { at: 0, secs: 9, does: 'sell', facing: -Math.PI / 2 },
      { at: 3, secs: 3, does: 'watch', facing: Math.PI },
      { at: along.length - 1, secs: 17, does: 'wave', facing: Math.PI / 2 },
    ] };
}

const linen = work[40]!.door, supper = work[1]!.door;
const trayStair = [
  { x: 130.58, y: STREET + .03, z: starts[1] + 7.7 },
  { x: 130.58, y: FIRST + .03, z: starts[1] + 1.19 },
  { x: 130.58, y: FIRST + .03, z: starts[1] },
  { x: 124.89, y: FIRST + .03, z: starts[1] },
  supper,
];
export const people: People = {
  stands: [
    { ...yau, id: 'yau-recess', at: { x: 125.56, y: FIRST + .03, z: -182.61 }, facing: -Math.PI / 2,
      role: 'sitter', seat: .498, does: 'cup', hours: [13, 17] },
    ...houses().flatMap(q => q.people),
    { ...dyer, id: 'linen-rinses', does: 'wash', hours: [5, 8], at: same(linen, linen.z + 1.57), facing: Math.PI / 2 },
    { ...runner, id: 'linen-drinks', does: 'cup', hours: [14, 16], at: same(supper, supper.z + 1.74), facing: -Math.PI / 2 },
    { ...porter, id: 'linen-pays', does: 'tells', hours: [16, 20], at: same(linen, linen.z + 1.5), facing: Math.PI / 2 },
  ],
  rounds: [
    { ...yau, id: 'yau-trays', hours: [5, 13], along: trayStair, carries: 'crate', pace: .98,
      stops: [{ at: 0, secs: 10, does: 'behind' }, { at: 4, secs: 16, does: 'fold', facing: -Math.PI / 2 }] },
    run('yau-home', yau, [17, 23], load, 'parcel'),
    run('linen-wets', dyer, [8, 14], load, 'carry'),
    run('linen-folds', dyer, [15, 19], high, 'parcel'),
    run('linen-serves', runner, [6, 14], tea, 'crate'),
    run('linen-closes', runner, [16, 22], load, 'parcel'),
    run('linen-counts', porter, [20, 1], late, 'carry'),
    run('linen-opens', porter, [1, 6], tea, 'parcel'),
  ],
};
