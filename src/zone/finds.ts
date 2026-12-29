// What there is to be found in a place, and what it brings. Where it lies is a mark of the place ('find raft', 'view tower'): the place moves it, not
// this; a district without such marks says it here (`on`). The list is the place's own (`finds` of its Ground). The save keeps '<place>.<id>' (won.finds), so an id that is out is never given to something else.
import type { FindsName } from '../look/catalogue/finds';
import type { LuggageName } from '../look/catalogue/luggage';
import type { Vec } from '../core/hook';
import type { BaseId, Grade } from '../game/items';

/** where it is, if the place has no mark of its name: where he stands, and how he faces it */
interface Lies { on?: { at: Vec; facing: number } }

export interface View extends Lies {
  /** no light stands over it before he has begun that mission: it would outshine the first arrow */ unlit?: string;
  id: string; /** its name on the map */ name: string;
  /** where the lens begins and ends: 0 looks along +z, a quarter turn along +x (rad) */ from: number; to: number;
  /** hidden things as near as this are on the map from then on (m) */ shows: number;
  /** Keep the original search area when a telescope moves. A save remembers the view, not each pin it revealed. */ showsFrom?: Vec;
  /** the lens looks down by so much (rad) */ down?: number;
}
export interface Hidden extends Lies { id: string; look: LuggageName | FindsName; /** of the luggage */ paint?: string; /** what is in it: a thing to wear, or coins, in pockets of a man of his level */ holds: { base: BaseId; grade: Grade } | { pockets: number } }
export interface Finds { views: readonly View[]; hidden: readonly Hidden[] }

export const nameOf = (place: string, what: 'view' | 'find', id: string): string => `${place}.${what === 'view' ? 'view-' : ''}${id}`;
