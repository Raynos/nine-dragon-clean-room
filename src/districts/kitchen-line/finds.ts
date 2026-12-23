// What there is to find in Kitchen Line. The other five places on the card ('find 1' to 'find 6') are still free.
import type { Finds } from '../../zone/finds';
import { card } from './card';

export const finds: Finds = { views: [], hidden: [/* behind the last cook, at the yard's cliff side */ { id: 'last-cook', look: 'keepsake-box', on: card.spots['find 4']!, holds: { pockets: 5 } }] };
