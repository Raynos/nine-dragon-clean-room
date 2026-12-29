// What is drawn of the street without a picture, so that a worker can do it while he is still elsewhere (src/zone/city/shapes.ts).
import { Green } from '../../look/green/green';
import { Shape } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { banks, bars, gorgeSolids, mouth, wells } from './gorge';
import { homes, mural, upstairs } from './homes';
import { boarded, crate, decks, gates, ground, hungry, kitchen, notices, railings, sills, solidsOf, washing } from './street';
import { CLIMB, climb } from './climb';
import { nest } from './nest';
import { lanyards } from './lanyard';
import { ABOVE, UPPER, city, turnOf } from './where';

export const shapes: Shapes = ({ phone }) => {
  const walls = new Shape(), floor = new Shape(), wet = new Shape(), cloth = new Green(); homes(walls); ground(floor, wet); if (ABOVE) { upstairs(walls); ground(floor, wet, UPPER); boarded(floor); } if (CLIMB) climb(floor); decks(floor); nest(floor); railings(floor); gates(floor); crate(floor); notices(floor); kitchen(floor); hungry(floor); sills(floor); mural(walls); washing(cloth, floor); const far = new Shape(); banks(far, phone); lanyards(far, phone); wells(far); mouth(far); bars(far); const { ground: solids, light } = solidsOf();
  return { look: { shapes: { homes: walls, street: floor, gorge: far }, wet, cloth }, lamps: [], prints: [], solids: [...light, ...gorgeSolids()], ground: { solids } };
};
