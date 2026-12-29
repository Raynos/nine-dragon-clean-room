import type { Card } from '../../zone/city/district';
import { decks, flights, foot, GO, HALF, head, HIGH, LOW, MID, NORTH, SOUTH, STEPS, work, X } from './where';

// Only the stair, never the rooms above the south lip or the air below it.
export const card: Card = {
  id: 'coil-steps', partOf: 'hum-street', number: 6, name: 'Hum Street',
  open: true, stops: {}, pavementOnly: true, aloft: true,
  box: { min: { x: 60, y: LOW - 1.4, z: NORTH }, max: { x: 65.32, y: HIGH + 3, z: SOUTH } },
  walk: [
    ...decks.map(({ west, east, y, north, south }) => ({
      min: { x: west, y: y - .18, z: north }, max: { x: east, y: y + 2.6, z: south },
    })),
    ...flights.flatMap(({ from, floor }) => Array.from({ length: STEPS / 4 }, (_, i) => ({
      min: { x: X - HALF, y: floor + .7 * i - .12, z: from - GO * 4 * (i + 1) },
      max: { x: X + HALF, y: floor + .7 * i + 3.2, z: from - GO * 4 * i },
    }))),
  ],
  // Both decks serve Coil Houses. Hum Street's first rib is 74 m above the foot.
  joins: [{ at: foot, to: 'coil-houses' }, { at: head, to: 'coil-houses' }],
  spots: {
    rise: { at: { x: X, y: MID + .05, z: -119.55 }, facing: Math.PI },
    winder: { at: { ...work, y: MID + .05 }, facing: Math.PI / 2 },
  },
};
