// The rooms of the bird market one can go into (src/zone/rooms/kinds.ts): behind two doors of the arcade, where the steel gangs from the street below spend their break.
import { roomsOf } from '../../zone/rooms/kinds';
import { doorOf } from '../sparrow-town/doors';
import { QUARTER } from './plan';

const BULB = [1, .7, .4] as const;

export const indoors = roomsOf([
  { shut: true, kind: 'teahouse', id: 'five-minutes', name: 'Five minutes', only: 'The tea is cold on purpose: the break up here is five minutes long.', door: doorOf(QUARTER.plan, 'arcade door 3'), who: 'Auntie Kiu', voice: 'granny', says: ['“Hot tea is for people who own their time.”', '“Four minutes gone. You talked for three of them.”'], cloth: [.3, .1, .03], light: BULB, find: 'Behind the pot: a whistle. Whoever hid it had a very long break.', taste: 'trade', finish: 2 },
  { shut: true, kind: 'radio', id: 'sounds-wrong', name: 'It sounds wrong', only: 'She finds a bad valve as they find a bad rivet on the steel: she taps it and listens.', door: doorOf(QUARTER.plan, 'arcade door 5'), who: 'Tap Yin', voice: 'bun', says: ['“Third valve. No, don’t look at it. Listen to it.”', '“Good steel rings. A good set keeps its mouth shut.”'], cloth: [.05, .19, .16], light: BULB, find: 'In a set that has never played: a rivet that rings, wrapped in a pay slip.', taste: 'poor', finish: 1, mirror: true },
]);
