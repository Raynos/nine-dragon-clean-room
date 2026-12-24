// Who is in the tower: on the eighth floor, between the rams and the hall, two keepers sit by a stove and wait for the noise upstairs to end. Nobody else but the gangs.
import type { People, Stands } from '../../zone/people';
import { FLOORS, x, z } from './where';

const one = (id: string, a: number, c: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: { x: x(a), y: FLOORS[7] + .03, z: z(c) }, facing: turn * Math.PI / 180, does, role: 'watcher', dry: true, ...more });
export const people: People = { sky: 0, rounds: [], stands: [one('stoker', 5.6, 6.3, 180, 'over', { voice: 'porter' }), { ...one('waits', 8.8, 3.85, 0, 'cup', { voice: 'granny' }), role: 'sitter', seat: .46 }, one('listens', 11, 14.6, 90, 'watch', { voice: 'tiles' })] };
