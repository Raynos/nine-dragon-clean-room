import { world } from '../../ground/atlas';
import { vec } from '../../ground/city';
import type { P3 } from '../build';

const at = (p: P3) => vec(world(p));
export const HAWK_ARENA = {
  entry: at([-26.5, -44, 24]),
  posts: [at([-30, -44, 34]), at([-19, -35, 41]), at([25, -35, 53])],
  checkpoints: [
    { at: at([-26.5, -44, 24]), on: 'dragon-vein/V-hall' },
    { at: at([-20, -35, 47]), on: 'dragon-vein/v3' },
    { at: at([15, -35, 53]), on: 'dragon-vein/V4' },
  ],
  stairs: at([-41, -44, 47.5]),
  pipeEntry: at([-8.5, -35, 53]),
  lowerStairs: at([18.5, -40, 60]),
  riser: at([-23.8, -44, 43.2]),
  duelVent: at([-19, -35, 36]),
  pipeVents: [at([16, -35, 51.5]), at([35, -35, 54.5])],
} as const;
