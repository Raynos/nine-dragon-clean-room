import { shapes as fire } from '../../src/districts/fire-roofs/shapes';
import { street as annex } from '../../src/districts/fire-roofs/site';
import { zone as fireside } from '../../src/districts/fire-roofs/zone';
import { shapes as mail } from '../../src/districts/letter-quay/shapes';
import { bridges as spans, street as quay, wings as post } from '../../src/districts/letter-quay/site';
import { zone as letters } from '../../src/districts/letter-quay/zone';
import { shapes as shed } from '../../src/districts/wind-shed/shapes';
import { bridges as ramps, street as wind, wings as north } from '../../src/districts/wind-shed/site';
import { zone as sails } from '../../src/districts/wind-shed/zone';
import { shapes as radio } from '../../src/districts/winding-rooms/shapes';
import { bridges as decks, street as line, wings as coil } from '../../src/districts/winding-rooms/site';
import { zone as winding } from '../../src/districts/winding-rooms/zone';

export const courts = [
  { ...line, bridges: decks, wings: coil, zone: winding, shapes: radio },
  { ...wind, bridges: ramps, wings: north, zone: sails, shapes: shed },
  { ...quay, bridges: spans, wings: post, zone: letters, shapes: mail },
];
export const houses = [...courts, { ...annex, bridges: [], wings: [], zone: fireside, shapes: fire }];
