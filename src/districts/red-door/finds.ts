// What there is to find round Red Door's terrace, and where one looks out from.
import { ALONG } from '../../look/street/where';
import type { Finds } from '../../zone/finds';
import { card } from './card';
import { at, IN, lane, NORTH, OUT, SOUTH } from './frame';
import { markOn } from './roof-homes';

/** the small house's flat roof (roofs.ts), 5.9 m over the paving: one gets there by the iron on its edge */
const ROOF = { at: { x: 145.46, y: ALONG.foot + 5.95, z: 25.86 }, facing: SOUTH };
const all: Finds = {
  views: [{ id: 'terrace-rail', name: 'Red Door terrace', on: card.spots.view!, from: OUT + .9, to: OUT - .9, shows: 60, down: .12 },
    { id: 'terrace-homes', name: 'Over the roof homes', on: markOn(-9.2, .4, -20, .4), from: markOn(-9.2, .4, -20, 9).facing, to: markOn(-9.2, .4, -14, -14).facing, shows: 60, down: .22 },
    // on that roof, at the end of the hidden climb: back along the whole terrace, with the chest between him and where his line sets him down
    { id: 'terrace-house', name: 'All of the terrace', on: { at: { x: 143.4, y: ALONG.foot + 5.95, z: 26.7 }, facing: SOUTH }, from: SOUTH - 1, to: SOUTH + 1, shows: 60, down: .2 }],
  hidden: [
    { id: 'terrace-tower', look: 'red-chest', on: at(-27.4, 10.7, SOUTH), holds: { base: 'reed-hat', grade: 2 } }, { id: 'terrace-roof', look: 'iron-chest', on: ROOF, holds: { base: 'step-boots', grade: 2 } },
    { id: 'terrace-slit', look: 'bundle', paint: 'red', on: at(-2.2, -14.8, NORTH), holds: { pockets: 5 } }, { id: 'terrace-gap', look: 'keepsake-box', on: at(24.95, -4.4, OUT), holds: { pockets: 6 } },
    { id: 'terrace-lane', look: 'kitbag', paint: 'olive', on: lane(29, 1.6, SOUTH), holds: { pockets: 5 } }, { id: 'terrace-steps', look: 'suitcase', paint: 'brown', on: at(40, 6.5, IN), holds: { pockets: 4 } },
    // up among the homes: on the third one's roof, which one reaches over the others, and on the coal shed
    { id: 'terrace-third', look: 'iron-chest', on: markOn(-6.7, -5.7, 0, 0, 5.8), holds: { base: 'reed-hat', grade: 2 } }, { id: 'terrace-shed', look: 'kitbag', paint: 'olive', on: markOn(12.15, 6.3, 12.15, 2, 2.55), holds: { pockets: 5 } },
  ],
};
/** under the heap, or behind it, once the theatre lies there */
const UNDER = ['terrace-gap', 'terrace-slit'];
export const findsNow = (down: boolean): Finds => (down ? { ...all, hidden: all.hidden.filter((h) => !UNDER.includes(h.id)) } : all);
