// Who is in the White Wards. Most of them wait, and all of them wait uphill. The nearest to the bridge first: on a phone the end of
// each list is left out. Data only; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { Dye } from '../../town/clothes';
import type { Does, Goes, People, Stands } from '../../zone/people';
import { mark, on, toCity } from './where';

/** `turn`: 0 looks out over the hollow, 180 at the front, 90 uphill, -90 down */
const stand = (id: string, bay: number, x: number, z: number, turn: number, does: Does, role: Stands['role'], more: Partial<Stands> = {}): Stands => ({ id, ...mark(bay, x, z, turn, 0.03), does, role, dry: true, ...more });
const at = (bay: number, x: number, z: number): Vec => toCity(on(bay, x, 0.03, z));
/** the way up: along the level of a bay, over the steps, on; near the rail or near the fronts */
const climb = (from: number, to: number, z: number): Vec[] => { const out: Vec[] = []; for (let b = from; b <= to; b++) out.push(at(b, -2.4, z), at(b, -0.75, z)); return out; };
const goes = (id: string, along: Vec[], pace: number, more: Partial<Goes> = {}): Goes => ({ id, along, pace, dry: true, ...more });

/** coats for a queue that shall not be one brown wall */
const PLUM: Dye = { coat: [0.12, 0.042, 0.06], trim: [0.09, 0.02, 0.04], legs: [0.05, 0.045, 0.06] }, SLATE: Dye = { coat: [0.06, 0.105, 0.14], trim: [0.045, 0.09, 0.13], legs: [0.05, 0.05, 0.06] }, COAL: Dye = { coat: [0.05, 0.075, 0.085], trim: [0.025, 0.035, 0.04], legs: [0.05, 0.05, 0.055] }, UMBER: Dye = { coat: [0.11, 0.09, 0.062], trim: [0.05, 0.042, 0.03], legs: [0.045, 0.05, 0.07] }, SAND: Dye = { coat: [0.5, 0.36, 0.24], trim: [0.26, 0.17, 0.1], legs: [0.09, 0.07, 0.055] };
/** Three who have a day of their own: one pulls teeth and eats with those he has yet to see, one has the ward and drinks her tea away from it, one washes its
 *  sheets below, brings them up in the afternoon, and looks up the hollow at night */
