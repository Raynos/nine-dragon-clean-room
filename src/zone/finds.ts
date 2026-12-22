// What there is to be found in a place, and what it brings. Where it lies is a mark of the place ('find raft', 'view tower'): the place moves it, not
// this. The save keeps '<place>.<id>' (won.finds), so an id that is out is never given to something else.
import type { LuggageName } from '../look/catalogue/luggage';
import type { BaseId, Grade } from '../game/items';

export interface View { id: string; /** its name on the map */ name: string; /** where the lens begins and ends: 0 looks along +z, a quarter turn along +x (rad) */ from: number; to: number; /** hidden things as near as this are on the map from then on (m) */ shows: number; /** the lens looks down by so much (rad) */ down?: number }
export interface Hidden { id: string; look: LuggageName; paint?: string; /** what is in it: a thing to wear, or coins, in pockets of a man of his level */ holds: { base: BaseId; grade: Grade } | { pockets: number } }
export interface Finds { views: readonly View[]; hidden: readonly Hidden[] }

export const FINDS: Readonly<Record<string, Finds>> = {
  'stair-street': {
    views: [
      { id: 'laundry', name: 'Laundry roof', from: -1.9, to: -3.05, shows: 27 },
      { id: 'theatre', name: 'Theatre roof', from: -0.75, to: 0.7, shows: 27, down: 0.18 },
      { id: 'tower', name: 'Water tower', from: -1.1, to: 1.1, shows: 80, down: 0.3 },
    ],
    hidden: [
      { id: 'cartons', look: 'satchel', holds: { pockets: 4 } }, { id: 'laundry', look: 'bundle', paint: 'red', holds: { pockets: 6 } }, { id: 'balcony', look: 'suitcase', paint: 'brown', holds: { base: 'step-boots', grade: 1 } },
      { id: 'canopy', look: 'cane-case', holds: { pockets: 6 } }, { id: 'raft', look: 'chest', holds: { base: 'reed-hat', grade: 1 } }, { id: 'end', look: 'chest', paint: 'red', holds: { base: 'post-coat', grade: 1 } },
      { id: 'pigeons', look: 'parcels', holds: { pockets: 7 } }, { id: 'shed', look: 'kitbag', paint: 'olive', holds: { pockets: 7 } }, { id: 'ledge', look: 'valise', paint: 'green', holds: { base: 'plate-coat', grade: 2 } },
      { id: 'wing', look: 'pipa-case', holds: { base: 'opera-hat', grade: 2 } }, { id: 'mast', look: 'chest', holds: { base: 'roof-boots', grade: 2 } }, { id: 'arm', look: 'shoulder-bag', paint: 'oxblood', holds: { pockets: 12 } },
      { id: 'crown', look: 'long-case', holds: { base: 'rail-jian', grade: 3 } },
    ],
  },
};
export const nameOf = (place: string, what: 'view' | 'find', id: string): string => `${place}.${what === 'view' ? 'view-' : ''}${id}`;
