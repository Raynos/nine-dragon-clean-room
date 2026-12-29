// Use the actual old slabs and the blocks the game hollows. This also catches
// a cut in the right district but on the wrong deck or side of a seam.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { builtCity, type Packed } from '../../src/page/city-file';
import { shapes as square } from '../../src/districts/dragon-gate/shapes';
import { insides as squareInsides } from '../../src/districts/dragon-gate/rooms-open';
import { streetRooms } from '../../src/districts/the-well/rooms-open';
import { shapes as well } from '../../src/districts/the-well/shapes';
import { KITCHENS } from '../../src/districts/west-market/kitchens';
import { shapes as yard } from '../../src/districts/west-market/shapes';
import { hollows } from '../../src/zone/city/bodies';
import { hollowed } from '../../src/zone/city/cuts-now';
import { EVERY } from '../../src/zone/city/district';
import { unpackLand } from '../../src/zone/city/land';
import { undress } from '../../src/zone/city/undress';
import { turnOf } from '../../src/zone/rooms/open/card-room';
import { approach, districtSolids, enter } from './market-rooms-walk';

const path = `.vite/films/${now.file.split('/').pop()!}`;
it.skipIf(!existsSync(path))('walks every original threshold and each new kitchen from the loaded city and back', async () => {
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed;
  undress(file, EVERY);
  const city = hollowed(hollows(builtCity(file, places as never).geo.solids));
  const land = unpackLand(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/land/${now.city}.land`))).buffer);
  const eyes = squareInsides().find(q => q.card?.id === 'black-eyes')!.card!;
  const wrong: string[] = [];
  const decks = new Set<number>();
  for (const phone of [true, false]) {
    const ring = streetRooms().map(q => ({ id: q.made.line.id, foot: q.foot, turn: q.turn }));
    expect(ring).toHaveLength(52);
    for (const [area, shapes, rooms] of [
      ['the-well', well, ring], ['dragon-gate', square, [{ id: eyes.id, foot: eyes.door.at, turn: turnOf(eyes) }]],
      ['west-market', yard, KITCHENS.map(q => ({ id: q.site.id, foot: q.foot, turn: q.turn }))],
    ] as const) {
      const all = [...city, ...await districtSolids(area, shapes, phone)];
      for (const q of rooms) {
        decks.add(q.foot[1]);
        const side = approach(q.id);
        const { most, out, lift, insideLift } = await enter(all, q, side, land);
        // Two street plinths are 20 cm high. Over the sill itself only the
        // two-centimetre step and capsule skin should raise his feet.
        if (most < (area === 'west-market' ? 1.5 : .8) || out < 1 || insideLift > .15 || lift > (side > 0 ? .25 : .15))
          wrong.push(`${area}/${q.id} phone=${phone} in ${most.toFixed(2)} out ${out.toFixed(2)} lift ${lift.toFixed(2)} inside ${insideLift.toFixed(2)}`);
        if (side) {
          // Test the centreline too. The player cannot walk through the
          // repair bench, and can still step over the other two plinths.
          const centre = await enter(all, q, 0, land);
          if (side < 0) expect(centre.most, q.id).toBeLessThan(.05);
          else {
            expect(centre.most, q.id).toBeGreaterThan(1);
            expect(centre.lift, q.id).toBeLessThan(.25);
          }
          expect(centre.out, q.id).toBeGreaterThan(1);
        }
      }
    }
  }
  expect([...decks]).toEqual(expect.arrayContaining([211, 196, 178]));
  expect(wrong).toEqual([]);
}, 100_000);
