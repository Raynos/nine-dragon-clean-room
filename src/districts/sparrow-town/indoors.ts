// The rooms of Sparrow Town's first street one can go into (src/zone/rooms/kinds.ts): behind the home nearest to the arrival. Whoever
// lives here is on the steel, washes it off, or waits for somebody who is. (Four more: two on the bird market over this street, ../bird-market, and two on ../swallow-walk.)
import { roomsOf } from '../../zone/rooms/kinds';
import { doorOf } from './doors';
import { PLAN } from './plan';

const BULB = [1, .7, .4] as const;

export const indoors = roomsOf([
  { shut: true, kind: 'baths', id: 'red-water', name: 'Red water', only: 'The steel comes off in the tub, and by noon the water is red with rust.', door: doorOf(PLAN, 'home 1 b'), who: 'Auntie Chu', voice: 'bun', says: ['“That is no blood. That is the north beam.”', '“Boots off. I know what you walk on.”'], cloth: [.34, .09, .05], light: BULB, find: 'In the drain: eleven rivets and somebody\'s wages, washed very clean.', taste: 'trade', finish: 1, mirror: true },
]);
