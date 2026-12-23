// Where the river goes over the edge, 50 m down into the gorge: two sheets of falling water and the mist at their foot (src/kit/curtain-view.ts), in place of the city's white slats.
// Its lip goes up and down with the river. Three draws, and none of them is there unless he is near.
import type { Extra, Game } from '../../../pages/one/types';
import { Curtain } from '../../kit/curtain';
import { CurtainView } from '../../kit/curtain-view';
import { LOW, level } from '../riverside/tide';

/** the city's slats, from one bank to the other: their middle line, top and foot */
export const FALL = { x0: -87.6, x1: -72.4, z: 12.1, top: LOW + .06, foot: 10.6 } as const;
/** s of play in an hour of the city, as the river counts them (../riverside/look.ts) */ const HOUR = 120;

export function fall(game: Pick<Game, 'scene' | 'hero'>): Extra {
  const view = new CurtainView(game.scene, new Curtain({ a: { x: FALL.x0, z: FALL.z }, b: { x: FALL.x1, z: FALL.z }, top: FALL.top, foot: FALL.foot }), game.hero), high = view.meshes.slice(0, 2).map((m) => m.position.y);
  let hour = Date.now() / 1000 / HOUR % 24;
  return {
    draw(dt) { hour = (hour + dt / HOUR) % 24; view.draw(dt, null); const up = level(hour) - LOW; for (const [i, y] of high.entries()) view.meshes[i]!.position.y = y + up; },
    stop() { view.end(); },
  };
}
