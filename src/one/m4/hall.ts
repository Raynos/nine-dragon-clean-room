// The fourth mission in the flooded hall, before and after the fight: a voice from nowhere, and the list.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game } from '../../../pages/one/types';
import list from '../../../story/talks/m4/list.json';
import { walks } from '../plain';
import type { Standing } from '../standing';
import { Cast, atHim, pictured, speaks, type Views } from './cast';
import { RAIN_TALKS } from './folk';
import { HALL } from './where';
import { HallWater } from './rain';
import { linesOf } from './roofs';

/** The one who will talk is drawn deep under the floor while he hears her: made only when she sits there, she'd come without her head for a moment */
const warm = (game: Game): void => { game.hero.umbrella = false; Cast.in(game).put('rain', RAIN_TALKS, { x: 0.4, y: 0, z: 1.72 - HALL.z, facing: 0 }).hide(true); };
/** (the water and what is written on it belong to the fight, and that is the city's) */
export const leftBoot = (city: Game): Beat => ({ game }) => { HallWater.in(city); game.put('mid'); warm(game); return game.talk('left-boot'); };
/** She sits on the counter with her feet over its edge, her hat beside her: whoever talks shows a face */
const hats = new WeakSet<Game>();
function sits(game: Game): Standing {
  const z = -HALL.z + 1.72, s = Cast.in(game).put('rain', RAIN_TALKS, { x: 0.4, y: 0.95 - 0.46, z, facing: 0 }); s.hide(false); s.st.mode = 'sit'; s.st.seat = 0.46; s.looks = atHim(game);
  if (!hats.has(game)) { hats.add(game); const hat = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.13, 28, 1, true), new THREE.MeshStandardNodeMaterial({ color: 0xc4d8df, roughness: 0.25, side: THREE.DoubleSide })); hat.position.set(1.15, 1.02, z - 0.1); hat.castShadow = hat.receiveShadow = true; game.scene.add(hat); game.extras.add({ nearest: () => null, stop: () => { game.scene.remove(hat); hat.geometry.dispose(); hats.delete(game); } } as unknown as Extra); }
  return s;
}
/** the two of them under the noodle sign, and then their faces */
const VIEWS: Views = { all: [1.9, 1.6, 4.7 - HALL.z, -0.1, 1.6, 1.9 - HALL.z, 38], 'madam-rain': [1.2, 1.68, 3.15 - HALL.z, 0.32, 1.6, 1.72 - HALL.z, 32], tao: [-0.5, 1.3, 2.05 - HALL.z, 0, 1.5, 3.4 - HALL.z, 36] };
export const theList = (city: Game): Beat => ({ game }) => { HallWater.in(city); game.put('counter'); sits(game).speaks = speaks(game, linesOf(list), 'madam-rain'); return pictured(game, 'list', linesOf(list), VIEWS); };
/** as he leaves she has begun: name, floor, window */
export const leaves = (city: Game): Beat => (c) => { HallWater.in(city); if (c.fresh) c.game.put('counter'); sits(c.game); return walks('out', undefined, { within: 5 })(c); };
