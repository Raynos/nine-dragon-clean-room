import cityHours from '../../../story/city-hours.json';
// Points that both a stage and a street regular can name. All are in the joined city's metres.
import type { Vec } from '../../core/hook';
import { spot as arch } from '../../districts/black-streets/where';
import { by } from '../../districts/riverside/where';
import { on, toCity } from '../../districts/the-well/where';
import { spot, SHELF, HOIST } from '../../districts/west-market/where';
import { ROW } from '../../districts/hanging-village/where';
import { middle, STREET } from '../../districts/kite-roofs/where';
import { HALL } from '../../districts/porters-row/plan';
import { LEVELS, on as terrace } from '../../districts/rope-street/where';
import type { Visit } from '../visit';
import type { StreetEntry, StreetResult } from '../street-life';

export type PublicCause = 'on-the-cart' | 'one-tap' | 'last-boat-up' | 'lamp-line' | 'the-knot' | 'payday' | 'runaway' | 'blackout';
export type NewCause = Exclude<PublicCause, 'on-the-cart' | 'one-tap'>;
export interface Address { at: Vec; landmark: string; action: string }
export interface Incident {
  name: string; district: string; receives: string; level: number; after?: string;
  handle: string; task: string; result: Record<StreetResult, string>; repair: Record<'lost' | 'left', string>;
}
export const incidents: Record<PublicCause, Incident> = {
  'on-the-cart': {
    name: 'Everything on the Cart', district: 'west-market', receives: 'porters-row', level: 1, handle: 'long-step', task: 'Brace the far wheel',
    result: { won: 'The bed is back upstairs. Look for the lamp.', lost: 'The door is boarded. They chalked a number on it.', left: 'The cage is still swinging at the foot of the street.' },
    repair: { lost: 'Pry the boards off the doorway', left: 'Store the bed under cover' },
  },
  'one-tap': {
    name: 'One Tap', district: 'the-well', receives: 'tower-lift', level: 4, handle: 'tin-cup', task: 'Pass cans between the queues',
    result: { won: 'One red tap, one bench and two streets under one awning.', lost: 'They locked the tap. The water comes from two rings down.', left: 'They painted the line down the middle again.' },
    repair: { lost: 'Break the padlock', left: 'Set a second draw beside the chalk' },
  },
  'last-boat-up': {
    name: 'Last Boat Up', district: 'riverside', receives: 'coffin-row', level: 7, after: cityHours.burial, handle: 'reed', task: 'Mind the brake while the rope pays out',
    result: { won: 'Six hulls swing below Coffin Row. The third one sells noodles.', lost: 'The flood doors shut with the boats outside.', left: 'The winch jammed. There is a ladder to the hanging boat.' },
    repair: { lost: 'Recover the names from the baggage', left: 'Secure the hanging ladder' },
  },
  'lamp-line': {
    name: 'The Lamp Line', district: 'black-streets', receives: 'first-station', level: 10, after: cityHours.station, handle: 'wax', task: 'Shield the last light with the tin lid',
    result: { won: 'A white tick on every door. All four came home, and the dog.', lost: 'The ticks stop halfway down the street.', left: 'They left the lamps out. Every wick is cold.' },
    repair: { lost: 'Carry a search lamp back down the lane', left: 'Pick up the burnt lamps' },
  },
  'the-knot': {
    name: 'The Knot', district: 'hanging-village', receives: 'gold-street', level: 13, after: cityHours.supper, handle: 'hook-eye', task: 'Take the strain at the cleat',
    result: { won: 'A red rope on every house now.', lost: 'Four bare hooks. They got the family out safely.', left: 'They saved the house one floor down. The door hangs crooked.' },
    repair: { lost: 'Carry the beams to the new lodging', left: 'Level the crooked entrance' },
  },
  payday: {
    name: 'Payday', district: 'kite-roofs', receives: 'cloud-gardens', level: 16, handle: 'chalk', task: 'Mark the release point above the cage',
    result: { won: 'The hired blades are selling their coats. There are coins on the sills.', lost: 'They pasted a higher price over every old poster.', left: 'A new coat for every man at the corner.' },
    repair: { lost: 'Take the overcharge slip to the broker', left: 'Unpick the route inside a lining' },
  },
  runaway: {
    name: 'Runaway', district: 'four-towers', receives: 'kite-roofs', level: 19, after: cityHours.lastDay, handle: 'paper-bird', task: 'Call the slack between gusts',
    result: { won: 'One blade upright. The keepers tied a flag to it.', lost: 'Only the mast is left on the roof.', left: 'The shaft has lost its hub and one blade. Look by the lone pine after dawn.' },
    repair: { lost: 'Tie a marker to the bare mast', left: 'Sling the broken hub beside the pine' },
  },
  blackout: {
    name: 'The Night Shift', district: 'west-market', receives: 'dragon-gate', level: 2, after: cityHours.rent, handle: 'spare-coil', task: 'Hold the contact at the brake',
    result: { won: 'The shift reopened. There is a meal by the scale.', lost: 'The branch went dark. They carried the parcels in pairs.', left: 'Neighbours made a path of lanterns. The upper stalls shut early.' },
    repair: { lost: 'Test the spare feed with the night porter', left: 'Collect the neighbours’ hand lamps' },
  },
};
export const causes = Object.keys(incidents) as PublicCause[];
export const eventKey = (id: PublicCause): string => 'event/' + id;
export const over = (v: Visit, id: PublicCause): boolean => {
  const q = v.quests;
  switch (id) {
    case 'last-boat-up': return q.done(cityHours.river);
    case 'payday': return q.done(cityHours.lastDay);
    case 'runaway': return q.done(cityHours.bothHands) || q.past(cityHours.bothHands, 'lever') || q.past(cityHours.bothHands, 'lever-shared');
    case 'blackout': return q.done(cityHours.lastDay);
    default: return false;
  }
};
export const eligible = (v: Visit, id: PublicCause): boolean => {
  const { after, level } = incidents[id];
  return v.earner.person.level >= level && (!after || v.quests.done(after)) && !over(v, id);
};
export const point = (x: number, y: number, z: number): Vec => ({ x, y, z });
export const market = (s: number, q: number, h = 0.05): Vec => point(...spot(s, q, h));
export const quay = (z: number, out = 11.3): Vec => by(z, out, 64.05);
export const knot = (x: number, z: number): Vec => point(x, ROW + 0.05, z);
export const road = (z: number, side = 0): Vec => point(middle(z) + side, STREET + 0.05, z);
export const tap = toCity(...on(-65.4, 37.2, 0.05));
export const cart = (landing = 0): Vec => market(8 + 60.2 * Math.min(12, Math.max(0, landing)) / 12 - 1.5, -0.3);
export const cable = (x: number, z = -123.8): Vec => point(x, 412.05, z);
const roof = (x: number, z: number): Vec => point(x, 422.95, z);
export const hoist = (high: boolean): Vec => {
  const [x, , z] = spot(HOIST.s + (high ? 0.6 : -0.85), HOIST.q + 0.75);
  return point(x, SHELF + (high ? 16.5 : 9.9), z);
};
const stop = (at: Vec, landmark: string, action: string): Address => ({ at, landmark, action });
export const freightAt = (level: 0 | 1 | 2, out = 1.23, along = 3.75): Vec => {
  const [x, z] = terrace(out, along); return point(x, LEVELS[level] + .05, z);
};
export const freight = [
  stop(point(-220.6, 250.13, 181.7), 'The freight gate', 'Take the porters’ pennant'),
  stop(freightAt(2), 'The second landing below', 'Winch up the freight lamp'),
  stop(freightAt(1), 'The middle landing', 'Catch the white loop as it passes'),
  stop(point(HALL.front - 2.2, 250.05, HALL.z), 'The hall drum', 'Route the lamp past the drum'),
  stop(point(HALL.back + 2.1, 254.29, HALL.z + 1.42), 'The dry goods gallery', 'Throw the overhead contact'),
] as const;
export const freightCrew = point(HALL.front + 1.8, 250.05, HALL.z + 1.82);
/** West of the pine ring. Leave the stone paving and lift path through the hedge clear. */
export const brokenHub = point(141.3,330.33,-106.5);
export const garden = stop(point(brokenHub.x+1.1,330.15,brokenHub.z), 'The lone pine garden', incidents.runaway.repair.left);
export const freightReport: Record<StreetResult, string> = {
  won: 'The freight lamp is up. The hall crew set a meal by the drum.',
  lost: 'The freight hall stayed dark. Two porters carried every bale.',
  left: 'A line of hand lamps led to the freight gate. The gallery closed early.',
};
export const onFreight = (s: Readonly<Pick<StreetEntry, 'who'>> | undefined): boolean => s?.who === 'freight';
export const resultAt = (id: PublicCause, s?: Readonly<StreetEntry>) => id === 'blackout' && onFreight(s) ? freightReport : incidents[id].result;
export function oldStop(id: 'on-the-cart' | 'one-tap', how: 'left' | 'lost', second: boolean): Address {
  const action = incidents[id].repair[how];
  if (id === 'one-tap') return second
    ? stop(toCity(...on(-58, 37.2, 0.05)), 'The other queue', 'Set down the second bucket')
    : stop(tap, 'The public tap', action);
  if (how === 'lost') return second
    ? stop(market(68.6, -7.65), 'The shift board', 'Hang the door key')
    : stop(market(71.6, -7.65), 'The boarded doorway', action);
  return second ? stop(market(6.6, -7.2), 'The dry bay', 'Slide the bed under cover') : stop(cart(), 'The bed cart', action);
}
/** Lamps follow the lane on the river side of the piers. No step is inside the unlit gas passage. */
const lower = [5, 6, 7, 8, 9, 10, 11, 12, 13].map(i => arch(i, 0, 0.18).at);
function lamp(m: number): Vec {
  for (let i = 1; i < lower.length; i++) {
    const a = lower[i - 1]!, b = lower[i]!, d = Math.hypot(a.x - b.x, a.z - b.z);
    if (m <= d) return point(a.x + (b.x - a.x) * m / d, a.y, a.z + (b.z - a.z) * m / d);
    m -= d;
  }
  return lower.at(-1)!;
}
export const sites: Record<NewCause, readonly Address[]> = {
  'last-boat-up': [
    stop(quay(-82), 'The burial stair', 'Take the first painter'),
    stop(quay(-93), 'The brake wheel', 'Wind the first boat clear'),
    stop(quay(-105), 'The four-way block', 'Splice four lines together'),
    stop(quay(-93), 'The brake wheel', 'Pull four hulls at once'),
    stop(quay(-82), 'The burial stair', 'Fetch the last painter'),
    stop(quay(-93), 'The brake wheel', 'Secure the last boat'),
  ],
  'lamp-line': Array.from({ length: 7 }, (_, i) => stop(lamp(i * 10), 'River lamp ' + (i + 1), i ? 'Set a search lamp' : 'Join the station searchers')),
  'the-knot': [
    stop(knot(-174.25, -114.9), 'The shaking door', 'Take the line'),
    stop(knot(-174.35, -109.8), 'The first cleat', 'Brace the line'),
    stop(knot(-174.9, -104.5), 'The plank corner', 'Pass the strain round the post'),
    stop(knot(-175.55, -98), 'The far plank', 'Set the red knot'),
  ],
  payday: [
    stop(road(-132), 'The folding stair', 'Watch the locked cage'),
    stop(cable(174.6), 'The bridge head', 'Lift the guard on the release'),
    stop(cable(187.5), 'The middle of the red bridge', 'Release the passing cage'),
    stop(cable(194), 'The far windbreak', 'Secure the box'),
  ],
  runaway: [
    stop(point(132, 330.13, -119.35), 'The tower forecourt', 'Take the keepers’ rope'),
    stop(roof(136, -115), 'The west roof cleat', 'Brace the winch'),
    stop(roof(140, -111), 'The sheared shaft', 'Catch the blade'),
    stop(roof(136, -115), 'The west roof cleat', 'Haul with the keepers'),
  ],
  blackout: [
    stop(market(0, 1), 'The receiving gate', 'Read the raised isolators'),
    stop(market(-3.4, -6.4), 'The public scale', 'Latch the brake'),
    stop(market(3.6, -6.9), 'The quiet hoist', 'Route the spare feed'),
    stop(hoist(false), 'The middle deck', 'Clip on the return lead'),
    stop(hoist(true), 'The hoist head', 'Close the last contact'),
  ],
};
export const where = (id: PublicCause, s: Readonly<StreetEntry>): Address => {
  if (id === 'on-the-cart') return stop(cart(s.progress), 'The bed cart', s.who === 'grabbing' ? 'Pull him off the cart' : 'Take the handles');
  if (id === 'one-tap') return stop(tap, 'The public tap', s.step === 'warning' ? 'Turn on the tap' : 'Keep the lock carrier back');
  const list = id === 'blackout' && onFreight(s) ? freight : sites[id];
  const i = Math.min(list.length - 1, Math.floor(s.progress ?? 0));
  if (id === 'lamp-line' && !s.result && Number(s.load) > 0) {
    return { ...list[Math.max(0, i - Math.floor(Number(s.load)))]!, action: 'Replace the broken lamp' };
  }
  return list[i]!.landmark === s.where ? list[i]! : list.find(a => a.landmark === s.where) ?? list[i]!;
};
export const deadline = (s: Readonly<StreetEntry>): number => Math.min(s.due ?? Infinity, s.grace ?? Infinity);
