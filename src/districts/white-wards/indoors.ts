// The rooms of the White Wards one can go into (src/zone/rooms/kinds.ts): behind fronts of its two turns that were a shop window, a shutter and shut doors before (front.ts, `room`).
import { DOOR } from '../../look/parts/parts';
import { roomsOf, type Line } from '../../zone/rooms/kinds';
import { mouth } from './front';
import { RAD, on, toCity, turnOf } from './where';

/** the door of a bay stands where the front leaves a hole for it, on the level before the steps */
const [LEFT] = mouth({ kind: 'room' })!, door = (bay: number): Line['door'] => { const { x, y, z } = toCity(on(bay, LEFT + DOOR.wide / 2, 0.03, 0.01)); return { at: [x, y, z], out: turnOf(bay) * RAD }; };
const COLD = [0.86, 0.95, 1] as const, HOME = [1, 0.72, 0.42] as const;

export const indoors = roomsOf([
  { shut: true, kind: 'noodles', id: 'no-chewing', name: 'No chewing', only: 'The noodles are cut as short as rice, for whoever comes from the tooth puller.', door: door(0), who: 'Auntie Goh', voice: 'bun', says: ['“Left side or right side? Then drink on the other.”', '“He pulls them, I soften the blow. We share a wall and the customers.”'], cloth: [0.46, 0.4, 0.2], light: HOME, taste: 'neat', find: 'Under the crate: a purse of false teeth, and the coins that were to pay for them.' },
  { shut: true, kind: 'gym', id: 'left-then-right', name: 'Left, then right', only: 'Nobody fights here. They learn to walk on a foot that was somebody else’s.', door: door(-3), who: 'Coach Tung', voice: 'porter', says: ['“Hit the bag. If the arm comes off, we know which screw it was.”', '“A new foot takes a month. The old limp takes a year.”'], cloth: [0.12, 0.34, 0.3], light: COLD, taste: 'neat', find: 'In the bucket: a hand in a sock, and coins in the hand.' },
  { shut: true, kind: 'store', id: 'low-numbers', name: 'Low numbers', only: 'What is sold here is a better place in the queue.', door: door(-5), who: 'Early Kwong', voice: 'tiles', says: ['“Number nine, hardly waited with. You won’t see nine again today.”', '“I never jump the queue. I sell the ladder.”'], cloth: [0.1, 0.12, 0.3], light: HOME, taste: 'neat', find: 'Under the scales: number one, in a frame, and the day’s takings behind it.', mirror: true },
  { shut: true, kind: 'tailor', id: 'same-coat', name: 'The same coat', only: 'Every doctor of the ward wears a coat from here, and so do some who are no doctors.', door: door(-6), who: 'Auntie Pui', voice: 'granny', says: ['“White thread on white cloth. My eyes went first, my prices after.”', '“With pockets, you are a doctor. Without, you wash the floor.”'], cloth: [0.5, 0.5, 0.44], light: COLD, taste: 'trade', finish: 0, find: 'In the lining of a coat nobody came back for: a month’s wages.' },
  { shut: true, kind: 'shrine', id: 'called-once', name: 'Called once', only: 'Whoever was called and did not come has a number on this wall, and one stick a day.', door: door(11), who: 'Uncle Man', voice: 'shop', says: ['“Two hundred and four. Went out for a bun in spring.”', '“If you see one of them, say the number. They always look up.”'], cloth: [0.34, 0.06, 0.12], light: HOME, taste: 'trade', find: 'In the ash: a ticket that is still good, wrapped round some coins.', mirror: true },
]);
