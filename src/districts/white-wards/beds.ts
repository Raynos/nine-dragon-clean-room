// The beds of the White Wards' first street, in their bay's own metres. The bed itself is out of the art set (props.ts), whoever sleeps in it is room.ts.
import { aside } from './where';

export interface Bed { bay: number; x: number; z: number; turn: number; /** its machine stands still */ still?: true }
/** in the two rooms of the ward three each, feet to the wall, so that heads, machines and bellows are what one sees from the street; and the one that somebody has to breathe for (zone.ts) */
export const BEDS: readonly Bed[] = [...([[3, [-1.15, -4.2]], [4, [-1.15, -2.95, -4.75]]] as const).flatMap(([bay, all]) => all.map((z): Bed => ({ bay, x: -aside(z) + 1.12, z, turn: 187.5 }))), { bay: 5, x: -1.86, z: -2.45, turn: -82.5, still: true }];
/** m: the floor of the lower room lies higher, or the edge of the walk hides its beds from whoever stands a bay above */
export const liftOf = (bay: number): number => (bay === 3 ? 0.5 : 0);
/** where a bed's machine stands, in the bed's own metres, and how it is turned: at the head in the aisle, its face to the street; beside the one that stands still */
export const machineOf = (b: Bed): { at: [number, number, number]; turn: number } => (b.still ? { at: [-0.62, 0, 0.8], turn: 90 } : { at: [-1.86, 0, 0], turn: -b.turn });
