// The shapes of the market's hall for the city: all that is drawn and reckoned, without a picture, so that a worker can do it while he is still on the square
// (src/zone/city/shapes.ts). What comes out of the art catalogue, the signs, the steam, the zone and the people are in look.ts.
import * as THREE from 'three/webgpu';
import { market } from '../../look/market/market';
import type { Shape } from '../../look/parts/shape';
import type { StreetPrint } from '../../look/street/signs';
import { hall } from '../../night/hall';
import { CARDS, settledBy } from '../../zone/city/district';
import type { Shapes } from '../../zone/city/shapes';
import { colours, hanging } from './colours';
import states from './states.json';

/** is the great sign no longer down here? (after the last mission: Miss Ngan has it hung above the stair, src/districts/dragon-gate/complaints.ts) */
export const isUp = (): boolean => settledBy().includes(states.hung);

export const shapes: Shapes = ({ phone }) => {
  // (the way on down into The Well is there once that has its own flights and the gate at their head)
  const m = market(false, !isUp()); hall(m, { city: true, phone, down: CARDS.some((c) => c.id === 'the-well' && !!c.spots['stair-head']) });
  const { movers, shapes: walls, ...look } = m.look, at = new THREE.Matrix4(), all: Record<string, Shape> = { ...walls };
  // Nothing breaks here and no grille comes down: what mission 1 keeps out of sight, far below, is left out, and the rest stands still like the walls
  for (const [i, q] of movers.entries()) { q.at(0, at); if (at.elements[13]! > -1000) all[`stands ${i}`] = q.shape; }
  colours(all.peace!, m.lamps); hanging(look.green); look.awnings.dyed([.6, .47, .42]);
  return { look: { ...look, shapes: all, lens: m.lens }, lamps: m.lamps, solids: m.solids, ground: { solids: m.ground.solids }, prints: m.prints.map(({ name, at: where }) => ({ name: name as StreetPrint['name'], at: where })) };
};
