// Who works, waits and walks on Hum Street's first street, the most important first: on a phone, or where the picture gets slow, the end of
// each list is left out. Data only; an id never changes once it is out. What reads it is the street life's (row O12).
import type { Gathering } from '../../zone/gather';
import type { Stands as Somebody } from '../../zone/people';
import type { Round, Stands } from '../west-market/people';
import { UP, over } from './bridge-where';
import { LANDING, spot } from './where';

/** `turn` 90 looks at the workshops, -90 over the drop, 0 on towards the stair, 180 back to the bridge */
const DROP = -90, SHOP = 90, STAIR = 0, BRIDGE = 180, MENDER = ['rubber shoes', 'apron'] as const;
const at = (s: number, out: number) => { const [x, y, z] = spot(s, out, .015); return { x, y, z }; };
const stand = (id: string, s: number, out: number, turn: number, does: string, role: Stands['role'], wears?: readonly string[]): Stands => ({ id, at: at(s, out), facing: turn * Math.PI / 180, does, role, ...(wears ? { wears } : {}) });
/** the same on the landing, whose floor lies a little higher */
const waits = (id: string, s: number, out: number, turn: number, does: string, role: Stands['role'], seat?: number): Stands & { seat?: number } => { const p = stand(id, s, out, turn, does, role); return { ...p, ...(seat ? { seat } : {}), at: { ...p.at, y: p.at.y + LANDING.up } }; };
/** a way along the street, a point every 5 m or so. Between 25 and 28.7 it keeps to the grating */
const way = (from: number, to: number, out: number) => { const n = Math.max(1, Math.round(Math.abs(to - from) / 5)); return Array.from({ length: n + 1 }, (_, i) => at(from + (to - from) * i / n, out)); };

/** on the Gauge's bridge: `t` metres along it, `o` to the side; `turn` 0 looks away from the landing, -90 over the rail on the trolley's free side */
const bridge = (t: number, o: number) => { const [x, y, z] = over(t, o, UP); return { x, y, z }; }, onBridge = (id: string, t: number, o: number, turn: number, does: string): Stands => ({ id, at: bridge(t, o), facing: Math.atan2(over(1, 0)[0] - over(0, 0)[0], over(1, 0)[2] - over(0, 0)[2]) - turn * Math.PI / 180, does, role: 'watcher' });
type Known = Pick<Somebody, 'is' | 'voice' | 'dye' | 'name' | 'hours' | 'lamp' | 'dry'>;
/** Three whom one meets again and again, each with a day: an entry for each part of it, whose hours join up. They change places where he does not see it.
 *  The fan mender works, eats late, works on, and leans at the rail all night, for on this street nobody sleeps */
const SUI: Known = { name: 'Sui, radio mender', is: 'sui', voice: 'shop', dry: true, dye: { coat: [.069,.183,.179], trim: [.68,.376,.115], legs: [.104,.084,.079] } };
const FANS: Known = { name: 'Fan mender', is: 'fan-mender', voice: 'tiles', dry: true, dye: { coat: [.1, .09, .07], trim: [.2, .05, .03], legs: [.04, .045, .06] } };
/** the lamp seller hangs his lamps up, sells, has his bowl, and carries one of them along the street until it gets light */
const LAMPS: Known = { name: 'Chun-kit, lamp seller', is: 'lamp-seller', voice: 'porter', dry: true, dye: { coat: [.2, .12, .04], trim: [.05, .04, .03], legs: [.05, .045, .04] } };
/** and she reads the meters, on both sides of the grating: what the landing takes is read at night, when it is most */
const METERS: Known = { name: 'Meter reader', is: 'meter-reader', voice: 'bun', dry: true, dye: { coat: [.06, .09, .14], trim: [.3, .24, .1], legs: [.03, .03, .035] } };