const PULLS: Partial<Stands> = { name: 'Tooth puller', is: 'tooth-puller', voice: 'tiles', dye: { coat: [0.4, 0.42, 0.4], trim: [0.16, 0.03, 0.03], legs: [0.05, 0.05, 0.06] } }, SISTER: Partial<Stands> = { name: 'Ward sister', is: 'ward-sister', voice: 'bun', dye: { coat: [0.3, 0.46, 0.42], trim: [0.5, 0.52, 0.5], legs: [0.05, 0.07, 0.07] } }, SHEETS: Partial<Stands> = { name: 'Sheet washer', is: 'sheet-washer', voice: 'granny', dye: { coat: [0.09, 0.14, 0.2], trim: [0.42, 0.42, 0.38], legs: [0.06, 0.06, 0.07] } };
export const people: People = {
  stands: [
    // before the chemist's; the queue for the ward, in one line along its glass, a pair of painted soles for each (front.ts)
    stand('buys', 2, 0.14, 0.44, 180, 'haggles', 'customer'), /* (their voice is also their figure: nobody with a straw hat or a robe) */ stand('queue-1', 4, -0.65, 0.76, 90, 'behind', 'watcher', { voice: 'porter', dye: UMBER }), stand('queue-4', 4, -1.4, 0.74, 90, 'pockets', 'watcher', { voice: 'shop', dye: SAND }), stand('queue-5', 4, -2.15, 0.78, 90, 'phone', 'watcher', { voice: 'porter', dye: SLATE }), stand('queue-2', 4, -2.9, 0.74, 90, 'bag', 'watcher', { voice: 'bun', dye: PLUM }), stand('queue-3', 4, -3.6, 0.86, 90, 'pockets', 'watcher', { voice: 'shop', dye: COAL }),
    stand('sits-1', 5, -2.2, 0.72, 0, 'chats', 'sitter', { seat: 0.46 }), stand('sits-2', 5, -1.0, 0.72, 0, 'hears', 'sitter', { seat: 0.46, voice: 'granny' }), stand('sister', 5, 1.15, -4.1, 0, 'fold', 'vendor', { ...SISTER, hours: [6, 12] }),
    stand('sister-noon', 5, -0.7, 4.0, 0, 'eat', 'customer', { ...SISTER, hours: [12, 14] }), stand('sister-queue', 4, -1.5, 1.6, 180, 'talk', 'watcher', { ...SISTER, hours: [14, 21] }), stand('sister-night', 4, -1.9, 4.0, 0, 'cup', 'customer', { ...SISTER, hours: [21, 6] }), stand('looks-in', 4, 0.1, 0.75, 180, 'listen', 'watcher'),
    // over the hollow; a child who counts the clicks aloud
    stand('rail-1', 2, -2.4, 4.0, 0, 'rail', 'watcher'), stand('counts', 5, -2.7, 3.7, 180, 'points', 'watcher', { child: true }), stand('rail-2', 8, -1.9, 4.0, 0, 'rail', 'watcher'),
    // men with broad backs, waiting for the bone-setter; whoever has come about a tooth, and the one who pulls it
    stand('big-1', 8, -1.7, 0.7, 80, 'old', 'watcher', { voice: 'porter' }), stand('big-2', 8, -0.7, 0.8, -90, 'hip', 'watcher', { voice: 'porter' }), stand('big-3', 7, -0.9, 0.8, 90, 'old', 'watcher', { voice: 'porter' }), stand('puller', 9, 0.35, -2.5, -100, 'proud', 'vendor', { ...PULLS, hours: [7, 13] }), stand('puller-noon', 2, -1.9, 0.8, 90, 'eat', 'customer', { ...PULLS, hours: [13, 15] }), stand('puller-late', 9, 0.35, -2.5, -100, 'hip', 'vendor', { ...PULLS, hours: [15, 21] }), stand('puller-night', 10, -1.9, 4.0, 0, 'rail', 'watcher', { ...PULLS, hours: [21, 7] }), stand('tooth', 9, -1.8, 0.75, 180, 'pressed', 'watcher'), stand('feet', 10, -1.6, 0.8, 180, 'talk', 'customer'),
    // the upper end, before the white door: a nurse makes the bed on wheels, one sits on the steps until he is called, an old woman stands by him, and one listens at the door
    stand('nurse-top', 13, -1.2, 2.72, 0, 'fold', 'vendor', { voice: 'bun', dye: { coat: [0.42, 0.5, 0.48], trim: [0.55, 0.58, 0.56], legs: [0.05, 0.07, 0.07] } }), stand('waits-steps', 13, 0.86, 0.75, -90, 'pockets', 'sitter', { seat: 0.4, voice: 'porter', dye: UMBER }), stand('waits-by', 13, -0.15, 0.62, 60, 'old', 'watcher', { voice: 'granny', dye: PLUM }), stand('waits-door', 13, -2.3, 0.75, 150, 'behind', 'watcher', { voice: 'shop', dye: SLATE }),
    // the turn below: whoever makes arms and legs, and who waits for one; one who sells her hair; washing; two who live under a ward and have stopped hearing it
    stand('maker', -7, -0.6, -2.2, 0, 'proud', 'vendor', { voice: 'porter' }), stand('fitted', -7, -1.9, 0.8, 80, 'hip', 'watcher'), stand('hair', -11, -0.9, 0.85, 180, 'haggles', 'customer'), stand('washes', -4, -1.5, 0.75, 180, 'fold', 'vendor', { ...SHEETS, hours: [5, 12] }), stand('washes-noon', -2, -2.0, 4.0, 0, 'rail', 'watcher', { ...SHEETS, hours: [12, 15] }), stand('washes-late', 6, -1.7, 0.9, 180, 'sack', 'customer', { ...SHEETS, hours: [15, 20] }), stand('washes-night', -4, -1.6, 3.9, 0, 'up', 'watcher', { ...SHEETS, hours: [20, 5] }), stand('lives-1', -2, -1.5, 0.72, 0, 'chats', 'sitter', { seat: 0.46 }), stand('lives-2', -2, -0.5, 0.72, 0, 'hears', 'sitter', { seat: 0.46, voice: 'granny' }), stand('rail-3', -5, -2.0, 4.0, 0, 'rail', 'watcher'), /* he keeps the pumps; the crew has turned him out, and he listens to what is left of them */ stand('pump-hand', -8, -2.65, 0.75, 90, 'listen', 'watcher', { voice: 'porter' }),
  ],
  rounds: [
    /* (none goes by the stop at bay -1: whoever arrives has a free view) */ goes('up-down', climb(1, 9, 2.9), 0.95, { stops: [{ at: 0, secs: 6 }, { at: 5, secs: 10, does: 'rail' }, { at: 16, secs: 9, does: 'phone' }] }), goes('sheets', climb(2, 11, 2.5), 0.9, { carries: 'sack', stops: [{ at: 0, secs: 8 }, { at: 12, secs: 6 }, { at: 19, secs: 9, does: 'fold' }] }),
    goes('old', climb(1, 4, 2.1), 0.6, { voice: 'granny', carries: 'bag', stops: [{ at: 0, secs: 12 }, { at: 3, secs: 9, does: 'old' }, { at: 7, secs: 14, does: 'old' }] }), goes('below', climb(-8, -3, 2.9), 0.9, { stops: [{ at: 0, secs: 9, does: 'phone' }, { at: 11, secs: 8 }] }), goes('water', climb(4, 12, 3.3), 0.85, { carries: 'pole', stops: [{ at: 0, secs: 10 }, { at: 17, secs: 7 }] }),
  ],
};
