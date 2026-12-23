// Who stands and walks on Station Road: passengers round the hall, porters at the lorries, guests at the noodle cart. The most important first: on a phone, or
// where the picture gets slow, the end of each list is left out. Data only; an id never changes once it is out. What reads it is the street life's (row O12).
import { on } from './things';

interface At { x: number; y: number; z: number }
interface Stands { id: string; at: At; /** 0 looks along +z, a quarter turn along +x */ facing: number; does: string; role: 'vendor' | 'customer' | 'sitter' | 'watcher'; seat?: number; wears?: readonly string[] }
interface Round { id: string; along: readonly At[]; carries?: string; /** m a second */ pace: number; stops: readonly { at: number; secs: number; does?: string }[]; wears?: readonly string[] }
const PORTER = ['rubber shoes', 'towel'] as const, ROAD = 250.13, PAVED = 250.23;
type XZ = readonly [number, number];
/** somebody at x, z who looks at another place */
const stand = (id: string, [x, z]: XZ, to: XZ, does: string, role: Stands['role'], more: { y?: number; seat?: number; wears?: readonly string[] } = {}): Stands => ({ id, at: { x, y: more.y ?? PAVED, z }, facing: Math.atan2(to[0] - x, to[1] - z), does, role, ...(more.seat ? { seat: more.seat } : {}), ...(more.wears ? { wears: more.wears } : {}) });
/** a place in metres along the road and across it */
const spot = (along: number, across: number): XZ => { const { at } = on(along, across); return [at[0], at[2]]; };
/** a way along the road, a point every 6 m or so */
const way = (from: number, to: number, across: number): At[] => { const n = Math.max(1, Math.round(Math.abs(to - from) / 6)); return Array.from({ length: n + 1 }, (_, i) => { const [x, z] = spot(from + (to - from) * i / n, across); return { x, y: ROAD, z }; }); };

const TICKETS: XZ = [188.5, 17.75], BOARD: XZ = [185.6, 17.1], CART: XZ = [171.25, 5.05];
export const people: { stands: readonly Stands[]; rounds: readonly Round[] } = {
  stands: [
    // the queue for tickets, and two who look for their train on the board
    stand('tickets-1', [187, 17.7], TICKETS, 'bag', 'customer'), stand('board-1', [184.2, 17], BOARD, 'up', 'customer'), stand('board-2', [184, 16.1], BOARD, 'behind', 'customer'),
    // the noodle cart under the lamp
    stand('cook', [170.65, 4.4], CART, 'pot', 'vendor', { y: ROAD }), stand('noodles-1', [172.6, 5.29], CART, 'bowl', 'sitter', { y: ROAD, seat: .45 }), stand('noodles-2', [172.35, 4.42], CART, 'eat', 'sitter', { y: ROAD, seat: .45, wears: PORTER }),
    // on the steps, with the evening before them; one leans at the drop
    stand('steps-1', [188.7, 15.4], [180, 15], 'phone', 'sitter', { y: 250.7, seat: .3 }), stand('steps-2', [188.7, 14.6], [180, 13], 'pockets', 'sitter', { y: 250.7, seat: .3 }), stand('looks-out', spot(50, -3.05), spot(50, -9), 'rail', 'watcher', { y: ROAD }),
    // the porters' corner at the tally board
    stand('tally-1', spot(21, 4.1), spot(21, 6), 'tells', 'vendor', { wears: PORTER }), stand('tally-2', spot(19.9, 4.1), spot(21, 5), 'hears', 'watcher', { wears: PORTER }),
    stand('waits-1', spot(50.6, 4.3), spot(48.4, 0), 'fold', 'watcher'), stand('waits-2', spot(49.7, 4.4), spot(50.6, 4.3), 'talk', 'watcher'), stand('tickets-2', [186.2, 18.1], TICKETS, 'pockets', 'customer'),
  ],
  rounds: [
    { id: 'porter-1', along: way(16, 46, 1.75), carries: 'crate', pace: 1.05, stops: [{ at: 0, secs: 6, does: 'pockets' }, { at: 5, secs: 4 }], wears: PORTER },
    { id: 'passenger-1', along: way(88, 48, 1.7), carries: 'bag', pace: 1.35, stops: [{ at: 7, secs: 9, does: 'phone' }] },
    { id: 'porter-2', along: way(64, 92, -1.7), carries: 'pole', pace: 1.1, stops: [{ at: 0, secs: 5 }, { at: 5, secs: 7 }], wears: PORTER },
    { id: 'passenger-2', along: way(3, 53, -1.75), carries: 'strap', pace: 1.3, stops: [{ at: 8, secs: 12, does: 'pockets' }] },
  ],
};
