// Who lives on Coffin Row, the most important first: on a phone the end of each list is left out. Whoever works nights sleeps by day, so the roads are
// busiest at dusk and at dawn, when one shift gets up and the other goes to bed. Data only; an id never changes once it is out (src/zone/people.ts).
import type { Goes, People, Stands } from '../../zone/people';
import { on, type Road } from './where';

/** looks: out over the gorge, at the homes, down the road to the south, up it to the north */
const OUT = 90, HOME = -90, SOUTH = 0, NORTH = 180;
const one = (id: string, road: Road, z: number, out: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: on(road, z, out, .015), facing: turn * Math.PI / 180, does, dry: true, role: 'watcher', ...more });
/** along a road from z to z, a point every 5 m */
const way = (road: Road, from: number, to: number, out: number): Goes['along'] => { const n = Math.max(1, Math.round(Math.abs(to - from) / 5)); return Array.from({ length: n + 1 }, (_, i) => on(road, from + (to - from) * i / n, out, .015)); };
/** the evening shift and the morning one */
const DUSK = [16, 23] as const, DAWN = [4, 11] as const;

/** one person at the hours of the day (src/zone/people.ts, name) */
const day = (name: string, voice: NonNullable<Stands['voice']>, hours: readonly (readonly [from: number, to: number, at: Stands])[]): Stands[] => hours.map(([from, to, at]) => ({ ...at, name, voice, hours: [from, to] as const }));
/** Three with a day of their own. The night hand drinks tea when he comes home, leans at the railing because he can't sleep, eats at dusk and is gone to work until four. She who keeps the bird
 *  carries it up to where the air is better, and sits up with it at night. The washerwoman folds upstairs what she has washed below, and listens in the evening */
const hand = day('Night hand', 'porter', [[4, 11, one('morning-tea', 'high', -95, 1.9, OUT, 'bowl')], [11, 16, one('leans-low', 'low', -98.2, 1.95, OUT, 'rail')], [16, 23, one('eats-1', 'high', -100.6, 1.0, SOUTH, 'eat')]]);
const birds = day('Bird keeper', 'granny', [[5, 12, one('birds', 'low', -81.2, 1.9, OUT, 'cage')], [12, 19, one('birds-up', 'high', -83.9, 1.95, OUT, 'cage')], [19, 5, one('birds-night', 'low', -78.4, 1.9, OUT, 'old')]]);
const washer = day('Washerwoman', 'granny', [[5, 13, one('washes', 'low', -106.5, .75, HOME, 'wash')], [13, 18, one('washes-folds', 'high', -107.6, 1.9, OUT, 'fold')], [18, 23, one('washes-hears', 'high', -113.6, 1.4, NORTH, 'hears')], [23, 5, one('washes-night', 'low', -104.4, 1.9, OUT, 'rail')]]);

export const people: People = {
  stands: [
    // round the way up through the homes: she says who goes through and who takes his boots off
    one('minds-the-climb', 'low', -93.9, 1.95, HOME, 'fan', { voice: 'granny' }), ...hand,
    // the mender behind his counter: the shops bring a keeper for noodles and tea, but none for a bench
    one('bench-keeper', 'high', -67.63, -.75, OUT, 'sell', { role: 'vendor', voice: 'shop' }),
    // supper on the upper road, bowls in hand, before their own curtains
    one('eats-2', 'high', -99.4, 1.0, NORTH, 'bowl', { voice: 'tiles', hours: DUSK }),
    one('tells', 'high', -112.4, 1.3, SOUTH, 'tells', { voice: 'tiles' }), one('hears', 'high', -111.4, 1.3, NORTH, 'hears', { voice: 'shop' }), ...washer,
    one('looks-out', 'high', -88.4, 1.95, OUT, 'rail', { voice: 'shop' }), ...birds,
    one('drinks', 'high', -76.9, 1.3, HOME, 'bowl', { voice: 'tiles' }), one('counts', 'low', -117.6, 1.1, HOME, 'phone', { voice: 'shop' }), 
    // at the foot of the climb a woman sits on the edge of her bunk, the middle one, her feet over the road
    { ...one('on-her-bunk', 'low', -95.55, 0, OUT, 'eat', { voice: 'granny' }), at: { x: -85.5, y: 150.49, z: -95.53 }, role: 'sitter', seat: .47 }, one('child', 'high', -102.8, 1.95, OUT, 'rail', { child: true }),
  ],
  rounds: [
    // water and rice from end to end; the shift that comes home; and somebody who only carries her bag
    { id: 'carries', along: way('high', -118, -78, 1.35), carries: 'pole', pace: 1.05, stops: [{ at: 0, secs: 7 }, { at: 4, secs: 6 }, { at: 8, secs: 10 }] },
    { id: 'home-late', along: way('low', -84, -119, 1.55), pace: .85, carries: 'bag', stops: [{ at: 0, secs: 9 }, { at: 7, secs: 14 }], hours: DAWN },
    { id: 'off-to-work', along: way('low', -119, -75, 1.2), pace: 1.25, stops: [{ at: 0, secs: 12 }, { at: 9, secs: 8 }], hours: DUSK },
    { id: 'laundry', along: way('high', -84, -112, 1.75), pace: .95, carries: 'sack', stops: [{ at: 0, secs: 8 }, { at: 6, secs: 9 }] },
  ],
};
