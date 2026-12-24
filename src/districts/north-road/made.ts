// A piece of the north road out of its list (../quarter.ts), with a paving that follows its bends and an edge over its low wall.
import type { Solid } from '../../core/place';
import type { Shapes } from '../../zone/city/shapes';
import { quarter, type Quarter } from '../quarter';
import type { Measure } from '../station-road/along';
import type { Drop } from '../station-road/drop';
import { floorOf, guards, lay, type Run } from './road';

export function onRoad(q: Quarter, m: Measure, half: number, wall: readonly Run[]): { edge: Drop; stood(): Solid[]; ground(): Solid[]; shapes: Shapes } {
  const made = quarter(q), more = (): Solid[] => [...floorOf(m, half), ...guards(wall)];
  return { edge: made.edge, stood: made.stood, ground: () => [...made.ground(), ...more()], shapes: (o) => { const all = made.shapes(o); lay(all.look.wet!, m, half); return { ...all, ground: { ...all.ground, solids: [...all.ground.solids, ...more()] } }; } };
}
