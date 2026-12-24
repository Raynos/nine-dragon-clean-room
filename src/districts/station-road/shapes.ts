// Station Road's shapes: all that is drawn and reckoned, without a picture, so that a worker can do it before he comes (src/zone/city/shapes.ts). The
// railing, the station's things, posters, water, train and houses are three.js things and stand in look.ts.
import type { Solid } from '../../core/place';
import { Rock } from '../../look/green/cliff';
import { rockface, rockLens } from '../../look/green/face';
import { streetShapes } from '../../look/street/look';
import { CARDS } from '../../zone/city/district';
import type { Shapes } from '../../zone/city/shapes';
import { bridge, bridgeSolids } from './bridge';
import { platformSolids } from './platform';
import { gateSolids } from './gate';
import { ROCK } from './cliff';
import { kerb, solids as edges } from './edge';
import { hall } from './hall';
import { CUT, PLAN } from './plan';
import { luggage, luggageSolids } from './luggage';
import { bareWall, kerbside, landings, lines, evening, mends, oldWall } from './road';
import { roofLamp, stands } from './roof';
import { stair } from './stair';
import { stall, stallSolid } from './stall';
import { bays, portal, station } from './station';
import { tea, teaSolids } from './tea';
import { lamps as posts, lorriesOf, paving, verge } from './things';
import { coaches } from './train';
import { wallSolids, walls } from './walls';

export const shapes: Shapes = () => {
  let cars: Solid[] = [];
  const { look, solids, lamps, prints } = streetShapes(PLAN, (b) => { kerb(b.walls); posts(b.walls); cars = lorriesOf(b.walls); station(b.walls); portal(b.walls); kerbside(b); landings(b.walls); evening(b.walls); stair(b.walls); walls(b.walls); bareWall(b.walls); tea(b.walls); bridge(b.walls); oldWall(b.walls); stall(b); luggage(b); if (stands(CARDS)) roofLamp(b.walls); if (CUT) cars.push(...hall(b.walls)); });
  // (the kit gives each shop two or three lamps close to its wall: too much for this pale plaster)
  for (const l of lamps) if (l.kind !== 'lamp' && !(l.at[0] < 197 && l.at[2] > 4 && l.at[2] < 19)) l.power *= .38;
  paving(look.wet); verge(look.wet, look.shapes[PLAN.id]!); lines(look.wet, look.shapes[PLAN.id]!); mends(look.wet);
  const rock = new Rock(); rockface(rock, ROCK);
  return { look: { ...look, rock, lens: [...(look.lens ?? []), ...rockLens(ROCK)] }, prints, solids, lamps, ground: { solids: [...solids.map((q) => ({ ...q, tone: 'wall' as const })), ...edges(), ...bays(), ...teaSolids(), ...bridgeSolids(), ...platformSolids(), ...gateSolids(), stallSolid(), ...luggageSolids(), ...wallSolids(), ...coaches(), ...cars] } };
};
