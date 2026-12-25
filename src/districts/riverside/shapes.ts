// What of Riverside's west quay stands still: drawn in a worker (src/zone/city/shapes.ts). On the page it kept the picture still for 0.3 s as he came near.
import type { Solid } from '../../core/place';
import { Shape } from '../../look/parts/shape';
import { arcades } from '../../look/street/dress';
import { streetShapes } from '../../look/street/look';
import type { Shapes } from '../../zone/city/shapes';
import { back, backBlocks } from './back';
import { bar, edge, foot, solids } from './bar';
import { post } from './board';
import { HULLS } from './boats';
import { bridges, flight } from './bridges';
import { caught, caughtBlocks } from './catch';
import { crossing, crossingPaving, crossingSolids } from './crossing';
import { endSolids, endWall } from './end-wall';
import { farBank, shedSolids, stuff } from './ferry';
import { PLAN, byHand, paving, stands } from './quay';
import { blocks, trestles } from './things';
import { trade, tradeBlocks } from './trade';
import { yard, yardBlocks, yardFloor, yardPaving } from './yard';

export const shapes: Shapes = () => {
  const { look, prints, solids: street } = streetShapes(PLAN, byHand), all: Record<string, Shape> = { ...look.shapes }, own = [...stands(), ...blocks(), ...stuff(), ...caughtBlocks(), ...tradeBlocks(), ...yardBlocks(), ...backBlocks()]; paving(look.wet); yardPaving(look.wet); crossingPaving(look.wet);
  for (const [name, part] of Object.entries({ bar, edge, bridges, post, farBank, trestles, caught, trade, endWall, yard, crossing, back })) { const s = new Shape(); part(s); all[name] = s; }
  for (const at of HULLS) all.trestles!.lamp({ at: [at[0], at[1], at[2]], colour: [1, 0.5, 0.26], power: 7, reach: 3.4, kind: 'lamp' });
  return { look: { ...look, shapes: all }, prints, lamps: Object.values(all).flatMap((s) => s.lamps), solids: [...street, ...own], ground: { solids: [...solids(), ...foot(), ...shedSolids(), ...yardFloor(), ...crossingSolids(), ...flight(), ...endSolids().map((b): Solid => ({ tone: 'wall', ...b })), /* (the posts and the back walls under the houses: the city's own blocks begin over them, card.ts) */ ...arcades(PLAN).map((b): Solid => ({ tone: 'wall', ...b })), ...own.map(({ yaw, ...b }): Solid => ({ tone: 'wall', ...b, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }))] } };
};
