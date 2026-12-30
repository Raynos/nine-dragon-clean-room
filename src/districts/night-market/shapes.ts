// The shapes of the market's hall for the city: all that is drawn and reckoned, without a picture, so that a worker can do it while he is still on the square
// (src/zone/city/shapes.ts). What comes out of the art catalogue, the signs, the steam, the zone and the people are in look.ts.
import * as THREE from 'three/webgpu';
import { rows } from '../../look/market/strips';
import { LIES } from '../../kit/wreck-hall';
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

const printed = (all: readonly { name: string; at: THREE.Matrix4 }[]): StreetPrint[] => all.map(({ name, at }) => ({ name: name as StreetPrint['name'], at }));
export const shapes: Shapes = ({ phone, breaks = false }) => {
  // (the way on down into The Well is there once that has its own flights and the gate at their head)
  const m = market(false, !isUp()); hall(m, { city: true, phone, breaks, down: CARDS.some((c) => c.id === 'the-well' && !!c.spots['stair-head']) });
  if (breaks) {
    // It is fought in before long: the stalls whole and broken, the roofs, the tank and the grille each on its own, and the goods and cloth in one piece with a list of what belongs to which look. look.ts makes the same `States` out of them again
    colours(m.look.shapes.peace!, m.lamps); hanging(m.look.green); m.look.awnings.dyed([.6, .47, .42]); const { movers, goods, awnings, ...look } = m.look, { drawn, movers: all } = m.states; /* (the last of the market's own is the grille; its list was made before the hall added the trader's tables) */
    const kept = { goods: goods.parted(), awnings: awnings.parted() };
    for (const q of Object.values(kept)) q.rows = rows(q.g);
    return { look: { ...look, lens: m.lens }, loose: [...all.map((q, i) => ({ name: drawn[i]!, shape: q.shape })), { name: 'grille', shape: movers.at(-1)!.shape }], kept, standing: m.states.standing,
      // (the last lamp is the one over the post, and burns only when every other light has gone)
      lamps: [...m.lamps, { at: m.bulb, colour: [1, .74, .42], power: 60, reach: 9, kind: 'lamp', spare: true }], solids: m.solids, at: LIES, ground: { solids: m.ground.solids }, prints: printed(m.prints) };
  }
  const { movers, shapes: walls, ...look } = m.look, at = new THREE.Matrix4(), all: Record<string, Shape> = { ...walls };
  // Nothing breaks here and no grille comes down: what mission 1 keeps out of sight, far below, is left out, and the rest stands still like the walls
  for (const [i, q] of movers.entries()) { q.at(0, at); if (at.elements[13]! > -1000) all[`stands ${i}`] = q.shape; }
  colours(all.peace!, m.lamps); hanging(look.green); look.awnings.dyed([.6, .47, .42]);
  return { look: { ...look, shapes: all, lens: m.lens }, lamps: m.lamps, solids: m.solids, at: LIES, ground: { solids: m.ground.solids }, prints: printed(m.prints) };
};
