// What there is to be found in a place, and what it brings. Where it lies is a mark of the place ('find raft', 'view tower'): the place moves it, not
// this. The list is the place's own (`finds` of its Ground). The save keeps '<place>.<id>' (won.finds), so an id that is out is never given to something else.
import type { LuggageName } from '../look/catalogue/luggage';
import type { BaseId, Grade } from '../game/items';

export interface View { id: string; /** its name on the map */ name: string; /** where the lens begins and ends: 0 looks along +z, a quarter turn along +x (rad) */ from: number; to: number; /** hidden things as near as this are on the map from then on (m) */ shows: number; /** the lens looks down by so much (rad) */ down?: number }
export interface Hidden { id: string; look: LuggageName; paint?: string; /** what is in it: a thing to wear, or coins, in pockets of a man of his level */ holds: { base: BaseId; grade: Grade } | { pockets: number } }
export interface Finds { views: readonly View[]; hidden: readonly Hidden[] }

export const nameOf = (place: string, what: 'view' | 'find', id: string): string => `${place}.${what === 'view' ? 'view-' : ''}${id}`;
