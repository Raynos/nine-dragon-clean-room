// Nobody falls off the yard by a jump: over its rims stands an unseen edge that holds him on foot, and him alone, as on Engine Row.
import type { Solid } from '../../core/place';
import { over } from '../engine-row/edge';
import { BOX, RIM, YARD } from './where';

const TOP = YARD + 16;
export const guards = (): Solid[] => [
  // (the west rim is one line from the yard up along the stair and past the signal box)
  over([RIM.west, RIM.north - .2], [RIM.west, RIM.south + .2], YARD + 1.1, 1, TOP), over([RIM.east, RIM.north - .2], [RIM.east, RIM.south + .2], YARD + 2.4, -1, TOP),
  over([RIM.west, RIM.north], [RIM.east, RIM.north], YARD + 2.4, -1, TOP), over([RIM.west, RIM.south + .1], [RIM.east, RIM.south + .1], YARD + 2.4, 1, TOP),
  // and round the box itself, over its sills: out of its windows it is four metres down to the yard
  over([BOX.east, BOX.north], [BOX.east, BOX.south], BOX.floor + BOX.sill, -1, BOX.floor + 5),
];
