import type { Box, Card } from '../../zone/city/district';
import { decks, flights, GO, HALF, HIGH, MID, NORTH, scissor, SOUTH, STEPS, work, X, yard } from './where';

// Follow a single side of each return. Keep the gap between flights and
// the buildings on both sides out of the card, even on the long shaft.
const lower: Box[] = [];
for (const [i, { before, low, high, floor, top }] of scissor.entries()) {
  // The first approach is still on the noodle makers' floor.
  const prev = scissor[i - 1]?.after;
  if (prev) lower.push({
    min: { x: Math.min(before.x, prev.x) - .77, y: floor - .18, z: Math.min(before.z, prev.z) - 1.19 },
    max: { x: Math.max(before.x, prev.x) + .77, y: floor + 2.55, z: Math.max(before.z, prev.z) + 1.19 },
  });
  // Four bands of at most five treads apiece.
  for (let k = 0; k < 4; k++) {
    const x = low.x + (high.x - low.x) * (k + .5) / 4;
    const z = low.z + (high.z - low.z) * (k + .5) / 4;
    const half = Math.abs(high.x - low.x) / 8 + .15;
    lower.push({
      min: { x: x - half, y: floor + (top - floor) * k / 4 - .18, z: z - 1.27 },
      max: { x: x + half, y: floor + (top - floor) * (k + 1) / 4 + 2.25, z: z + 1.27 },
    });
  }
}

// Only the stair, never the rooms above the south lip or the air below it.
export const card: Card = {
  id: 'coil-steps', partOf: 'hum-street', number: 6, name: 'Hum Street',
  open: true, stops: {}, pavementOnly: true, aloft: true,
  box: { min: { x: 60, y: 63.6, z: -135.685 }, max: { x: 73.7, y: HIGH + 3, z: -96.1 } },
  // Noodle Yard projects its outline up to 90 m. On the old flights
  // the street underfoot wins, even on a west turn above the yard.
  // pavementOnly limits this priority to the measured walk below.
  floor: [[61.76, -103.05], [72.34, -103.05], [72.34, -97.21], [61.76, -97.21]],
  walk: [
    // The last metre is only the door width, ending outside the sill.
    { min: { x: 61.8, y: 147.83, z: -135.685 }, max: { x: 64.2, y: 150.65, z: -134.68 } },
    { min: { x: 61.15, y: 147.83, z: -134.68 }, max: { x: 64.3, y: 150.65, z: NORTH } },
    ...decks.map(({ west, east, y, north, south }) => ({
      min: { x: west, y: y - .18, z: north }, max: { x: east, y: y + 2.6, z: south },
    })),
    ...flights.flatMap(({ from, floor }) => Array.from({ length: STEPS / 4 }, (_, i) => ({
      min: { x: X - HALF, y: floor + .7 * i - .12, z: from - GO * 4 * (i + 1) },
      max: { x: X + HALF, y: floor + .7 * i + 3.2, z: from - GO * 4 * i },
    }))),
    { min: { x: 60.6, y: 140.82, z: SOUTH }, max: { x: 64.89, y: 143.6, z: -101.8 } },
    { min: { x: 60.85, y: 140.82, z: -102.7 }, max: { x: 66.92, y: 143.6, z: -97.34 } },
    ...lower,
  ],
  // Small Hours names its own doorway at the top. The other flats
  // share a loader with it, but have no passage through to this stair.
  joins: [{ at: yard, to: 'noodle-yard' }],
  spots: {
    rise: { at: { x: X, y: MID + .05, z: -119.55 }, facing: Math.PI },
    winder: { at: { ...work, y: MID + .05 }, facing: Math.PI / 2 },
  },
};
