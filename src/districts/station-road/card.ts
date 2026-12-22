// D24, Station Road: one long road on a ledge over the drop, with the railway over it. Data only; how it looks is in look.ts.
import houses from './covers.json';
import type { Card } from '../../zone/city/district';

const spot = (x: number, y: number, z: number, facing: number) => ({ at: { x, y: y + 0.05, z }, facing });
export const card: Card = {
  id: 'station-road', number: 24, name: 'Station Road', box: { min: { x: 138, y: 240, z: -52 }, max: { x: 216, y: 300, z: 64 } },
  // (the plain paving, for the street's own lies there, and the houses that towers.bin has dressed)
  covers: [{ min: { x: 130, y: 249.1, z: -56 }, max: { x: 204, y: 250.4, z: 66 } }, ...houses],
  spots: { road: spot(186, 250.12, 31, Math.PI), 'under-the-line': spot(171, 250.12, -2, 0), 'arch-end': spot(144, 250.12, -44, 0.8), 'south-end': spot(195, 250.12, 57, Math.PI) },
};
