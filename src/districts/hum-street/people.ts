// Who works, waits and walks on Hum Street's first street, the most important first: on a phone, or where the picture gets slow, the end of
// each list is left out. Data only; an id never changes once it is out. What reads it is the street life's (row O12).
import type { Gathering } from '../../zone/gather';
import type { Stands as Somebody } from '../../zone/people';
import type { Round, Stands } from '../west-market/people';
import { LANDING, spot } from './where';

/** `turn` 90 looks at the workshops, -90 over the drop, 0 on towards the stair, 180 back to the bridge */
const DROP = -90, SHOP = 90, STAIR = 0, BRIDGE = 180, MENDER = ['rubber shoes', 'apron'] as const;
const at = (s: number, out: number) => { const [x, y, z] = spot(s, out, .015); return { x, y, z }; };
const stand = (id: string, s: number, out: number, turn: number, does: string, role: Stands['role'], wears?: readonly string[]): Stands => ({ id, at: at(s, out), facing: turn * Math.PI / 180, does, role, ...(wears ? { wears } : {}) });
/** the same on the landing, whose floor lies a little higher */
const waits = (id: string, s: number, out: number, turn: number, does: string, role: Stands['role'], seat?: number): Stands & { seat?: number } => { const p = stand(id, s, out, turn, does, role); return { ...p, ...(seat ? { seat } : {}), at: { ...p.at, y: p.at.y + LANDING.up } }; };
/** a way along the street, a point every 5 m or so. Between 25 and 28.7 it keeps to the grating */
const way = (from: number, to: number, out: number) => { const n = Math.max(1, Math.round(Math.abs(to - from) / 5)); return Array.from({ length: n + 1 }, (_, i) => at(from + (to - from) * i / n, out)); };

export const people: { stands: readonly (Stands & Pick<Somebody, 'is' | 'voice' | 'dye'>)[]; rounds: readonly Round[]; crowd: Gathering } = {
  stands: [
    // the repair counter: she has a radio open, he waits for it
    stand('radio-mender', 3.6, -.95, DROP, 'sell', 'vendor', MENDER), stand('radio-waits', 3.1, .5, SHOP, 'haggles', 'customer'),
    // where one waits for the way over: he sits on the bench under the tin roof, she has had enough of sitting
    waits('bench-sits', -4.44, 6.95, BRIDGE, 'chats', 'sitter', .48), { ...waits('bench-waits', -5.95, 7.35, SHOP, 'fold', 'watcher'), /* (a straw hat drew the eye to her) */ is: 'waits-for-the-carts', voice: 'shop', dye: { coat: [.035, .1, .08], trim: [.2, .16, .09], legs: [.03, .032, .04] } },
    // before the first counters, which one sees from the landing: one argues about the price, one waits his turn, one points at what she wants
    stand('battery-buys', .7, .5, SHOP, 'haggles', 'customer', MENDER), stand('battery-waits', 1.55, .78, SHOP, 'pockets', 'customer'), stand('radio-asks', 2.4, .55, SHOP, 'points', 'customer'),
    // the four stools of the food counter, and who cooks there
    stand('cook', 16.4, -1, DROP, 'pot', 'vendor'), stand('eats-1', 15.2, .42, SHOP, 'bowl', 'sitter', MENDER), stand('eats-2', 16.64, .42, SHOP, 'eat', 'sitter', MENDER),
    stand('lamp-seller', 12.2, -1, DROP, 'calls', 'vendor'), stand('lamp-buys', 11.7, .5, SHOP, 'over', 'customer'), stand('meter-mender', 21, -.95, DROP, 'sell', 'vendor', MENDER), stand('fan-mender', 8.6, -.95, DROP, 'haggles', 'vendor', MENDER),
    // on the far half: the winder, the man with the old sets, and one of Wu's own at the boards
    stand('winder', 32, -1.35, DROP, 'sell', 'vendor', MENDER), stand('sets-seller', 36.6, -1, DROP, 'calls', 'vendor'), stand('sets-sells', 36.2, .5, SHOP, 'haggles', 'customer'), stand('boards-watch', 40.3, -1.8, SHOP, 'tells', 'vendor', MENDER),
    stand('talk-1', 9.1, 2.75, STAIR, 'tells', 'watcher', MENDER), stand('talk-2', 10, 2.75, BRIDGE, 'hears', 'watcher'), stand('looks-out', 28.4, 2.75, DROP, 'rail', 'watcher'), stand('battery-man', .75, -.9, DROP, 'sell', 'vendor', MENDER), stand('iron-woman', 29.8, -.9, DROP, 'sell', 'vendor'),
  ],
  rounds: [
    { id: 'fetches', along: way(2, 43.5, 1.9), carries: 'crate', pace: 1.1, stops: [{ at: 0, secs: 6 }, { at: 8, secs: 9 }], wears: MENDER },
    { id: 'brings-a-set', along: way(42, 5, 1.45), carries: 'parcel', pace: .95, stops: [{ at: 0, secs: 9 }, { at: 1, secs: 8 }, { at: 7, secs: 12 }] },
    { id: 'shopper', along: way(1.5, 22.8, 2.2), carries: 'bag', pace: .9, stops: [{ at: 0, secs: 7 }, { at: 2, secs: 9 }, { at: 4, secs: 10 }] },
  ],
  // whoever only looks: before the lit counters of the near half. (The far half is the gang's, and the street is 3.7 m wide)
  crowd: { phone: 2, places: [{ does: 'stands', along: [at(5.6, .62), at(23.6, .62)], facing: SHOP * Math.PI / 180, many: 4 }] },
};