export const people: { stands: readonly (Stands & Known)[]; rounds: readonly (Round & Known)[]; crowd: Gathering } = {
  stands: [
    // the repair counter: she has a radio open, he waits for it
    { ...stand('radio-mender', 3.6, -.95, DROP, 'sell', 'vendor', MENDER), ...SUI, hours: [11, 9] },
    { ...stand('radio-relief', 3.6, -.95, DROP, 'sell', 'vendor', MENDER), hours: [9, 11] },
    stand('radio-waits', 3.1, .5, SHOP, 'haggles', 'customer'),
    // where one waits for the way over: he sits on the bench under the tin roof, she has had enough of sitting
    waits('bench-sits', -4.44, 6.95, BRIDGE, 'chats', 'sitter', .48), { ...waits('bench-waits', -5.95, 7.35, SHOP, 'pockets', 'watcher'), /* (a straw hat drew the eye to her) */ is: 'waits-for-the-carts', voice: 'shop', dye: { coat: [.054, .125, .089], trim: [.2, .16, .09], legs: [.03, .032, .04] } },
    // before the first counters, which one sees from the landing: one argues about the price, one waits his turn, one points at what she wants
    stand('battery-buys', .7, .5, SHOP, 'haggles', 'customer', MENDER), stand('battery-waits', 1.55, .78, SHOP, 'pockets', 'customer'), stand('radio-asks', 2.4, .55, SHOP, 'points', 'customer'),
    // the four stools of the food counter, and who cooks there
    stand('cook', 16.4, -1, DROP, 'pot', 'vendor'), stand('eats-1', 15.2, .42, SHOP, 'bowl', 'sitter', MENDER), stand('eats-2', 16.64, .42, SHOP, 'eat', 'sitter', MENDER),
    { ...stand('lamp-seller', 12.2, -1, DROP, 'calls', 'vendor'), ...LAMPS, hours: [9, 18] }, stand('lamp-buys', 11.7, .5, SHOP, 'over', 'customer'), stand('meter-mender', 21, -.95, DROP, 'sell', 'vendor', MENDER), { ...stand('fan-mender', 8.6, -.95, DROP, 'haggles', 'vendor', MENDER), ...FANS, hours: [6, 13] },
    // on the far half: the winder, the man with the old sets, and one of Wu's own at the boards
    stand('winder', 32, -1.35, DROP, 'sell', 'vendor', MENDER), stand('sets-seller', 36.6, -1, DROP, 'calls', 'vendor'), stand('sets-sells', 36.2, .5, SHOP, 'haggles', 'customer'), stand('boards-watch', 40.3, -1.8, SHOP, 'tells', 'vendor', MENDER),
    stand('talk-1', 9.1, 2.75, STAIR, 'tells', 'watcher', MENDER), stand('talk-2', 10, 2.75, BRIDGE, 'hears', 'watcher'), stand('looks-out', 28.4, 2.75, DROP, 'rail', 'watcher'), stand('battery-man', .75, -.9, DROP, 'sell', 'vendor', MENDER), stand('iron-woman', 29.8, -.9, DROP, 'sell', 'vendor'),
    { ...stand('fan-noon', 17.36, .42, SHOP, 'bowl', 'sitter', MENDER), ...FANS, hours: [13, 14] }, { ...stand('fan-afternoon', 8.6, -.95, DROP, 'sell', 'vendor', MENDER), ...FANS, hours: [14, 21] }, { ...stand('fan-night', 12.2, 2.8, DROP, 'rail', 'watcher', MENDER), ...FANS, hours: [21, 6] },
    { ...stand('lamp-dawn', 13.3, .6, SHOP, 'up', 'watcher'), ...LAMPS, hours: [5, 9] }, { ...stand('lamp-evening', 17.36, .42, SHOP, 'eat', 'sitter'), ...LAMPS, hours: [18, 20] },
    { ...stand('meter-noon', 18.3, 1.35, SHOP, 'talk', 'watcher'), ...METERS, hours: [12, 14] }, { ...stand('meter-afternoon', 21.6, 2.45, DROP, 'point', 'watcher'), ...METERS, hours: [14, 20] }, { ...waits('meter-night', -9.15, 7.2, BRIDGE, 'point', 'watcher'), ...METERS, hours: [20, 6] },
    // and on the bridge, well before the gate: two at the rail by the tea cart, who tell each other how long somebody will take to get the contractors off it
    onBridge('over-1', -17.4, -1.6, -25, 'tells'), onBridge('over-2', -16.3, -1.6, -155, 'hears'), onBridge('loads', -13.9, .75, 100, 'points'),
  ],
  rounds: [
    { id: 'fetches', along: way(2, 43.5, 1.9), carries: 'crate', pace: 1.1, stops: [{ at: 0, secs: 6 }, { at: 8, secs: 9 }], wears: MENDER },
    // Sui takes the first ready set through to the lamps and brings the next one back.
    { id: 'test-round', ...SUI, hours: [9, 11], along: way(3.59, 12.28, 1.61), carries: 'parcel', pace: .93,
      stops: [{ at: 0, secs: 8 }, { at: 1, secs: 5 }, { at: 2, secs: 14 }] },
    { id: 'brings-a-set', along: way(42, 5, 1.45), carries: 'parcel', pace: .95, stops: [{ at: 0, secs: 9 }, { at: 1, secs: 8 }, { at: 7, secs: 12 }] },
    { id: 'shopper', along: way(1.5, 22.8, 2.2), carries: 'bag', pace: .9, stops: [{ at: 0, secs: 7 }, { at: 2, secs: 9 }, { at: 4, secs: 10 }] },
    { id: 'lamp-night', along: way(22.6, 1.6, 2.35), carries: '', pace: .8, stops: [{ at: 0, secs: 11 }, { at: 2, secs: 8 }, { at: 4, secs: 11 }], ...LAMPS, lamp: true, hours: [20, 5] },
    { id: 'meter-morning', along: way(1.3, 23.4, 1.6), carries: 'bag', pace: .85, stops: [{ at: 0, secs: 9 }, { at: 1, secs: 9 }, { at: 2, secs: 9 }, { at: 3, secs: 9 }, { at: 4, secs: 9 }], ...METERS, hours: [6, 12] },
    // he brings crates to the trolley, which goes no further than the gate
    { id: 'carter', along: [bridge(-13.6, -.3), bridge(-16, -.2), bridge(-19.2, -.1)], carries: 'crate', pace: .95, stops: [{ at: 0, secs: 7 }, { at: 2, secs: 9 }] },
  ],
  // whoever only looks: before the lit counters of the near half. (The far half is the gang's, and the street is 3.7 m wide)
  crowd: { phone: 2, places: [{ does: 'stands', along: [at(5.6, .62), at(23.6, .62)], facing: SHOP * Math.PI / 180, many: 4 }] },
};
