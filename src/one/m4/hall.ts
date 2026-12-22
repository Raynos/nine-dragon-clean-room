// The fourth mission in the flooded hall, before and after the fight: a voice from nowhere, and the list.
import type { Beat } from '../../../pages/one/types';
import list from '../../../story/talks/m4/list.json';
import { walks } from '../plain';
import { Cast, atHim, speaks } from './cast';
import { RAIN } from './folk';
import { HALL } from './places';
import { HallWater } from './rain';
import { linesOf } from './roofs';

export const leftBoot: Beat = ({ game }) => { game.hero.umbrella = false; HallWater.in(game); game.put('mid'); return game.talk('left-boot'); };
export const theList: Beat = ({ game }) => {
  HallWater.in(game); game.put('counter'); const s = Cast.in(game).put('rain', RAIN, { x: 0.4, y: 0.95, z: -HALL.z + 1.5, facing: 0 }); s.looks = atHim(game); s.speaks = speaks(game, linesOf(list), 'madam-rain'); return game.talk('list');
};
/** as he leaves she has begun: name, floor, window */
export const leaves: Beat = (c) => { HallWater.in(c.game); if (c.fresh) { c.game.put('counter'); Cast.in(c.game).put('rain', RAIN, { x: 0.4, y: 0.95, z: -HALL.z + 1.5, facing: 0 }); } return walks('out', undefined, { within: 1.8 })(c); };
