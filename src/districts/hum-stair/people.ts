// Who is on the way down to Hum Street: two on the ring road's benches, one at the railing, and on the stair those who live beside it. The most important first; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { People } from '../../zone/people';
import { HAND } from '../station-road/along';
import { BENCHES, LOW, on } from './plan';

const SEAT = .46, road = (along: number, across: number, up = .02): Vec => { const [x, y, z] = on(along, across, up).at; return { x, y, z }; }, turn = (along: number): number => on(along, 0).turn * Math.PI / 180, at = (x: number, y: number, z: number): Vec => ({ x, y: y + .02, z });
const [A, B] = BENCHES;
export const people: People = {
  stands: [
    { id: 'stair-middle', at: at(67.6, 230.65, -103.2), facing: -1.5, does: 'rail', role: 'watcher' }, { id: 'stair-foot', at: at(67.9, LOW, -98.4), facing: 0.9, does: 'fan', role: 'watcher', voice: 'granny', dry: true },
    { id: 'bench-1', at: road(A.along + .3, A.across - .08, HAND), facing: turn(A.along), does: 'cup', role: 'sitter', seat: SEAT }, { id: 'looks-out', at: road(18.4, -3.25), facing: turn(18.4), does: 'rail', role: 'watcher' },
    { id: 'bench-2', at: road(B.along - .3, B.across - .08, HAND), facing: turn(B.along), does: 'phone', role: 'sitter', seat: SEAT },
  ],
  rounds: [{ id: 'road-to-stair', along: [road(5, .8), road(12, -.4), road(20, .6), road(27, .2), road(32, -1), road(27, 1.4), road(20, 1.7), road(12, 1.4)], pace: .95, stops: [{ at: 0, secs: 7 }, { at: 4, secs: 9, does: 'pockets' }] }],
};
