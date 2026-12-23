// Who is in the first street of the White Wards. Most of them wait, and all of them wait uphill. The nearest to the bridge first: on a phone the end of
// each list is left out. Data only; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { Does, Goes, People, Stands } from '../../zone/people';
import { mark, on, toCity } from './where';

/** `turn`: 0 looks out over the hollow, 180 at the front, 90 uphill, -90 down */
const stand = (id: string, bay: number, x: number, z: number, turn: number, does: Does, role: Stands['role'], more: Partial<Stands> = {}): Stands => ({ id, ...mark(bay, x, z, turn, 0.03), does, role, dry: true, ...more });
const at = (bay: number, x: number, z: number): Vec => toCity(on(bay, x, 0.03, z));
/** the way up: along the level of a bay, over the steps, on; near the rail or near the fronts */
const climb = (from: number, to: number, z: number): Vec[] => { const out: Vec[] = []; for (let b = from; b <= to; b++) out.push(at(b, -2.4, z), at(b, -0.75, z)); return out; };
const goes = (id: string, along: Vec[], pace: number, more: Partial<Goes> = {}): Goes => ({ id, along, pace, dry: true, ...more });

export const people: People = {
  stands: [
    // before the chemist's; the queue for the ward stands as far apart as the steps let it, each a stair higher than the last
    stand('buys', 2, -1.5, -0.55, 180, 'haggles', 'customer'), stand('queue-1', 4, -1.9, 0.75, 90, 'behind', 'watcher'), stand('queue-4', 4, -1.2, 0.72, 90, 'hip', 'watcher'), stand('queue-5', 4, -0.55, 0.78, 90, 'old', 'watcher'), stand('queue-2', 3, -1.1, 0.75, 90, 'phone', 'watcher'), stand('queue-3', 3, -0.35, 0.8, 90, 'old', 'watcher', { voice: 'granny' }),
    stand('sits-1', 5, -2.2, 0.72, 0, 'chats', 'sitter', { seat: 0.46 }), stand('sits-2', 5, -1.0, 0.72, 0, 'hears', 'sitter', { seat: 0.46, voice: 'granny' }), stand('sister', 5, 1.15, -4.1, 0, 'fold', 'vendor'), stand('looks-in', 4, 0.1, 0.75, 180, 'listen', 'watcher'),
    // over the hollow; a child who counts the clicks aloud
    stand('rail-1', 2, -2.4, 4.0, 0, 'rail', 'watcher'), stand('counts', 5, -2.7, 3.7, 180, 'points', 'watcher', { child: true }), stand('rail-2', 8, -1.9, 4.0, 0, 'rail', 'watcher'),
    // men with broad backs, waiting for the bone-setter; whoever has come about a tooth, and the one who pulls it
    stand('big-1', 8, -1.7, 0.7, 80, 'old', 'watcher', { voice: 'porter' }), stand('big-2', 8, -0.7, 0.8, -90, 'hip', 'watcher', { voice: 'porter' }), stand('big-3', 7, -0.9, 0.8, 90, 'old', 'watcher', { voice: 'porter' }), stand('puller', 9, 0.35, -2.5, -100, 'proud', 'vendor'), stand('tooth', 9, -1.8, 0.75, 180, 'pressed', 'watcher'), stand('feet', 10, -1.6, 0.8, 180, 'talk', 'customer'),
  ],
  rounds: [
    goes('up-down', climb(-1, 9, 2.9), 0.95, { stops: [{ at: 0, secs: 6 }, { at: 9, secs: 10, does: 'rail' }, { at: 20, secs: 9, does: 'phone' }] }), goes('sheets', climb(2, 11, 2.0), 0.9, { carries: 'sack', stops: [{ at: 0, secs: 8 }, { at: 12, secs: 6 }, { at: 19, secs: 9, does: 'fold' }] }),
    goes('old', climb(-1, 4, 1.7), 0.6, { voice: 'granny', carries: 'bag', stops: [{ at: 0, secs: 12 }, { at: 4, secs: 9, does: 'old' }, { at: 11, secs: 14, does: 'old' }] }), goes('water', climb(4, 13, 3.3), 0.85, { carries: 'pole', stops: [{ at: 0, secs: 10 }, { at: 19, secs: 7 }] }),
  ],
};
