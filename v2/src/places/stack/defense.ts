import { world } from '../../ground/atlas';
import { vec } from '../../ground/city';
import type { P3 } from '../build';

const at = (p: P3) => vec(world(p));
export const GAUGE = {
  copier: at([38, -60, 48]),
  target: at([38, -60, 49.42]),
  start: at([40, -60, 48]),
  manual: at([40, -60, 54]),
  power: at([48, -60, 52.5]),
  pressure: at([32, -60, 55]),
  shutter: at([46.7, -60, 51.9]),
  blow: at([34, -60, 53.7]),
  entrances: {
    west: { at: at([-8, -60, 53]), lane: at([17, -60, 51]) },
    east: { at: at([53, -60, 52.5]), lane: at([49, -60, 52]) },
    south: { at: at([19, -60, 62]), lane: at([23, -60, 59]) },
  },
} as const;
